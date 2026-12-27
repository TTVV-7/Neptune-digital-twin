import './style.css';
import './build-theme.css';
import { setUpBugReport, startErrorLog } from './bug-report.js';
import { PerspectiveCamera, Scene, Timer, Vector3, WebGLRenderer } from 'three';
import { MODELS, PLAYER, SITE, START } from './config.js';
import { enuToLocal, localToEnu, localToLatLon, yawToHeading } from './geo.js';
import { addLights, createGoogleTiles, createPlaceholderGround } from './world.js';
import { ModelManager } from './models.js';
import { createPlacementPanel, toast } from './placement.js';
import { setUpPrintView } from './print-view.js';
import { useSavedPlacements } from './placements.js';
import { setUpUnderground } from './underground.js';
import { setUpSeeBelow } from './see-below.js';
import { setUpJoins } from './join-solids.js';
import { setUpTools } from './tools.js';
import { setUpVerifyTags } from './verify-tags.js';
import { loadSharedItems } from './shared-items.js';
import { setUpViews } from './views.js';
import { setUpBuildStages } from './build-stages.js';
import { setUpPlayer } from './player.js';
import { setUpRepairAreas } from './repair-areas.js';
import { setUpModelEdits } from './model-edits.js';
import { setUpRepairTimeline } from './repair-timeline.js';
import { loadLibrary } from './library.js';
import { setUpLayout } from './layout.js';
import { createSidebar } from './sidebar.js';
import { setUpFlattening } from './flatten.js';
import { createDriveHud, Driver } from './drive.js';
import { isTyping, WalkController } from './walk.js';
import { setUpEarthworks } from './earthworks.js';
import { setUpExcavator } from './excavator.js';
import { setUpLaydown } from './laydown.js';
import { setUpTowerCranes } from './tower-crane.js';
import { setUpRows } from './rows.js';
import { setUpMarkups } from './markups.js';
import { setUpCadUnderlays } from './cad-underlays.js';
import { setUpImageUnderlays } from './image-underlays.js';
import { setUpTrace } from './trace-tool.js';
import { accountMapsKey, loadConfig, setUpCloud } from './cloud.js';
import { BUILD_APP, noMapReason, openBlankProject, setUpLegalLinks, setUpSitePicker } from './product.js';
import { setUpLogo } from './logo.js';
import { getKind } from './kinds.js';
import { setUpDriving } from './drive-prompt.js';
import { createLegend } from './legend.js';
import { createLayers } from './layers.js';
import { setUpZoom } from './zoom.js';
import { setUpPlanView } from './plan-view.js';
import { setUpViewCube } from './view-cube.js';
import { setUpSnapView } from './snap-view.js';
import { setUpMeasureTool } from './measure-tool.js';
import { setUpTransformTool } from './transform-tool.js';
import { setUpKeeping } from './keep.js';
import { setUpUnitsToggle } from './units-toggle.js';
import { setUpPlanExport } from './plan-export.js';
import { setUpSurvey } from './survey-setting.js';
import { setUpSolids } from './solids.js';
import { setUpSketchTool } from './sketch-tool.js';
import { setUpAutoDimension } from './auto-dimension.js';
import { setUpSectionLines } from './section-lines.js';
import { setUpIfcExport } from './ifc-export-button.js';
import { blankFog, createBlankGround, setUpNorthArrow } from './blank-ground.js';
import { setUpOriginHeight } from './origin-height.js';
import { CITY_COVERS, MAP, OWN_MAP, asMapped, inUse, mapTitle, setUpMapChoice, takePose, use } from './map-choice.js';
import { OwnMap } from './vancouver/own-map.js';
import { setUpUtilities } from './vancouver/utilities.js';
import { setUpGroundLayers } from './ground-layers/ground-layers.js';
import { geoidHeight, loadGeoid, mapElevation } from './geoid.js';

// Console errors and recent clicks and keys, kept from the start for Report bug (bug-report.js).
startErrorLog();

// Features that plug into the app (see `features` in start()); each is a function taking the context.
const FEATURES = [ setUpEarthworks, setUpExcavator, setUpLaydown, setUpTowerCranes, setUpRows, setUpMarkups, setUpCadUnderlays, setUpImageUnderlays, setUpCloud ];

const STORAGE_KEY = 'neptune-twin.google-api-key';
const ENV_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const $ = id => document.getElementById( id );

// city-map/city-map.js's, once boot() has it.
let CityMap = null;

boot();

async function boot() {

	// World Drive Build: the key is the account's plan's to give (worker/drive/build.js), never asked for.
	if ( BUILD_APP ) {

		// Build's own look (build-theme.css).
		document.body.classList.add( 'build-app' );
		if ( await openBlankProject() ) return;
		const config = await loadConfig();
		// A blank site (blank-site.js) has no map at all: no key was asked for, and nothing to say about it.
		if ( SITE.blank ) return start( null, 'World Drive Build', null );
		// Our own city model (city-map/, map-choice.js), when it's the map or Google's can't be had. City
		// Drive's code comes only for it.
		if ( MAP === 'city' || ( CITY_COVERS && MAP === 'google' && ! config?.mapsKey ) ) ( { CityMap } = await import( './city-map/city-map.js' ) );
		// No key was asked for ours.
		if ( MAP !== 'google' ) return start( null, 'World Drive Build', null );
		start( config?.mapsKey ?? null, 'World Drive Build', noMapReason( config ? config.mapsReason : 'unreachable', config?.plan, config?.premium?.billing?.hidden === true ) );
		return;

	}

	const url = new URL( window.location.href );
	const urlKey = url.searchParams.get( 'key' );
	const askForKey = url.searchParams.has( 'prompt' );

	// Don't leave keys or one-off flags sitting in the address bar or history.
	if ( urlKey !== null || askForKey ) {

		url.searchParams.delete( 'key' );
		url.searchParams.delete( 'prompt' );
		window.history.replaceState( null, '', url.href );

	}

	// Use a key from the link for this visit even if the browser won't let us save it.
	if ( urlKey ) saveKey( urlKey );

	// On the Cloudflare Worker (cloud.js), signed-in users (or, with MAPS_KEY_FOR=everyone, every
	// visitor) get the key from the site, so it needn't be built into it. Elsewhere this finds no Worker and quickly returns nothing.
	const accountKey = askForKey || urlKey ? null : await accountMapsKey();
	const key = askForKey ? null
		: urlKey ? { value: urlKey, source: 'the link' }
		: accountKey ? { value: accountKey, source: 'this site' }
		: resolveKey();
	if ( key ) start( key.value, key.source );
	else showKeyPrompt();

}

