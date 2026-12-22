import './earthworks.css';
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	ConeGeometry,
	DoubleSide,
	Group,
	LineBasicMaterial,
	LineDashedMaterial,
	LineLoop,
	MathUtils,
	Mesh,
	MeshBasicMaterial,
	Path,
	PlaneGeometry,
	Shape,
	ShapeGeometry,
	Vector3,
} from 'three';
import { registerKind } from './kinds.js';
import { FENCES, buildFence } from './flatten.js';
import { MAX_POINTS, insidePolygon, isSimple, perimeter, polygonArea, polygonBounds, polygonDistance, rectPoints, winding } from './polygon.js';
import { spliceEdges } from './polygon-edit.js';
import { HOIST, STAIR_TOWER, hoist, stairTower } from './pit-access.js';
import { CELL, CUT, MATERIALS, SWELL, Terrain, coneRadius, findMaterial, hideUnderEarthworks, insideRect, materialIndex, rectBounds, rectFrame, spread } from './terrain.js';
import { addHitFilter } from './walk.js';
import { setUpClearTrees } from './vancouver/clear-trees.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { createPourStream } from './pour.js';
import { SHORING_READOUTS, setUpShoring } from './shoring.js';
import { setUpPoly } from './poly.js';
import { COLOUR_OPTIONS, LINING_OPTIONS, POLY, ROLL_OPTIONS, WEIGHTS, WEIGHT_OPTIONS, liningAreas, normalisePoly, pileSheet, rollLabel, rollsFor, savePoly, seamSpacing, weightsFor } from './poly-sheet.js';
import { SECTION_ACTIONS, SECTION_READOUTS, clipTileMaterial, setUpSection } from './excavation-section.js';
import { setUpTrenches } from './trenches.js';
import { setUpManholes } from './manholes.js';
import { setUpConcrete } from './concrete.js';
import { setUpExisting } from './existing.js';
import { setUpEmbeds } from './embed.js';
import { setUpFollowing } from './follow.js';
import { setUpExtrude } from './extrude.js';
import { setUpDatum } from './datum-setting.js';
import {
	BRACINGS,
	DEFAULT_WALL,
	EDGE_METHODS,
	ENDS,
	METHODS,
	OUTLINES,
	SAFE_DEPTH,
	SIDE_METHODS,
	SLOPE_FROM,
	SOILS,
	SOIL_OPTIONS,
	SYSTEMS,
	cutBounds,
	cutVolume,
	depthAt,
	insideAt,
	geometryAtStage,
	loopsOut,
	methodPatch,
	newExcavationParams,
	normaliseExcavation,
	outlineText,
	outlines,
	pitFrame,
	pitToEnu,
	planExcavation,
	ratio,
	saveExcavation,
	slopeOf,
	sideCompass,
	sideLabel,
	simplify,
	supportSpacing,
	toPit,
} from './excavation-design.js';

// Earthworks for laydown planning: excavations cut into the ground and stockpiles poured onto it.
// Both are placed kinds (kinds.js), saved and moved like any library item; the ground itself is
// the terrain engine (terrain.js), which also takes freeform digging and dumping (an excavator).
// The P panel shows their volumes, and labels float over them in build mode.

export const EXCAVATION = 'excavation';
export const STOCKPILE = 'stockpile';

const DIG_TIME = 3.5;
const POUR_TIME = 5;
// A tandem dump truck carries about this much loose material.
const TRUCK_LOAD = 10;
// The rim is the lowest ground this far round the top of the cut (models.js snaps to it), or the
// floor of a flatten area reaching that far.
const RIM_REACH = 2;
// Side labels stand this far above the rim, at the middle of each side's top edge.
const SIDE_LABEL_HEIGHT = 0.3;
// And this far out from the middle of each top edge, clear of the handles there.
const SIDE_LABEL_OUT = 1;
// Said in every pit's P panel: what the figures are, and aren't.
const PLANNING_AID = 'A planning aid, not a design or a compliance check: slopes for soil B and C are OSHA\'s, for comparison; have a qualified person check the ground for stable faces (WorkSafeBC 20.81(1)(b)).';
// A ridge's sides run on past its rectangle this far where the ground there is lower.
const RIDGE_TOE = 4;
const MAX_SIZE = 200;
const MAX_VOLUME = 20000;
const DEG = MathUtils.DEG2RAD;

const PIT_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M4 24h12l9 18h14l9-18h12v30H4z" fill="#5b4a3a"/><path d="M16 24l9 18h14l9-18" fill="#6d5a47" stroke="#d9822b" stroke-width="2"/><path d="M4 24h12M48 24h12" stroke="#8a8f86" stroke-width="3"/><path d="M32 6v12m-5-5 5 5 5-5" stroke="#eef2f5" stroke-width="2.5" fill="none"/></svg>';
const FILL_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M4 30h14l5 14h18l5-14h14v24H4z" fill="#5b4a3a"/><path d="M18 30l5 14h18l5-14" fill="#8a7a62" stroke="#d9822b" stroke-width="2" stroke-dasharray="3 3"/><path d="M4 30h14M46 30h14" stroke="#8a8f86" stroke-width="3"/><path d="M32 8v16m-6-6 6 6 6-6" stroke="#eef2f5" stroke-width="2.5" fill="none"/></svg>';
const PILE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M4 52h56" stroke="#8a8f86" stroke-width="3"/><path d="M10 51 32 30l22 21z" fill="#9a958b"/><path d="M32 30 21 41l4 2 7-6 6 5 4-1z" fill="#b5b0a6"/><g fill="#c8b083"><circle cx="31" cy="8" r="1.8"/><circle cx="33" cy="14" r="1.8"/><circle cx="31" cy="20" r="1.8"/><circle cx="32.5" cy="25.5" r="1.8"/></g></svg>';

const capMaterial = new MeshBasicMaterial( { color: 0xd9822b, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false } );
const pitLine = new LineBasicMaterial( { color: 0xd9822b } );
// A pit drawn by its floor has the floor's outline too, dashed, inside the top of the cut.
const floorLine = new LineDashedMaterial( { color: 0xd9822b, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: 0.8 } );
// Stockpiles are clicked through an invisible hull a little bigger than the pile.
const hullMaterial = new MeshBasicMaterial( { visible: false, side: DoubleSide } );
const pileLines = new Map( MATERIALS.map( m => [ m.id, new LineBasicMaterial( { color: new Color( m.colour ).offsetHSL( 0, 0, 0.15 ) } ) ] ) );
for ( const material of [ capMaterial, pitLine, floorLine, hullMaterial, ...pileLines.values() ] ) material.userData.shared = true;

// The P panel's choices for an excavation (excavation-design.js has what each means).
const SYSTEM_OPTIONS = Object.fromEntries( Object.entries( SYSTEMS ).map( ( [ id, system ] ) => [ system.label, id ] ) );
// Support levels: 'classic' is the single waler the first shoring drew, offered only to a pit that
// still has it (a layout saved before), since picking anything else can't go back to it.
const LEVEL_OPTIONS = Object.fromEntries( Object.entries( BRACINGS ).filter( ( [ , value ] ) => value !== 'classic' ) );
const CLASSIC_OPTIONS = { ...LEVEL_OPTIONS, 'as first drawn': 'classic' };

