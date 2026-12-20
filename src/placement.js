import GUI from 'lil-gui';
import { isTyping } from './walk.js';
import { getKind, kindParams } from './kinds.js';
import { MIN_POINTS } from './polygon.js';
import { ERRORS, edgeLength, insertPoint, interiorAngle, movePoint, ownToSite, recentre, removePoint, setEdgeLength, setInteriorAngle, siteToOwn } from './polygon-edit.js';
import { savePlacement } from './placements.js';
import { removeShared, saveShared } from './shared-items.js';
import { BUILD_APP } from './product.js';
import { dressFolder } from './panel-dress.js';

// Common model units, as the scale that converts them to metres.
const UNITS = { metres: 1, centimetres: 0.01, millimetres: 0.001, feet: 0.3048, inches: 0.0254 };
// Locking in the editor (sidebar.js), as the key is written.
const LOCK_KEY = /Mac|iPhone|iPad/.test( navigator.platform ?? '' ) ? '⌘L' : 'Ctrl+L';

// Panel (toggle with P) for fine-tuning placed models by the numbers and lining your own models
// up with the Google tiles. "Copy config" gives you an entry to paste into MODELS in src/config.js.
export function createPlacementPanel( models ) {

	const gui = new GUI( { title: 'Model placement  (P)' } );
	let removeEntry = entry => models.remove( entry );
	// How a change to an `undoable` field or action is made: set by the sidebar to keep it for undo
	// and redo (raise.js); straight to the params until then.
	let changeParams = ( entry, patch ) => models.setParams( entry, patch );
	// How its Locked tick box locks or unlocks: set by the sidebar to make it a step to undo.
	let lockEntry = ( entry, on ) => models.setLocked( entry, on );
	// How the points table moves an item and changes its params together ({ east, north, params }):
	// set by the sidebar to make it a step to undo, labelled.
	let changePlacement = ( entry, { east, north, params } ) => {

		Object.assign( entry.state, { east, north } );
		models.setParams( entry, params );

	};
	gui.hide();
	if ( BUILD_APP ) gui.domElement.classList.add( 'build-panel' );

	const empty = gui.add( { hint: 'Drop a .glb file on the page' }, 'hint' ).name( 'No models yet' ).disable();
	const folders = new Map();
	const paramViews = new Map();
	const readoutViews = new Map();
	const fieldViews = new Map();
	// entry -> { view, controller, keep }: its Locked tick box, and the controllers that still work
	// while it's locked (that one, and Copy config).
	const lockViews = new Map();
	// entry -> () => void: shows its section headings as their rows say (sectionHeadings).
	const sectionViews = new Map();
	// entry -> { view, controller, options }: its drawing layer dropdown, while there are layers.
	const layerViews = new Map();
	// The drawing layers (layers.js): { options() -> { name: id ('' for none) }, assign( entries,
	// id ) }, once the Show panel is there.
	let drawingLayers = null;
	// entry -> { view, from, to, options }: its phases dropdowns, while the project has phases.
	const phaseViews = new Map();
	// The construction phases (layers.js): { options() -> { name: id }, assign( entries, { from, to }
	// or null ) }, once the Show panel is there.
	let constructionPhases = null;

	function addEntry( entry ) {

		empty.hide();
		const { state } = entry;
		const folder = gui.addFolder( state.name ).close();
		// In World Drive Build the panel is the selected item's alone (focus): the others' folders
		// are hidden, and its title is a header with what kind of thing it is above its name.
		if ( BUILD_APP ) {

			folder.hide();
			folder.domElement.classList.add( 'item-folder' );
			folder.$title.dataset.kind = getKind( entry.kind )?.label ?? 'Model';
			const close = document.createElement( 'button' );
			close.type = 'button';
			close.className = 'panel-close';
			close.title = 'Close (P)';
			close.setAttribute( 'aria-label', 'Close the panel' );
			close.textContent = '×';
			close.addEventListener( 'click', () => gui.hide() );
			folder.domElement.prepend( close );

		}

		const apply = () => models.apply( entry );
		// Locked in the editor (sidebar.js): first, as everything after it is read-only while it's on.
		const lockView = { locked: entry.locked };
		const lockController = folder.add( lockView, 'locked' ).name( `Locked (${ LOCK_KEY })` ).onChange( on => lockEntry( entry, on ) );
		lockController.domElement.classList.add( 'lock-toggle' );
		lockController.domElement.title = 'Locked, it can\'t be moved, turned, resized, changed or deleted by accident; untick to change it';
		// Its drawing layer (layers.js), while the project has layers of its own.
		const layerView = { layer: entry.layer ?? '' };
		layerViews.set( entry, { view: layerView, controller: folder.add( layerView, 'layer', { 'no layer': '' } ).hide(), options: '' } );
		// Its construction phases, from one to another, while the project has phases.
		const phaseView = { from: '', to: '' };
		phaseViews.set( entry, { view: phaseView, from: folder.add( phaseView, 'from', { first: '' } ).hide(), to: folder.add( phaseView, 'to', { last: '' } ).hide(), options: '' } );

		const kind = getKind( entry.kind );
		// Kinds (areas, pits, piles) are sized by their own params rather than scaled, and their
		// size comes first, being what's changed most. Where they are and which way they face follow.
		if ( kind ) addKindControllers( entry, kind, folder );

		const position = [
			folder.add( state, 'east' ).step( 0.1 ).name( 'east (m)' ).onChange( apply ),
			folder.add( state, 'north' ).step( 0.1 ).name( 'north (m)' ).onChange( apply ),
		];
		// A kind may show its height otherwise (kinds.js level: an underlay's as an EL with the datum
		// set), through a view of it that converts each way.
		const level = kind?.level;
		const upView = level ? {
			get up() {

				return level.toShown( state.up );

			},
			set up( value ) {

				state.up = level.fromShown( Number( value ) );

			},
		} : state;
		const up = folder.add( upView, 'up' ).step( level?.step?.() ?? 0.05 ).name( level ? level.name( entry ) : 'up (m)' ).onChange( apply );
		if ( level ) onDisplay( up, () => {

			if ( up._name !== level.name( entry ) ) up.name( level.name( entry ) ).step( level.step?.() ?? 0.05 );

		} );
		position.push( up, folder.add( state, 'snap' ).name( 'snap to ground' ).onChange( v => {

			up.enable( ! v );
			apply();

		} ) );
		position.push( folder.add( state, 'heading', 0, 360, 0.1 ).name( 'heading (°)' ).onChange( apply ) );
		if ( ! kind ) {

			// Not explicitly stepped, so exact factors such as 0.0254 survive. No min() either: lil-gui
			// would step on a grid offset from it (1 -> 1.010001), so clamp here instead.
			const unitsState = { units: state.scale };
			const scale = folder.add( state, 'scale' ).step( 0.001, false ).onChange( () => {

				if ( ! ( state.scale > 0 ) ) {

					state.scale = 1;
					scale.updateDisplay();

				}

				unitsState.units = state.scale;
				units.updateDisplay();
				apply();

			} );
			const units = folder.add( unitsState, 'units', UNITS ).name( 'model units' ).onChange( v => {

				state.scale = v;
				scale.updateDisplay();
				apply();
				// Leave the keyboard to the scene; a focused dropdown also reacts to arrow keys.
				units.$select.blur();

			} );
			position.push( scale, units );

		}

		for ( const controller of position ) inSection( controller, 'Position' );

		up.enable( ! state.snap );
		if ( kind ) fitKind( folder, kind, entry, paramViews.get( entry ) );

		const actions = {
			copyConfig() {

				copyText( JSON.stringify( models.toConfig( entry ), null, '\t' ) + ',', entry.library && ! entry.inConfig );

			},
			remove() {

				removeEntry( entry );

			},
			async saveForEveryone() {

				toast( await savePlacement( entry ) );

			},
			async saveShared() {

				toast( await saveShared( entry, models ) );
				removeButton?.show( !! entry.sharedId );

			},
			async removeShared() {

				toast( await removeShared( entry, models ) );

			},
		};
		const item = [];
		// On the twin's live site, for everyone: a model from config.js, where it stands; anything
		// else, the item itself (the admin's passcode is asked for); and its config for config.js.
		// Not in World Drive Build, where a project is its own and there's no config.js to paste into.
		let copy = null;
		let removeButton = null;
		if ( ! BUILD_APP ) {

			const fromModels = entry.inConfig && ! entry.sharedId;
			if ( fromModels && entry.url ) item.push( folder.add( actions, 'saveForEveryone' ).name( 'Save position for everyone' ) );
			if ( ! fromModels ) item.push( folder.add( actions, 'saveShared' ).name( 'Save for everyone (admin)' ) );
			removeButton = folder.add( actions, 'removeShared' ).name( 'Remove for everyone (admin)' ).show( !! entry.sharedId );
			copy = folder.add( actions, 'copyConfig' ).name( 'Copy config' );
			item.push( removeButton, copy );

		}

		const removeRow = folder.add( actions, 'remove' ).name( 'Remove' );
		removeRow.domElement.classList.add( 'danger' );
		item.push( removeRow );
		for ( const controller of item ) inSection( controller, 'Item' );
		// Build: the layer and phases after everything else, before Remove (the panel's footer).
		if ( BUILD_APP ) {

			const { controller: layerRow } = layerViews.get( entry );
			const { from, to } = phaseViews.get( entry );
			for ( const row of [ layerRow, from, to ] ) item[ 0 ].domElement.before( inSection( row, 'Layer & phases' ).domElement );

		}

		sectionViews.set( entry, sectionHeadings( folder, kind ? 'kind' : 'model' ) );

		folders.set( entry, folder );
		lockViews.set( entry, { view: lockView, controller: lockController, keep: [ lockController, copy ].filter( Boolean ) } );
		showLayer( entry );
		showLocked( entry );

	}

	// Points from the points table (polygon-edit.js: { points } or { error }) made the entry's, its
	// middle kept in the middle of them as its handles keep it, as one step labelled `label`: true.
	// Refused (edges crossing), the reason is the cell's title and it's marked: false.
	function editPoints( entry, result, label, cell ) {

		const kind = getKind( entry.kind );
		let next = null;
		if ( result.points ) {

			const { points, east, north } = recentre( result.points, entry.state );
			const change = result.inserted !== undefined ? { inserted: result.inserted } : result.removed !== undefined ? { removed: result.removed } : null;
			next = { east, north, params: kindParams( kind, kind.resize.withPoints( entry.params, points, { moved: - 1, ...change } ) ), change };
			if ( kind.resize.valid && ! kind.resize.valid( next.params ) ) next = null;

		}

		if ( ! next ) {

			cell.title = result.error ?? ERRORS.cross;
			cell.classList.add( 'refused' );
			return false;

		}

		changePlacement( entry, next, `${ label }: ${ entry.state.name }` );
		return true;

	}

	// A kind's fields, size first, then its read-only figures and its buttons.
	function addKindControllers( entry, kind, folder ) {

		// The controllers edit a copy, so a value the kind clamps shows clamped. A field that shows
		// something other than the param itself (get: a stage slider whose last step is -1) edits a
		// view of its own instead.
		const params = { ...entry.params };
		const views = new Map(); // field -> { value }
		const valueOf = field => field.get ? field.get( entry.params, entry ) : entry.params[ field.key ];
		const set = field => {

			const view = views.get( field );
			const value = view ? view.value : params[ field.key ];
			// Leaving a field without changing it isn't an edit (and would rebuild the kind).
			if ( value === valueOf( field ) ) return;
			// A field may change other params with it (patch: a pit's method sets its support too).
			const patch = field.patch ? field.patch( value, entry.params, entry ) : { [ field.key ]: value };
			if ( undoable( field ) ) changeParams( entry, patch, labelOf( field, entry ) );
			else models.setParams( entry, patch );
			Object.assign( params, entry.params );
			for ( const [ f, v ] of views ) v.value = valueOf( f );
			folder.controllersRecursive().forEach( c => c.updateDisplay() );
			showFields();

		};
		// Fields in a group (a pit's sides) go in a sub-folder of their own, made where the first of
		// them comes.
		const groups = new Map(); // name -> sub-folder
		const parentOf = field => {

			if ( ! field.group ) return folder;
			if ( ! groups.has( field.group ) ) groups.set( field.group, inSection( folder.addFolder( field.group ), sectionOf( field ) ) );
			return groups.get( field.group );

		};
		const fields = [ ...kind.fields.filter( f => f.size ), ...kind.fields.filter( f => ! f.size ) ];
		// Rows go under headings (sectionHeadings): a field's own section, else the kind's.
		const sectionOf = field => field.section ?? kind.section ?? 'Settings';
		// A kind may make all its fields undo steps (undoable: true on the kind), a field opting out
		// with undoable: false.
		const undoable = item => item.undoable ?? kind.undoable ?? false;
		const made = [];
		for ( const field of fields ) {

			const parent = parentOf( field );
			// A table of an outline's points (type 'points'), in a folder of its own.
			if ( field.type === 'points' ) {

				// A choice for each edge too (a pit cut edge by edge: field.edges), one step each.
				const choice = field.edges && {
					...field.edges,
					set: ( i, value ) => changePlacement( entry, { east: entry.state.east, north: entry.state.north, params: kindParams( kind, field.edges.patch( entry.params, i, value ) ) }, `edge ${ i + 1 }: ${ entry.state.name }` ),
				};
				const table = pointsTable( entry, parent, labelOf( field, entry ), ( result, label, cell ) => editPoints( entry, result, label, cell ), choice );
				if ( parent === folder ) inSection( table.folder, sectionOf( field ) );
				made.push( [ field, table ] );
				continue;

			}

			let object = params;
			let property = field.key;
			if ( field.get ) {

				object = { value: valueOf( field ) };
				property = 'value';
				views.set( field, object );

			}

			let controller;
			if ( field.options ) controller = parent.add( object, property, field.options );
			else if ( field.type === 'color' ) controller = parent.addColor( object, property );
			else {

				controller = parent.add( object, property );
				// Ends that follow the params (a function of them) are set in showFields.
				if ( field.min !== undefined && typeof field.min !== 'function' ) controller.min( field.min );
				if ( field.max !== undefined && typeof field.max !== 'function' ) controller.max( field.max );
				if ( field.step !== undefined ) controller.step( field.step );

			}

			controller.name( labelOf( field, entry ) );
			// A short label with long choices ('by points (any shape)'): the choice takes the room the
			// label doesn't need, so it isn't cut off.
			if ( field.wide ) controller.domElement.classList.add( 'wide' );
			if ( parent === folder ) inSection( controller, sectionOf( field ) );
			if ( field.placeholder !== undefined && controller.$input ) controller.$input.placeholder = placeholderOf( field, entry );
			// Text and colours apply when finished, numbers and choices as they change. A colour is
			// finished when its picker closes, as well as when it loses focus.
			// A number with nudge: − and + buttons beside it, a nudge down or up (a flatten area's raise).
			if ( field.nudge ) addNudges( controller, field, object, property, () => set( field ) );
			// Undoable numbers are one change when finished (a step each), not one per keystroke or drag.
			if ( field.type === 'text' || field.type === 'color' || ( undoable( field ) && ! field.options && field.type !== 'boolean' ) ) controller.onFinishChange( () => set( field ) );
			else controller.onChange( () => set( field ) );
			if ( field.type === 'color' ) controller.$input.addEventListener( 'change', () => set( field ) );
			made.push( [ field, controller ] );

		}

		// Fields that don't apply to these params (a cone's width) are hidden, and a sub-folder with
		// none showing too. Labels and slider ends that follow the params (a side's compass point
		// once the pit is turned, the last dig stage) are brought up to date.
		// Actions shown only when they apply (when( params, entry )): [ action, controller ].
		const actionViews = [];
		const showFields = () => {

			for ( const [ field, controller ] of made ) {

				if ( field.when ) controller.show( !! field.when( entry.params, entry ) );
				// A points table follows the points.
				controller.follow?.();
				if ( typeof field.label === 'function' ) {

					const name = labelOf( field, entry );
					if ( controller._name !== name ) controller.name( name );

				}

				if ( typeof field.placeholder === 'function' && controller.$input ) {

					const hint = placeholderOf( field, entry );
					if ( controller.$input.placeholder !== hint ) controller.$input.placeholder = hint;

				}

				for ( const end of [ 'min', 'max' ] ) {

					if ( typeof field[ end ] !== 'function' ) continue;
					const value = field[ end ]( entry.params, entry );
					if ( controller[ `_${ end }` ] !== value ) controller[ end ]( value );

				}

			}

			for ( const sub of groups.values() ) sub.show( sub.controllers.some( c => ! c._hidden ) );
			for ( const [ action, controller ] of actionViews ) controller.show( !! action.when( entry.params, entry ) );

		};
		showFields();
		fieldViews.set( entry, showFields );

		// Read-only figures, e.g. a stockpile's volume and weight, refreshed on every change.
		// Worked out before the controllers are made, which show them from the start.
		const readouts = {};
		const refresh = () => {

			for ( const readout of kind.readouts ?? [] ) readouts[ readout.label ] = String( readout.get( entry ) ?? '' );

		};
		refresh();
		const addActions = () => {

			for ( const action of kind.actions ?? [] ) {

				// An undoable action gives the params it sets, made as an undoable field's are.
				const run = () => {

					const patch = action.run( entry );
					if ( action.undoable && patch ) changeParams( entry, patch, action.label );

				};
				const controller = inSection( folder.add( { run }, 'run' ).name( action.label ), action.section ?? kind.actionsSection ?? 'Actions' );
				if ( action.when ) actionViews.push( [ action, controller ] );

			}

		};
		// A kind with many readouts (a pit's) puts its buttons first, where they're seen.
		if ( kind.actionsFirst ) addActions();
		for ( const readout of kind.readouts ?? [] ) {

			const controller = inSection( folder.add( readouts, readout.label ).disable(), readout.section ?? kind.readoutsSection ?? 'Figures' );
			controller.domElement.classList.add( 'readout' );

		}
		readoutViews.set( entry, refresh );
		if ( ! kind.actionsFirst ) addActions();
		showFields();
		// Keep the copy and the views in step when params change elsewhere (e.g. a pour finishing).
		paramViews.set( entry, { params, views: [ ...views ].map( ( [ field, view ] ) => [ view, () => valueOf( field ) ] ), fields: made } );

	}

	models.addEventListener( 'add', ( { entry } ) => {

		addEntry( entry );
		// Your own dropped models usually need lining up; library items are placed with the mouse,
		// and models from MODELS in config.js are placed already (clicking one opens the panel), so
		// the panel doesn't open by itself for everyone who visits.
		if ( ! entry.library && ! entry.inConfig ) focus( entry );

	} );
	models.addEventListener( 'change', ( { entry } ) => refresh( entry ) );
	models.addEventListener( 'lock', ( { entry } ) => showLocked( entry ) );
	models.addEventListener( 'layer', ( { entry } ) => showLayer( entry ) );
	models.addEventListener( 'phases', ( { entry } ) => showPhases( entry ) );
	models.addEventListener( 'remove', ( { entry } ) => {

		folders.get( entry )?.destroy();
		folders.delete( entry );
		paramViews.delete( entry );
		readoutViews.delete( entry );
		fieldViews.delete( entry );
		lockViews.delete( entry );
		layerViews.delete( entry );
		phaseViews.delete( entry );
		sectionViews.delete( entry );
		if ( folders.size === 0 ) empty.show();

	} );

	// An entry's layer dropdown as the layers are now: the project's layers to choose from (made
	// again when they change), hidden while it has none.
	function showLayer( entry ) {

		const layer = layerViews.get( entry );
		if ( ! layer ) return;
		const options = drawingLayers?.options() ?? { 'no layer': '' };
		const key = JSON.stringify( options );
		const any = Object.keys( options ).length > 1;
		if ( key !== layer.options ) {

			layer.options = key;
			layer.controller = layer.controller.options( options ).name( 'layer' );
			layer.controller.onChange( id => drawingLayers?.assign( [ entry ], id || null ) );
			layer.controller.domElement.title = 'The drawing layer it\'s on (the Show panel\'s Your layers): its colour, whether it\'s shown and whether it\'s locked';
			showLocked( entry );

		}

		layer.view.layer = entry.layer && Object.values( options ).includes( entry.layer ) ? entry.layer : '';
		layer.controller.updateDisplay();
		layer.controller.show( any );

	}

	// What a phases dropdown's change puts an entry (or several) in: { from, to } with the other end
	// kept, and turned about if it's now before the one picked.
	function phaseRange( view, which, options ) {

		const ids = Object.values( options ).filter( Boolean );
		let { from, to } = view;
		const at = id => id ? ids.indexOf( id ) : which === 'from' ? - 1 : ids.length;
		if ( from && to && at( from ) > at( to ) ) {

			if ( which === 'from' ) to = from;
			else from = to;

		}

		view.from = from;
		view.to = to;
		return from || to ? { ...from ? { from } : {}, ...to ? { to } : {} } : null;

	}

	// An entry's phases dropdowns as the phases are now: from (the first, or a phase) and to (the last,
	// or a phase), made again when the phases change, hidden while there are none.
	function showPhases( entry ) {

		const phase = phaseViews.get( entry );
		if ( ! phase ) return;
		const options = constructionPhases?.options() ?? {};
		const key = JSON.stringify( options );
		const any = Object.keys( options ).length > 0;
		if ( key !== phase.options ) {

			phase.options = key;
			phase.from = phase.from.options( { first: '', ...options } ).name( 'phases from' );
			phase.to = phase.to.options( { last: '', ...options } ).name( 'phases to' );
			phase.from.onChange( () => constructionPhases?.assign( [ entry ], phaseRange( phase.view, 'from', options ) ) );
			phase.to.onChange( () => constructionPhases?.assign( [ entry ], phaseRange( phase.view, 'to', options ) ) );
			phase.from.domElement.title = 'The first construction phase it\'s in (the Show panel\'s Phases): B steps through them';
			phase.to.domElement.title = 'The last construction phase it\'s in';
			showLocked( entry );

		}

		const ids = Object.values( options );
		phase.view.from = ids.includes( entry.phases?.from ) ? entry.phases.from : '';
		phase.view.to = ids.includes( entry.phases?.to ) ? entry.phases.to : '';
		for ( const controller of [ phase.from, phase.to ] ) {

			controller.updateDisplay();
			controller.show( any );

		}

	}

	// Locked, every field and button of an entry's but Locked and Copy config is greyed out and can't
	// be used (inert, which also keeps the keyboard out); unlocked, they work again. Inert rather than
	// lil-gui's disable(), which some fields already switch on and off as their params say.
	function showLocked( entry ) {

		const folder = folders.get( entry );
		const lock = lockViews.get( entry );
		if ( ! folder || ! lock ) return;
		lock.view.locked = entry.locked;
		lock.controller.updateDisplay();
		folder.domElement.classList.toggle( 'locked-item', entry.locked );
		for ( const controller of folder.controllersRecursive() ) {

			if ( lock.keep.includes( controller ) ) continue;
			controller.domElement.inert = entry.locked;
			controller.domElement.classList.toggle( 'locked-field', entry.locked );

		}

		// Points tables aren't controllers.
		for ( const table of folder.domElement.querySelectorAll( '.points-table' ) ) {

			table.inert = entry.locked;
			table.classList.toggle( 'locked-field', entry.locked );

		}

	}

	// Open just this entry's settings, and show the panel unless asked not to, scrolled to them
	// when there are many. A panel folded away by its title stays folded.
	function focus( entry, show = true ) {

		for ( const [ e, folder ] of folders ) {

			folder.open( e === entry );
			if ( BUILD_APP ) folder.show( e === entry );

		}

		if ( BUILD_APP && folders.has( entry ) ) dressFolder( folders.get( entry ) );
		if ( ! show ) return;
		gui.show();
		const folder = folders.get( entry );
		if ( ! folder ) return;
		// Scrolled by hand: scrollIntoView could scroll the page itself as well.
		const list = gui.$children.getBoundingClientRect();
		const top = folder.domElement.getBoundingClientRect().top;
		if ( top < list.top || top > list.bottom - 40 ) gui.$children.scrollTop += top - list.top;

	}

	// Nothing selected (sidebar.js): in Build the panel goes away with the selection, and with it the
	// item's folder (there's nothing for it to show). The twin's panel stays as it was.
	function clear() {

		if ( ! BUILD_APP ) return;
		for ( const folder of folders.values() ) folder.close().hide();
		gui.hide();

	}

	// Capture phase, because lil-gui stops key events from bubbling out of its controls.
	window.addEventListener( 'keydown', e => {

		if ( e.code === 'KeyP' && ! e.repeat && ! isTyping( e ) && ! e.ctrlKey && ! e.metaKey && ! e.altKey ) gui.show( gui._hidden );

	}, true );

	// Refresh an entry's readouts and controllers, e.g. while a stockpile is being poured or an area
	// re-snaps to the ground, and its title if it was renamed (a laydown area takes its label as its
	// name). The field being typed in is left alone: until it's finished, what's typed so far is only
	// in that field and the copy, and lil-gui would overwrite a text field even while it has focus.
	function refresh( entry ) {

		const folder = folders.get( entry );
		if ( ! folder ) return;
		if ( folder._title !== entry.state.name ) folder.title( entry.state.name );
		const controllers = folder.controllersRecursive();
		// Only a field with a caret counts: a − or + button keeps focus after a click, inside its
		// controller, and that controller must still follow PageUp, undo and the next nudge.
		const active = document.activeElement;
		const typing = active?.matches?.( 'input:not([type=checkbox]):not([type=button]), textarea, select' );
		const editing = typing ? controllers.find( c => c.domElement.contains( active ) ) : undefined;
		const copy = paramViews.get( entry );
		if ( copy ) {

			const { params, views } = copy;
			const typed = editing?.object === params ? { [ editing.property ]: params[ editing.property ] } : {};
			Object.assign( params, entry.params, typed );
			for ( const [ view, value ] of views ) if ( editing?.object !== view ) view.value = value();

		}

		readoutViews.get( entry )?.();
		fieldViews.get( entry )?.();
		for ( const controller of controllers ) if ( controller !== editing ) controller.updateDisplay();
		sectionViews.get( entry )?.();
		if ( BUILD_APP ) dressFolder( folder );

	}

	// --- several selected together --------------------------------------------------------------

	// The items selected together (sidebar.js) as one folder at the top, "N items": what they are,
	// and what can be done to them all (actions: { label: run }). Things all of the same kind (all
	// flatten areas, all rows of barriers) also get the kind's numbers and choices, which change
	// every one of them; there's nothing for each on its own, whose folders fold away. null takes it
	// away again.
	let group = null; // { folder, entries }
	function showGroup( entries, actions = {}, { open = false } = {} ) {

		group?.folder.destroy();
		group = null;
		if ( ! entries || entries.length < 2 ) return;
		const folder = gui.addFolder( `${ entries.length } items` );
		folder.domElement.classList.add( 'group-folder' );
		gui.$children.prepend( folder.domElement );
		group = { folder, entries };
		folder.add( { what: summarize( entries ) }, 'what' ).name( 'selected' ).disable();
		const kind = getKind( entries[ 0 ].kind );
		if ( kind && entries.every( e => e.kind === entries[ 0 ].kind ) ) {

			// The first one's values to start with; a change sets that one value on every one of them.
			const params = { ...entries[ 0 ].params };
			for ( const field of kind.fields.filter( f => ! f.get && ! f.patch && ! f.group && f.type !== 'text' && f.type !== 'color' && f.type !== 'points' ) ) {

				if ( field.when && ! entries.every( e => field.when( e.params, e ) ) ) continue;
				const controller = field.options ? folder.add( params, field.key, field.options ) : folder.add( params, field.key );
				if ( ! field.options ) {

					if ( typeof field.min === 'number' ) controller.min( field.min );
					if ( typeof field.max === 'number' ) controller.max( field.max );
					if ( field.step !== undefined ) controller.step( field.step );

				}

				controller.name( typeof field.label === 'function' ? field.key : field.label ?? field.key );
				// Not those that are locked.
				controller.onChange( value => {

					for ( const entry of entries ) if ( models.entries.includes( entry ) && ! entry.locked ) models.setParams( entry, { [ field.key ]: value } );

				} );

			}

		}

		// Their drawing layer, all at once (one step to undo), while the project has layers.
		const options = drawingLayers?.options() ?? {};
		if ( Object.keys( options ).length > 1 ) {

			const layers = new Set( entries.map( e => e.layer ?? '' ) );
			const view = { layer: layers.size === 1 ? [ ...layers ][ 0 ] : '' };
			folder.add( view, 'layer', options ).name( 'layer' ).onChange( id => drawingLayers.assign( entries, id || null ) );

		}

		// Their construction phases, all at once (one step to undo), while the project has phases.
		const phaseOptions = constructionPhases?.options() ?? {};
		if ( Object.keys( phaseOptions ).length ) {

			const same = key => {

				const values = new Set( entries.map( e => e.phases?.[ key ] ?? '' ) );
				return values.size === 1 ? [ ...values ][ 0 ] : '';

			};
			const view = { from: same( 'from' ), to: same( 'to' ) };
			folder.add( view, 'from', { first: '', ...phaseOptions } ).name( 'phases from' ).onChange( () => constructionPhases.assign( entries, phaseRange( view, 'from', phaseOptions ) ) );
			folder.add( view, 'to', { last: '', ...phaseOptions } ).name( 'phases to' ).onChange( () => constructionPhases.assign( entries, phaseRange( view, 'to', phaseOptions ) ) );

		}

		for ( const [ label, run ] of Object.entries( actions ) ) folder.add( { run }, 'run' ).name( label );
		for ( const f of folders.values() ) {

			f.close();
			if ( BUILD_APP ) f.hide();

		}

		if ( BUILD_APP ) dressFolder( folder );
		if ( open ) gui.show();

	}

	// "3 Jersey barrier, 2 Flatten area": what's selected, by name, most first.
	function summarize( entries ) {

		const counts = new Map();
		for ( const entry of entries ) counts.set( entry.state.name, ( counts.get( entry.state.name ) ?? 0 ) + 1 );
		return [ ...counts ].sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).map( ( [ name, n ] ) => `${ n } ${ name }` ).join( ', ' );

	}

	// Whether the panel is showing this entry's settings (its folder open), as when it's selected.
	function shows( entry ) {

		const folder = folders.get( entry );
		return !! folder && ! gui._hidden && ! gui._closed && ! folder._closed;

	}

	return {
		gui, focus, clear, refresh, shows, showGroup,
		// The "N items" folder's title, or null (for tests).
		get group() {

			return group ? group.folder._title : null;

		},
		// What Remove does: the toolbar's delete, with its Undo toast, once there is a toolbar.
		set onRemove( fn ) {

			removeEntry = fn;

		},
		// How undoable fields and actions change the params: ( entry, patch, label ) (raise.js).
		set onChangeParams( fn ) {

			changeParams = fn;

		},
		// The drawing layers to choose from and put things on (layers.js): { options(), assign(
		// entries, id ) }; refreshLayers() after they change.
		set drawingLayers( spec ) {

			drawingLayers = spec;
			for ( const entry of layerViews.keys() ) showLayer( entry );

		},
		refreshLayers() {

			for ( const entry of layerViews.keys() ) showLayer( entry );

		},
		// The construction phases to choose from and put things in (layers.js): { options(), assign(
		// entries, range ) }; refreshPhases() after they change.
		set constructionPhases( spec ) {

			constructionPhases = spec;
			for ( const entry of phaseViews.keys() ) showPhases( entry );

		},
		refreshPhases() {

			for ( const entry of phaseViews.keys() ) showPhases( entry );

		},
		// How the Locked tick box locks or unlocks: ( entry, on ) (sidebar.js).
		set onLock( fn ) {

			lockEntry = fn;

		},
		// How the points table changes an item: ( entry, { east, north, params }, label ) (sidebar.js).
		set onChangePlacement( fn ) {

			changePlacement = fn;

		},
	};

}