function showKeyPrompt() {

	const prompt = $( 'key-prompt' );
	const form = prompt.querySelector( 'form' );
	$( 'env-key-note' ).hidden = ! ENV_KEY;
	prompt.hidden = false;
	form.elements.key.focus();

	form.addEventListener( 'submit', e => {

		e.preventDefault();
		const key = form.elements.key.value.trim();
		saveKey( key );
		prompt.hidden = true;
		start( key, 'this browser' );

	} );
	$( 'skip' ).addEventListener( 'click', () => {

		prompt.hidden = true;
		start( null );

	} );

}

// A key typed into the prompt (or passed as ?key=) is saved together with a tag of the
// environment key it replaced. It wins until the environment key changes, so a bad env
// key can be overridden, and fixing the env key later isn't blocked by an old saved one.
function resolveKey() {

	const saved = storage( () => JSON.parse( localStorage.getItem( STORAGE_KEY ) ) );
	if ( saved?.key && saved.env === envTag() ) return { value: saved.key, source: 'this browser' };
	if ( ENV_KEY ) return { value: ENV_KEY, source: 'the environment' };
	return null;

}

function saveKey( key ) {

	storage( () => localStorage.setItem( STORAGE_KEY, JSON.stringify( { key, env: envTag() } ) ) );

}

function envTag() {

	return `${ ENV_KEY.length }:${ ENV_KEY.slice( - 4 ) }`;

}

// Why there's no Google map, less its offer of the flat ground there's no need of on ours.
const withoutFlatGround = saying => saying.replace( / You can still lay out on flat ground.*$| Until then, lay out on flat ground\.$/, '' );

// How far the city is made, over the view till it's there.
function setUpCityLoading( city ) {

	const note = document.createElement( 'div' );
	note.id = 'city-loading';
	note.setAttribute( 'role', 'status' );
	const saying = document.createElement( 'span' );
	const bar = document.createElement( 'progress' );
	bar.max = 1;
	note.append( saying, bar );
	document.body.append( note );
	const show = ( { share, saying: text } ) => {

		saying.textContent = `Building the city: ${ ( text || 'nearly there' ).toLowerCase() }`;
		bar.value = share;

	};
	show( city.stage );
	city.addEventListener( 'progress', show );
	city.ready.finally( () => note.remove() );

}