export function setUpEarthworks( { scene, camera, renderer, canvas, controls, tiles, ground, models, layout, sidebar, panel, flattening, layers, getGround, addGround, onUpdate, addMapEdit, toast } ) {

	const terrain = new Terrain( { tiles, ground, models, flattening, getGround, camera } );
	if ( tiles ) {

		// Google's mesh inside the drawn earthworks and above their surface is hidden, and can't
		// be stood on or clicked.
		const hide = scene => scene.traverse( object => {

			if ( ! object.isMesh ) return;
			object.userData.googleTile = true;
			[ object.material ].flat().forEach( material => {

				// (Our own map's trees are taken down whole instead: clear-trees.js.)
				if ( ! object.userData.trees ) hideUnderEarthworks( material, terrain.mask );
				// And cut away with a pit in its section view.
				clipTileMaterial( material );

			} );

		} );
		tiles.forEachLoadedModel( hide );
		tiles.addEventListener( 'load-model', ( { scene } ) => hide( scene ) );

	}

	setUpClearTrees( { tiles, terrain, onUpdate } );

	// (On the stand-in too: the tests' stand-in for an overpass is marked as Google's mesh.)
	addHitFilter( hit => ! ( hit.object.userData.googleTile && terrain.covers( hit.point ) ) );

	scene.add( terrain.group );
	addGround( terrain.group );
	// Before (the Show panel): the ground as it was, with Google's mesh showing everywhere.
	layers.onBeforeAfter( before => terrain.setUntouched( before ) );
	// The faces of earth round flatten areas, their cut and fill sides and a graded one's batters
	// (they're drawn anyway only where the ground is well off a level area's floor: terrain.js
	// sideClip). Off, only the areas' floors are drawn, up to their outlines, and Google's ground
	// beyond. Listed while there's a flatten area holding its ground.
	layers.addLayer( 'cut-fill-sides', {
		name: 'Cut & fill sides',
		count: () => [ ...terrain.zones.values() ].some( zone => zone.chunks ) ? true : 0,
		setShown: on => terrain.setSidesShown( on ),
	} );
	// Pits hide part of Google's mesh, which the attribution has to mention.
	addMapEdit( () => terrain.hasCuts() );
	terrain.onFreeformChange = () => layout.changed();
	layout.registerExtra( 'terrain', {
		save: () => terrain.saveFreeform(),
		load: ( data, options ) => terrain.loadFreeform( data, options ),
		clear: () => terrain.resetFreeform(),
	} );

	const designs = new Map(); // entry -> its design in the terrain
	const anims = new Map(); // entry -> { t, duration } while digging or pouring
	const progress = entry => {

		const anim = anims.get( entry );
		return anim ? Math.min( 1, anim.t / anim.duration ) : 1;

	};
	const stream = createPourStream( { scene, surfaceAt: ( x, z ) => terrain.surfaceAt( x, z ) } );
	// A pit's sides are numbered in the scene while it's selected or its P panel settings are open,
	// so its per-side choices there can be told apart.
	const showsSides = entry => models.buildMode && ( sidebar.getSelected?.() === entry || !! panel.shows?.( entry ) );
	const labels = createLabels( { camera, canvas, models, showsSides } );
	// New stockpiles are made of whatever the last one was changed to.
	let lastMaterial = 'gravel';
	// Poly sheeting over piles and in pits (poly.js), set up below.
	let poly = null;

	// A hidden pit or pile is out of the terrain, but its P panel still gives what it would cut or
	// hold: the volume the terrain last worked out for it. A design in parts (a trench's pieces)
	// is the sum of its parts'.
	const volumeOf = entry => {

		const parts = designs.get( entry )?.parts;
		if ( ! parts ) return designs.get( entry )?.volume ?? terrain.designVolume( entry );
		return parts.reduce( ( sum, part ) => ( { cut: sum.cut + ( part.volume?.cut ?? 0 ), fill: sum.fill + ( part.volume?.fill ?? 0 ) } ), { cut: 0, fill: 0 } );

	};
	const cutOf = entry => volumeOf( entry ).cut;
	const fillOf = entry => volumeOf( entry ).fill;
	// A part load counts as a load, but not the last litre of a whole one.
	const loads = volume => `about ${ Math.max( 0, Math.ceil( volume / TRUCK_LOAD - 0.01 ) ) } (tandem, ${ TRUCK_LOAD } m³)`;

	registerKind( EXCAVATION, {
		label: 'Excavation',
		build: buildPitMarker,
		normalize: p => {

			const pit = normaliseExcavation( p );
			// The ramp comes up through the front, which can't be both shored and open.
			const access = Object.values( ACCESS ).includes( p.access ) && ! ( p.access === 'ramp' && frontShored( pit ) ) ? p.access : 'none';
			return { ...pit, ...pitFence( p ), access };

		},
		// Params at what their absence means are left out, so pits saved before sides had methods
		// (or fences, or poly) save again byte for byte.
		save: ( { fence, gates, access, ...rest } ) => ( { ...savePoly( saveExcavation( rest ), 'pit' ), ...( fence === 'none' ? {} : { fence, gates } ), ...( access && access !== 'none' ? { access } : {} ) } ),
		// The rim is the ground as it was, so digging doesn't drag the pit down after itself, and
		// the lowest of it, so whatever stands in Google's mesh there (rail cars, a shed) is dug
		// away with the pit instead of lifting the floor to its roof.
		snap: 'lowest-original',
		snapRect: pitSnapRect,
		solid: false,
		buildOnly: true,
		// A fenced pit's fence stays in view outside build mode; its outlines don't.
		shownOutsideBuild: params => params.fence !== 'none' || params.access === 'stairs' || params.access === 'hoist',
		fields: PIT_FIELDS,
		// The P panel's headings (placement.js): the fields' own (PIT_SECTIONS), then these.
		actionsSection: 'Dig & sections',
		readoutsSection: 'Quantities',
		// Resizing keeps the depth and the sides. Digging again reworks the ground under the
		// whole pit, so that waits until the handle is let go; meanwhile the top of the cut and the
		// floor are outlined. One drawn by its points has a handle on each point and a plus on each
		// edge (the last to the first too: closed), and an edge may not cross another (handles.js);
		// it too is dug again only when the handle is let go. Its edges' lengths, its corners'
		// angles and its points' places can be typed in (dimensions).
		resize: {
			shape: params => params.points ? 'points' : 'rect',
			closed: true,
			points: params => params.points ?? [],
			// A point added or taken out splits or joins the edges either side, each keeping its way of
			// being cut (a pit cut edge by edge).
			withPoints: ( params, points, { inserted, removed } = {} ) => points.length > MAX_POINTS ? params : {
				...params,
				points: points.map( ( [ u, v ] ) => [ u, v ] ),
				...( params.edges && ( inserted !== undefined || removed !== undefined ) ? { edges: spliceEdges( params.edges, inserted !== undefined ? { inserted } : { removed } ) } : {} ),
			},
			valid: params => ! params.points || isSimple( params.points ),
			// Each edge's length written beside it, to type in, and the picked point's angle and place.
			dimensions: true,
			depth: true,
			label: resizeText,
			// The top of the cut and its floor: a rectangle's as { u0, u1, v0, v1 }; a shaped pit's as
			// its largest piece's points, with every loop of each (topLoops, floorLoops) as well.
			outlines: params => {

				const { top, floor, topLoops, floorLoops } = outlines( planExcavation( params ).geom );
				return topLoops ? { top, floor, topLoops, floorLoops } : { top, floor };

			},
		},
		actions: [
			{ label: 'Dig', run: entry => dig( entry ) },
			{ label: 'Spoil pile', run: entry => spoil( entry ) },
			...SECTION_ACTIONS,
		],
		// The buttons (the section among them) before the readouts, which can run to a few screens.
		actionsFirst: true,
		readouts: [
			{ label: 'cut (bank)', get: entry => `${ cutOf( entry ).toFixed( 1 ) } m³` },
			{ label: `loose (×${ SWELL })`, get: entry => `${ ( cutOf( entry ) * SWELL ).toFixed( 1 ) } m³` },
			{ label: 'truck loads', get: entry => loads( cutOf( entry ) * SWELL ) },
			{ label: 'floor', get: entry => floorText( entry.params ) },
			{ label: 'top of the cut', get: entry => topText( entry.params ) },
			{ label: 'sloping ground', note: true, get: entry => slopingText( entry ) },
			{ label: 'stage', note: true, get: entry => stageText( entry.params ) },
			{ label: 'poly lining', note: true, get: entry => pitSheetText( entry ) },
			...SHORING_READOUTS.map( readout => ( { ...readout, section: 'Shoring' } ) ),
			// The planning aid heads the notes, after the shoring's.
			{ label: 'planning aid', note: true, section: 'Notes', get: () => PLANNING_AID },
			...SECTION_READOUTS.map( readout => ( { ...readout, section: 'Notes' } ) ),
		],
	} );

	registerKind( STOCKPILE, {
		label: 'Stockpile',
		build: buildPileMarker,
		normalize: p => ( { ...normalizePile( p ), ...normalisePoly( p ) } ),
		// Poly is saved only while it's on, so piles saved before it save again byte for byte.
		save: params => savePoly( params ),
		snap: 'median-original',
		solid: false,
		buildOnly: true,
		fields: [
			{ key: 'shape', label: 'shape', options: { cone: 'cone', 'ridge (fills width × length)': 'ridge' }, size: true, wide: true },
			{ key: 'volume', label: 'volume (m³)', min: 0.5, step: 1, size: true, when: isCone },
			{ key: 'width', label: 'width (m)', min: 1, step: 0.5, size: true, when: isRidge },
			{ key: 'length', label: 'length (m)', min: 1, step: 0.5, size: true, when: isRidge },
			{ key: 'maxHeight', label: 'max height (m, 0 = none)', min: 0, step: 0.1, size: true, when: isRidge },
			{ key: 'material', label: 'material', options: Object.fromEntries( MATERIALS.map( m => [ m.name, m.id ] ) ) },
			// 6 mil poly over it (poly.js): its colour, what holds it down and the rolls it comes in.
			...POLY_FIELDS( 'Poly cover (6 mil)', p => p.poly ),
		],
		// A cone is sized by its radius, which sets its volume. A ridge fills its footprint up to its
		// height limit, so a bigger footprint holds more: the label says how much. Pouring again
		// reworks the ground under the pile, so that waits until the handle is let go.
		resize: {
			shape: params => isCone( params ) ? 'circle' : 'rect',
			radius: params => coneRadius( params.volume, reposeTan( params ) ),
			withRadius: ( params, radius ) => ( { volume: round( Math.PI * radius ** 3 * reposeTan( params ) / 3, 1 ) } ),
			label: params => {

				const tan = reposeTan( params );
				if ( isCone( params ) ) return `⌀ ${ ( 2 * coneRadius( params.volume, tan ) ).toFixed( 1 ) } m · ${ ( coneRadius( params.volume, tan ) * tan ).toFixed( 1 ) } m high · ${ format( params.volume ) } m³`;
				const height = Math.min( Math.min( params.width, params.length ) / 2 * tan, params.maxHeight > 0 ? params.maxHeight : Infinity );
				return `${ footprintText( params ) } · holds ≈ ${ format( ridgeHolds( params.width, params.length, tan, params.maxHeight ) ) } m³ · ${ height.toFixed( 1 ) } m high`;

			},
		},
		actions: [ { label: 'Pour', run: entry => pour( entry ) } ],
		readouts: [
			{ label: 'volume', get: entry => `${ fillOf( entry ).toFixed( 1 ) } m³` },
			{ label: 'weight', get: entry => `${ ( fillOf( entry ) * pileMaterial( entry ).density ).toFixed( 1 ) } t` },
			{ label: 'height', get: entry => `${ ( designs.get( entry )?.solved?.height ?? 0 ).toFixed( 2 ) } m` },
			{ label: 'base', get: entry => baseSize( entry, designs.get( entry )?.solved ) },
			{ label: 'truck loads', get: entry => loads( fillOf( entry ) ) },
			{ label: 'poly', note: true, get: entry => pileSheetText( entry ) },
		],
	} );

	sidebar.addTool( {
		name: 'Excavation',
		hint: 'Drag the floor of the pit',
		title: `Drag a rectangle on the ground: the floor of a pit, dug 2 m deep with its sides sloped out for the soil (${ ratio( SOILS.C.slope ) } in soft, sandy or filled ground: OSHA's, for comparison; WorkSafeBC gives none). Press P to step or shore them, for the whole pit or side by side.`,
		icon: PIT_ICON,
		mode: 'rect',
		color: 0xd9822b,
		defaultSize: [ 10, 10 ],
		// While the floor is dragged out: the top of the cut it makes, and their sizes.
		preview: ( { width, length } ) => {

			if ( width < 1 && length < 1 ) return null;
			const { params, geom } = planExcavation( newExcavationParams( { width: Math.max( 1, width ), length: Math.max( 1, length ) } ) );
			return { top: outlines( geom ).top, label: resizeText( params ) };

		},
		onDone: async ( { east, north, heading, width, length } ) => {

			const entry = await models.load( { kind: EXCAVATION, params: newExcavationParams( { width, length } ), east, north, heading, up: null } );
			dig( entry );
			return entry;

		},
	} );

	sidebar.addTool( {
		name: 'Stockpile',
		hint: 'Click for a cone, drag for a ridge',
		title: 'Click to pour a 50 m³ cone there, or drag a rectangle for a ridge pile that fills it. Press P for the material and size.',
		icon: PILE_ICON,
		mode: 'rect',
		color: 0xc8b083,
		defaultSize: [ 8, 12 ],
		onDone: async ( { east, north, heading, width, length, dragged } ) => {

			const params = dragged ? { material: lastMaterial, shape: 'ridge', width, length } : { material: lastMaterial, shape: 'cone', volume: 50 };
			const entry = await models.load( { kind: STOCKPILE, params, east, north, heading, up: null } );
			pour( entry );
			return entry;

		},
	} );

	// Undoing an excavator's work: the ground put back where it dug or dumped, in a rectangle or
	// everywhere, with Undo for a few seconds. Excavations, stockpiles and what's placed stay.
	const fillIn = ( fill, done, nothing ) => {

		const before = terrain.saveFreeform();
		if ( ! fill() ) {

			toast( nothing );
			return;

		}

		sidebar.toolbar.offerUndo( done, () => terrain.loadFreeform( before ) );

	};
	sidebar.addTool( {
		name: 'Fill in',
		hint: 'Drag over digging to put the ground back',
		title: 'Drag a rectangle over ground an excavator dug or dumped on: it\'s put back as it was. Click for a 6 m square. Excavations, stockpiles and what\'s placed stay; Undo for a few seconds after.',
		icon: FILL_ICON,
		mode: 'rect',
		color: 0x8a7a62,
		defaultSize: [ 6, 6 ],
		onDone: ( { east, north, heading, width, length } ) => fillIn(
			() => terrain.fillFreeform( rectFrame( east, north, heading, width / 2, length / 2 ) ),
			'Filled in the digging there',
			'Nothing dug or dumped by an excavator there to fill in',
		),
	} );
	// And all of it, beside the library's Clear (which takes everything away).
	const clearButton = document.querySelector( '#library footer .buttons .clear' );
	if ( clearButton ) {

		const button = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'fill-in', textContent: 'Fill in digging' } );
		button.title = 'Put back all the ground an excavator dug or dumped on. Excavations, stockpiles and what\'s placed stay; Undo for a few seconds after.';
		button.addEventListener( 'click', () => fillIn(
			() => terrain.hasFreeform() && ( terrain.resetFreeform(), true ),
			'Filled in all the excavator\'s digging',
			'Nothing dug or dumped by an excavator to fill in',
		) );
		clearButton.before( button );

	}

	// --- keeping the terrain in step with the placed entries ---------------------------------

	// What each kind does to the ground: its design maker (a trench's and a manhole's register
	// theirs: register below).
	const makers = new Map( [ [ EXCAVATION, pitDesign ], [ STOCKPILE, pileDesign ] ] );
	const isEarthwork = entry => makers.has( entry.kind );
	// A design is in the terrain under its entry, or one made in parts (a trench's 50 m pieces)
	// each part under itself; owners maps a part back to its entry.
	const owners = new Map();
	const ownerOf = key => designs.has( key ) ? key : owners.get( key );
	const touch = entry => {

		const design = designs.get( entry );
		if ( design?.parts ) for ( const part of design.parts ) terrain.touch( part );
		else terrain.touch( entry );

	};
	const order = entry => () => models.entries.indexOf( entry );
	const rimUnder = ( rect, around, up ) => terrain.rimUnder( rect, around, up );
	// Hidden by hand or with its layer off in the Show panel: the hole or the pile isn't drawn in
	// the ground either, nor walked on or clicked (layers.js).
	const inTerrain = new Set();
	// The parts last put in the terrain for each design in parts, so ones it no longer has (a
	// trench made shorter) come out.
	const partsIn = new Map();
	const showInTerrain = entry => {

		const shown = ! models.isHidden( entry );
		const design = designs.get( entry );
		if ( design?.parts ) {

			const parts = shown ? design.parts : [];
			for ( const part of partsIn.get( entry ) ?? [] ) {

				if ( parts.includes( part ) ) continue;
				terrain.setDesign( part, null );
				owners.delete( part );

			}

			for ( const part of parts ) {

				owners.set( part, entry );
				terrain.setDesign( part, part );

			}

			partsIn.set( entry, parts );

		} else if ( shown ) terrain.setDesign( entry, design );
		else if ( inTerrain.has( entry ) ) terrain.setDesign( entry, null );
		if ( shown ) inTerrain.add( entry );
		else inTerrain.delete( entry );

	};
	const sync = entry => {

		const design = designs.get( entry );
		// A stockpile moved or changed is planned afresh: bites an excavator took out of it go too.
		if ( design.reshaped?.() ) terrain.dropBites( entry );
		design.refresh();
		showInTerrain( entry );
		placeMarker( entry );
		refreshLabel( entry );

	};
	const onHidden = () => {

		for ( const entry of designs.keys() ) if ( inTerrain.has( entry ) === models.isHidden( entry ) ) showInTerrain( entry );

	};
	models.addEventListener( 'hide', onHidden );
	models.addEventListener( 'visibility', onHidden );

	models.addEventListener( 'add', ( { entry } ) => {

		if ( ! isEarthwork( entry ) || entry.placing ) return;
		const make = makers.get( entry.kind );
		designs.set( entry, make( entry, { order: order( entry ), progress, rimUnder } ) );
		sync( entry );

	} );
	models.addEventListener( 'change', ( { entry } ) => {

		const design = designs.get( entry );
		if ( ! design ) return;
		if ( entry.kind === STOCKPILE && design.material !== entry.params.material ) lastMaterial = entry.params.material;
		sync( entry );

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		if ( ! designs.has( entry ) ) return;
		terrain.dropBites( entry );
		for ( const part of partsIn.get( entry ) ?? [] ) {

			terrain.setDesign( part, null );
			owners.delete( part );

		}

		partsIn.delete( entry );
		designs.delete( entry );
		anims.delete( entry );
		stream.stop( entry );
		labels.remove( entry );
		inTerrain.delete( entry );
		terrain.setDesign( entry, null );

	} );
	// A pit's rim comes down to the floor of a flatten area around it.
	terrain.addEventListener( 'zones', () => {

		for ( const [ entry, design ] of designs ) {

			// A trench's levels follow the ground along it, flattened or not.
			if ( design.onZones ) {

				if ( design.onZones() ) sync( entry );
				continue;

			}

			if ( entry.kind !== EXCAVATION ) continue;
			const { rim } = design;
			design.refresh();
			if ( design.rim !== rim ) sync( entry );

		}

	} );
	terrain.addEventListener( 'change', ( { designs: changed, graded = [] } ) => {

		// (A part's change is its entry's, once.)
		for ( const entry of new Set( changed.map( ownerOf ) ) ) {

			if ( ! designs.has( entry ) ) continue;
			panel.refresh( entry );
			placeMarker( entry );
			refreshLabel( entry );

		}

		// A graded flatten area's cut and fill, in its P panel.
		for ( const entry of graded ) panel.refresh( entry );

	} );

	// A pile in a pit or on another pile sits lower or higher than the ground around it, and a pit
	// in a flatten area starts from the area's floor.
	function placeMarker( entry ) {

		const design = designs.get( entry );
		const content = entry.pivot.children[ 0 ];
		if ( ! design || ! content ) return;
		// A kind that registered its own design draws its own (a trench's pipe and boxes).
		if ( design.place ) design.place( content );
		else if ( entry.kind === EXCAVATION ) {

			content.position.y = design.rim - entry.state.up;
			fitExtras( entry, content, design );

		} else if ( design.solved ) content.position.y = design.solved.base - entry.state.up;

	}

	// A pit's fence, stair tower and hoist built again (pitExtras) on the ground as it was round
	// it, and down to the dig stage shown, whenever either changes by more than a few centimetres.
	const local = new Vector3();
	function fitExtras( entry, content, design ) {

		const { params } = entry;
		if ( ( ! params.fence || params.fence === 'none' ) && params.access !== 'stairs' && params.access !== 'hoist' ) return;
		const old = content.children.find( child => child.name === 'Pit access and fence' );
		if ( ! old ) return;
		content.updateWorldMatrix( true, false );
		const rise = ( x, z ) => {

			content.localToWorld( local.set( x, 0, z ) );
			const ground = terrain.groundAt( local.x, local.z ) ?? models.originalHeight?.( local.x, local.z );
			return ground === null || ground === undefined ? 0 : ground - design.rim;

		};
		// The rises along a ring a little outside the top of the cut, where the fence stands (the
		// tower and hoist stand inside it, on ground that changes with it).
		// A polygon's: along each of its fence lines.
		const ring = [];
		if ( params.points ) {

			for ( const line of params.fence && params.fence !== 'none' ? fenceLines( designOf( params ).geom ) : [] ) {

				const step = Math.max( 1, Math.floor( line.length / 40 ) );
				for ( let k = 0; k < line.length; k += step ) ring.push( rise( line[ k ][ 0 ], - line[ k ][ 1 ] ) );

			}

			// And where the stair tower or hoist stands.
			const spot = params.access === 'stairs' || params.access === 'hoist' ? accessSpot( designOf( params ).geom, params.access === 'stairs' ? STAIR_TOWER : HOIST ) : null;
			if ( spot ) ring.push( rise( spot.u, - spot.v ) );

		} else {

			const top = topOf( params );
			const out = PIT_FENCE_BACK + FENCE_INSET;
			for ( let t = 0; t < 1; t += 0.05 ) {

				const u = MathUtils.lerp( top.u0 - out, top.u1 + out, t ), v = MathUtils.lerp( top.v0 - out, top.v1 + out, t );
				ring.push( rise( u, - ( top.v0 - out ) ), rise( u, - ( top.v1 + out ) ), rise( top.u0 - out, - v ), rise( top.u1 + out, - v ) );

			}

		}

		const fit = { dig: design.stage?.dig ?? design.final?.depth, rise };
		const key = JSON.stringify( [ fit.dig, ring.map( y => Math.round( y * 20 ) ) ] );
		if ( content.userData.extrasKey === key ) return;
		content.userData.extrasKey = key;
		content.remove( old );
		old.traverse( o => {

			if ( o.isInstancedMesh ) o.dispose();
			if ( ! o.geometry?.userData.shared ) o.geometry?.dispose();

		} );
		const extras = pitExtras( params, fit );
		useFastRaycast( extras );
		drawnAfterGround( extras );
		// The fence stays in view outside build mode as before (models.js showOrHide).
		extras.visible = old.visible;
		content.add( extras );

	}

	const anchor = new Vector3();
	function refreshLabel( entry ) {

		const { state } = entry;
		const design = designs.get( entry );
		if ( design?.label ) {

			const { text, anchor: at } = design.label( cutOf( entry ) );
			labels.set( entry, text, anchor.copy( at ) );
			return;

		}

		if ( entry.kind === EXCAVATION ) {

			const rim = designs.get( entry )?.rim ?? state.up;
			// Over the middle of the top of the cut, and each side's number at the middle of its top
			// edge, with the compass point it faces.
			const top = topOf( entry.params );
			const frame = pitFrame( state );
			const at = ( u, v, up ) => {

				const { east, north } = pitToEnu( frame, u, v );
				return new Vector3( - east, rim + up, north );

			};
			const [ u, v ] = [ ( top.u0 + top.u1 ) / 2, ( top.v0 + top.v1 ) / 2 ];
			labels.set( entry, `Excavation · ${ format( cutOf( entry ) ) } m³ cut`, anchor.copy( at( u, v, 1.2 ) ) );
			const out = SIDE_LABEL_OUT;
			const middles = [ [ u, top.v1 + out ], [ top.u1 + out, v ], [ u, top.v0 - out ], [ top.u0 - out, v ] ];
			labels.sides( entry, entry.params.points ? [] : middles.map( ( [ su, sv ], i ) => ( { text: `${ i + 1 } · ${ sideCompass( state.heading, i + 1 ) }`, anchor: at( su, sv, SIDE_LABEL_HEIGHT ) } ) ) );
			return;

		}

		const material = pileMaterial( entry );
		const volume = fillOf( entry );
		const top = designs.get( entry )?.solved?.top ?? state.up;
		labels.set( entry, `${ material.name } · ${ format( volume ) } m³ · ${ format( volume * material.density ) } t`, anchor.set( - state.east, top + 1, state.north ) );

	}

	// How deep the finished pit's deepest side is, from the highest ground it cuts into down to
	// its floor (m), or null before the ground is in. The floor is one level, the set depth below
	// the lowest ground round the pit, so where the ground rises across it the uphill side is
	// deeper than that, and the shoring and checks, which go by the set depth, understate it.
	function deepestSide( entry ) {

		const design = designs.get( entry );
		if ( ! design?.frame ) return null;
		const floor = design.rim - design.final.depth;
		const { minX, maxX, minZ, maxZ } = design.bounds();
		const step = Math.max( CELL, ( maxX - minX ) / 60, ( maxZ - minZ ) / 60 );
		let top = - Infinity;
		for ( let x = minX; x <= maxX; x += step ) for ( let z = minZ; z <= maxZ; z += step ) {

			const ground = terrain.groundAt( x, z );
			if ( ground !== null && design.heightFinal( x, z ) < ground - 0.01 ) top = Math.max( top, ground );

		}

		return top > - Infinity ? top - floor : null;

	}

	// A warning where the deepest side is well over the set depth.
	function slopingText( entry ) {

		const deepest = deepestSide( entry );
		const { depth } = entry.params;
		if ( deepest === null || deepest < depth + 0.3 ) return '';
		const deep = `${ deepest.toFixed( 1 ) } m`;
		const over = deepest > SAFE_DEPTH && depth <= SAFE_DEPTH ? ` That is over ${ SAFE_DEPTH } m, where the sides need sloping or support.` : '';
		return `The ground rises across this pit: the floor is ${ depth } m below the lowest ground round it, so its deepest side is about ${ deep }. The cut includes that, but the shoring, support levels and checks here are for ${ depth } m.${ over } Flatten the ground first, or plan the sides for ${ deep }.`;

	}

	// --- actions -----------------------------------------------------------------------------

	// Deepen the pit from the ground to its full depth.
	function dig( entry ) {

		anims.set( entry, { t: 0, duration: DIG_TIME } );
		touch( entry );

	}

	// Grow the pile from nothing, with material falling onto it.
	function pour( entry ) {

		anims.set( entry, { t: 0, duration: POUR_TIME } );
		terrain.touch( entry );
		stream.start( entry, pourSource( entry ) );

	}

	// A pile of what came out of the pit, swollen, beside the longer side of the top of the cut and
	// clear of the rim. Returns the new stockpile entry.
	async function spoil( entry ) {

		const anim = anims.get( entry );
		if ( anim ) anim.t = anim.duration;
		terrain.touch( entry );
		terrain.flush();
		const loose = cutOf( entry ) * SWELL;
		if ( loose < 0.5 ) {

			toast( 'Nothing to pile up: this excavation hasn\'t cut into the ground.' );
			return null;

		}

		// The top of the cut: the rectangle itself for a pit drawn by its top.
		const { geom } = designOf( entry.params );
		const top = topBox( geom );
		const [ width, length ] = [ top.u1 - top.u0, top.v1 - top.v0 ];
		const { heading } = entry.state;
		const beside = length >= width;
		// Beside a long side that's sloped or stepped where there's one: a pile beside shoring loads
		// it (WorkSafeBC 20.86). Right or front first, as before.
		const shored = n => ! geom.polygon && [ 'wall', 'trench' ].includes( geom.sides[ n - 1 ].method );
		const [ first, other ] = beside ? [ 2, 4 ] : [ 1, 3 ];
		// Never across the access ramp, which comes up through the front (rampOf).
		const ramp = entry.params.access === 'ramp';
		let far = ramp && ! beside ? false : ! shored( first ) || shored( other );
		// A polygon's ramp comes up across its floor's longest edge, wherever that is: the pile goes
		// on the side of the box round the top further from where the ramp reaches the top.
		if ( geom.polygon ) {

			const end = ramp ? rampOf( entry.params, geom )?.top : null;
			far = ! end || ( beside ? Math.abs( end[ 0 ] - top.u1 ) > Math.abs( end[ 0 ] - top.u0 ) : Math.abs( end[ 1 ] - top.v1 ) > Math.abs( end[ 1 ] - top.v0 ) );

		}

		const long = Math.max( width, length );
		const frame = pitFrame( entry.state );
		return spoilBeside( { loose, long, short: Math.min( width, length ), place: clear => {

			// Out past the right side of the top, or its front, level with the middle of that side.
			const [ u, v ] = beside ? [ far ? top.u1 + clear : top.u0 - clear, ( top.v0 + top.v1 ) / 2 ] : [ ( top.u0 + top.u1 ) / 2, far ? top.v1 + clear : top.v0 - clear ];
			return { ...pitToEnu( frame, u, v ), heading: beside ? heading : ( heading + 90 ) % 360 };

		} } );

	}

	// A pile of `loose` m³ of dug soil beside a cut: a windrow `long` m long (no longer than a pile
	// may be) beside a trench, or wherever a cone would be wider than that, else a cone; one too big
	// for a cone a windrow after all. place( clear ) says where its middle goes, `clear` m out
	// from the top of the cut (2 m from its foot), and which way it runs ({ east, north, heading }).
	// The toast says what one pile can't hold. Returns the new stockpile entry.
	async function spoilBeside( { loose, long, short = 0, place } ) {

		const soil = findMaterial( 'soil' );
		const tan = Math.tan( soil.repose * DEG );
		// A windrow along a trench or wherever a cone would be wider than the pit is long, else a cone.
		const radius = coneRadius( loose, tan );
		// No longer than a pile may be (normalizePile), so one beside a trench longer than that is
		// made wide enough to hold it all, or says what's left over.
		let ridgeLength = Math.min( MAX_SIZE, long );
		let ridge = long >= 2 * short || 2 * radius > long ? ridgeWidth( loose, ridgeLength, tan ) : null;
		if ( ! ridge && loose > MAX_VOLUME ) {

			// More than a cone may hold: a windrow after all, longer than the pit if it would
			// otherwise have to be wider than long, up to the longest a pile may be.
			ridgeLength = Math.min( MAX_SIZE, Math.max( long, Math.cbrt( 6 * loose / tan ) ) );
			ridge = ridgeWidth( loose, ridgeLength, tan ) ?? ridgeLength;

		}

		const held = ridge ? ridgeVolume( ridge, ridgeLength, tan ) : loose;
		if ( held < loose - 0.5 ) toast( `The spoil pile holds ${ format( held ) } m³; the other ${ format( loose - held ) } m³ needs another pile.` );
		const params = ridge ? { material: soil.id, shape: 'ridge', width: round( ridge, 2 ), length: round( ridgeLength, 2 ) } : { material: soil.id, shape: 'cone', volume: round( loose, 1 ) };
		const clear = 2 + ( ridge ? ridge / 2 : radius );
		const at = place( clear, ridge );
		const pile = await models.load( {
			kind: STOCKPILE,
			params,
			east: round( at.east, 2 ),
			north: round( at.north, 2 ),
			heading: at.heading,
			up: null,
		} );
		pour( pile );
		sidebar.select( pile );
		return pile;

	}

	// Where the material drops from, worked out afresh for every rock, so the stream follows the
	// pile when it's moved, turned or changed while it pours.
	function pourSource( entry ) {

		const colour = new Color( pileMaterial( entry ).colour );
		const axis = new Vector3();
		const point = new Vector3();
		return {
			colour,
			emitter: time => {

				const { state, params } = entry;
				const material = pileMaterial( entry );
				const tan = Math.tan( material.repose * DEG );
				const base = designs.get( entry )?.solved?.base ?? state.up;
				const cap = params.maxHeight > 0 ? params.maxHeight : Infinity;
				const height = params.shape === 'cone' ? coneRadius( params.volume, tan ) * tan : Math.min( Math.min( params.width, params.length ) / 2 * tan, cap );
				// Along a ridge the drop point sweeps back and forth, like a moving conveyor.
				const rad = state.heading * DEG;
				if ( params.length >= params.width ) axis.set( - Math.sin( rad ), 0, Math.cos( rad ) );
				else axis.set( - Math.cos( rad ), 0, - Math.sin( rad ) );
				const sweep = params.shape === 'ridge' ? Math.abs( params.length - params.width ) / 2 : 0;
				colour.set( material.colour );
				return point.set( - state.east, base + height + 3, state.north ).addScaledVector( axis, sweep * Math.sin( time * 1.3 ) );

			},
		};

	}

	onUpdate( dt => {

		for ( const [ entry, anim ] of anims ) {

			anim.t += dt;
			if ( anim.t >= anim.duration ) {

				anims.delete( entry );
				stream.stop( entry );

			}

			touch( entry );

		}

		terrain.update( dt );
		stream.update( dt );
		labels.update();

	} );

	// The poly over a pile: as drawn (its draped area and the weights placed), or worked out on flat
	// ground while it isn't drawn (hidden).
	function pileSheetText( entry ) {

		const { params } = entry;
		if ( ! params.poly ) return '';
		const drawn = poly?.sheetOf( entry );
		const tan = reposeTan( params );
		const flat = pileSheet( params, tan, params.polyRoll );
		const area = drawn?.area ?? flat.area;
		const edge = params.shape === 'ridge' ? 2 * ( params.width + params.length ) + 2 * Math.PI * POLY.skirt : 2 * Math.PI * ( coneRadius( params.volume, tan ) + POLY.skirt );
		const weights = drawn?.weights ?? weightsFor( { edge, seams: area / seamSpacing( params.polyRoll ) }, params.polyWeights );
		return polyText( area, params, weights, drawn?.rolls ?? flat.rolls );

	}

	// A pit's poly lining: each part's area (liningAreas), and the weights and rolls as drawn, or
	// while it isn't drawn the weights along the top of the cut (or round the floor) and the seams,
	// and the rolls from its area, with waste allowed for.
	function pitSheetText( entry ) {

		const { params } = entry;
		if ( ! params.poly || params.poly === 'none' ) return '';
		const design = designOf( params );
		const areas = liningAreas( design, params.poly );
		const area = areas.floor + areas.walls + areas.anchor;
		const parts = [ [ 'floor', areas.floor ], [ 'walls', areas.walls ], [ 'anchor', areas.anchor ] ].filter( ( [ , a ] ) => a > 0 ).map( ( [ name, a ] ) => `${ name } ${ format( a ) } m²` );
		const drawn = poly?.sheetOf( entry );
		let weights = drawn?.weights;
		if ( weights === undefined ) {

			const shape = outlines( design.geom );
			const round = loops => loops.reduce( ( sum, loop ) => sum + perimeter( loop ), 0 );
			const floor = design.geom.polygon ? round( shape.floorLoops ) : shape.floorSize ? 2 * ( shape.floorSize.width + shape.floorSize.length ) : 0;
			const edge = params.poly === 'floor' ? floor : areas.anchor / POLY.anchor + 2 * Math.PI * POLY.anchor;
			weights = weightsFor( { edge, seams: area / seamSpacing( params.polyRoll ) }, params.polyWeights );

		}

		const lined = area > 0 ? `${ parts.join( ', ' ) }: ${ polyText( area, params, weights, drawn?.rolls ) }` : 'nothing to line';
		const skipped = areas.skipped > 0 ? ` The shored faces (${ format( areas.skipped ) } m²) aren't lined: the shoring holds them.` : '';
		return `${ lined }.${ skipped }`;

	}

	// Trench boxes, sheet piles... drawn in pits that have them (after the listeners above, so
	// their rims are up to date).
	const shoring = setUpShoring( { scene, models, terrain, layers, kind: EXCAVATION, rimOf: entry => designs.get( entry )?.rim } );
	// Poly sheeting over piles and lining pits, after the designs are in step.
	poly = setUpPoly( { scene, terrain, models, layers, designs, onUpdate, refresh: entry => panel.refresh( entry ), kinds: { pile: STOCKPILE, pit: EXCAVATION } } );
	// The section view and quantities, after the shoring, which they show cut away.
	setUpSection( { scene, camera, renderer, canvas, controls, models, terrain, layers, panel, onUpdate, toast, kind: EXCAVATION, designs, rimOf: entry => designs.get( entry )?.rim, getSelected: () => sidebar.getSelected?.() } );

	// Trenches dug along a path (trenches.js): their own kind and tool, digging through these designs.
	const trenches = setUpTrenches( {
		scene,
		camera,
		canvas,
		models,
		sidebar,
		panel,
		terrain,
		designs,
		dig,
		// The dig finished at once and the terrain brought up to date (before a spoil pile).
		settle: entry => {

			const anim = anims.get( entry );
			if ( anim ) anim.t = anim.duration;
			touch( entry );
			terrain.flush();

		},
		spoilBeside,
		cutOf,
		toast,
		register: ( kind, maker ) => makers.set( kind, maker ),
		// The ground's walls straight up behind a shored trench's shoring (shoring-ground.js).
		shoreGround: shoring.ground,
	} );
	// Manholes, catch basins, vaults and handholes in their pits (manholes.js), which trench ends join.
	const manholes = setUpManholes( {
		models,
		sidebar,
		panel,
		designs,
		dig,
		cutOf,
		pitDesign,
		// A trench joined to a manhole that moved or changed takes its levels afresh.
		refresh: entry => designs.has( entry ) && sync( entry ),
		register: ( kind, maker ) => makers.set( kind, maker ),
		trenches,
		toast,
		// The ground's walls straight up behind a shored pit's shoring (shoring.js addGroundSource).
		shoreGround: shoring,
	} );

	// Footings, walls, slabs and columns with their forms and bars (concrete.js), on the ground as
	// it's dug.
	// The project's datum (the site point's EL), and existing structures that new pours stand on,
	// are cast against and are dowelled into.
	const datum = setUpDatum( { layout, getSidebar: () => sidebar, toast } );
	const existing = setUpExisting( { scene, camera, canvas, models, sidebar, panel, datum, toast } );
	const concrete = setUpConcrete( { scene, camera, canvas, models, sidebar, panel, terrain, layers, toast, datum, existing } );
	existing.addTool();
	// Anchor rods follow the pour they're set in, columns and walls the footing they stand on.
	setUpFollowing( models );
	// Anchor rods set in a pour's top (embed.js), their tool after the existing structure's.
	const embeds = setUpEmbeds( { models, panel, sidebar, camera, datum, concrete, existing, toast } );
	embeds.addTool();

	// Extruded pours (any outline, steps, chamfers), after the existing structures.
	const extrude = setUpExtrude( { scene, camera, canvas, models, sidebar, datum, toast, concrete, existing } );
	extrude.addTool();

	// For tests and for other features (the excavator) to build on.
	if ( window.twin ) Object.assign( window.twin, { terrain, earthworks: { dig, pour, spoil, designs, anims, labels, stream }, trenches, manholes, concrete, existing, embeds, extrude, datum } );
	return { terrain, dig, pour, spoil, designs, trenches, manholes, concrete, existing, embeds, extrude, datum };

}