// --- an outline's points -----------------------------------------------------------------------

// A table of an outline's points (a pit's or a flatten area's drawn by its points), in a sub-folder
// of `parent` titled `title`: a row for each point, its number, east and north (metres from the
// site point, as markups and view_site give them), the length of the edge from it to the next,
// the angle inside the outline at it, and buttons to add a point halfway along that edge and take
// it out. Each value can be typed over; Enter (or leaving it) sets it through `edit( result,
// label, cell )` with what polygon-edit.js made of it, as one step. With a `choice` ({ label,
// options, when( params ), value( params, i ), set( i, value ) }: a pit's way of cutting each edge)
// and while it applies, each point's row has one under it, for the edge from it. Rebuilt when the
// number of points changes, or the choice comes or goes; its values follow the item's (not the
// cell being typed in). Returns what the panel shows, hides and refreshes it by: { folder,
// show( on ), follow() }.
function pointsTable( entry, parent, title, edit, choice = null ) {

	const folder = parent.addFolder( title );
	folder.domElement.classList.add( 'points-folder' );
	const table = document.createElement( 'table' );
	table.className = 'points-table';
	// Why the last value typed in wasn't taken, under the table, until something else is typed.
	const note = document.createElement( 'div' );
	note.className = 'points-note';
	note.hidden = true;
	folder.$children.append( table, note );
	const kind = getKind( entry.kind );
	const pointsOf = () => kind.resize.points( entry.params ) ?? [];
	// What each cell shows, and what typing in it does.
	const columns = [
		{ key: 'east', head: 'E', title: 'East (m from the site point)', value: ( list, i ) => ownToSite( entry.state, list[ i ] )[ 0 ].toFixed( 2 ), set: ( list, i, v ) => movePoint( list, i, siteToOwn( entry.state, [ v, ownToSite( entry.state, list[ i ] )[ 1 ] ] ) ), label: i => `point ${ i + 1 } east` },
		{ key: 'north', head: 'N', title: 'North (m from the site point)', value: ( list, i ) => ownToSite( entry.state, list[ i ] )[ 1 ].toFixed( 2 ), set: ( list, i, v ) => movePoint( list, i, siteToOwn( entry.state, [ ownToSite( entry.state, list[ i ] )[ 0 ], v ] ) ), label: i => `point ${ i + 1 } north` },
		{ key: 'length', head: 'edge', title: 'The edge from this point to the next (m): its end point moves along it', value: ( list, i ) => edgeLength( list, i ).toFixed( 2 ), set: ( list, i, v ) => setEdgeLength( list, i, v ), label: i => `edge ${ i + 1 } length` },
		{ key: 'angle', head: '°', title: 'The angle inside the outline at this point: the next point turns about it', value: ( list, i ) => interiorAngle( list, i ).toFixed( 1 ), set: ( list, i, v ) => setInteriorAngle( list, i, v ), label: i => `point ${ i + 1 } angle` },
	];
	let count = - 1;
	let cells = [];
	let choosing = false;
	const chosen = () => !! choice?.when( entry.params );

	const build = list => {

		count = list.length;
		choosing = chosen();
		table.replaceChildren();
		// The columns' widths (of the panel's): coordinates are the widest.
		const widths = [ 5, 23, 23, 19, 16, 7, 7 ];
		table.append( Object.assign( document.createElement( 'colgroup' ), { innerHTML: widths.map( w => `<col style="width: ${ w }%">` ).join( '' ) } ) );
		const head = table.createTHead().insertRow();
		for ( const text of [ '#', ...columns.map( c => c.head ), '', '' ] ) {

			const th = document.createElement( 'th' );
			th.textContent = text;
			head.append( th );

		}

		const body = table.createTBody();
		cells = list.map( ( _, i ) => {

			const row = body.insertRow();
			row.insertCell().textContent = String( i + 1 );
			const inputs = columns.map( column => {

				const input = document.createElement( 'input' );
				input.inputMode = 'decimal';
				input.dataset.key = column.key;
				input.title = column.title;
				input.setAttribute( 'aria-label', `${ column.label( i ) }` );
				const set = () => {

					note.hidden = true;
					const value = parseFloat( input.value.trim().replace( ',', '.' ) );
					const now = pointsOf();
					if ( input.value === column.value( now, i ) ) return;
					// Taken, it's let go, so it follows the item again (an undo, a handle).
					if ( ! edit( Number.isFinite( value ) ? column.set( now, i, value ) : { error: ERRORS.number }, column.label( i ), input ) ) return refused( input );
					input.blur();
					follow( true );

				};
				input.addEventListener( 'change', set );
				input.addEventListener( 'keydown', e => {

					if ( e.key === 'Escape' ) {

						input.value = column.value( pointsOf(), i );
						input.blur();

					}

				} );
				input.addEventListener( 'input', () => {

					input.classList.remove( 'refused' );
					input.title = column.title;
					note.hidden = true;

				} );
				input.addEventListener( 'blur', () => {

					// A refused value is put back as it is.
					if ( input.classList.contains( 'refused' ) ) {

						input.classList.remove( 'refused' );
						input.title = column.title;
						input.value = column.value( pointsOf(), i );
						note.hidden = true;

					}

				} );
				row.insertCell().append( input );
				return input;

			} );
			const button = ( text, name, title, run ) => {

				const b = document.createElement( 'button' );
				b.type = 'button';
				b.className = `points-${ name }`;
				b.textContent = text;
				b.title = title;
				b.addEventListener( 'click', run );
				row.insertCell().append( b );
				return b;

			};
			// (Which point went in or out goes with the points, for what's kept edge by edge.)
			button( '+', 'insert', `Add a point halfway along edge ${ i + 1 }`, () => edit( { ...insertPoint( pointsOf(), i ), inserted: i }, 'insert point', inputs[ 2 ] ) ? follow( true ) : refused( inputs[ 2 ] ) );
			const remove = button( '×', 'remove', `Take point ${ i + 1 } out`, () => edit( { ...removePoint( pointsOf(), i ), removed: i }, `delete point ${ i + 1 }`, inputs[ 0 ] ) ? follow( true ) : refused( inputs[ 0 ] ) );
			// The edge from this point: how it's cut, on a row of its own.
			let select = null;
			if ( choosing ) {

				const under = body.insertRow();
				under.className = 'points-edge';
				under.insertCell().textContent = `E${ i + 1 }`;
				const cell = under.insertCell();
				cell.colSpan = columns.length + 2;
				select = document.createElement( 'select' );
				select.dataset.key = 'edge';
				select.setAttribute( 'aria-label', `${ choice.label } E${ i + 1 }` );
				select.title = `${ choice.label }: edge E${ i + 1 }, from point ${ i + 1 } to point ${ i + 2 > list.length ? 1 : i + 2 }`;
				for ( const [ text, value ] of Object.entries( choice.options ) ) select.append( new Option( text, value ) );
				select.addEventListener( 'change', () => {

					choice.set( i, select.value );
					follow( true );

				} );
				cell.append( select );

			}

			return { inputs, remove, select };

		} );

	};

	// The reason a cell was marked with, said under the table.
	const refused = input => {

		note.textContent = input.title;
		note.hidden = false;

	};

	// The values as the item has them now; rebuilt for another number of points.
	const follow = ( force = false ) => {

		const list = pointsOf();
		if ( list.length !== count || chosen() !== choosing ) build( list );
		cells.forEach( ( { inputs, remove, select }, i ) => {

			if ( select && select.value !== choice.value( entry.params, i ) ) select.value = choice.value( entry.params, i );

			inputs.forEach( ( input, k ) => {

				if ( ! force && document.activeElement === input ) return;
				if ( input.classList.contains( 'refused' ) ) return;
				const value = columns[ k ].value( list, i );
				if ( input.value !== value ) input.value = value;
				// A long value ('-1239.50') in smaller figures, so it shows whole.
				input.classList.toggle( 'long', value.length > 7 );

			} );
			const few = list.length <= MIN_POINTS;
			remove.disabled = few;
			remove.title = few ? ERRORS.few : `Take point ${ i + 1 } out`;

		} );

	};

	return {
		folder,
		show( on ) {

			folder.show( on );
			if ( on ) follow();

		},
		follow: () => {

			if ( ! folder._hidden ) follow();

		},
	};

}