function start( apiKey, keySource, noKeySaying = 'Running without Google tiles: flat placeholder ground only. Press H to add an API key.' ) {

	const renderer = new WebGLRenderer( { antialias: true, logarithmicDepthBuffer: true } );
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	renderer.setSize( window.innerWidth, window.innerHeight );
	$( 'app' ).appendChild( renderer.domElement );

	const scene = new Scene();
	const camera = new PerspectiveCamera( 70, window.innerWidth / window.innerHeight, 0.1, 60000 );
	const lights = addLights( scene );

	// The ground is either Google's photorealistic tiles or a flat stand-in, or for World Drive
	// Build's blank site its own plain ground with a metre grid (blank-ground.js), or in Vancouver and
	// Surrey our own model of the city (vancouver/own-map.js), which does as Google's tiles do.
	let tiles = null;
	let ground;
	if ( apiKey ) {

		let tileErrors = 0;
		tiles = createGoogleTiles( {
			apiKey,
			camera,
			renderer,
			onError: ( { tile, error } ) => {

				// Single tiles can fail on a network blip. Speak up when the root fails or Google refuses
				// the key (e.g. revoked mid-session), and briefly when tiles keep failing with none showing.
				const refused = /error code 40[013]\b/.test( error?.message ?? '' );
				if ( tile && ! refused ) {

					tileErrors ++;
					if ( tileErrors >= 2 && tiles.visibleTiles.size === 0 ) {

						showBanner( `Google 3D tiles are failing to load (${ error?.message ?? 'unknown error' }). This is often temporary; if it keeps happening, check your connection.` );
						// Take it back if tiles turn up after all.
						tiles.addEventListener( 'tile-visibility-change', function onVisible( { visible } ) {

							if ( ! visible ) return;
							tiles.removeEventListener( 'tile-visibility-change', onVisible );
							hideBanner();

						} );

					}

					return;

				}

				showBanner(
					`Google 3D tiles failed to load (${ error?.message ?? 'unknown error' }) using the key from ${ keySource }. ` +
					'Check that the key is right, the Map Tiles API is enabled, billing is on, and the key allows this site. ' +
					'Press H to change the key.',
				);

			},
		} );
		ground = tiles.group;

	} else if ( SITE.blank ) {

		ground = createBlankGround( SITE.blank );
		blankFog( scene );
		document.body.classList.add( 'blank-site' );

	} else if ( CityMap ) {

		if ( MAP === 'google' ) showBanner( `${ withoutFlatGround( noKeySaying ) } Meanwhile, this is our own model of the city.`, 15000 );
		use( 'city' );
		document.body.classList.add( 'own-map', 'city-map' );
		tiles = new CityMap( { site: SITE, camera, renderer, scene, lights, onError: ( { error } ) => showBanner( `The city around this site didn't load (${ error?.message ?? 'unknown error' }). Check your connection and reload. Meanwhile you can lay out on flat ground.` ) } );
		ground = tiles.group;
		setUpCityLoading( tiles );
		// (Something to lay out on all the same, if the open map can't be reached.)
		tiles.ready.then( () => tiles.failed && ! tiles.root && ground.add( createPlaceholderGround( { sea: false } ) ) );

	} else if ( OWN_MAP ) {

		use( 'own' );
		document.body.classList.add( 'own-map' );
		tiles = new OwnMap( { site: SITE, camera, renderer, scene, onError: ( { tile, error } ) => {

			console.warn( `Our ${ OWN_MAP.name } map:`, tile?.key ?? 'index', error );
			if ( tile && tiles.visibleTiles.size ) return;
			showBanner( `Our map of ${ OWN_MAP.name } isn't loading (${ error?.message ?? 'unknown error' }). Check your connection and reload.` );

		} } );
		ground = tiles.group;

	} else {

		ground = createPlaceholderGround();
		showBanner( noKeySaying, BUILD_APP ? 15000 : 8000 );

	}

	scene.add( ground );

	// What counts as ground for walking, driving and snapping: the tiles (or stand-in) plus
	// anything features add with addGround(), such as dug and piled earth.
	const grounds = [ ground ];
	const getGround = () => grounds;

	const models = new ModelManager( { getGround, renderer } );
	scene.add( models.group );

	const controls = new WalkController( camera, renderer.domElement, {
		getColliders: () => [ ...grounds, models.group ],
		getGround,
		isInsideModel: point => models.contains( point ),
	} );
	controls.setPose( enuToLocal( START.east, START.north, START.up ), START.heading, START.pitch );
	controls.setMode( START.mode );
	// The other map just turned on: looking from where you were on the last.
	const pose = CITY_COVERS ? takePose() : null;
	if ( pose ) controls.setPose( new Vector3( ...pose.position ), pose.heading, pose.pitch );
	// Before race mode and the sidebar, so that Esc closing the help reaches it first.
	const { toggleHelp } = setUpOverlays( controls );

	const feetPosition = () => camera.position.clone().setY( camera.position.y - PLAYER.eyeHeight );
	const panel = createPlacementPanel( models, { getPlayerPosition: feetPosition } );
	const flattening = setUpFlattening( { tiles, models, camera } );
	models.originalHeight = ( x, z, detail ) => flattening.originalHeight( x, z, ground, detail );
	const driver = new Driver( { camera, models, controls, getColliders: () => [ ...grounds, models.group ], hud: createDriveHud() } );

	// Entries from MODELS in config.js load every time. Most load straight away, but kinds that a
	// feature registers (laydown areas, excavations, stockpiles) wait until the features are set up.
	const loadFromConfig = config => models.load( { ...config, inConfig: true } )
		.catch( err => showBanner( `Could not load ${ config.name ?? config.url ?? config.kind }: ${ err.message }` ) );
	// Moved to where they were last saved on the live site, if they were (placements.js).
	useSavedPlacements( models );
	const afterFeatures = MODELS.filter( config => config.kind && ! getKind( config.kind ) );
	for ( const config of MODELS ) if ( ! afterFeatures.includes( config ) ) loadFromConfig( config );

	// The library sidebar (L) and the layout of library items saved in this browser.
	const libraryLoaded = loadLibrary();
	const layout = setUpLayout( models, { getLibrary: () => libraryLoaded, onError: message => showBanner( message, 10000 ) } );
	// In plan view (plan-view.js) the player is the middle of the view, facing up the screen: north;
	// in an elevation (or looking up from below), the middle of the view, facing north.
	const getPlayer = () => {

		if ( controls.plan?.ortho && ! controls.plan.on ) {

			const { east, north, up } = controls.plan.view;
			return { east, north, up, heading: 0 };

		}

		return { ...localToEnu( feetPosition() ), heading: controls.plan ? 0 : yawToHeading( controls.yaw ) };

	};
	const updates = [];
	const mapEdits = [ () => models.altersMap() ];
	let sidebar = null;
	// The project's datum (the site point's EL), once the earthworks have set it up.
	let getDatumEl = () => null;
	let driving = null;
	let layers = null;
	let underground = null;
	let seeBelow = null;
	let joins = null;
	let tools = null;
	let views = null;
	let repairAreas = null;
	let modelEdits = null;
	let repairTimeline = null;
	let buildStages = null;
	libraryLoaded.then( async library => {

		sidebar = createSidebar( {
			library,
			models,
			layout,
			scene,
			camera,
			canvas: renderer.domElement,
			controls,
			panel,
			isDriving: () => driver.active,
			getGround,
			getPlayer,
			onError: message => showBanner( message, 8000 ),
		} );
		showLibraryCredits( library );
		driving = setUpDriving( { driver, models, library, camera, getSidebar: () => sidebar, getPlayer, onError: message => showBanner( message, 8000 ) } );
		// The Show panel: layers, items hidden by hand and Before / After. Before the saved layout is
		// restored, so what's hidden in it stays hidden as it loads.
		layers = createLayers( { models, layout, library, flattening, isDriving: () => driver.active, legend, setLocked: ( entries, on ) => sidebar.setLocked( entries, on ), getSidebar: () => sidebar } );
		// The P panel's layer dropdown: the project's drawing layers, and putting things on one.
		// (Your own layers: not a CAD drawing's, which are its own.)
		panel.drawingLayers = { options: () => ( { 'no layer': '', ...Object.fromEntries( layers.drawing.layers.filter( layer => ! layer.group ).map( layer => [ layer.name, layer.id ] ) ) } ), assign: ( entries, id ) => layers.assignLayer( entries, id ) };
		layers.onLayersChange( () => panel.refreshLayers() );
		// The P panel's phases dropdowns: the project's construction phases, and putting things in them.
		panel.constructionPhases = { options: () => Object.fromEntries( layers.phases.phases.map( phase => [ phase.name, phase.id ] ) ), assign: ( entries, range ) => layers.assignPhases( entries, range ) };
		layers.onPhasesChange( () => panel.refreshPhases() );
		// Build Pro's company logo on the equipment (logo.js), from the editor's own API (api/ beside it).
		if ( BUILD_APP ) setUpLogo( { models, layers, apiBase: 'api/' } );

		// Object snaps (F3) for the drawing tools, and grid snap in plan view (F9).
		const snaps = setUpSnapView( { camera, canvas: renderer.domElement, models, getGround, getPlanView: () => planView, getSidebar: () => sidebar, toast, getDatum: () => getDatumEl() } );
		updates.push( () => snaps.update() );
		// A markup's dot dragged snaps too (not to the markup itself).
		sidebar.handles.setSnapPoint( ( e, entry ) => snaps.snap( e, { skip: entry } ) );
		// An item dragged across the ground snaps to what's around it, and its handles line its turn
		// up and show how far it is from what's beside it (precision.js).
		sidebar.setMoveSnap( snaps );
		// Distances kept from what's beside it (keep.js), locked on the clearances.
		const keeping = setUpKeeping( models, { split: entries => snaps.startMove( entries ) } );
		sidebar.handles.setPrecision( { split: entries => snaps.startMove( entries ), on: () => snaps.on, keep: keeping } );
		if ( window.twin ) window.twin.keeping = keeping;
		if ( window.twin ) window.twin.snaps = snaps;
		// The edit tools (the selection toolbar's Precise): move, copy, rotate and mirror by picked
		// points, arrays and offset (transform-tool.js).
		const transform = setUpTransformTool( { camera, canvas: renderer.domElement, models, sidebar, snaps, toast } );
		if ( window.twin ) window.twin.transform = transform;
		// Solids (Manifold): the library's Solid and Sweep, booleans in the Precise menu (solids.js).
		const solids = setUpSolids( { scene, camera, canvas: renderer.domElement, models, sidebar, transform, toast, stepButton: document.querySelector( '#library .export-step' ), getProjectName: () => started[ FEATURES.indexOf( setUpCloud ) ]?.projectName ?? null, getGrid: () => survey.grid } );
		solids.addTools();
		if ( window.twin ) window.twin.solids = solids;
		// Sketch on a face (the Precise menu): an outline on a face, pushed out or in (sketch-tool.js).
		const sketch = setUpSketchTool( { scene, camera, canvas: renderer.domElement, models, sidebar, snaps, solids, transform, getPlanView: () => planView, toast } );
		if ( window.twin ) window.twin.sketch = sketch;
		// Dimension it (the Precise menu): its size and clearances as dimension markups (auto-dimension.js).
		const autoDimension = setUpAutoDimension( { models, sidebar, snaps, transform, toast } );
		if ( window.twin ) window.twin.autoDimension = autoDimension;
		// Metres or feet and inches (units.js), beside the snaps.
		setUpUnitsToggle( { bar: snaps.bar, models } );
		// The survey grid (UTM, MTM or a site grid) beside them, saved with the layout (survey-setting.js).
		const survey = setUpSurvey( { bar: snaps.bar, layout, site: SITE, snaps, canvas: renderer.domElement, getSidebar: () => sidebar, toast } );
		if ( window.twin ) window.twin.survey = survey;

		// Features plug in here. Each gets this context and sets itself up: kinds (kinds.js),
		// sidebar tools (sidebar.addTool), saved state (layout.registerExtra), per-frame work
		// (onUpdate), rows in the Show panel and what Before takes away (layers.addLayer,
		// layers.onBeforeAfter) and its own DOM and CSS. They're set up before the saved layout is
		// restored, so their kinds and extras are known by then.
		let datumSetting = null;
		let originHeight = null;
		const features = {
			scene, camera, renderer, canvas: renderer.domElement, tiles, ground, models, layout, sidebar, panel,
			controls, driver, flattening, layers, library, getGround, getPlayer, feetPosition, snaps,
			getPlanView: () => planView,
			isDriving: () => driver.active,
			// Make an object walkable and drivable, and somewhere models snap to.
			addGround: object => grounds.push( object ),
			// Called every frame with the time step in seconds.
			onUpdate: fn => updates.push( fn ),
			// Say whether the feature changes how Google's mesh is drawn (for the attribution).
			addMapEdit: fn => mapEdits.push( fn ),
			showBanner: ( message, ms = 8000 ) => showBanner( message, ms ),
			toast,
			// The project's datum (the site point's EL, datum.js), or null: set up with the earthworks.
			getDatum: () => datumSetting?.el ?? null,
			// Set it (an underlay laid at its elevations, given the site point's EL): one step to undo.
			setDatum: el => datumSetting?.set( el ),
		};
		const started = await Promise.all( FEATURES.map( async setUp => {

			try {

				return await setUp( features );

			} catch ( err ) {

				console.error( err );
				showBanner( `A feature failed to start: ${ err.message }`, 10000 );
				return null;

			}

		} ) );
		datumSetting = started[ FEATURES.indexOf( setUpEarthworks ) ]?.datum ?? null;
		// World Drive Build on the map: level 0 on the ground at the site point (origin-height.js).
		originHeight = BUILD_APP ? setUpOriginHeight( { site: SITE, tiles: inUse.own ? null : tiles, layout, models, showBanner: ( message, ms ) => showBanner( message, ms ), toast, flushSaves: () => started[ FEATURES.indexOf( setUpCloud ) ]?.flushSave?.() } ) : null;
		getDatumEl = () => datumSetting?.el ?? null;
		// On the map, the datum box offers the site point's EL as the map gives it: level 0's height
		// over the ellipsoid (the ground there, measured) less the geoid's (geoid.js).
		if ( originHeight?.height !== null && originHeight?.height !== undefined && datumSetting ) {

			loadGeoid( path => fetch( path ) ).then( table => {

				if ( table ) datumSetting.setEstimate( mapElevation( originHeight.height, geoidHeight( table, SITE.lat, SITE.lon ) ) );

			} );

		}

		// A new datum: the panels that show levels as EL (an underlay's) shown again.
		datumSetting?.onChange( () => {

			for ( const entry of models.entries ) panel.refresh?.( entry );

		} );
		// Export IFC (the library's footer): the concrete work and equipment as an IFC file for BIM software.
		const ifcExport = setUpIfcExport( { button: document.querySelector( '#library .export-ifc' ), models, library, solids, concrete: started[ FEATURES.indexOf( setUpEarthworks ) ]?.concrete ?? null, layers, getDatum: () => getDatumEl(), getProjectName: () => started[ FEATURES.indexOf( setUpCloud ) ]?.projectName ?? null, site: SITE, toast } );
		if ( window.twin ) window.twin.ifcExport = ifcExport;
		// Export DXF (beside it): the plan as an AutoCAD drawing.
		const planExport = setUpPlanExport( { button: document.querySelector( '#library .export-dxf' ), snaps, getProjectName: () => started[ FEATURES.indexOf( setUpCloud ) ]?.projectName ?? null, site: SITE, toast, getGrid: () => survey.grid } );
		if ( window.twin ) window.twin.planExport = planExport;
		// A scanned PDF dropped on the CAD import goes to the image import (as a picture of its page).
		const cadUnderlays = started[ FEATURES.indexOf( setUpCadUnderlays ) ], imageUnderlays = started[ FEATURES.indexOf( setUpImageUnderlays ) ];
		if ( cadUnderlays && imageUnderlays ) cadUnderlays.openImage = imageUnderlays.openFile;
		// An image underlay's Trace into CAD lines: its lines found and laid over it as a CAD underlay.
		if ( cadUnderlays && imageUnderlays ) setUpTrace( { ...features, cadUnderlays, imageUnderlays } );
		// The Measure tool (M), after the markups it keeps measurements as.
		const markups = started[ FEATURES.indexOf( setUpMarkups ) ];
		// A drawn rectangle, circle or polygon: Extrude into a solid in its P panel (solids.js).
		if ( markups ) solids.addOutlineAction( getKind( 'markup' ) );
		const measure = markups ? setUpMeasureTool( { ...features, markups } ) : null;
		// The tool bar: Select, Move, Push/Pull, Measure (Esc, J, K, M), each showing only its own handles.
		tools = setUpTools( { handles: sidebar.handles, sidebar, measure, isDriving: () => driver.active, isWalking: () => controls.mode === 'walk' && controls.enabled, isLooking: () => controls.locked, onUpdate: features.onUpdate } );
		// Section lines anywhere (A-A) and their drawings, from what the earthworks dig and place.
		const sections = setUpSectionLines( { ...features, earthworks: started[ FEATURES.indexOf( setUpEarthworks ) ] } );
		// Print sheets (Print, Ctrl+P): the plan at a true scale in a title block, with sections, as a PDF.
		setUpPrintView( { ...features, sections } );
		// The Print button in the row with the snaps, units and grid, so they line up rather than overlap.
		const printButton = document.getElementById( 'print-toggle' );
		if ( printButton ) snaps.bar.querySelector( '.pair' )?.after( printButton );
		// Under Google's ground in your own models: the mesh over them cut away (U, or by itself).
		underground = setUpUnderground( features );
		// See below ground (I): the ground see-through, what's under it outlined (map or blank site).
		seeBelow = setUpSeeBelow( features );
		// What's buried under our own cities.
		const utilities = setUpUtilities( { ...features, tiles: tiles?.isCityMap ? tiles.buried : tiles, getSeeBelow: () => seeBelow, terrain: started[ FEATURES.indexOf( setUpEarthworks ) ]?.terrain, isBusy: () => driver.active || !! sidebar.getTool?.() } );
		if ( window.twin ) window.twin.utilities = utilities;
		// What the ground's made of, in BC: soils, drillers' logs, aquifers and flood plains, with the pipes.
		const groundLayers = BUILD_APP ? setUpGroundLayers( { ...features, utilities, getSeeBelow: () => seeBelow, terrain: started[ FEATURES.indexOf( setUpEarthworks ) ]?.terrain, isBusy: () => driver.active || !! sidebar.getTool?.() } ) : null;
		if ( window.twin ) window.twin.groundLayers = groundLayers;
		// Existing structures joined into one solid (Join in the edit bar).
		joins = setUpJoins( features );
		// VERIFY ON SITE tags kept small and apart.
		const verifyTags = setUpVerifyTags( features );
		if ( window.twin ) window.twin.verifyTags = verifyTags;
		// Preset views of models that carry them (the B2D2 model's Overview, C31, C32, Pit, Ground).
		views = setUpViews( { models, controls, onUpdate: features.onUpdate, getUnderground: () => underground, toast } );
		// How C32's take-up is built, stage by stage (a picker in the views bar).
		buildStages = setUpBuildStages( { models, bar: views.bar, getUnderground: () => underground } );
		// Moving the B2D2 model's repair areas, and saving where they go for everyone.
		repairAreas = setUpRepairAreas( { models, controls, onUpdate: features.onUpdate, toast, bar: views.bar, layers } );
		// Adding beams to it and painting its walls.
		modelEdits = setUpModelEdits( { host: repairAreas.host, models, controls, onUpdate: features.onUpdate, toast, bar: views.bar } );
		// The repairs played back over time.
		repairTimeline = setUpRepairTimeline( { timeline: repairAreas.timeline, bar: views.bar, toast } );
		for ( const config of afterFeatures ) loadFromConfig( config );
		// What the admin saved for everyone on the live site, once the kinds it may use are known.
		loadSharedItems( { models, getLibrary: () => libraryLoaded, onError: message => showBanner( message, 10000 ) } );
		// Back in plan view if it was on in this session.
		planView.restore();
		// ?item=<id> (World Drive Build's library pages: Place it on your site): the library opens on
		// that item's card, ready to place.
		const linkedItem = new URL( location.href ).searchParams.get( 'item' );
		if ( linkedItem ) sidebar.showItem( linkedItem );
		await layout.restore();
		originHeight?.afterLoad();

	} );

	setUpDragAndDrop( models, () => sidebar, () => {

		// Drop new models 20 m in front of the player (in plan view or an elevation, in the middle of
		// the view).
		const ahead = new Vector3( - Math.sin( controls.yaw ), 0, - Math.cos( controls.yaw ) ).multiplyScalar( controls.plan ? 0 : 20 );
		const { east, north } = controls.plan ? getPlayer() : localToEnu( feetPosition().add( ahead ) );
		return { east: Math.round( east ), north: Math.round( north ), heading: 0 };

	} );

	// Walking as a construction worker: third person behind him, or first person (C).
	const player = setUpPlayer( { scene, camera, controls, driver, getColliders: () => [ ...grounds, models.group ], toast } );
	// World Drive Build: the project's site, and a search to move it.
	if ( BUILD_APP ) {

		setUpSitePicker( SITE, { toast } );
		setUpMapChoice( { toast, getPose: () => ( { position: camera.position.toArray(), heading: yawToHeading( controls.yaw ), pitch: controls.pitch * 180 / Math.PI } ) } );

	}

	// And links to its terms, privacy policy and the rest, in the library and the help.
	if ( BUILD_APP ) setUpLegalLinks();
	// Report bug (top, by the site): a picture of the view, the editor's state and its recent errors.
	// The state: where, the view, the tool, what's selected (whole) and placed (by kind), what can
	// be undone. Each part on its own, so one that throws doesn't lose the rest.
	function reportState() {

		const state = {};
		const part = ( name, read ) => {

			try {

				state[ name ] = read();

			} catch ( err ) {

				state[ name ] = { error: err.message };

			}

		};
		const round = n => Math.round( n * 100 ) / 100;
		part( 'site', () => ( { name: SITE.name, lat: SITE.lat, lon: SITE.lon, blank: SITE.blank ?? null, height: SITE.height ?? null, map: tiles ? inUse.own ? 'own' : 'google' : null } ) );
		part( 'view', () => {

			const { east, north, up } = localToEnu( camera.position.clone() );
			return { plan: !! controls.plan?.on, mode: controls.mode ?? null, camera: { east: round( east ), north: round( north ), up: round( up ), heading: round( yawToHeading( controls.yaw ?? 0 ) ) }, driving: !! driver.active };

		} );
		part( 'editor', () => ( {
			libraryOpen: sidebar?.isOpen?.() ?? null,
			tool: tools?.tool ?? null,
			drawing: sidebar?.getTool?.()?.name ?? sidebar?.getTool?.()?.kind ?? ( sidebar?.getTool?.() ? 'a tool' : null ),
			undo: sidebar?.history ? { next: sidebar.history.undoLabel, redo: sidebar.history.redoLabel, ...sidebar.history.size } : null,
		} ) );
		part( 'selected', () => ( sidebar?.getSelection?.() ?? [] ).slice( 0, 10 ).map( entry => ( { ...models.toConfig( entry ), locked: entry.locked || undefined } ) ) );
		part( 'placed', () => {

			const counts = {};
			for ( const entry of models.entries ) if ( ! entry.placing && ! entry.inConfig ) counts[ entry.kind ?? 'library' ] = ( counts[ entry.kind ?? 'library' ] ?? 0 ) + 1;
			return counts;

		} );
		part( 'project', () => ( { id: new URL( location.href ).searchParams.get( 'project' ), status: document.getElementById( 'project-status' )?.textContent?.trim() ?? null } ) );
		return state;

	}

	const bugReport = setUpBugReport( { renderer, scene, camera, toast, getState: () => reportState() } );
	// A blank site's north arrow: the grid alone doesn't say which way is north.
	const northArrow = SITE.blank ? setUpNorthArrow( SITE.blank ) : null;
	const legend = createLegend( { controls, driver, player, models, getSidebar: () => sidebar, getDriving: () => driving, getLayers: () => layers, getUnderground: () => underground, getSeeBelow: () => seeBelow, toggleHelp } );
	setUpZoom( { canvas: renderer.domElement, camera, controls, driver, getColliders: () => [ ...grounds, models.group ] } );
	// Plan view (O): straight down, north up, with a metre grid; and the elevations, the view cube's.
	const planView = setUpPlanView( { scene, camera, canvas: renderer.domElement, controls, driver, getGround, getSidebar: () => sidebar, toast, getDatum: () => getDatumEl() } );
	// The view cube (top right): faces for plan view and the elevations, edges and corners for 3D
	// views, a drag to orbit, home. On a blank site its words on the ground go under it.
	const viewCube = setUpViewCube( { camera, canvas: renderer.domElement, controls, planView, models, getSidebar: () => sidebar, getGround, driver, toast, ground: northArrow?.element ?? null } );

	window.addEventListener( 'resize', () => {

		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
		renderer.setSize( window.innerWidth, window.innerHeight );
		tiles?.setResolutionFromRenderer( camera, renderer );

	} );

	const timer = new Timer();
	timer.connect( document );
	let hudTimer = 0;
	renderer.setAnimationLoop( time => {

		timer.update( time );
		const dt = Math.min( timer.getDelta(), 0.1 );
		if ( driver.active ) driver.update( dt );
		else controls.update( dt );
		camera.updateMatrixWorld();
		// The camera behind the walker in third person from here until the frame is drawn, so the
		// handles, labels and toolbar placed below line up with the picture.
		player.beforeRender( dt );
		tiles?.update();
		models.update( dt );
		for ( const update of updates ) update( dt );
		flattening.update( dt );
		sidebar?.update();
		renderer.render( scene, camera );
		player.afterRender();
		viewCube.update( dt );

		hudTimer -= dt;
		if ( hudTimer <= 0 ) {

			hudTimer = 0.25;
			driving?.update();
			legend.update();
			updateStatus( camera, controls, tiles, driver, driving, layers, underground );
			updateAttribution( tiles, models, mapEdits.some( edited => edited() ) );

		}

	} );

	// Handy for poking around from the browser console.
	// startDriving( entry ) drives a placed vehicle or machine (what the selection's Drive button
	// calls); with no entry it does what V does. isDrivable( entry ) says whether it can be driven.
	window.twin = { scene, camera, renderer, controls, models, tiles, ground, SITE, layout, driver, flattening, legend, player, panel, planView, viewCube, bugReport, get buildStages() {

		return buildStages;

	}, get sidebar() {

		return sidebar;

	}, get layers() {

		return layers;

	}, get underground() {

		return underground;

	}, get seeBelow() {

		return seeBelow;

	}, get joins() {

		return joins;

	}, get tools() {

		return tools;

	}, get views() {

		return views;

	}, get repairAreas() {

		return repairAreas;

	}, get modelEdits() {

		return modelEdits;

	}, get repairTimeline() {

		return repairTimeline;

	}, startDriving: async entry => driving ? driving.startDriving( entry ) : null, isDrivable: entry => !! driving?.isDrivable( entry ) };

}