// --- designs: what an excavation or a stockpile does to the ground ----------------------------

// rimUnder( rect, around, up ): the ground the pit's rim starts from (terrain.rimUnder).
// The surface is the design's (excavation-design.js depthAt): each side sloped, benched or cut
// vertical, as deep as the dig stage shown, and p (0..1) of that while the dig animation plays.
// For pits saved before sides had methods it is exactly the surface they had.
// paramsOf( entry ): the excavation params it digs (a manhole's pit's, worked out from the manhole).
export function pitDesign( entry, { order, progress, rimUnder, paramsOf = e => e.params } ) {

	const g = {};
	return {
		type: 'cut',
		top: CUT,
		order,
		refresh() {

			const { state } = entry;
			const params = paramsOf( entry );
			const design = planExcavation( params );
			g.frame = pitFrame( state );
			g.stage = design.stage;
			// While rakers wait to go in, a berm is left against their walls.
			g.geom = geometryAtStage( design.geom, design.plan, design.stage );
			g.final = design.geom;
			g.ramp = rampOf( params, design.geom );
			g.rampFinal = g.ramp;
			// Round the top of the cut: the rectangle itself for a pit drawn by its top, and wider
			// than the floor for one drawn by its floor, by the larger of each pair of sides.
			// One drawn by its points: the box round the top of its cut, which can be off its middle.
			const { hw, hl, margin } = cutBounds( design.geom );
			if ( design.geom.polygon ) {

				const top = topBox( design.geom );
				const at = pitToEnu( g.frame, ( top.u0 + top.u1 ) / 2, ( top.v0 + top.v1 ) / 2 );
				g.rect = rectFrame( at.east, at.north, state.heading, ( top.u1 - top.u0 ) / 2, ( top.v1 - top.v0 ) / 2 );

			} else g.rect = rectFrame( state.east, state.north, state.heading, hw, hl );
			g.margin = margin;
			// Inside a flatten area the ground is the area's floor, which is what the terrain digs
			// into there; from the original ground (the roofs of what was cleared, say) the pit
			// would be too shallow to reach it. In a graded one, or on its batters, it's that graded
			// ground, built up or dug down (terrain.rimUnder).
			const around = rectFrame( g.rect.east, g.rect.north, state.heading, g.rect.hw + RIM_REACH, g.rect.hl + RIM_REACH );
			g.rim = rimUnder( g.rect, around, state.up );

		},
		get rim() {

			return g.rim;

		},
		// The pit's frame, its geometry as dug at the stage shown, finished, and that stage.
		get frame() {

			return g.frame;

		},
		get geom() {

			return g.geom;

		},
		get final() {

			return g.final;

		},
		get stage() {

			return g.stage;

		},
		bounds: () => rectBounds( g.rect, g.margin ),
		// Infinity (the rim less -Infinity) where it isn't cut at all.
		// The access ramp, if any, is left standing in the cut: no deeper than it is there.
		height: ( x, z ) => {

			const [ u, v ] = toPit( g.frame, x, z );
			const dig = g.stage.dig * progress( entry );
			const depth = depthAt( g.geom, u, v, dig );
			const ramp = depth > 0 ? rampDepth( g.ramp, u, v, dig ) : null;
			return g.rim - ( ramp === null ? depth : Math.min( depth, ramp ) );

		},
		heightFinal: ( x, z ) => {

			const [ u, v ] = toPit( g.frame, x, z );
			const depth = depthAt( g.final, u, v, g.final.depth );
			const ramp = depth > 0 ? rampDepth( g.rampFinal, u, v, g.final.depth ) : null;
			return g.rim - ( ramp === null ? depth : Math.min( depth, ramp ) );

		},
		inside: ( x, z, ground ) => insideAt( g.geom, ...toPit( g.frame, x, z ), ground - g.rim ),
	};

}