// --- section headings ---------------------------------------------------------------------------

// The rows of an item's settings come in sections, each under a heading that folds it away: a
// pit's Size, Sides & shoring, Site, Dig & sections, Quantities, Shoring and Notes, then where it
// is (Position) and what can be done with it (Item). A row is put in one with inSection, then
// sectionHeadings adds a heading where the section changes. Folding is remembered in this browser
// for every item alike, by section; a kind's Position starts folded (its handles move it).
const FOLDED_KEY = 'neptune-twin.placement-folded';
const folded = loadFolded();
const foldListeners = new Set();

function loadFolded() {

	try {

		return JSON.parse( localStorage.getItem( FOLDED_KEY ) ) ?? {};

	} catch {

		return {};

	}

}

// Not in Build, whose panel shows where an item is with the rest (Tom's design, Dec 2026).
const isFolded = key => folded[ key ] ?? ( key === 'kind:Position' && ! BUILD_APP );

// controller or sub-folder -> section name, then the same controller or folder.
function inSection( view, name ) {

	view.domElement.dataset.section = name;
	return view;

}

// Adds the headings among a folder's rows and returns what shows them as their rows say: a heading
// with every row of its section hidden hides too. scope ('kind' or 'model') keeps a pit's folding
// apart from a model's.
function sectionHeadings( folder, scope ) {

	// Rows of a section that come apart (a pour's dowel and grout fields, added after its others, or
	// its readouts and buttons after its fields) are put together first, after the section's earlier
	// rows, so each section has one heading: in the order they first come, rows kept in order.
	const lastOf = new Map(); // section -> its last row so far
	for ( const element of [ ...folder.$children.children ] ) {

		const name = element.dataset.section;
		if ( ! name ) {

			lastOf.clear();
			continue;

		}

		const last = lastOf.get( name );
		if ( last && element.previousElementSibling !== last ) last.after( element );
		lastOf.set( name, element );

	}

	const sections = [];
	let current = null;
	for ( const element of [ ...folder.$children.children ] ) {

		const name = element.dataset.section;
		if ( ! name ) {

			current = null;
			continue;

		}

		if ( current?.name !== name ) {

			const heading = document.createElement( 'button' );
			heading.type = 'button';
			heading.className = 'panel-section';
			heading.dataset.name = name;
			heading.innerHTML = '<span class="chevron" aria-hidden="true"></span><span class="label"></span>';
			heading.querySelector( '.label' ).textContent = name;
			current = { name, key: `${ scope }:${ name }`, heading, rows: [] };
			heading.addEventListener( 'click', () => {

				folded[ current.key ] = ! isFolded( current.key );
				try {

					localStorage.setItem( FOLDED_KEY, JSON.stringify( folded ) );

				} catch {

					// Not saved: it still folds for now.

				}

				for ( const listener of foldListeners ) listener();

			} );
			element.before( heading );
			sections.push( current );

		}

		current.rows.push( element );

	}

	const show = () => {

		if ( ! folder.domElement.isConnected ) return foldListeners.delete( show );
		for ( const { key, heading, rows } of sections ) {

			const shut = isFolded( key );
			heading.hidden = rows.every( row => row.style.display === 'none' );
			heading.setAttribute( 'aria-expanded', String( ! shut ) );
			heading.title = shut ? 'Show these' : 'Fold these away';
			for ( const row of rows ) row.classList.toggle( 'section-folded', shut );

		}

	};

	foldListeners.add( show );
	show();
	return show;

}