function updateStatus( camera, controls, tiles, driver, driving, layers, underground ) {

	const { lat, lon } = localToLatLon( camera.position );
	const { east, north } = localToEnu( camera.position );
	const groundIs = inUse.own ? 'the map\'s ground' : 'Google\'s ground';
	// Walking or flying (not driving, nor in plan view).
	const moving = ! driver.active && ! controls.plan;
	const mode = driver.active ? 'DRIVING' : controls.plan ? controls.plan.describe() : controls.mode === 'walk' ? 'WALKING' : 'FLYING';
	// In an elevation, where its middle is (the camera stands well back from it).
	const middle = controls.plan?.ortho && ! controls.plan.on ? controls.plan.view : null;
	const lines = [
		`${ mode }${ moving && controls.ghost ? ' · ghost: through walls (G)' : '' }${ moving && controls.mode === 'walk' && ! controls.groundFound ? ' (waiting for ground)' : '' }`,
		// A blank site is nowhere on the globe: its lat and lon would mean nothing.
		SITE.blank ? 'blank site: no map' : `lat ${ lat.toFixed( 6 ) }  lon ${ lon.toFixed( 6 ) }`,
		middle ? `middle: east ${ middle.east.toFixed( 1 ) } m  north ${ middle.north.toFixed( 1 ) } m  up ${ middle.up.toFixed( 2 ) } m` : `east ${ east.toFixed( 1 ) } m  north ${ north.toFixed( 1 ) } m`,
		controls.plan ? ( controls.plan.on ? 'north up' : controls.plan.section === null ? 'section: all of it' : `section ± ${ controls.plan.section } m` ) : `heading ${ yawToHeading( controls.yaw ).toFixed( 0 ) }°`,
	];
	if ( driving ) lines.push( driving.describe() );
	if ( layers?.before ) lines.push( SITE.blank ? 'BEFORE: the blank ground, before your changes (B for after)' : `BEFORE: ${ asMapped() } (B for after)` );
	else if ( layers && ! [ 'before', 'after' ].includes( layers.view ) ) lines.push( `PHASE: ${ layers.phases.phases.find( phase => phase.id === layers.view )?.name ?? '' }, only what's in it (B for the next)` );
	if ( underground?.on ) lines.push( `UNDERGROUND: ${ groundIs } cut away over your models (U)` );
	else if ( underground?.active ) lines.push( `Under the ground in your model: ${ groundIs } cut away over it` );
	if ( underground?.mapHidden ) lines.push( `${ inUse.own ? mapTitle() : 'Google 3D map' } hidden (Show panel)` );
	if ( tiles && tiles.loadProgress < 1 ) lines.push( `loading ${ inUse.own ? 'the map' : 'tiles' } ${ Math.round( tiles.loadProgress * 100 ) }%` );

	const status = $( 'status' );
	status.hidden = false;
	status.textContent = lines.join( '\n' );

}