function pileDesign( entry, { order, progress } ) {

	const g = {};
	// Where and what the pile was at the last refresh (not its height, which follows the ground).
	const placement = () => JSON.stringify( [ entry.state.east, entry.state.north, entry.state.heading, savePoly( { ...entry.params, poly: false } ) ] );
	let placed = null;
	const design = {
		type: 'fill',
		order,
		solved: null,
		top: 0,
		material: entry.params.material,
		// Whether it has been moved or changed since the last refresh (its poly cover isn't the pile).
		reshaped: () => placed !== null && placement() !== placed,
		refresh() {

			placed = placement();
			const { state, params } = entry;
			const material = findMaterial( params.material );
			Object.assign( g, rectFrame( state.east, state.north, state.heading, params.width / 2, params.length / 2 ), {
				cone: params.shape === 'cone',
				volume: params.volume,
				cap: params.maxHeight,
				tan: Math.tan( material.repose * DEG ),
			} );
			design.top = materialIndex( material );
			design.material = material.id;

		},
		bounds() {

			if ( ! g.cone ) return rectBounds( g, RIDGE_TOE + CELL );
			const reach = coneReach( g );
			return { minX: - g.east - reach, maxX: - g.east + reach, minZ: g.north - reach, maxZ: g.north + reach };

		},
		solve( nodes ) {

			const f = progress( entry );
			design.solved = null;
			if ( f <= 0 ) return null;
			return g.cone ? solveCone( g, nodes, f, design ) : solveRidge( g, nodes, f, design );

		},
	};
	return design;

}

