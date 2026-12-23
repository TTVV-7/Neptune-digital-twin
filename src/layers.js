import './layers.css';
import { CATEGORY_ORDER } from './library.js';
import { getKind, listKinds } from './kinds.js';
import { isTyping } from './walk.js';
import { toast } from './placement.js';
import { SITE } from './config.js';
import { addPhase as addPhaseTo, emptyPhases, inPhase, MAX_PHASES, movePhase, normalisePhases, normaliseRange, phaseById, phaseCounts, phaseIndex, rangeText, removePhase, renamePhase, savePhases } from './phases.js';
import { addLayer as addCadLayer, emptyLayers, itemLocked, itemShown, layerById, layerColour, normaliseLayers, OTHER_CATEGORY, PRECISIONS, removeLayer, rowCategories, saveLayers, setKindLocked, showRowOf, updateLayer, YOUR_MODELS as OWN_MODELS } from './cad-layers.js';
import { asMapped, inUse } from './map-choice.js';

// The Show panel, on the right on top of the Controls panel (legend.js places the two together):
// what's drawn. Each layer has an eye to hide it: the flatten areas' red boxes, the excavations'
// and stockpiles' outlines and labels, laydown areas, the shoring in pits, all the floating
// labels, and each library category with something placed (they come and go by themselves as
// things are placed). Before / After (B) shows the site as Google captured it, with nothing
// flattened, dug, piled or placed, or with all of it. Items hidden by hand (the selection
// toolbar's Hide) are listed, to show them again. It folds away to a small eye button; whether
// it's open is remembered in this browser.
//
// Layers and Before / After are up to each viewer, and remembered in this browser. Items hidden by
// hand are part of the plan: saved with the layout, and hidden on its share link too (models.js).
// Whatever is hidden isn't drawn, clicked or bumped into; nothing is moved or deleted.
//
// It also says how many items are locked in the editor (sidebar.js), with Unlock all.
//
// Other modules add layers of their own with addLayer( id, { name, count(), setShown( on ) } )
// (count() true: always listed, with no number), and follow Before / After with
// onBeforeAfter( before => ... ).
//
// Drawing layers, as AutoCAD's (cad-layers.js): each row by kind or library category also has a
// padlock, and under them are the project's own layers ("Your layers"; + Layer in the panel's
// header, beside the drawing settings' precision): each with which is current (new markups,
// dimensions, sections and items go on it), an eye, its name (double-click to rename), how much is on it, a colour, a padlock and a delete. A layer off hides what's on it, as
// the eyes by kind do; a locked layer's things, and a locked kind's, can't be selected at all (click,
// box and Ctrl+A pass them by, sidebar.js), unlike an item locked by itself, which can. Markups and
// sections coloured by layer take its colour, and greyed while it's locked (markups.js,
// section-lines.js: onDrawingChange). The project's layers, the kind locks and the drawing settings
// (dimension precision) are saved with the layout (the cadLayers extra) and so shown on its share
// link as their author left them; the eyes by kind stay each viewer's own. A CAD drawing's layers
// (cad-underlays.js) are listed under its name after yours, folding away, each with its eye,
// colour and padlock, and an eye for them all.
//
// Construction phases (phases.js): + Phase (beside Before / After) adds "Phase 1", "Phase 2"..., listed
// under the layers ("Phases") with which is shown, its name (double-click to rename), how much is in
// it, up and down to reorder, and a delete (what was in it keeps the rest of its range: one step to
// undo). Each placed thing is in every phase until it's given phases from one to another (the P panel,
// or the N items folder: assignPhases). B then steps Before, Phase 1, Phase 2 ... All (After), and
// Shift+B back; showing a phase hides what isn't in it, as a layer off does, so an excavation not in
// it isn't dug either (earthworks.js takes a hidden pit out of the ground). The list and each thing's
// phases are saved with the layout (the phases extra, and the items' own phases); which phase is shown
// is each viewer's own, remembered with the eyes.

const STORAGE_KEY = 'neptune-twin.layers';
// Narrower than this (px) counts as a phone: the panel starts folded away, as the Controls do.
const PHONE_WIDTH = 700;
// Placed models that aren't library items: dropped on the page or listed in config.js.
const YOUR_MODELS = OWN_MODELS;
const OTHER = OTHER_CATEGORY;
const LABELS = 'labels';
// What the Labels layer counts and hides (earthworks.js, laydown.js).
const LABEL_ELEMENTS = '.earthworks-labels .label, .laydown-label';
// Counts that change as things move (a pit given shoring) are looked at again this often (ms).
const CHANGE_DELAY = 300;