// A − and a + button after a number's input, taking `field.nudge` off it or adding it, then `done()`.
function addNudges( controller, field, object, property, done ) {

	const make = ( text, sign, title ) => {

		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'nudge';
		button.textContent = text;
		button.title = title;
		button.addEventListener( 'click', () => {

			const value = Math.round( ( Number( object[ property ] ) + sign * field.nudge ) * 100 ) / 100;
			const min = typeof field.min === 'number' ? field.min : - Infinity;
			const max = typeof field.max === 'number' ? field.max : Infinity;
			object[ property ] = Math.min( max, Math.max( min, value ) );
			controller.updateDisplay();
			done();

		} );
		return button;

	};
	controller.domElement.classList.add( 'nudged' );
	controller.$widget.append( make( '−', - 1, `Lower it ${ field.nudge } m` ), make( '+', 1, `Raise it ${ field.nudge } m` ) );

}

// Run fn whenever a controller shows its value afresh, as it does on every change to the entry.
function onDisplay( controller, fn ) {

	const display = controller.updateDisplay.bind( controller );
	controller.updateDisplay = () => {

		display();
		fn();
		return controller;

	};
	controller.updateDisplay();

}

// A kind's fields that don't apply for now (enabled( params ) false: a shored pit's side slope)
// are greyed out. Its readouts with nothing to say (no shoring, say) are left out, and notes
// (readouts marked `note`, e.g. a warning) are written out in full across the panel, where a field
// would cut them short. params: the copy the fields edit; fields: [ field, controller ] pairs.
function fitKind( folder, kind, entry, { params, fields } ) {

	for ( const [ field, controller ] of fields ) {

		if ( field.enabled ) onDisplay( controller, () => controller.enable( field.enabled( entry.params, entry ) ) );

	}

	const specs = kind.readouts ?? [];
	const controllers = folder.controllersRecursive();
	const readouts = controllers.find( c => c.object !== params && c.property === specs[ 0 ]?.label )?.object;
	for ( const controller of controllers.filter( c => c.object === readouts ) ) {

		let text = null;
		if ( specs.find( r => r.label === controller.property )?.note ) {

			text = document.createElement( 'div' );
			text.className = 'readout-note';
			controller.domElement.classList.add( 'note' );
			controller.$widget.replaceChildren( text );

		}

		onDisplay( controller, () => {

			const value = controller.getValue();
			if ( text ) text.textContent = value;
			controller.show( value !== '' );

		} );

	}

}

// A text field's hint while it's empty, likewise.
function placeholderOf( field, entry ) {

	return typeof field.placeholder === 'function' ? field.placeholder( entry.params, entry ) : String( field.placeholder );

}

// A field's label: a function of the params and the entry when it follows them (a pit's sides,
// named by which way each faces).
function labelOf( field, entry ) {

	return typeof field.label === 'function' ? field.label( entry.params, entry ) : field.label ?? field.key;

}

// alsoSaved: the item is also in this browser's saved layout, so pasting it would make two.
function copyText( text, alsoSaved ) {

	console.log( text );
	navigator.clipboard?.writeText( text ).then(
		() => toast( alsoSaved
			? 'Config copied. After pasting it into MODELS in src/config.js, remove this copy (it is also saved in this browser).'
			: 'Config copied — paste it into MODELS in src/config.js' ),
		() => window.prompt( 'Copy this into MODELS in src/config.js:', text ),
	) ?? window.prompt( 'Copy this into MODELS in src/config.js:', text );

}

export function toast( message ) {

	const el = document.createElement( 'div' );
	el.className = 'toast';
	el.textContent = message;
	document.body.appendChild( el );
	setTimeout( () => el.remove(), 3000 );

}