// A cone spreads further where the ground falls away (into a pit); this far at most.
function coneReach( g ) {

	return 2 * coneRadius( g.volume, g.tan ) + 3;

}

// The cone, at the material's angle of repose, whose apex is just high enough that it adds the
// poured volume above whatever is under it (found by bisection). Only what is connected to its
// middle counts, so its sides don't come up again in a pit beyond its foot.
function solveCone( g, { ni, count, x, z, before, cellArea }, f, design ) {

	const target = g.volume * f;
	const reach = coneReach( g );
	const cx = - g.east;
	const cz = g.north;
	const drop = new Float32Array( count );
	let lo = Infinity;
	let middle = 0;
	for ( let n = 0; n < count; n ++ ) {

		const d = Math.hypot( x[ n ] - cx, z[ n ] - cz );
		drop[ n ] = d <= reach ? d * g.tan : Infinity;
		if ( d < Math.hypot( x[ middle ] - cx, z[ middle ] - cz ) ) middle = n;
		if ( before[ n ] + drop[ n ] < lo ) lo = before[ n ] + drop[ n ];

	}

	if ( ! Number.isFinite( lo ) ) return null;
	const thickness = apex => n => apex - drop[ n ] - before[ n ];
	const added = apex => spread( ni, count, [ middle ], thickness( apex ) ).total * cellArea;
	let hi = lo + 1;
	for ( let i = 0; i < 40 && added( hi ) < target; i ++ ) hi = lo + ( hi - lo ) * 2;
	for ( let i = 0; i < 50; i ++ ) {

		const mid = ( lo + hi ) / 2;
		if ( added( mid ) < target ) lo = mid;
		else hi = mid;

	}

	const apex = ( lo + hi ) / 2;
	const { mask } = spread( ni, count, [ middle ], thickness( apex ) );
	const tops = new Float32Array( count ).fill( - Infinity );
	let height = 0;
	const under = [];
	for ( let n = 0; n < count; n ++ ) {

		if ( ! mask[ n ] ) continue;
		tops[ n ] = apex - drop[ n ];
		height = Math.max( height, tops[ n ] - before[ n ] );
		under.push( before[ n ] );

	}

	design.solved = { top: apex, base: median( under ) ?? lo, height };
	return tops;

}

// A hip-roofed pile filling the rectangle at the angle of repose, flat on top at its max height,
// standing on the middle height of the ground under it. While pouring it grows from the middle.
// Its sides run on down where the ground falls away, as long as they stay connected to it.
function solveRidge( g, { ni, count, x, z, before }, f, design ) {

	const s = Math.cbrt( f );
	const cap = g.cap > 0 ? g.cap * s : Infinity;
	const under = [];
	const inside = new Float32Array( count );
	const seeds = [];
	for ( let n = 0; n < count; n ++ ) {

		inside[ n ] = insideRect( g, x[ n ], z[ n ], g.hw * s, g.hl * s );
		if ( Number.isNaN( before[ n ] ) ) continue;
		if ( insideRect( g, x[ n ], z[ n ] ) >= 0 ) under.push( before[ n ] );
		if ( inside[ n ] >= 0 ) seeds.push( n );

	}

	const base = median( under ) ?? 0;
	const top = n => inside[ n ] >= - RIDGE_TOE ? base + Math.min( cap, g.tan * inside[ n ] ) : - Infinity;
	const { mask } = spread( ni, count, seeds, n => top( n ) - before[ n ] );
	const tops = new Float32Array( count ).fill( - Infinity );
	let height = 0;
	for ( let n = 0; n < count; n ++ ) {

		if ( ! mask[ n ] ) continue;
		tops[ n ] = top( n );
		height = Math.max( height, tops[ n ] - before[ n ] );

	}

	design.solved = { top: base + Math.min( cap, g.tan * Math.min( g.hw, g.hl ) * s ), base, height };
	return tops;

}

// What a ridge `width` x `length` holds at the angle whose tangent is `tan`: a hip roof,
// tan W² (3L - W) / 12.
function ridgeVolume( width, length, tan ) {

	return tan * width * width * ( 3 * length - width ) / 12;

}

// The width of a ridge `length` long holding `volume` at the angle whose tangent is `tan`, or
// null if it would have to be wider than long.
function ridgeWidth( volume, length, tan ) {

	if ( ridgeVolume( length, length, tan ) < volume ) return null;
	let lo = 0;
	let hi = length;
	for ( let i = 0; i < 50; i ++ ) {

		const mid = ( lo + hi ) / 2;
		if ( ridgeVolume( mid, length, tan ) < volume ) lo = mid;
		else hi = mid;

	}

	return hi;

}

// --- params -----------------------------------------------------------------------------------

// An excavation's design, worked out once for each set of params (excavation-design.js).
const designOf = params => planExcavation( params );
const sidesWhere = ( params, test ) => designOf( params ).geom.sides.some( test );
// A pit drawn by its points is cut alike all round (sloped, vertical at 0, or stepped), or edge by
// edge.
const edgesWhere = ( params, test ) => designOf( params ).geom.edges?.some( test ) ?? false;
const anySloped = params => params.points ? params.method === 'slope' || edgesWhere( params, edge => edge.method === 'slope' ) : sidesWhere( params, side => side.method === 'slope' );
const anyBenched = params => params.points ? params.method === 'bench' || edgesWhere( params, edge => edge.method === 'bench' ) : sidesWhere( params, side => side.method === 'bench' );
const anyWall = params => designOf( params ).plan.walls.length > 0;
const levelTypes = params => Object.values( designOf( params ).plan.sideTypes );
// Some wall is tied back, or would be but for 'no room for tiebacks'.
const couldTieBack = params => levelTypes( params ).includes( 'tiebacks' ) || Object.keys( designOf( params ).plan.fallback ?? {} ).length > 0;
// A pit that still has the first shoring's single waler (a layout saved before support levels).
const classic = params => params.bracing === 'classic' && params.method === 'shore' && ( params.support === 'sheet-piles' || params.support === 'soldier-piles' );
const stagesOf = params => designOf( params ).stages;

// A rectangle, or any shape by its points (as flatten areas offer it).
const SHAPES = { rectangle: 'rect', 'by points (any shape)': 'points' };

// The P panel, in this order: the size (also in the toolbar's Size editor), what the rectangle
// is, how the sides are cut (all alike, or each side its own way in a sub-folder, named by which
// way each faces), then what that way needs: the shoring system, the soil and slope, the benches,
// the support levels for walls, the groundwater, and the dig stage shown.
// A pit's way down (pit-access.js), as the P panel offers it.
const ACCESS = { none: 'none', 'ramp (1:8, 5 m wide, from the front)': 'ramp', 'stair tower': 'stairs', 'hoist (lift)': 'hoist' };
const WALLED_ACCESS = Object.fromEntries( Object.entries( ACCESS ).filter( ( [ , value ] ) => value !== 'ramp' ) );
// A pit drawn by its points has no front: its ramp comes up the floor's longest edge (polygonRamp).
const POLYGON_ACCESS = Object.fromEntries( Object.entries( ACCESS ).map( ( [ label, value ] ) => [ value === 'ramp' ? 'ramp (1:8, 5 m wide, from the longest side)' : label, value ] ) );
// Whether side 1, the front, which a ramp comes up through, is shored or boxed. (A pit drawn by
// its points has no front: its ramp comes up the floor's longest edge.)
const frontShored = params => ! params.points && [ 'wall', 'trench' ].includes( designOf( params ).geom.sides[ 0 ].method );
const isPolygon = params => !! params.points;
const isRect = params => ! params.points;
// Hydraulic shores are a rail pair across a trench: a shaped pit has none to put them across.
const POLYGON_SYSTEMS = Object.fromEntries( Object.entries( SYSTEM_OPTIONS ).filter( ( [ , id ] ) => id !== 'hydraulic' ) );
// Switching shape: a rectangle's points go back-left, back-right, front-right, front-left
// (rectPoints), so its edges are its back, right, front and left sides, and a rectangle from four
// edges takes them back. From any other number of edges, every side is cut as the first edge was.
// A rectangle's side can't be a trench system on its own: slide rail or trench boxes there become
// sheet piles, as for a rectangle cut side by side (methodPatch).
const EDGE_SIDES = [ 3, 2, 1, 4 ];
const SIDE_METHODS_VALUES = Object.values( SIDE_METHODS );
const asSide = value => SIDE_METHODS_VALUES.includes( value ) ? value : DEFAULT_WALL;
function shapePatch( value, params ) {

	if ( value === 'points' ) {

		const p = normaliseExcavation( params );
		return { points: rectPoints( params ), ...( p.method === 'sides' ? { edges: EDGE_SIDES.map( n => p[ `side${ n }` ] ) } : {} ) };

	}

	const edges = params.edges;
	const sides = ! edges ? {} : Object.fromEntries( EDGE_SIDES.map( ( n, i ) => [ `side${ n }`, asSide( edges.length === 4 ? edges[ i ] : edges[ 0 ] ) ] ) );
	return { points: null, edges: null, ...boxRound( params.points ), ...sides };

}

// The P panel's poly fields, the first a tick box (a pile's) or a choice (a pit's lining), the
// others shown while `on` says it's on.
const POLY_FIELDS = ( first, on ) => [
	typeof first === 'string' ? { key: 'poly', label: first, section: 'Poly', undoable: true } : { ...first, section: 'Poly', undoable: true },
	{ key: 'polyColour', label: 'poly colour', options: COLOUR_OPTIONS, section: 'Poly', undoable: true, when: on },
	{ key: 'polyWeights', label: 'held down with', options: WEIGHT_OPTIONS, section: 'Poly', undoable: true, when: on },
	{ key: 'polyRoll', label: 'rolls (6 mil)', options: ROLL_OPTIONS, section: 'Poly', undoable: true, when: on },
];