// Google's Map Tiles policies require the Google Maps logo next to the data providers
// whenever tiles are on screen, and a note saying which parts of the scene aren't Google's.
function updateAttribution( tiles, models, mapEdited ) {

	const el = $( 'attribution' );
	el.hidden = ! tiles || tiles.visibleTiles.size === 0;
	if ( el.hidden ) return;
	if ( inUse.own ) {

		// (Our city model's grow as it's built.)
		const credits = tiles.credits ?? OWN_MAP.credits;
		if ( el.dataset.own !== String( credits.length ) ) creditOwnMap( el, credits );
		return;

	}

	$( 'attribution-credits' ).textContent = tiles.getAttributions()
		.filter( a => a.type === 'string' && a.value )
		.map( a => a.value )
		.join( ' · ' );
	const hybrid = $( 'attribution-hybrid' );
	hybrid.hidden = models.entries.length === 0;
	hybrid.textContent = mapEdited
		? '3D terminal: Google Maps, with areas you flattened or dug edited in this app. Models you add are your own data, not Google\'s.'
		: '3D terminal: Google Maps. Models you add are your own data, not Google\'s.';

}

// Our own map's sources, as their licences ask, in place of Google's logo and credits.
function creditOwnMap( el, credits ) {

	el.dataset.own = String( credits.length );
	el.querySelector( 'img' )?.remove();
	const linked = credits.filter( ( { href } ) => href ), said = credits.filter( ( { href } ) => ! href );
	const line = $( 'attribution-credits' );
	line.replaceChildren( ...linked.flatMap( ( { text, href }, k ) => [ k ? ' · ' : '', Object.assign( document.createElement( 'a' ), { href, textContent: text, target: '_blank', rel: 'noopener' } ) ] ) );
	if ( said.length ) {

		const more = document.createElement( 'details' );
		more.append( Object.assign( document.createElement( 'summary' ), { textContent: 'More credits' } ), ...said.map( ( { text } ) => Object.assign( document.createElement( 'div' ), { textContent: text } ) ) );
		line.append( ' ', more );

	}

	const note = $( 'attribution-hybrid' );
	note.hidden = false;
	note.textContent = 'Our own model, made from open data: check anything that matters on site.';

}