const icon = paths => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ paths }</svg>`;
const EYE_PATHS = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
const EYE = icon( EYE_PATHS );
const EYE_OFF = icon( `${ EYE_PATHS }<path d="M4 20 20 4"/>` );
const LOCK = icon( '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' );
const UNLOCK = icon( '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 7.5-1.9"/>' );

// models, layout, library: what's placed, the saved layout and the library's items. flattening:
// flatten.js, turned off for Before. isDriving: Before / After waits until you get out. legend:
// the Controls panel, which this one stands on. setLocked( entries, on ): the editor's locking, a
// step to undo (sidebar.js). getSidebar: the library sidebar once it's loaded, for undo steps and
// what's selected.
export function createLayers( { models, layout, library, flattening, isDriving, legend, setLocked = ( entries, on ) => entries.forEach( entry => models.setLocked( entry, on ) ), getSidebar = () => null } ) {

	const root = document.getElementById( 'layers' );
	const panel = root.querySelector( '.layers-panel' );
	const button = root.querySelector( '.layers-open' );
	const rowsElement = panel.querySelector( '.rows' );
	// Your layers, made here, under the rows by kind.
	const cadElement = Object.assign( document.createElement( 'div' ), { className: 'cad-layers' } );
	// + Layer and the drawing settings (what dimensions are written to) in the panel's header, so
	// the panel is no taller until there are layers.
	const settingsElement = Object.assign( document.createElement( 'span' ), { className: 'drawing-settings' } );
	settingsElement.innerHTML = `<button type="button" class="add-layer" title="A drawing layer of your own: new markups, dimensions, sections and items go on it while it's current">+ Layer</button><select class="precision" title="What dimensions and measurements are written to" aria-label="What dimensions and measurements are written to">${ PRECISIONS.map( p => `<option value="${ p }">${ p } m</option>` ).join( '' ) }</select>`;
	panel.querySelector( 'header .title' ).after( settingsElement );
	rowsElement.after( cadElement );
	// The project's phases, under your layers (nothing while there are none).
	const phasesElement = Object.assign( document.createElement( 'div' ), { className: 'phases' } );
	cadElement.after( phasesElement );
	// B's stepper: a phase to show, between Before and After once there are phases, and + Phase.
	const switchElement = panel.querySelector( '.before-after' );
	const phaseSelect = Object.assign( document.createElement( 'select' ), { className: 'phase-view', hidden: true, title: 'Show one phase: only what\'s in it (B steps through them)' } );
	phaseSelect.setAttribute( 'aria-label', 'Show one phase' );
	switchElement.querySelector( '[data-view="after"]' ).before( phaseSelect );
	const addPhaseButton = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'add-phase', textContent: '+ Phase', title: 'A construction phase: give things phases in the P panel, and B steps through them' } );
	switchElement.append( addPhaseButton );
	const hiddenElement = panel.querySelector( '.hidden-items' );
	const hiddenHeading = hiddenElement.querySelector( '.heading' );
	const hiddenList = hiddenElement.querySelector( 'ul' );
	const lockedElement = panel.querySelector( '.locked-items' );
	const lockedHeading = lockedElement.querySelector( '.heading' );
	const views = [ ...panel.querySelectorAll( '[data-view]' ) ];
	const beforeNote = panel.querySelector( '.before-note' );
	// A blank site (World Drive Build's, blank-site.js) has no map: Before is its plain ground.
	if ( SITE.blank ) {

		beforeNote.textContent = 'The blank ground, without anything you flattened, dug, piled or placed.';
		panel.querySelector( '[data-view="before"]' ).title = 'The blank ground: nothing flattened, dug, piled or placed (B)';

	} else if ( inUse.own ) {

		beforeNote.textContent = 'The map as it is, without anything you flattened, dug, piled or placed.';
		panel.querySelector( '[data-view="before"]' ).title = 'The map as it is: nothing flattened, dug, piled or placed (B)';

	}

	const badge = button.querySelector( '.badge' );
	const buttonIcon = button.querySelector( '.icon' );
	// Each library id's category, and those of library items placed as a kind (the tower crane, set up
	// in the P panel), which go in their category's row; their layouts don't save the item's id.
	const rowsBy = rowCategories( library );
	const { kindCategories } = rowsBy;

	const saved = storage( () => JSON.parse( localStorage.getItem( STORAGE_KEY ) ) ) ?? {};
	const hiddenLayers = new Set( Array.isArray( saved.hidden ) ? saved.hidden.filter( id => typeof id === 'string' ) : [] );
	let before = saved.before === true;
	// The phase shown (an id), or null for all of them; Before takes precedence while it's on.
	let shownPhase = typeof saved.phase === 'string' && saved.phase ? saved.phase : null;
	// What legend.js needs to stack this panel on the Controls: open is what the viewer chose, and
	// insist says it was opened by hand, so it shows even where there's no room for it.
	const dock = { root, panel, button, open: typeof saved.open === 'boolean' ? saved.open : window.innerWidth >= PHONE_WIDTH, insist: false };

	const custom = new Map(); // id -> { name, count(), setShown( on ) }
	const beforeAfter = [];
	// Being placed: once put down it shows, whatever its layer said (see reveal()).
	const placing = new WeakSet();
	// The hidden items as last listed, to find the one whose Show was pressed.
	let listed = [];
	let shown = '';

	// A row of library items (rows.js) goes with that item: a row of barriers under Barriers & fencing.
	const itemOf = entry => getKind( entry.kind )?.item?.( entry.params ) ?? null;
	// Its row's id (cad-layers.js showRowOf, which the MCP server uses too, so both lock the same).
	const layerOf = entry => showRowOf( entry, rowsBy, itemOf );
	// What a layer's count adds up: a row counts its copies.
	const countOf = entry => getKind( entry.kind )?.count?.( entry ) ?? 1;
	const drawn = id => ! before && ! hiddenLayers.has( id );
	// The drawing layers (cad-layers.js), saved with the layout, and who follows them.
	let cad = emptyLayers();
	const drawingListeners = new Set();
	const layerListeners = new Set();
	// The drawing layer whose name is being typed over, if any.
	let renaming = null;
	// A CAD drawing's layers (cad-layers.js groups, cad-underlays.js): what each group is called and
	// what's on each of its layers ({ nameOf( group ), countOf( layer ) }), and the groups folded.
	let groups = { nameOf: () => null, countOf: () => 0 };
	const folded = new Set();
	// The project's construction phases (phases.js), saved with the layout, and who follows them.
	let phases = emptyPhases();
	const phaseListeners = new Set();
	// The phase whose name is being typed over, if any.
	let renamingPhase = null;
	// Where the phase shown is in the list, or null for all of them (or one that's gone).
	const phaseAt = () => {

		const i = phaseIndex( phases, shownPhase );
		return i < 0 ? null : i;

	};
	models.concealed = entry => before || hiddenLayers.has( layerOf( entry ) ) || ! itemShown( entry, cad ) || ! inPhase( entry, phases, phaseAt() );
	models.layerLocked = entry => itemLocked( entry, cad, layerOf );

	function layerName( id ) {

		if ( custom.has( id ) ) return custom.get( id ).name;
		if ( id.startsWith( 'category:' ) ) return id.slice( 'category:'.length );
		const kind = listKinds().find( k => `kind:${ k.name }` === id );
		return kind ? kind.layer ?? `${ kind.label }s` : id;

	}

	function save() {

		storage( () => localStorage.setItem( STORAGE_KEY, JSON.stringify( { open: dock.open, hidden: [ ...hiddenLayers ], before, ...shownPhase ? { phase: shownPhase } : {} } ) ) );

	}

	// Draw what the layers and Before / After now say, and the panel with them.
	function apply() {

		models.refreshHidden();
		for ( const [ id, layer ] of custom ) layer.setShown( drawn( id ) );
		render();

	}

	function setLayerShown( id, on ) {

		if ( on !== hiddenLayers.has( id ) ) return;
		if ( on ) hiddenLayers.delete( id );
		else hiddenLayers.add( id );
		save();
		apply();

	}

	// Before: the site as Google captured it. Not while driving, where the ground you're on would
	// change under you (and an excavator would dig into ground that isn't drawn).
	function setBefore( on, say = false ) {

		if ( on === before ) return;
		if ( isDriving() ) {

			toast( 'Get out first (V or Esc): then B shows the site before or after your changes' );
			return;

		}

		before = on;
		save();
		flattening.setEnabled( ! on );
		for ( const fn of beforeAfter ) fn( on );
		apply();
		if ( say ) toast( on ? `Before: ${ SITE.blank ? 'the blank ground' : asMapped() }. B shows your changes` : 'After: with your changes' );

	}

	// What's shown, as B steps through it: 'before', a phase's id, or 'after' (every phase).
	function currentView() {

		return before ? 'before' : phaseAt() === null ? 'after' : shownPhase;

	}

	// Show the site before your changes ('before'), one phase (its id) or all of it ('after'). Not
	// while driving, as with Before. say: tell the viewer what it is now.
	function setView( view, say = false ) {

		const phase = phaseById( phases, view );
		const nextPhase = phase ? phase.id : null;
		const nextBefore = view === 'before';
		if ( nextBefore === before && nextPhase === ( phaseAt() === null ? null : shownPhase ) ) return;
		if ( isDriving() ) {

			toast( 'Get out first (V or Esc): then B shows the site before or after your changes' );
			return;

		}

		const phaseChanged = nextPhase !== shownPhase;
		shownPhase = nextPhase;
		if ( nextBefore !== before ) setBefore( nextBefore );
		else {

			save();
			apply();

		}

		if ( phaseChanged ) for ( const fn of phaseListeners ) fn( phases );
		if ( ! say ) return;
		if ( phase ) toast( `${ phase.name } (${ phaseIndex( phases, phase.id ) + 1 } of ${ phases.phases.length }): only what's in it. B for the next` );
		else if ( nextBefore ) toast( `Before: ${ SITE.blank ? 'the blank ground' : asMapped() }. B shows ${ phases.phases.length ? phases.phases[ 0 ].name : 'your changes' }` );
		else toast( phases.phases.length ? 'All phases: everything you placed. B for before' : 'After: with your changes' );

	}

	// B: on to the next of Before, each phase, All; Shift+B back. With no phases, Before and After.
	function stepView( by = 1 ) {

		const list = [ 'before', ...phases.phases.map( phase => phase.id ), 'after' ];
		const at = list.indexOf( currentView() );
		setView( list[ ( at + by + list.length ) % list.length ], true );

	}

	// Something put down while it would be hidden (its layer off, or Before on, or a phase shown it
	// isn't in) brings that back rather than vanishing as it's placed.
	function reveal( entry ) {

		if ( entry.hidden ) return;
		if ( before ) {

			setView( 'after' );
			toast( 'Showing your changes again' );

		}

		if ( ! inPhase( entry, phases, phaseAt() ) ) {

			setView( 'after' );
			toast( 'Showing all phases again' );

		}

		// Its drawing layer off (the current one, say): on again.
		const own = layerById( cad, entry.layer );
		if ( own && ! own.shown ) {

			setCad( updateLayer( cad, own.id, { shown: true } ) );
			toast( `${ own.name } shown again` );

		}

		const id = layerOf( entry );
		if ( ! hiddenLayers.has( id ) ) return;
		setLayerShown( id, true );
		toast( `${ layerName( id ) } shown again` );

	}

	// Show an item hidden by hand, and its layer if that's off: Show is for seeing it.
	function showItems( entries ) {

		for ( const entry of entries ) {

			models.setHidden( entry, false );
			setLayerShown( layerOf( entry ), true );

		}

	}

	models.addEventListener( 'add', ( { entry } ) => {

		// Shared and config items (inConfig) arrive in the background, after the layout's
		// restored: showing them mustn't undo this viewer's saved Before view or hidden layers.
		if ( entry.placing ) placing.add( entry );
		else if ( ! layout.loading && ! entry.inConfig ) reveal( entry );
		soon();

	} );
	models.addEventListener( 'change', ( { entry } ) => {

		later();
		if ( ! placing.has( entry ) || entry.placing ) return;
		placing.delete( entry );
		reveal( entry );

	} );
	// Hidden or shown by hand, or deleted: the panel says so straight away.
	for ( const type of [ 'remove', 'hide', 'visibility', 'lock' ] ) models.addEventListener( type, () => render() );
	// Put in phases: the phases' counts follow.
	models.addEventListener( 'phases', () => render() );
	// Put on a drawing layer: its colour and the layer's count follow.
	models.addEventListener( 'layer', ( { entry } ) => {

		for ( const fn of drawingListeners ) fn( [ entry ] );
		render();

	} );

	// --- drawing layers ------------------------------------------------------------------------

	// The drawing layers changed: drawn again, saved (save: false while a layout loads them) and,
	// where something selected can no longer be, let go of.
	function setCad( next, { save = true } = {} ) {

		const was = cad;
		cad = next;
		models.currentLayer = cad.current;
		models.refreshHidden();
		const sidebar = getSidebar();
		const selection = sidebar?.getSelection() ?? [];
		if ( selection.some( entry => models.isLayerLocked( entry ) ) ) sidebar.setSelection( selection.filter( entry => ! models.isLayerLocked( entry ) ) );
		// Only those whose colour, greying or lengths could have changed are drawn again.
		const touched = new Set( [ ...was.layers, ...cad.layers ].filter( layer => JSON.stringify( layerById( was, layer.id ) ) !== JSON.stringify( layerById( cad, layer.id ) ) ).map( layer => layer.id ) );
		const kinds = new Set( [ ...was.kindLocks.filter( id => ! cad.kindLocks.includes( id ) ), ...cad.kindLocks.filter( id => ! was.kindLocks.includes( id ) ) ] );
		const all = was.precision !== cad.precision;
		const changed = models.entries.filter( entry => all || touched.has( entry.layer ) || kinds.has( layerOf( entry ) ) );
		if ( changed.length ) for ( const fn of drawingListeners ) fn( changed );
		for ( const fn of layerListeners ) fn( cad );
		if ( save ) layout.changed();
		render();

	}

	layout.registerExtra( 'cadLayers', {
		save: () => saveLayers( cad ),
		// Imported into a layout that has layers of its own: those are kept.
		load: ( data, { merge = false } = {} ) => {

			if ( merge && cad.layers.length ) return;
			setCad( normaliseLayers( data ), { save: false } );

		},
		clear: () => setCad( emptyLayers(), { save: false } ),
	} );

	// A step to undo, through the sidebar's history once it's there.
	function record( step ) {

		getSidebar()?.history.push( step );

	}

	// The things on a layer, as they are now (an undo step's entries, through the history).
	function resolveAll( refs ) {

		const history = getSidebar()?.history;
		return refs.map( ref => history ? history.resolve( ref ) : models.entries.includes( ref ) ? ref : null ).filter( Boolean );

	}

	function newLayer() {

		const { state, layer } = addCadLayer( cad );
		setCad( { ...state, current: state.current ?? layer.id } );
		toast( `${ layer.name } added${ cad.current === layer.id ? ': new markups, dimensions, sections and items go on it' : '' }` );
		return layer;

	}

	// A layer taken away: what's on it goes back to no layer, as one step to undo.
	function deleteLayer( id ) {

		const layer = layerById( cad, id );
		if ( ! layer ) return;
		const refs = models.entries.filter( entry => entry.layer === id );
		const before = cad;
		const after = removeLayer( cad, id ).state;
		const put = ( state, value ) => {

			setCad( state );
			for ( const entry of resolveAll( refs ) ) models.setLayer( entry, value );

		};
		record( { label: `delete layer ${ layer.name }`, undo: () => put( before, id ), redo: () => put( after, null ) } );
		put( after, null );
		toast( refs.length ? `${ layer.name } deleted: ${ refs.length === 1 ? 'what was on it is' : `the ${ refs.length } things on it are` } on no layer` : `${ layer.name } deleted` );

	}

	// Put these on a layer (an id, or null for none), as one step to undo.
	function assignLayer( entries, id ) {

		const targets = entries.filter( entry => models.entries.includes( entry ) && ! entry.placing && entry.layer !== id );
		if ( targets.length === 0 ) return 0;
		const refs = [ ...targets ];
		const was = targets.map( entry => entry.layer );
		const name = layerById( cad, id )?.name ?? 'no layer';
		const put = values => resolveAll( refs ).forEach( ( entry, i ) => models.setLayer( entry, values[ i ] ) );
		record( { label: `put ${ targets.length === 1 ? targets[ 0 ].state.name : `${ targets.length } items` } on ${ name }`, undo: () => put( was ), redo: () => put( targets.map( () => id ) ) } );
		put( targets.map( () => id ) );
		return targets.length;

	}

	function setKindLock( id, on ) {

		setCad( setKindLocked( cad, id, on ) );
		toast( on ? `${ layerName( id ) } locked: they can't be selected, moved or deleted until it's unlocked` : `${ layerName( id ) } unlocked` );

	}

	// --- construction phases -------------------------------------------------------------------

	// The phases changed: drawn again, saved (save: false while a layout loads them). A phase shown
	// that's gone shows all of them.
	function setPhaseState( next, { save: saving = true } = {} ) {

		phases = next;
		const lost = shownPhase !== null && ! phaseById( phases, shownPhase ) && ! layout.loading;
		if ( lost ) shownPhase = null;
		if ( lost ) save();
		models.refreshHidden();
		for ( const fn of phaseListeners ) fn( phases );
		if ( saving ) layout.changed();
		render();

	}

	layout.registerExtra( 'phases', {
		save: () => savePhases( phases ),
		// Imported into a layout that has phases of its own: those are kept.
		load: ( data, { merge = false } = {} ) => {

			if ( merge && phases.phases.length ) return;
			setPhaseState( normalisePhases( data ), { save: false } );

		},
		clear: () => setPhaseState( emptyPhases(), { save: false } ),
	} );

	function newPhase( name ) {

		const { state, phase } = addPhaseTo( phases, { name } );
		if ( ! phase ) {

			toast( `A project has at most ${ MAX_PHASES } phases` );
			return null;

		}

		setPhaseState( state );
		toast( `${ phase.name } added: give things phases in the P panel, and B steps through them` );
		return phase;

	}

	// A phase taken away: what was in it keeps the rest of its range (phases.js removePhase), as one
	// step to undo.
	function deletePhase( id ) {

		const phase = phaseById( phases, id );
		if ( ! phase ) return;
		const entries = models.entries.filter( entry => ! entry.placing && entry.phases );
		const { state: after, changed } = removePhase( phases, id, entries.map( ( entry, i ) => ( { id: i, phases: entry.phases } ) ) );
		const refs = changed.map( c => entries[ c.id ] );
		const was = refs.map( entry => entry.phases );
		const now = changed.map( c => c.phases );
		const previous = phases;
		const put = ( state, values ) => {

			setPhaseState( state );
			resolveAll( refs ).forEach( ( entry, i ) => models.setPhases( entry, values[ i ] ) );

		};
		record( { label: `delete phase ${ phase.name }`, undo: () => put( previous, was ), redo: () => put( after, now ) } );
		put( after, now );
		toast( refs.length ? `${ phase.name } deleted: ${ refs.length === 1 ? 'what was in it is' : `the ${ refs.length } things in it are` } in the phases next to it` : `${ phase.name } deleted` );

	}

	// Put these in phases ({ from, to }: ids, either left out for an open end), or every phase (null),
	// as one step to undo.
	function assignPhases( entries, range ) {

		const value = normaliseRange( range );
		const targets = entries.filter( entry => models.entries.includes( entry ) && ! entry.placing && JSON.stringify( entry.phases ) !== JSON.stringify( value ) );
		if ( targets.length === 0 ) return 0;
		const refs = [ ...targets ];
		const was = targets.map( entry => entry.phases );
		const put = values => resolveAll( refs ).forEach( ( entry, i ) => models.setPhases( entry, values[ i ] ) );
		record( { label: `put ${ targets.length === 1 ? targets[ 0 ].state.name : `${ targets.length } items` } in ${ rangeText( value, phases ) }`, undo: () => put( was ), redo: () => put( targets.map( () => value ) ) } );
		put( targets.map( () => value ) );
		// Out of the phase shown now: all of them shown, so it doesn't just vanish.
		if ( targets.some( entry => ! inPhase( entry, phases, phaseAt() ) ) ) {

			setView( 'after' );
			toast( 'Showing all phases' );

		}

		return targets.length;

	}

	// --- the panel ---------------------------------------------------------------------------

	button.addEventListener( 'click', () => setOpen( true ) );
	panel.querySelector( '.hide' ).addEventListener( 'click', () => setOpen( false ) );
	for ( const view of views ) view.addEventListener( 'click', () => setView( view.dataset.view, true ) );
	rowsElement.addEventListener( 'click', e => {

		const lock = e.target.closest( '[data-lock]' );
		if ( lock ) return setKindLock( lock.dataset.lock, ! cad.kindLocks.includes( lock.dataset.lock ) );
		const row = e.target.closest( '[data-layer]' );
		if ( row ) setLayerShown( row.dataset.layer, hiddenLayers.has( row.dataset.layer ) );

	} );
	// Your layers: add, make current, show, lock, colour, rename, delete.
	cadElement.addEventListener( 'click', e => {

		if ( e.target.closest( '.add-layer' ) ) return newLayer();
		// A drawing's group: folded or opened, or all its layers shown or hidden.
		const fold = e.target.closest( '[data-fold]' );
		if ( fold ) {

			const group = fold.dataset.fold;
			if ( folded.has( group ) ) folded.delete( group );
			else folded.add( group );
			return render();

		}

		const all = e.target.closest( '[data-group-eye]' );
		if ( all ) {

			const group = all.dataset.groupEye;
			const own = cad.layers.filter( layer => layer.group === group );
			const on = ! own.some( layer => layer.shown );
			let next = cad;
			for ( const layer of own ) next = updateLayer( next, layer.id, { shown: on } );
			return setCad( next );

		}

		const row = e.target.closest( '[data-cad-layer]' );
		const layer = row && layerById( cad, row.dataset.cadLayer );
		if ( ! layer ) return;
		if ( e.target.closest( '.current' ) ) setCad( { ...cad, current: cad.current === layer.id ? null : layer.id } );
		else if ( e.target.closest( '.eye' ) ) setCad( updateLayer( cad, layer.id, { shown: ! layer.shown } ) );
		else if ( e.target.closest( '.lock' ) ) {

			setCad( updateLayer( cad, layer.id, { locked: ! layer.locked } ) );
			toast( layer.locked ? `${ layer.name } unlocked` : `${ layer.name } locked: what's on it can't be selected, moved or deleted until it's unlocked` );

		} else if ( e.target.closest( '.delete' ) ) deleteLayer( layer.id );

	} );
	cadElement.addEventListener( 'dblclick', e => {

		const row = e.target.closest( '[data-cad-layer]' );
		// A drawing's layers keep their names (Replace drawing matches them by name).
		if ( row && ! row.dataset.group && e.target.closest( '.name' ) ) startRename( row.dataset.cadLayer );

	} );
	cadElement.addEventListener( 'input', e => {

		const row = e.target.closest( '[data-cad-layer]' );
		if ( row && e.target.matches( '.colour' ) ) setCad( updateLayer( cad, row.dataset.cadLayer, { colour: e.target.value } ) );

	} );
	settingsElement.querySelector( '.add-layer' ).addEventListener( 'click', () => newLayer() );
	addPhaseButton.addEventListener( 'click', () => newPhase() );
	phaseSelect.addEventListener( 'change', () => setView( phaseSelect.value || 'after', true ) );
	// The phases: show one, reorder, delete, rename.
	phasesElement.addEventListener( 'click', e => {

		const row = e.target.closest( '[data-phase]' );
		const phase = row && phaseById( phases, row.dataset.phase );
		if ( ! phase ) return;
		if ( e.target.closest( '.current' ) ) setView( currentView() === phase.id ? 'after' : phase.id, true );
		else if ( e.target.closest( '.up' ) ) setPhaseState( movePhase( phases, phase.id, - 1 ) );
		else if ( e.target.closest( '.down' ) ) setPhaseState( movePhase( phases, phase.id, 1 ) );
		else if ( e.target.closest( '.delete' ) ) deletePhase( phase.id );

	} );
	phasesElement.addEventListener( 'dblclick', e => {

		const row = e.target.closest( '[data-phase]' );
		if ( row && e.target.closest( '.name' ) ) startPhaseRename( row.dataset.phase );

	} );

	// A phase's name typed over: Enter or leaving it keeps it, Esc doesn't.
	function startPhaseRename( id ) {

		renamingPhase = id;
		shown = '';
		render();
		const input = phasesElement.querySelector( `[data-phase="${ id }"] .rename` );
		if ( ! input ) return;
		input.focus();
		input.select();
		let finished = false;
		const finish = keep => {

			if ( finished ) return;
			finished = true;
			renamingPhase = null;
			shown = '';
			if ( keep ) setPhaseState( renamePhase( phases, id, input.value ) );
			else render();

		};
		input.addEventListener( 'keydown', e => {

			e.stopPropagation();
			if ( e.key === 'Enter' ) finish( true );
			else if ( e.key === 'Escape' ) finish( false );

		} );
		input.addEventListener( 'blur', () => finish( true ) );

	}

	settingsElement.querySelector( '.precision' ).addEventListener( 'change', e => setCad( { ...cad, precision: Number( e.target.value ) } ) );

	// The name typed over: Enter or leaving it keeps it, Esc doesn't.
	function startRename( id ) {

		renaming = id;
		shown = '';
		render();
		const input = cadElement.querySelector( `[data-cad-layer="${ id }"] .rename` );
		if ( ! input ) return;
		input.focus();
		input.select();
		let finished = false;
		const finish = keep => {

			if ( finished ) return;
			finished = true;
			renaming = null;
			shown = '';
			if ( keep ) setCad( updateLayer( cad, id, { name: input.value } ) );
			else render();

		};
		input.addEventListener( 'keydown', e => {

			e.stopPropagation();
			if ( e.key === 'Enter' ) finish( true );
			else if ( e.key === 'Escape' ) finish( false );

		} );
		input.addEventListener( 'blur', () => finish( true ) );

	}
	hiddenElement.addEventListener( 'click', e => {

		if ( e.target.closest( '.show-all' ) ) showItems( listed );
		const item = e.target.closest( '[data-item]' );
		if ( item ) showItems( [ listed[ Number( item.dataset.item ) ] ].filter( Boolean ) );

	} );
	lockedElement.querySelector( '.unlock-all' ).addEventListener( 'click', () => {

		const locked = lockedEntries();
		setLocked( locked, false );
		toast( locked.length === 1 ? '1 item unlocked' : `${ locked.length } items unlocked` );

	} );

	// What's locked in the editor, of what's placed in this layout.
	function lockedEntries() {

		return models.entries.filter( entry => entry.locked && ! entry.placing && ! entry.inConfig );

	}

	function setOpen( value ) {

		// Opened by hand while a section holds the panels folded: it lets go.
		if ( value ) legend.hold?.( false );
		dock.open = value;
		dock.insist = value;
		save();
		render();

	}

	// The rows, as { site, items }: [ { id, name, count } ]. A layer shows while something is in
	// it, or while it's switched off (to switch it back on).
	function rows() {

		const placed = models.entries.filter( entry => ! entry.placing );
		const counts = new Map();
		for ( const entry of placed ) counts.set( layerOf( entry ), ( counts.get( layerOf( entry ) ) ?? 0 ) + countOf( entry ) );
		const row = ( id, name, count = counts.get( id ) ?? 0 ) => ( { id, name, count, shown: ! hiddenLayers.has( id ) } );
		const keep = r => r.count > 0 || ! r.shown;

		// The Labels layer goes last.
		const others = [ ...custom ].sort( ( [ a ], [ b ] ) => ( a === LABELS ) - ( b === LABELS ) );
		const site = [
			...listKinds().filter( kind => ! kindCategories.has( kind.name ) && ! kind.item ).map( kind => row( `kind:${ kind.name }`, kind.layer ?? `${ kind.label }s` ) ),
			...others.map( ( [ id, layer ] ) => row( id, layer.name, layer.count() ) ),
		].filter( keep );

		const names = new Set( placed.map( layerOf ).filter( id => id.startsWith( 'category:' ) ).map( id => id.slice( 'category:'.length ) ) );
		for ( const id of hiddenLayers ) if ( id.startsWith( 'category:' ) ) names.add( id.slice( 'category:'.length ) );
		const rank = name => {

			const i = CATEGORY_ORDER.indexOf( name );
			return name === YOUR_MODELS ? Infinity : name === OTHER ? CATEGORY_ORDER.length + 1 : i === - 1 ? CATEGORY_ORDER.length : i;

		};
		const items = [ ...names ]
			.sort( ( a, b ) => rank( a ) - rank( b ) || a.localeCompare( b ) )
			.map( name => row( `category:${ name }`, name ) )
			.filter( keep );
		return { site, items };

	}

	// Redraws only what changed. Then the Controls panel places the two of them again.
	function render() {

		const { site, items } = rows();
		listed = models.entries.filter( entry => entry.hidden && ! entry.placing )
			.sort( ( a, b ) => a.state.name.localeCompare( b.state.name ) );
		const hidden = listed.map( entry => [ entry.state.name, layerName( layerOf( entry ) ) ] );
		const locked = lockedEntries().length;
		const counts = Object.fromEntries( cad.layers.map( layer => [ layer.id, 0 ] ) );
		for ( const entry of models.entries ) if ( ! entry.placing && entry.layer in counts ) counts[ entry.layer ] ++;
		const groupNames = [ ...new Set( cad.layers.filter( layer => layer.group ).map( layer => layer.group ) ) ].map( group => [ group, groups.nameOf( group ) ] );
		const inEach = phaseCounts( phases, models.entries.filter( entry => ! entry.placing ) );
		const view = currentView();
		const key = JSON.stringify( [ dock.open, before, site, items, hidden, locked, cad, counts, renaming, groupNames, [ ...folded ], phases, inEach, view, renamingPhase ] );
		if ( key !== shown ) {

			shown = key;
			for ( const button of views ) button.setAttribute( 'aria-checked', String( button.dataset.view === view ) );
			drawPhases( inEach, view );
			panel.classList.toggle( 'before', before );
			beforeNote.hidden = ! before;
			rowsElement.replaceChildren( ...group( 'On the site', site, items.length > 0 ), ...group( 'Placed items', items, site.length > 0 ) );
			if ( site.length + items.length === 0 ) {

				const empty = document.createElement( 'p' );
				empty.className = 'empty';
				empty.textContent = 'Nothing placed yet. What you place can be hidden here.';
				rowsElement.append( empty );

			}

			hiddenElement.hidden = listed.length === 0;
			hiddenHeading.textContent = `Hidden items (${ listed.length })`;
			hiddenList.replaceChildren( ...hidden.map( ( [ name, what ], i ) => {

				const item = document.createElement( 'li' );
				const label = Object.assign( document.createElement( 'span' ), { className: 'name', textContent: name, title: `${ name } · ${ what }` } );
				const kind = Object.assign( document.createElement( 'span' ), { className: 'what', textContent: what } );
				const show = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'show', textContent: 'Show', title: `Show ${ name }` } );
				show.dataset.item = String( i );
				item.append( label, kind, show );
				return item;

			} ) );

			drawCad( counts );
			lockedElement.hidden = locked === 0;
			lockedHeading.textContent = `Locked items (${ locked })`;

			// Folded, the button says whether anything is hidden, and when it's showing Before.
			const hiding = hiddenLayers.size > 0 || listed.length > 0;
			buttonIcon.innerHTML = hiding ? EYE_OFF : EYE;
			const phaseShown = phaseById( phases, view );
			badge.hidden = ! before && ! phaseShown;
			badge.textContent = phaseShown ? phaseShown.name : 'Before';
			button.title = `Show panel: what's drawn, and before / after your changes${ before ? '. Showing before' : phaseShown ? `. Showing ${ phaseShown.name }` : hiding ? '. Some things are hidden' : '' }`;

		}

		root.hidden = false;
		legend.update();

	}

	// A heading (when the other group has rows too) and a row per layer: its eye, name and count.
	function group( title, list, headed ) {

		if ( list.length === 0 ) return [];
		const elements = list.map( ( { id, name, count, shown: on } ) => {

			const row = document.createElement( 'button' );
			row.type = 'button';
			row.className = 'layer';
			row.dataset.layer = id;
			row.setAttribute( 'aria-pressed', String( on ) );
			row.title = on ? `Hide ${ name.toLowerCase() }` : `Show ${ name.toLowerCase() }`;
			row.innerHTML = `${ on ? EYE : EYE_OFF }<span class="name"></span><span class="count">${ count === true ? '' : count }</span>`;
			row.querySelector( '.name' ).textContent = name;
			// Rows of things placed (kinds and library categories) can be locked as drawing layers.
			if ( ! id.startsWith( 'kind:' ) && ! id.startsWith( 'category:' ) ) return row;
			const lockedKind = cad.kindLocks.includes( id );
			const wrap = Object.assign( document.createElement( 'div' ), { className: `layer-row${ lockedKind ? ' locked' : '' }` } );
			const lock = lockButton( lockedKind, `${ lockedKind ? 'Unlock' : 'Lock' } ${ name.toLowerCase() }: ${ lockedKind ? 'they can be selected again' : 'they can\'t be selected, moved or deleted' }` );
			lock.dataset.lock = id;
			wrap.append( row, lock );
			return wrap;

		} );
		if ( ! headed ) return elements;
		return [ Object.assign( document.createElement( 'h3' ), { textContent: title } ), ...elements ];

	}

	// Your layers: a heading and a row each (nothing while there are none); then each CAD drawing's
	// layers under its name, folding away; and the precision.
	function drawCad( counts ) {

		const heading = document.createElement( 'header' );
		heading.className = 'cad-heading';
		heading.innerHTML = '<h3>Your layers</h3>';
		const own = cad.layers.filter( layer => ! layer.group );
		const rows = own.map( layer => {

			const row = Object.assign( document.createElement( 'div' ), { className: `cad-layer${ layer.locked ? ' locked' : '' }${ layer.shown ? '' : ' off' }` } );
			row.dataset.cadLayer = layer.id;
			const current = cad.current === layer.id;
			row.innerHTML = `<button type="button" class="current" role="radio" aria-checked="${ current }" title="${ current ? 'The current layer: new things go on it. Click for none' : 'Make it current: new markups, dimensions, sections and items go on it' }"></button>`
				+ `<button type="button" class="eye" aria-pressed="${ layer.shown }" title="${ layer.shown ? 'Hide' : 'Show' } what's on it">${ layer.shown ? EYE : EYE_OFF }</button>`
				+ ( renaming === layer.id ? '<input class="rename" type="text" maxlength="60" aria-label="Layer name">' : '<span class="name" title="Double-click to rename"></span>' )
				+ `<span class="count">${ counts[ layer.id ] ?? 0 }</span>`
				+ `<input class="colour" type="color" value="${ layer.colour }" title="Its colour: markups, dimensions and sections on it drawn by layer take it" aria-label="Layer colour">`;
			const lock = lockButton( layer.locked, layer.locked ? 'Unlock: what\'s on it can be selected again' : 'Lock: what\'s on it can\'t be selected, moved or deleted' );
			const remove = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'delete', title: `Delete ${ layer.name }: what's on it goes on no layer`, textContent: '×' } );
			row.append( lock, remove );
			const name = row.querySelector( '.name' );
			if ( name ) name.textContent = layer.name;
			const input = row.querySelector( '.rename' );
			if ( input ) input.value = layer.name;
			return row;

		} );
		// A CAD drawing's layers: its name with a fold and an eye for them all, then a row each (an eye,
		// its name as in the drawing, what's on it, its colour and a padlock: locked, its lines can't be
		// clicked; they're deleted with the drawing).
		const drawings = [];
		for ( const group of new Set( cad.layers.filter( layer => layer.group ).map( layer => layer.group ) ) ) {

			const list = cad.layers.filter( layer => layer.group === group );
			const open = ! folded.has( group );
			const anyShown = list.some( layer => layer.shown );
			const head = Object.assign( document.createElement( 'div' ), { className: 'cad-group' } );
			head.innerHTML = `<button type="button" class="fold" data-fold="${ group }" aria-expanded="${ open }" title="${ open ? 'Fold its layers away' : 'Show its layers' }">${ open ? '▾' : '▸' }</button>`
				+ `<button type="button" class="eye" data-group-eye="${ group }" aria-pressed="${ anyShown }" title="${ anyShown ? 'Hide all its layers' : 'Show all its layers' }">${ anyShown ? EYE : EYE_OFF }</button>`
				+ '<span class="name"></span>'
				+ `<span class="count">${ list.length } layer${ list.length === 1 ? '' : 's' }</span>`;
			head.querySelector( '.name' ).textContent = groups.nameOf( group ) ?? 'CAD drawing';
			head.querySelector( '.name' ).title = 'A CAD drawing\'s layers (DXF)';
			drawings.push( head );
			if ( ! open ) continue;
			for ( const layer of list ) {

				const row = Object.assign( document.createElement( 'div' ), { className: `cad-layer grouped${ layer.locked ? ' locked' : '' }${ layer.shown ? '' : ' off' }` } );
				row.dataset.cadLayer = layer.id;
				row.dataset.group = group;
				row.innerHTML = `<button type="button" class="eye" aria-pressed="${ layer.shown }" title="${ layer.shown ? 'Hide' : 'Show' } this layer">${ layer.shown ? EYE : EYE_OFF }</button>`
					+ '<span class="name"></span>'
					+ `<span class="count">${ groups.countOf( layer ) }</span>`
					+ `<input class="colour" type="color" value="${ layer.colour }" title="Its colour" aria-label="Layer colour">`;
				row.append( lockButton( layer.locked, layer.locked ? 'Unlock: its lines can be clicked again' : 'Lock: its lines can\'t be clicked (snaps still find them)' ) );
				row.querySelector( '.name' ).textContent = layer.name;
				row.querySelector( '.name' ).title = layer.name;
				drawings.push( row );

			}

		}

		cadElement.replaceChildren( ...rows.length ? [ heading, ...rows ] : [], ...drawings );
		const select = settingsElement.querySelector( '.precision' );
		if ( Number( select.value ) !== cad.precision ) select.value = String( cad.precision );

	}

	// B's phase dropdown (once there are phases), and the phases: a heading and a row each (nothing
	// while there are none): shown or not, its name, what's in it, up, down and delete.
	function drawPhases( inEach, view ) {

		const list = phases.phases;
		phaseSelect.hidden = list.length === 0;
		phaseSelect.replaceChildren( Object.assign( document.createElement( 'option' ), { value: '', textContent: 'Phase…' } ), ...list.map( phase => Object.assign( document.createElement( 'option' ), { value: phase.id, textContent: phase.name } ) ) );
		const on = !! phaseById( phases, view );
		phaseSelect.value = on ? view : '';
		phaseSelect.classList.toggle( 'on', on );
		addPhaseButton.disabled = list.length >= MAX_PHASES;
		if ( list.length === 0 ) {

			phasesElement.replaceChildren();
			return;

		}

		const heading = Object.assign( document.createElement( 'header' ), { className: 'cad-heading' } );
		heading.innerHTML = '<h3>Phases</h3>';
		const rows = list.map( ( phase, i ) => {

			const row = Object.assign( document.createElement( 'div' ), { className: 'cad-layer phase' } );
			row.dataset.phase = phase.id;
			const current = view === phase.id;
			row.innerHTML = `<button type="button" class="current" role="radio" aria-checked="${ current }" title="${ current ? 'Shown: only what\'s in it. Click for all phases' : 'Show only what\'s in this phase' }"></button>`
				+ `<span class="number">${ i + 1 }</span>`
				+ ( renamingPhase === phase.id ? '<input class="rename" type="text" maxlength="60" aria-label="Phase name">' : '<span class="name" title="Double-click to rename"></span>' )
				+ `<span class="count" title="What's in it">${ inEach[ phase.id ] ?? 0 }</span>`
				+ `<button type="button" class="up" title="Earlier" aria-label="Move earlier"${ i === 0 ? ' disabled' : '' }>▲</button>`
				+ `<button type="button" class="down" title="Later" aria-label="Move later"${ i === list.length - 1 ? ' disabled' : '' }>▼</button>`;
			const remove = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'delete', title: `Delete ${ phase.name }: what's in it keeps the phases next to it`, textContent: '×' } );
			row.append( remove );
			const name = row.querySelector( '.name' );
			if ( name ) name.textContent = phase.name;
			const input = row.querySelector( '.rename' );
			if ( input ) input.value = phase.name;
			return row;

		} );
		phasesElement.replaceChildren( heading, ...rows );

	}

	function lockButton( on, title ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'lock', title } );
		button.setAttribute( 'aria-pressed', String( on ) );
		button.innerHTML = on ? LOCK : UNLOCK;
		return button;

	}

	let pending = false;
	function soon() {

		if ( pending ) return;
		pending = true;
		requestAnimationFrame( () => {

			pending = false;
			render();

		} );

	}

	let timer = null;
	function later() {

		if ( timer !== null ) return;
		timer = setTimeout( () => {

			timer = null;
			render();

		}, CHANGE_DELAY );

	}

	// B steps Before, each phase, All (After), wherever the panel is; Shift+B back. With no phases it
	// switches between before and after, as it always has.
	window.addEventListener( 'keydown', e => {

		if ( e.code !== 'KeyB' || e.repeat || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		stepView( e.shiftKey ? - 1 : 1 );

	}, true );

	const api = {

		addLayer( id, spec ) {

			custom.set( id, spec );
			spec.setShown( drawn( id ) );
			soon();

		},

		// fn( before ) now and whenever Before / After is switched.
		onBeforeAfter( fn ) {

			beforeAfter.push( fn );
			fn( before );

		},

		get before() {

			return before;

		},

		setBefore,
		// What's shown: 'before', a phase's id or 'after' (every phase), and showing it; B's step.
		get view() {

			return currentView();

		},
		setView,
		stepView,
		// The construction phases (phases.js's state, a copy), and changing them.
		get phases() {

			return structuredClone( phases );

		},
		setPhases: state => setPhaseState( normalisePhases( savePhases( state ) ?? [] ) ),
		addPhase: newPhase,
		deletePhase,
		// Put entries in phases ({ from, to }, or null for every phase), as one step to undo.
		assignPhases,
		// An entry's phases in words ("Phase 1 to Phase 3", "all phases").
		phasesText: entry => rangeText( entry.phases, phases ),
		// fn( state ) whenever the phases change, or the phase shown does.
		onPhasesChange( fn ) {

			phaseListeners.add( fn );
			return () => phaseListeners.delete( fn );

		},
		// The drawing layers (cad-layers.js's state, a copy), and changing them.
		get drawing() {

			return structuredClone( cad );

		},
		setDrawing: ( state, options ) => setCad( normaliseLayers( saveLayers( state ) ?? {} ), options ),
		// How a CAD drawing's group of layers is named and counted ({ nameOf( group ), countOf( layer ) }).
		setGroups( spec ) {

			groups = { ...groups, ...spec };
			shown = '';
			render();

		},
		addDrawingLayer: newLayer,
		deleteDrawingLayer: deleteLayer,
		// Put entries on a drawing layer (an id, or null), as one step to undo.
		assignLayer,
		// The colour something coloured by layer is drawn in ('#rrggbb'): its layer's, or white.
		layerColourOf: entry => layerColour( { layer: entry.layer, colour: 'layer' }, cad ),
		// The drawing layer an entry is on ({ id, name, colour, shown, locked }), or null.
		drawingLayerOf: entry => layerById( cad, entry.layer ),
		// Whether it's on a locked layer or of a locked kind: drawn greyed (markups, sections).
		isGreyed: entry => itemLocked( entry, cad, layerOf ),
		// What dimension and Measure lengths are written to (m).
		get precision() {

			return cad.precision;

		},
		// fn( entries ) whenever the layers change how those are drawn (colour, greyed, precision).
		onDrawingChange( fn ) {

			drawingListeners.add( fn );
			return () => drawingListeners.delete( fn );

		},
		// fn( state ) whenever the drawing layers change at all (added, renamed, shown...).
		onLayersChange( fn ) {

			layerListeners.add( fn );
			return () => layerListeners.delete( fn );

		},
		setKindLocked: setKindLock,
		isLayerShown: id => ! hiddenLayers.has( id ),
		setLayerShown,
		layerOf,
		showItems,
		showAll: () => showItems( models.entries.filter( entry => entry.hidden ) ),
		update: render,
		isOpen: () => dock.open,
		setOpen,

	};

	// Every floating label (laydown areas, pits, piles): drawn by the page, hidden by a class.
	api.addLayer( LABELS, {
		name: 'Labels',
		count: () => document.querySelectorAll( LABEL_ELEMENTS ).length,
		setShown: on => document.body.classList.toggle( 'labels-hidden', ! on ),
	} );

	// A saved Before turns the flattening off from the start (earthworks follows onBeforeAfter).
	flattening.setEnabled( ! before );
	models.refreshHidden();
	legend.stack( dock );
	render();
	return api;

}

// localStorage can throw in private windows; the panel still works without it.
function storage( fn ) {

	try {

		return fn();

	} catch {

		return null;

	}

}