const PIT_FIELDS = [
	// A rectangle, or shaped by its points (a handle on each, handles.js), which start at its
	// corners. Back to a rectangle, it's the box round them, with the same depth and sides, shored
	// as it was (shapePatch).
	{ key: 'shape', label: 'shape', options: SHAPES, size: true, wide: true, undoable: true, get: params => params.points ? 'points' : 'rect', patch: shapePatch },
	// Its points by the numbers (placement.js): east and north, each edge's length and each corner's
	// angle, to type in, and points added mid-edge or taken out; cut edge by edge, how each edge is.
	{
		key: 'points',
		label: 'points (E, N from the site point)',
		type: 'points',
		size: true,
		when: isPolygon,
		edges: {
			label: 'cut',
			options: EDGE_METHODS,
			when: params => params.method === 'sides',
			value: ( params, i ) => params.edges?.[ i ] ?? 'slope',
			patch: ( params, i, value ) => ( { ...params, edges: params.points.map( ( _, j ) => j === i ? value : params.edges?.[ j ] ?? 'slope' ) } ),
		},
	},
	{ key: 'width', label: 'width (m)', min: 1, step: 0.5, size: true, when: isRect },
	{ key: 'length', label: 'length (m)', min: 1, step: 0.5, size: true, when: isRect },
	{ key: 'depth', label: 'depth (m)', min: 0.1, step: 0.1, size: true },
	{ key: 'outline', label: params => params.points ? 'the points are' : 'the rectangle is', options: OUTLINES },
	// Sloped and shored follow the support, so picking one sets that too.
	// (A shaped pit cut per side is cut edge by edge: each edge's way is in the points table.)
	{ key: 'method', label: 'sides', options: METHODS, patch: methodPatch },
	...[ 1, 2, 3, 4 ].map( n => ( {
		key: `side${ n }`,
		label: ( params, entry ) => sideLabel( entry.state.heading, n ),
		options: SIDE_METHODS,
		group: 'each side',
		when: params => isRect( params ) && params.method === 'sides',
	} ) ),
	{ key: 'support', label: 'system', options: SYSTEM_OPTIONS, when: params => isRect( params ) && params.method === 'shore' },
	{ key: 'support', label: 'system', options: POLYGON_SYSTEMS, when: params => isPolygon( params ) && params.method === 'shore' },
	{ key: 'ends', label: 'ends', options: ENDS, when: params => isRect( params ) && params.method === 'shore' && ( params.support === 'trench-box' || params.support === 'hydraulic' ) },
	{ key: 'soil', label: 'soil (WorkSafeBC)', options: SOIL_OPTIONS },
	// The slope in use, whichever way it's set.
	{ key: 'slopeBy', label: params => `slope (${ ratio( slopeOf( params ) ) })`, options: SLOPE_FROM, when: anySloped },
	{ key: 'slope', label: 'slope (h : v)', min: 0, max: 4, step: 0.05, when: params => anySloped( params ) && params.slopeBy === 'custom' },
	// 0 works them out (risers up to 1.2 m, benches 1.5 times as wide): the label says what to.
	{ key: 'benchHeight', label: params => autoLabel( 'bench height', params.benchHeight, benchOf( params )?.rise ), min: 0, step: 0.1, when: anyBenched },
	{ key: 'benchWidth', label: params => autoLabel( 'bench width', params.benchWidth, benchOf( params )?.benchWidth ), min: 0, step: 0.1, when: anyBenched },
	{ key: 'bracing', label: 'support levels', options: CLASSIC_OPTIONS, when: params => anyWall( params ) && classic( params ) },
	// 'classic' anywhere else is worked out as suggested, so it shows as that.
	{ key: 'bracing', label: 'support levels', options: LEVEL_OPTIONS, get: params => params.bracing === 'classic' ? 'auto' : params.bracing, when: params => anyWall( params ) && ! classic( params ) },
	// Blank for the suggested levels, which show greyed in the box.
	{ key: 'levels', label: 'levels (m down)', type: 'text', placeholder: params => designOf( params ).plan.levels.map( z => String( z ) ).join( ', ' ), when: params => anyWall( params ) && ! [ 'none', 'classic' ].includes( designOf( params ).plan.type ) },
	// The sides (edges) with no room behind them for tiebacks, a neighbour's foundations or a street's
	// services there: struts across or rakers instead, as one step to undo. Shown while some wall is,
	// or would be, tied back.
	{ key: 'noTiebacks', label: params => `no room for tiebacks (${ params.points ? 'edges' : 'sides' })`, type: 'text', placeholder: 'e.g. 2, 4 or all', undoable: true, when: params => anyWall( params ) && couldTieBack( params ) },
	// How many levels (the count is used when no levels are typed) and how far apart the supports
	// stand along each wall: 0 for what's suggested, which the label says.
	{ key: 'levelCount', label: params => params.levelCount > 0 ? 'number of levels (0 = auto)' : `number of levels (0 = ${ designOf( params ).plan.levels.length })`, min: 0, max: 12, step: 1, when: params => anyWall( params ) && ! params.levels && ! [ 'none', 'classic' ].includes( designOf( params ).plan.type ) },
	{ key: 'spacing', label: params => autoLabel( 'support spacing', params.spacing, supportSpacing( { spacing: 0 }, designOf( params ).plan.type ) ), min: 0, step: 0.5, when: params => anyWall( params ) && ! [ 'none', 'classic' ].includes( designOf( params ).plan.type ) },
	// A pit from before keeps the toe its first shoring worked out.
	{ key: 'toe', label: params => autoLabel( 'embedment', params.toe, designOf( params ).plan.toe ), min: 0, step: 0.5, when: params => anyWall( params ) && ! classic( params ) },
	{ key: 'rakerAngle', label: 'raker angle (°)', min: 30, max: 60, step: 1, when: params => levelTypes( params ).includes( 'rakers' ) },
	{ key: 'anchorAngle', label: 'tieback angle (° down)', min: 10, max: 45, step: 1, when: params => levelTypes( params ).includes( 'tiebacks' ) },
	{ key: 'bondLength', label: 'bond length (m)', min: 4.5, max: 12, step: 0.5, when: params => levelTypes( params ).includes( 'tiebacks' ) },
	{ key: 'groundwater', label: 'groundwater (m down)', min: 0, step: 0.1 },
	// The way down: an earth ramp from the front edge, a stair tower or a hoist in a back corner.
	{ key: 'access', label: 'access', options: ACCESS, when: params => isRect( params ) && ! frontShored( params ) },
	{ key: 'access', label: 'access', options: POLYGON_ACCESS, when: isPolygon },
	// A ramp up through the front would run into its shoring: slope or bench the front for one.
	{ key: 'access', label: 'access (a ramp needs the front unshored)', options: WALLED_ACCESS, when: frontShored },
	// A fence round the top of the cut, PIT_FENCE_BACK back from its edge (flatten.js's kinds).
	{ key: 'fence', label: 'fence round the pit', options: FENCES },
	{ key: 'gates', label: 'entrances (24 ft)', min: 0, max: 8, step: 1, when: params => params.fence !== 'none' },
	// Counted from 1, as the stage readout and the section count them. The finished pit is saved as
	// -1 and shown as the last step, so it stays finished when the stages change (another level, a
	// deeper floor). A pit with just before and after has no slider: the Show panel's Before /
	// After shows that.
	{
		key: 'stage',
		label: params => designOf( params ).stage.index === stagesOf( params ).length - 1 ? 'dig stage (finished)' : `dig stage (of ${ stagesOf( params ).length })`,
		min: 1,
		max: params => stagesOf( params ).length,
		step: 1,
		get: params => designOf( params ).stage.index + 1,
		patch: ( value, params ) => {

			const step = Math.round( value ) - 1;
			return { stage: step >= stagesOf( params ).length - 1 ? - 1 : step };

		},
		when: params => stagesOf( params ).length > 2,
	},
	// Lined with 6 mil poly (poly.js): its floor, its walls and an anchor strip past their tops, or
	// both; shored faces aren't lined.
	...POLY_FIELDS( { key: 'poly', label: 'poly lining (6 mil)', options: LINING_OPTIONS }, params => params.poly !== 'none' ),
];

// The P panel's headings for the fields (placement.js), in the order they come: the size, how the
// sides are cut and held (with the soil, which sets the slope), what's round the pit, and the dig;
// the poly lining has its own (POLY_FIELDS).
const PIT_SECTIONS = { shape: 'Size', points: 'Size', width: 'Size', length: 'Size', depth: 'Size', outline: 'Size', groundwater: 'Site', access: 'Site', fence: 'Site', gates: 'Site', stage: 'Dig & sections' };
for ( const field of PIT_FIELDS ) field.section = PIT_SECTIONS[ field.key ] ?? field.section ?? 'Sides & shoring';

// The floor, or how deep the sides meet when they do before the floor. Rounded to a micrometre
// first, so the figure is the one the first excavations worked out the other way round.
function floorText( params ) {

	const { geom } = designOf( params );
	// One drawn by its points: the floor's area, how far round, and the points (outlineText).
	if ( geom.polygon ) return outlineText( geom, 'floor' );
	const shape = outlines( geom );
	const metres = value => ( Math.round( value * 1e6 ) / 1e6 ).toFixed( 1 );
	if ( shape.floorSize ) return `${ metres( shape.floorSize.width ) } × ${ metres( shape.floorSize.length ) } m`;
	return `none: the sides meet ${ metres( shape.meets ) } m down`;

}

// The top's size and area (the pit's footprint); one drawn by its points, its area, how far round
// and the points.
function topText( params ) {

	const { geom } = designOf( params );
	if ( geom.polygon ) return outlineText( geom, 'top' );
	const { topSize } = outlines( geom );
	const area = topSize.width * topSize.length;
	return `${ topSize.width.toFixed( 1 ) } × ${ topSize.length.toFixed( 1 ) } m, ${ area >= 100 ? Math.round( area ).toLocaleString( 'en-CA' ) : area.toFixed( 1 ) } m²`;

}

// A field where 0 works the value out: what it works out to while it's 0.
function autoLabel( name, value, auto ) {

	return value > 0 || ! Number.isFinite( auto ) ? `${ name } (m, 0 = auto)` : `${ name } (0 = ${ Math.round( auto * 100 ) / 100 } m)`;

}

// The risers and benches stepped sides are cut to (all stepped sides alike).
function benchOf( params ) {

	const { geom } = designOf( params );
	if ( geom.polygon ) return geom.profile.method === 'bench' ? geom.profile : undefined;
	return geom.sides.find( side => side.method === 'bench' );

}

// The dig stage shown, unless the pit is finished.
function stageText( params ) {

	const { stages, stage } = designOf( params );
	return stage.index === stages.length - 1 ? '' : `${ stage.index + 1 } of ${ stages.length }: ${ stage.label }`;

}

// Beside the handle while resizing: the rectangle (the floor, and then the top, for a pit drawn by
// its floor), the depth and the cut from flat ground.
function resizeText( params ) {

	// One drawn by its points: its points, how far round and the area inside them, from the points
	// alone, as working out its cut takes too long to do at every move of a handle.
	if ( params.points ) return `${ params.outline === 'floor' ? 'floor ' : '' }${ params.points.length } points · ${ perimeter( params.points ).toFixed( 1 ) } m round · ${ Math.round( polygonArea( params.points ) ).toLocaleString( 'en-CA' ) } m² · ${ params.depth.toFixed( 1 ) } m deep`;
	const { geom } = designOf( params );
	const cut = `${ params.depth.toFixed( 1 ) } m deep · ≈ ${ format( cutVolume( geom ) ) } m³ cut`;
	if ( params.outline !== 'floor' ) return `${ footprintText( params ) } · ${ cut }`;
	return `floor ${ footprintText( params ) } · top ${ footprintText( outlines( geom ).topSize ) } · ${ cut }`;

}

function normalizePile( p ) {

	return {
		material: findMaterial( p.material )?.id ?? 'gravel',
		shape: p.shape === 'ridge' ? 'ridge' : 'cone',
		volume: clamp( p.volume, 0.5, MAX_VOLUME, 50 ),
		width: clamp( p.width, 1, MAX_SIZE, 8 ),
		length: clamp( p.length, 1, MAX_SIZE, 12 ),
		maxHeight: clamp( p.maxHeight, 0, 50, 0 ),
	};

}

function pileMaterial( entry ) {

	return findMaterial( entry.params.material ) ?? MATERIALS[ 0 ];

}

// '412 m² of 6 mil poly, 4 rolls (20 × 100 ft), 186 sandbags': the rolls its strips are cut from,
// or without them (`rolls` undefined) from its area, laps and POLY.waste: '3 rolls (20 × 100 ft,
// with 15% for waste)'.
function polyText( area, params, weights, rolls ) {

	const rough = rolls === undefined;
	if ( rough ) rolls = rollsFor( area, params.polyRoll ).rolls;
	return `${ format( area ) } m² of ${ POLY.mil } mil poly, ${ rolls } roll${ rolls === 1 ? '' : 's' } (${ rollLabel( params.polyRoll ) }${ rough ? `, with ${ Math.round( POLY.waste * 100 ) }% for waste` : '' }), ${ weights } ${ ( WEIGHTS[ params.polyWeights ] ?? WEIGHTS.sandbags ).label }`;

}

const isCone = params => params.shape === 'cone';
const isRidge = params => params.shape === 'ridge';
const reposeTan = params => Math.tan( ( findMaterial( params.material ) ?? MATERIALS[ 0 ] ).repose * DEG );
const footprintText = ( { width, length } ) => `${ width.toFixed( 1 ) } × ${ length.toFixed( 1 ) } m`;

// What a ridge filling width x length holds on flat ground, flat on top at `cap` (0 = none): the
// whole hip roof less the smaller one above the cap.
function ridgeHolds( width, length, tan, cap ) {

	const [ w, l ] = width <= length ? [ width, length ] : [ length, width ];
	const full = ridgeVolume( w, l, tan );
	if ( ! ( cap > 0 ) || cap >= w / 2 * tan ) return full;
	const inset = 2 * cap / tan;
	return full - ridgeVolume( w - inset, l - inset, tan );

}

function baseSize( entry, solved ) {

	const { params } = entry;
	if ( params.shape === 'ridge' ) return `${ params.width.toFixed( 1 ) } × ${ params.length.toFixed( 1 ) } m`;
	const tan = Math.tan( pileMaterial( entry ).repose * DEG );
	const height = solved ? solved.top - solved.base : 0;
	return `⌀ ${ ( 2 * height / tan ).toFixed( 1 ) } m`;

}