function setUpOverlays( controls ) {

	const hint = $( 'hint' );
	const help = $( 'help' );
	hint.hidden = false;
	controls.onLockChange = locked => {

		hint.hidden = locked;
		if ( locked ) help.hidden = true;

	};
	controls.onToggle = ( setting, on ) => toast( {
		ghost: on ? 'Ghost: you go through walls and buildings. G to bump into them again' : 'Walls and buildings stop you again',
		autoTurn: on ? 'The view turns along walls you run into' : 'The view no longer turns along walls you run into. T turns it back on',
	}[ setting ] );

	const toggleHelp = ( show = help.hidden ) => {

		help.hidden = ! show;
		if ( show ) document.exitPointerLock();

	};

	// Capture phase, because lil-gui stops key events from bubbling out of its controls.
	window.addEventListener( 'keydown', e => {

		if ( isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey || e.repeat ) return;
		if ( e.code === 'KeyH' ) toggleHelp();
		else if ( e.code === 'Escape' && ! help.hidden ) {

			// Only that: not also deselecting, cancelling a placement or getting out of a vehicle.
			e.stopImmediatePropagation();
			toggleHelp( false );

		}

	}, true );
	help.querySelector( '.close' ).addEventListener( 'click', () => toggleHelp( false ) );

	$( 'change-key' ).addEventListener( 'click', () => {

		const url = new URL( window.location.href );
		url.searchParams.set( 'prompt', '' );
		window.location.href = url.href;

	} );

	return { toggleHelp };

}

// CC Attribution models must credit their authors wherever they're shown.
function showLibraryCredits( library ) {

	const downloaded = library.filter( item => item.source );
	if ( downloaded.length === 0 ) return;
	const list = $( 'credits' ).querySelector( 'ul' );
	const link = ( href, text ) => Object.assign( document.createElement( 'a' ), { href, textContent: text, target: '_blank', rel: 'noopener' } );
	for ( const { name, source } of downloaded ) {

		// The licences ask for the licence itself and a note of how the models were changed.
		const item = document.createElement( 'li' );
		item.append( `${ name }: `, link( source.url, source.title ), ` by ${ source.author }, `, link( source.licenseUrl, source.license ),
			source.extraCredit ? `. ${ source.extraCredit }` : '', `. ${ source.changes ?? 'Modified: compressed and rescaled' }.` );
		list.append( item );

	}

	$( 'credits' ).hidden = false;

}

function setUpDragAndDrop( models, getSidebar, getPlacement ) {

	// Files can be dropped anywhere; library cards only on the scene (see sidebar.js).
	window.addEventListener( 'dragover', e => {

		if ( e.dataTransfer?.types.includes( 'Files' ) ) e.preventDefault();

	} );
	window.addEventListener( 'drop', e => {

		e.preventDefault();
		// Library items dragged from the sidebar are handled there.
		if ( ! e.dataTransfer.types.includes( 'Files' ) ) return;
		const files = [ ...e.dataTransfer.files ];
		// A CAD drawing (.dxf or a vector .pdf, or a .dwg to be told to save as DXF): as the library's Import takes it.
		// An image (.png, .jpg, .webp) alone, not a model's texture: laid on the site the same way.
		const drawing = files.find( file => /\.(dxf|dwg|pdf)$/i.test( file.name ) ) ?? ( files.some( file => /\.(glb|gltf)$/i.test( file.name ) ) ? null : files.find( file => /\.(png|jpe?g|webp)$/i.test( file.name ) ) );
		if ( drawing && getSidebar() ) {

			getSidebar().importFile( drawing );
			return;

		}

		const isModel = file => /\.(glb|gltf)$/i.test( file.name );
		const modelFiles = files.filter( isModel );
		// Anything else dropped alongside a .gltf is treated as its .bin and texture files.
		const companions = files.filter( file => ! isModel( file ) );

		if ( modelFiles.length === 0 ) {

			showBanner( `${ files.map( f => f.name ).join( ', ' ) }: not a .glb/.gltf file. Convert it first (see README).`, 6000 );
			return;

		}

		for ( const file of modelFiles ) {

			models.loadFile( file, getPlacement(), companions )
				.then( () => {

					// The dev server can't serve these names from public/models, so the copied config would break.
					if ( /[#?%]/.test( file.name ) ) showBanner( `Rename ${ file.name } without # ? or % before copying it to public/models.`, 8000 );

				} )
				.catch( err => showBanner( `Could not load ${ file.name }: ${ err.message }` ) );

		}

	} );

}

let bannerTimer;
function showBanner( message, timeout = 0 ) {

	const banner = $( 'banner' );
	banner.textContent = message;
	banner.hidden = false;
	clearTimeout( bannerTimer );
	if ( timeout ) bannerTimer = setTimeout( hideBanner, timeout );

}

function hideBanner() {

	clearTimeout( bannerTimer );
	$( 'banner' ).hidden = true;

}

// localStorage can throw in private windows; the app still works without it.
function storage( fn ) {

	try {

		return fn();

	} catch {

		return null;

	}

}