// --- build mode markers -----------------------------------------------------------------------

// The outline of the top of the cut and a see-through cap, to click and drag it by. A pit drawn by
// its floor has its floor outlined too, dashed; its top is round the floor, off centre when its
// sides differ. A pit drawn by its top (as all were before) has the marker it always had, so its
// footprint, and with it the ground it snaps to and its handles, are the same.
// An access ramp: its fall (run per metre down) and width (m), narrower in a narrow pit.
const RAMP_RUN = 8;
const RAMP_WIDTH = 5;
// Stairs and hoists stand this far in from the floor's edge (m): clear of shoring and its walers.
const ACCESS_CLEAR = 1.2;

// The ramp in a pit's frame: across u0..u1, from the top edge at v1 down to the floor at v1 - run,
// or null. Steeper than RAMP_RUN where the pit is too short for it. A polygon's: polygonRamp.
export function rampOf( params, geom ) {

	if ( params.access !== 'ramp' ) return null;
	if ( geom.polygon ) return polygonRamp( geom );
	const top = topBox( geom );
	const width = Math.min( RAMP_WIDTH, ( top.u1 - top.u0 ) * 0.6 );
	const run = Math.min( geom.depth * RAMP_RUN, ( top.v1 - top.v0 ) * 0.9 );
	const middle = ( top.u0 + top.u1 ) / 2;
	return { u0: middle - width / 2, u1: middle + width / 2, v1: top.v1, run };

}

// A polygon pit's ramp, left standing in the cut as a rectangle's is: square across the middle of
// the floor's longest edge (`edge`), coming up the way out from it (`dir`, [ u, v ]) to the top of
// the cut (`top`, the run of the sides out from the edge), from its foot (`foot`) `run` back in from
// there: RAMP_RUN to one, or steeper where the floor runs out first. { polygon, edge, dir, top, foot,
// width, run }, or null for no edge. With no floor (the sides meet before its depth) it comes down
// from the middle of the top's longest edge instead, into the cut as far as it goes.
function polygonRamp( geom ) {

	const loop = geom.floor ?? geom.top;
	if ( ! loop || loop.length < 3 ) return null;
	let best = null;
	for ( let k = 0; k < loop.length; k ++ ) {

		const a = loop[ k ], b = loop[ ( k + 1 ) % loop.length ];
		const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( ! best || length > best.length ) best = { a, b, length };

	}

	const { a, b, length } = best;
	const along = [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ];
	// Out of an anticlockwise loop: to the right of its way round.
	const dir = [ along[ 1 ], - along[ 0 ] ];
	const edge = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
	const out = geom.floor ? geom.profile.run : 0;
	const top = [ edge[ 0 ] + dir[ 0 ] * out, edge[ 1 ] + dir[ 1 ] * out ];
	// In from the top until the floor (or, with none, the cut) ends on the far side.
	const longest = geom.depth * RAMP_RUN;
	const step = 0.25;
	let reach = 0;
	let entered = ! geom.floor;
	for ( let s = step; s <= longest + step; s += step ) {

		const depth = depthAt( geom, top[ 0 ] - dir[ 0 ] * s, top[ 1 ] - dir[ 1 ] * s, geom.depth );
		const on = geom.floor ? depth >= geom.depth - 1e-6 : depth > 0;
		if ( on ) entered = true;
		else if ( entered ) break;
		reach = s;

	}

	const run = Math.max( step, Math.min( longest, geom.floor ? reach : reach * 0.9 ) );
	const foot = [ top[ 0 ] - dir[ 0 ] * run, top[ 1 ] - dir[ 1 ] * run ];
	return { polygon: true, edge, dir, top, foot, width: Math.min( RAMP_WIDTH, length * 0.6 ), run };

}

// How far below the rim the ramp is at (u, v), or null off it.
function rampDepth( ramp, u, v, depth ) {

	if ( ramp?.polygon ) {

		// In from its top end (s), and out to either side of its middle.
		const du = u - ramp.top[ 0 ], dv = v - ramp.top[ 1 ];
		const s = - ( du * ramp.dir[ 0 ] + dv * ramp.dir[ 1 ] );
		if ( Math.abs( du * ramp.dir[ 1 ] - dv * ramp.dir[ 0 ] ) > ramp.width / 2 || s < - 1 ) return null;
		return Math.min( depth, depth * Math.max( 0, s ) / ramp.run );

	}

	if ( ! ramp || u < ramp.u0 || u > ramp.u1 || v > ramp.v1 + 1 ) return null;
	return Math.min( depth, depth * Math.max( 0, ramp.v1 - v ) / ramp.run );

}

// A pit's fence stands this far back from the top of the cut (m): clear of its edge, as barriers
// round an excavation are kept.
const PIT_FENCE_BACK = 1;
// buildFence sets its line this far in from the outline it's given (flatten.js FENCE_INSET).
const FENCE_INSET = 0.3;
// A polygon's fence lines are straightened to this (m): its rounded corners turned in a panel or two.
const FENCE_TOLERANCE = 0.25;

// A polygon pit's fence lines, in its frame ([ [ u, v ], ... ] each), for buildFence: each outer
// loop of its top of the cut PIT_FENCE_BACK out (the largest first, which takes the entrances),
// and round each courtyard (a hole in the top) as far into it, all FENCE_INSET further out than
// that, since buildFence sets its line that far in. Traced once for each design (geom).
const fenceCache = new WeakMap();
function fenceLines( geom ) {

	if ( fenceCache.has( geom ) ) return fenceCache.get( geom );
	const tidy = loops => loops.map( loop => simplify( loop, FENCE_TOLERANCE ) ).filter( loop => loop.length >= 3 );
	const outer = tidy( loopsOut( geom, PIT_FENCE_BACK + FENCE_INSET ).filter( loop => winding( loop ) > 0 ) ).sort( ( a, b ) => polygonArea( b ) - polygonArea( a ) );
	// A courtyard too small to walk round inside its fence has none.
	const courtyard = geom.topLoops.some( loop => winding( loop ) < 0 );
	const holes = courtyard ? tidy( loopsOut( geom, PIT_FENCE_BACK - FENCE_INSET ).filter( loop => winding( loop ) < 0 && polygonArea( loop ) >= 4 ) ) : [];
	const lines = [ ...outer, ...holes ];
	fenceCache.set( geom, lines );
	return lines;

}

// A pit's fence: none, or one of flatten.js's kinds with 0 to 8 entrances.
function pitFence( p ) {

	const fence = Object.values( FENCES ).includes( p.fence ) ? p.fence : 'none';
	return { fence, gates: Math.min( 8, Math.max( 0, Math.round( Number( p.gates ) || 0 ) ) ) };

}

// The top of the cut in the pit's frame: the rectangle itself for a pit drawn by its top.
function topOf( params ) {

	const { width, length } = params;
	if ( params.points || params.outline === 'floor' ) return topBox( designOf( params ).geom );
	return { u0: - width / 2, u1: width / 2, v0: - length / 2, v1: length / 2 };

}

// The ground a pit snaps to is read round the top of its cut, in the marker's frame (x along u,
// z along -v), not round its fence: a fence standing further out would otherwise reach lower
// ground downhill and deepen the pit (models.js readGround).
function pitSnapRect( params ) {

	const top = topOf( params );
	return { width: top.u1 - top.u0, length: top.v1 - top.v0, x: ( top.u0 + top.u1 ) / 2, z: - ( top.v0 + top.v1 ) / 2 };

}

// The box round the top of the cut in the pit's frame ({ u0, u1, v0, v1 }): a rectangle's own, or
// round every loop of a polygon's.
function topBox( geom ) {

	if ( ! geom.polygon ) return outlines( geom ).top;
	return loopsBox( geom.topLoops?.length ? geom.topLoops : [ geom.top ] );

}

function loopsBox( loops ) {

	const { minX, maxX, minY, maxY } = polygonBounds( loops.flat() );
	return { u0: minX, u1: maxX, v0: minY, v1: maxY };

}

// The width and length of the box round a pit's points (a rectangle drawn back from them).
function boxRound( points ) {

	if ( ! points ) return {};
	const { minX, maxX, minY, maxY } = polygonBounds( points );
	const size = value => Math.min( MAX_SIZE, Math.max( 1, round( value, 2 ) ) );
	return { width: size( maxX - minX ), length: size( maxY - minY ) };

}

function buildPitMarker( params ) {

	const { width, length } = params;
	const group = new Group();
	group.name = 'Excavation';
	if ( params.points ) return buildPolygonMarker( params, group );
	const top = topOf( params );
	let floor = null;
	if ( params.outline === 'floor' && ! params.points ) {

		floor = new LineLoop( rectangle( width, length ), floorLine );
		floor.computeLineDistances();
		floor.position.y = 0.06;

	}

	// The marker's frame: x to the pit's right (u), -z to its front (v).
	const [ w, l ] = [ top.u1 - top.u0, top.v1 - top.v0 ];
	const [ x, z ] = [ ( top.u0 + top.u1 ) / 2, - ( top.v0 + top.v1 ) / 2 ];
	const cap = new Mesh( new PlaneGeometry( w, l ).rotateX( - Math.PI / 2 ), capMaterial );
	cap.position.set( x, 0.04, z );
	cap.renderOrder = 1;
	const outline = new LineLoop( rectangle( w, l ), pitLine );
	outline.position.set( x, 0.06, z );
	const objects = [ cap, outline, floor ].filter( Boolean );
	for ( const object of objects ) object.userData.noCollide = true;
	for ( const object of objects ) object.userData.buildOnly = true;
	for ( const line of [ outline, floor ] ) if ( line ) line.raycast = () => {};
	group.add( ...objects );
	group.add( pitExtras( params ) );
	return group;

}

// A polygon pit's marker: its top of the cut, every loop of it, outlined and capped (round any
// courtyard), and for one drawn by its floor its points dashed.
function buildPolygonMarker( params, group ) {

	const { geom } = designOf( params );
	const loops = geom.topLoops?.length ? geom.topLoops : [ geom.top ];
	// Marker frame: x along u, z along -v; the cap's shape is drawn in (u, v) and laid down.
	const shapes = loops.filter( loop => winding( loop ) > 0 ).map( loop => ( { loop, shape: new Shape( loop.map( ( [ u, v ] ) => new Vector3( u, v ) ) ) } ) );
	for ( const hole of loops.filter( loop => winding( loop ) < 0 ) ) {

		const around = shapes.find( ( { loop } ) => insidePolygon( loop, ...hole[ 0 ] ) );
		around?.shape.holes.push( new Path( hole.map( ( [ u, v ] ) => new Vector3( u, v ) ) ) );

	}

	const cap = new Mesh( new ShapeGeometry( shapes.map( s => s.shape ) ).rotateX( - Math.PI / 2 ), capMaterial );
	cap.position.y = 0.04;
	cap.renderOrder = 1;
	const line = ( loop, material, y ) => {

		const object = new LineLoop( new BufferGeometry().setFromPoints( loop.map( ( [ u, v ] ) => new Vector3( u, 0, - v ) ) ), material );
		object.position.y = y;
		return object;

	};
	const lines = loops.map( loop => line( loop, pitLine, 0.06 ) );
	if ( params.outline === 'floor' ) {

		const floor = line( params.points, floorLine, 0.06 );
		floor.computeLineDistances();
		lines.push( floor );

	}

	for ( const object of [ cap, ...lines ] ) object.userData.noCollide = object.userData.buildOnly = true;
	for ( const object of lines ) object.raycast = () => {};
	group.add( cap, ...lines );
	group.add( pitExtras( params ) );
	return group;

}

// Where a polygon pit's stair tower or hoist (`size`: its length along its flights, and width)
// stands: on the floor at its corner nearest the first point, along one of the edges from it,
// ACCESS_CLEAR in from both, as a rectangle's stands in a corner. { u, v, along: [ u, v ] } (the
// way its length runs), or null with no floor.
function accessSpot( geom, size ) {

	const floor = geom.floor;
	if ( ! floor ) return null;
	const [ fu, fv ] = geom.points[ 0 ];
	let k = 0;
	floor.forEach( ( [ u, v ], i ) => {

		if ( Math.hypot( u - fu, v - fv ) < Math.hypot( floor[ k ][ 0 ] - fu, floor[ k ][ 1 ] - fv ) ) k = i;

	} );
	const n = floor.length;
	const corner = floor[ k ];
	const unit = to => {

		const du = to[ 0 ] - corner[ 0 ], dv = to[ 1 ] - corner[ 1 ];
		const length = Math.hypot( du, dv ) || 1;
		return [ du / length, dv / length ];

	};
	const next = unit( floor[ ( k + 1 ) % n ] ), prev = unit( floor[ ( k + n - 1 ) % n ] );
	// Along the edge to the next corner, in to its left (the floor goes anticlockwise), or along the
	// edge to the one before, in to its right.
	const tries = [ [ next, [ - next[ 1 ], next[ 0 ] ], prev ], [ prev, [ prev[ 1 ], - prev[ 0 ] ], next ] ];
	const spots = tries.map( ( [ along, inward, other ] ) => {

		// Far enough along that the other edge from the corner is ACCESS_CLEAR from it too.
		const cos = other[ 0 ] * along[ 0 ] + other[ 1 ] * along[ 1 ];
		const sin = other[ 0 ] * inward[ 0 ] + other[ 1 ] * inward[ 1 ];
		let start = ACCESS_CLEAR;
		if ( sin > 1e-6 ) for ( const y of [ ACCESS_CLEAR, ACCESS_CLEAR + size.width ] ) start = Math.max( start, ( ACCESS_CLEAR + y * cos ) / sin );
		const a = start + size.length / 2, b = ACCESS_CLEAR + size.width / 2;
		const u = corner[ 0 ] + along[ 0 ] * a + inward[ 0 ] * b, v = corner[ 1 ] + along[ 1 ] * a + inward[ 1 ] * b;
		const fits = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].every( ( [ x, y ] ) => {

			const cu = u + along[ 0 ] * x * size.length / 2 + inward[ 0 ] * y * size.width / 2;
			const cv = v + along[ 1 ] * x * size.length / 2 + inward[ 1 ] * y * size.width / 2;
			return polygonDistance( floor, cu, cv ) >= ACCESS_CLEAR * 0.9;

		} );
		return { u, v, along, fits };

	} );
	return spots.find( spot => spot.fits ) ?? spots[ 0 ];

}

// What stands in and round a pit besides its outlines: the stair tower or hoist and the fence.
// `fit` stands them on the ground as it is (placeMarker): fit.dig is how deep the stage shown is
// dug, and fit.rise( x, z ) how far the ground at (x, z) in the marker's frame stands above the
// rim, which is the lowest ground round the pit, so on sloping ground the fence would otherwise
// sink into it uphill and the top landing come out below it. Without `fit` they stand as on level
// ground round the finished pit.
function pitExtras( params, fit = null ) {

	const group = new Group();
	group.name = 'Pit access and fence';
	const top = topOf( params );
	const [ w, l ] = [ top.u1 - top.u0, top.v1 - top.v0 ];
	const [ x, z ] = [ ( top.u0 + top.u1 ) / 2, - ( top.v0 + top.v1 ) / 2 ];
	const geom = designOf( params ).geom;
	if ( geom.polygon ) {

		polygonExtras( params, geom, group, fit );
		return group;

	}

	// A narrow sloped pit whose sides meet before its depth has no floor to stand them on.
	const floorAt = outlines( geom ).floor;
	if ( ( params.access === 'stairs' || params.access === 'hoist' ) && floorAt ) {

		// In a back corner of the floor (left for stairs, right for the hoist), from the floor up
		// past the ground above it; the stairs' flights run along the back wall.
		const stairs = params.access === 'stairs';
		const size = stairs ? STAIR_TOWER : HOIST;
		const dig = fit?.dig ?? geom.depth;
		const u = stairs ? floorAt.u0 + ACCESS_CLEAR + size.length / 2 : floorAt.u1 - ACCESS_CLEAR - size.length / 2;
		const v = floorAt.v0 + ACCESS_CLEAR + size.width / 2;
		const rise = fit ? Math.max( 0, fit.rise( u, - v ) ) : 0;
		const thing = stairs ? stairTower( dig + rise ) : hoist( dig + rise );
		thing.position.set( u, - dig, - v );
		thing.name = stairs ? 'Stair tower' : 'Hoist';
		group.add( thing );

	}

	if ( params.fence && params.fence !== 'none' ) {

		// buildFence sets its line FENCE_INSET in from the rectangle it's given.
		const back = 2 * ( PIT_FENCE_BACK + 0.3 );
		const fence = buildFence( w + back, l + back, params.fence, params.gates, fit && ( ( fx, fz ) => fit.rise( x + fx, z + fz ) ) );
		fence.position.set( x, 0, z );
		group.add( fence );

	}

	return group;

}

// A polygon pit's stair tower or hoist (accessSpot; none with no floor) and its fence lines
// (fenceLines), into `group`, fitted to the ground as pitExtras fits a rectangle's.
function polygonExtras( params, geom, group, fit ) {

	if ( params.access === 'stairs' || params.access === 'hoist' ) {

		const stairs = params.access === 'stairs';
		const spot = accessSpot( geom, stairs ? STAIR_TOWER : HOIST );
		if ( spot ) {

			const dig = fit?.dig ?? geom.depth;
			const rise = fit ? Math.max( 0, fit.rise( spot.u, - spot.v ) ) : 0;
			const thing = stairs ? stairTower( dig + rise ) : hoist( dig + rise );
			thing.position.set( spot.u, - dig, - spot.v );
			// Its length (x) along the edge: x to (u, -v) in the marker's frame.
			thing.rotation.y = Math.atan2( spot.along[ 1 ], spot.along[ 0 ] );
			thing.name = stairs ? 'Stair tower' : 'Hoist';
			group.add( thing );

		}

	}

	if ( params.fence && params.fence !== 'none' ) {

		fenceLines( geom ).forEach( ( line, k ) => {

			group.add( buildFence( 0, 0, params.fence, k === 0 ? params.gates : 0, fit && fit.rise, line.map( ( [ u, v ] ) => [ u, - v ] ) ) );

		} );

	}

}

// The outline of the pile's base, and the invisible hull it's clicked by.
function buildPileMarker( params ) {

	const material = findMaterial( params.material );
	const tan = Math.tan( material.repose * DEG );
	const group = new Group();
	group.name = material.name;
	let hull;
	let outline;
	if ( params.shape === 'cone' ) {

		const radius = coneRadius( params.volume, tan ) * 1.05 + 0.15;
		const height = radius * tan + 0.15;
		hull = new Mesh( new ConeGeometry( radius, height, 24 ).translate( 0, height / 2, 0 ), hullMaterial );
		outline = new LineLoop( circle( radius - 0.15 ), pileLines.get( material.id ) );

	} else {

		hull = new Mesh( hipGeometry( params.width + 0.3, params.length + 0.3, tan, params.maxHeight > 0 ? params.maxHeight + 0.15 : 0 ), hullMaterial );
		outline = new LineLoop( rectangle( params.width, params.length ), pileLines.get( material.id ) );

	}

	outline.position.y = 0.06;
	outline.raycast = () => {};
	for ( const object of [ hull, outline ] ) object.userData.noCollide = true;
	group.add( hull, outline );
	return group;

}

function rectangle( width, length ) {

	const [ x, z ] = [ width / 2, length / 2 ];
	return new BufferGeometry().setFromPoints( [ new Vector3( - x, 0, - z ), new Vector3( x, 0, - z ), new Vector3( x, 0, z ), new Vector3( - x, 0, z ) ] );

}

function circle( radius ) {

	const points = [];
	for ( let i = 0; i < 48; i ++ ) points.push( new Vector3( Math.cos( i / 48 * Math.PI * 2 ) * radius, 0, Math.sin( i / 48 * Math.PI * 2 ) * radius ) );
	return new BufferGeometry().setFromPoints( points );

}

// A hip roof over width x length at the slope `tan`, flat on top at `cap` (0 = none).
function hipGeometry( width, length, tan, cap ) {

	const height = Math.min( Math.min( width, length ) / 2 * tan, cap > 0 ? cap : Infinity );
	const inset = height / tan;
	const [ x, z ] = [ width / 2, length / 2 ];
	const [ tx, tz ] = [ Math.max( 0, x - inset ), Math.max( 0, z - inset ) ];
	const positions = [ - x, 0, - z, x, 0, - z, x, 0, z, - x, 0, z, - tx, height, - tz, tx, height, - tz, tx, height, tz, - tx, height, tz ];
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( positions ), 3 ) );
	geometry.setIndex( [ 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7 ] );
	return geometry;

}

// --- labels -----------------------------------------------------------------------------------

// Small labels over excavations and stockpiles, shown in build mode, except over hidden ones. A
// pit's side numbers are chips of their own (not .label, so the Labels layer counts one label a
// pit), shown while showsSides( entry ), at their sides rather than moved up out of each other's
// way, and hidden with the Labels layer like the rest.
function createLabels( { camera, canvas, models, showsSides } ) {

	const root = document.createElement( 'div' );
	root.className = 'earthworks-labels';
	document.body.append( root );
	const items = new Map(); // entry -> { element, anchor }
	const sideItems = new Map(); // entry -> [ { element, anchor } ]
	const projected = new Vector3();
	const onScreen = ( anchor, rect ) => {

		projected.copy( anchor ).project( camera );
		if ( ! ( projected.z < 1 && Math.abs( projected.x ) < 1.05 && Math.abs( projected.y ) < 1.05 && camera.position.distanceTo( anchor ) < 1000 ) ) return null;
		return { x: rect.left + ( projected.x + 1 ) / 2 * rect.width, y: rect.top + ( 1 - projected.y ) / 2 * rect.height, depth: projected.z };

	};

	return {

		// A pit's side numbers: [ { text, anchor } ] in the order of its sides.
		sides( entry, list ) {

			let chips = sideItems.get( entry );
			if ( ! chips ) {

				chips = list.map( () => {

					const element = document.createElement( 'div' );
					element.className = 'side-label';
					element.hidden = true;
					root.append( element );
					return { element, anchor: new Vector3() };

				} );
				sideItems.set( entry, chips );

			}

			list.forEach( ( { text, anchor }, i ) => {

				if ( chips[ i ].element.textContent !== text ) chips[ i ].element.textContent = text;
				chips[ i ].anchor.copy( anchor );

			} );

		},

		// What a pit's side chips say now, shown or not ([] if it has none).
		sideTexts: entry => ( sideItems.get( entry ) ?? [] ).map( chip => ( { text: chip.element.textContent, shown: ! chip.element.hidden } ) ),

		set( entry, text, anchor ) {

			let item = items.get( entry );
			if ( ! item ) {

				item = { element: document.createElement( 'div' ), anchor: new Vector3() };
				item.element.className = 'label';
				root.append( item.element );
				items.set( entry, item );

			}

			if ( item.element.textContent !== text ) item.element.textContent = text;
			item.anchor.copy( anchor );

		},

		remove( entry ) {

			items.get( entry )?.element.remove();
			items.delete( entry );
			for ( const chip of sideItems.get( entry ) ?? [] ) chip.element.remove();
			sideItems.delete( entry );

		},

		update() {

			root.hidden = ! models.buildMode;
			if ( root.hidden ) return;
			const rect = canvas.getBoundingClientRect();
			for ( const [ entry, chips ] of sideItems ) {

				const wanted = ! models.isHidden( entry ) && showsSides( entry );
				for ( const { element, anchor } of chips ) {

					const at = wanted ? onScreen( anchor, rect ) : null;
					if ( element.hidden !== ! at ) element.hidden = ! at;
					if ( at ) element.style.transform = `translate( ${ at.x.toFixed( 1 ) }px, ${ at.y.toFixed( 1 ) }px ) translate( -50%, -100% )`;

				}

			}

			const shown = [];
			for ( const [ entry, { element, anchor } ] of items ) {

				const at = models.isHidden( entry ) ? null : onScreen( anchor, rect );
				element.hidden = ! at;
				if ( ! at ) continue;
				shown.push( {
					element,
					...at,
					width: element.offsetWidth,
					height: element.offsetHeight,
				} );

			}

			// Nearer labels keep their place; one behind a nearer one moves up above it.
			shown.sort( ( a, b ) => a.depth - b.depth );
			const placed = [];
			for ( const label of shown ) {

				for ( let tries = 0; tries < shown.length; tries ++ ) {

					const clash = placed.find( p => Math.abs( p.x - label.x ) < ( p.width + label.width ) / 2 && label.y - label.height < p.y && p.y - p.height < label.y );
					if ( ! clash ) break;
					label.y = clash.y - clash.height - 2;

				}

				placed.push( label );
				label.element.style.transform = `translate( ${ label.x.toFixed( 1 ) }px, ${ label.y.toFixed( 1 ) }px ) translate( -50%, -100% )`;

			}

		},

		text: entry => items.get( entry )?.element.textContent ?? null,

	};

}

// --- helpers ----------------------------------------------------------------------------------

function clamp( value, min, max, fallback ) {

	const n = Number( value );
	return Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : fallback;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}

function median( values ) {

	if ( values.length === 0 ) return null;
	const sorted = Float32Array.from( values ).sort();
	const mid = sorted.length >> 1;
	return sorted.length % 2 ? sorted[ mid ] : ( sorted[ mid - 1 ] + sorted[ mid ] ) / 2;

}

// Volumes for labels: whole numbers once they're big enough.
function format( value ) {

	if ( value >= 100 ) return Math.round( value ).toLocaleString( 'en-CA' );
	return value >= 10 ? value.toFixed( 0 ) : value.toFixed( 1 );

}
