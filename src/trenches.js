import {
	BoxGeometry,
	BufferGeometry,
	CylinderGeometry,
	DoubleSide,
	Euler,
	Float32BufferAttribute,
	Group,
	Line,
	LineBasicMaterial,
	LineDashedMaterial,
	LineSegments,
	Matrix4,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	Quaternion,
	SphereGeometry,
	Vector3,
} from 'three';
import { registerKind } from './kinds.js';
import { CUT } from './terrain.js';
import { localToEnu } from './geo.js';
import { toScreen } from './handles.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { buildProcedural } from './procedural.js';
import { Parts, SHEET } from './shoring-models.js';
import { FT } from './box-run.js';
import { SHORING_NAMES, buildTrenchShoring } from './shoring-runs.js';
import { trenchShoring } from './trench-shoring.js';
import { SHEETINGS } from './shoring-sizes.js';
import { setUpProfileCard } from './trench-profile-card.js';
import { SLOPE_FROM, SOIL_OPTIONS, SPOIL_TRENCH, pitFrame, pitToEnu, ratio, runAt, slopeOf, toPit } from './excavation-design.js';
import {
	CARRIES,
	DEFAULT_DEPTH,
	GROUND_STEP,
	INVERTS_BY,
	MATERIALS,
	MAX_LENGTH,
	MAX_POINTS,
	PIPES,
	SPOIL_SIDES,
	SWELL,
	TRENCH_METHODS,
	chainage,
	coverAlong,
	floorAt,
	gradePatch,
	groundAlong,
	invertAt,
	leavesAt,
	nearestOnPath,
	newTrenchParams,
	normaliseTrench,
	outsideHeight,
	pathOf,
	pathPlacement,
	pipeOf,
	pipeRoom,
	pointAt,
	saveTrench,
	stackText,
	trenchBoxes,
	trenchBounds,
	trenchFlags,
	trenchGeometry,
	trenchInside,
	trenchSurfaceAt,
	trenchVolumes,
	trenchWidth,
} from './trench-design.js';

// Trenches for pipes and duct banks, drawn along a path point by point (the Trench tool) and dug on
// grade between the inverts at their ends. The design is trench-design.js's; this is the kind (saved
// and moved like any placed thing, its points dragged with the shared point handles, handles.js), the
// tool, its digging (through earthworks.js, in pieces along the path), what's drawn in it (the pipe
// or duct bank on its bedding, trench boxes, and in build mode its centreline and edges), its label
// and its P panel. docs/earthworks.md explains it for users.

export const TRENCH = 'trench';

// How far behind the cut line each system's back is, where the ground's wall goes up
// (shoring-ground.js): a box's panels, a shore's rails or sheeting and slide rail posts on the line;
// sheet piles centred on it, the ground up to their outer flanges, as shoring.js has a pit's.
const GROUND_BACK = { box: 0, hydraulic: 0, 'slide-rail': 0, 'sheet-piles': SHEET.depth / 2 + 0.02 };
// A tandem dump truck carries about this much loose material (earthworks.js TRUCK_LOAD).
const TRUCK_LOAD = 10;
// Labels stand this far above the ground at the middle of the path.
const LABEL_HEIGHT = 1.2;
// A trench's box is clicked within this far of its width.
const CLICK_REACH = 1;
// What's drawn in it is rebuilt when a level moves by this much (m).
const FIT_STEP = 0.02;
// A library model is used for what's in the trench when it's within this of the model's size (m).
const MODEL_FIT = 0.05;
// Said in every trench's P panel: what the figures are, and aren't.
const PLANNING_AID = 'A planning aid, not a design or a compliance check: the levels and cover are shown and checked against the ground, not designed; slopes for soil B and C are OSHA\'s, for comparison; have a qualified person check the ground for stable faces (WorkSafeBC 20.81(1)(b)).';
// Said as well when the trench is shored.
const SHORING_AID = 'The shoring is laid out from typical sizes and tables; real shoring is used to its maker\'s tabulated data, or a professional engineer\'s design for sheet piles (WorkSafeBC 20.81(1)(f), 20.78).';

const TRENCH_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M4 22h14l6 26h16l6-26h14v34H4z" fill="#5b4a3a"/><path d="M18 22l6 26h16l6-26" fill="#6d5a47" stroke="#d9822b" stroke-width="2"/><path d="M25 44h14v4H25z" fill="#c8b083"/><circle cx="32" cy="39.5" r="5" fill="#3f7f4f" stroke="#eef2f5" stroke-width="1.2"/><path d="M4 22h14M46 22h14" stroke="#8a8f86" stroke-width="3"/><path d="M48 12c4-3 8-3 10 4l-12 6z" fill="#7c6650"/><path d="M6 10h20" stroke="#eef2f5" stroke-width="2" stroke-dasharray="4 3"/></svg>';

// What's in the trench, by material: PVC sewer green, HDPE black, concrete grey, anything else grey;
// a duct bank as a block of lean concrete. Bedding is sand.
const shared = material => Object.assign( material, { userData: { shared: true } } );
const PAINTS = {
	pvc: shared( new MeshStandardMaterial( { color: 0x3f7f4f, roughness: 0.55 } ) ),
	hdpe: shared( new MeshStandardMaterial( { color: 0x1f2022, roughness: 0.6 } ) ),
	rcp: shared( new MeshStandardMaterial( { color: 0x9e9b94, roughness: 0.9 } ) ),
	custom: shared( new MeshStandardMaterial( { color: 0x7f8486, roughness: 0.7 } ) ),
	duct: shared( new MeshStandardMaterial( { color: 0xa8a49c, roughness: 0.95 } ) ),
	bedding: shared( new MeshStandardMaterial( { color: 0xc8b083, roughness: 1 } ) ),
};
const capMaterial = shared( new MeshBasicMaterial( { color: 0xd9822b, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false } ) );
const edgeLine = shared( new LineBasicMaterial( { color: 0xd9822b } ) );
const floorLine = shared( new LineDashedMaterial( { color: 0xd9822b, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: 0.8 } ) );
const centreLine = shared( new LineDashedMaterial( { color: 0xeef2f5, dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.9 } ) );
const drawLine = shared( new LineBasicMaterial( { color: 0xd9822b, depthTest: false, transparent: true } ) );

// Library models laid in a trench where what's in it is their size: a 36 in RCP (rows of its 8 ft
// lengths, as rows.js lays it) and a six-way duct bank (10 ft runs).
const MODELS = {
	rcp36: { id: 'rcp-pipe-36in', length: 8 * FT },
	duct: { id: 'duct-bank-6way', length: 10 * FT, width: 0.5, height: 0.4 },
};

// A built-in model's meshes, made once: [ { geometry, material } ] in its own frame, and its box.
const templates = new Map();
export function template( id ) {

	if ( ! templates.has( id ) ) {

		const group = buildProcedural( id );
		group.updateMatrixWorld( true );
		const meshes = [];
		let minY = Infinity, maxY = - Infinity;
		group.traverse( o => {

			if ( ! o.isMesh ) return;
			const geometry = o.geometry.clone().applyMatrix4( o.matrixWorld );
			geometry.computeBoundingBox();
			minY = Math.min( minY, geometry.boundingBox.min.y );
			maxY = Math.max( maxY, geometry.boundingBox.max.y );
			meshes.push( { geometry, material: o.material } );

		} );
		templates.set( id, { meshes, minY, maxY } );

	}

	return templates.get( id );

}

export function setUpTrenches( { scene, camera, canvas, models, sidebar, panel, terrain, designs, dig, settle, spoilBeside, cutOf, toast, register, shoreGround = null } ) {

	const loads = volume => `about ${ Math.max( 0, Math.ceil( volume / TRUCK_LOAD - 0.01 ) ) } (tandem, ${ TRUCK_LOAD } m³)`;
	const designOf = entry => designs.get( entry ) ?? null;
	const isPipe = params => params.carries === 'pipe';
	const sizeOptions = material => Object.fromEntries( PIPES[ material ].map( p => [ `${ p.size } in (${ Math.round( p.od * 1000 ) } mm OD)`, p.size ] ) );
	const byDepth = params => params.invertBy === 'depth';
	const byLevel = params => params.invertBy === 'level';
	// An end linked to a manhole that's there (its invert comes from it), and that manhole's label.
	const linked = ( entry, end ) => !! entry && !! designOf( entry )?.links?.[ end ];
	const linkName = ( entry, end ) => designOf( entry )?.links?.[ end ]?.label ?? 'the manhole';
	// A linked end's drop: into the manhole where the pipe falls to it, out of it where it falls from
	// it (the outlet, which should leave at the invert).
	const dropLabel = ( entry, end ) => leavesAt( end, levelsOf( entry )?.grade ?? 0 ) ? `out of ${ linkName( entry, end ) } above its invert (m)` : `drop into ${ linkName( entry, end ) } (m)`;
	// The levels as the design last worked them out, or from flat ground at the item's height.
	const levelsOf = entry => designOf( entry )?.geom?.levels ?? null;
	// The manholes trenches link to (manholes.js, once it's set up): linkOf( id, drop ) gives a linked
	// end's { invert, reach( dir ) }, or null where there's no such manhole.
	let network = null;
	// The profile card, for the trench's Profile action: the trench on its own, first point to last.
	const profile = setUpProfileCard( { runOf: entry => {

		const geom = designOf( entry )?.geom;
		if ( ! geom ) return null;
		return {
			title: `Profile · ${ entry.state.name }, ${ geom.path.length.toFixed( 1 ) } m of ${ shortPipe( entry.params ) }`,
			where: 'From its first point (0+000, left) to its last, along the centreline.',
			runs: [ { geom, params: entry.params, name: '', shoring: designOf( entry )?.shoring ?? null } ],
		};

	} } );
	// A trench taken away takes its profile with it.
	models.addEventListener( 'remove', ( { entry } ) => {

		if ( profile.isOpen( entry ) ) profile.close();
		if ( entry.kind === TRENCH ) shapeGround();

	} );
	// The ground's walls go straight up behind a shored trench's shoring and its floor runs flat to
	// them (shoring-ground.js), leg by leg, for every shored trench that's shown: the terrain's grid
	// draws a trench narrower than two cells as a V.
	const shapeGround = () => {

		if ( ! shoreGround ) return;
		const legs = [];
		for ( const entry of models.entries ) {

			const design = entry.kind === TRENCH ? designOf( entry ) : null;
			if ( ! design?.geom?.shored || ! design.shoring?.system || models.isHidden?.( entry ) || ! entry.pivot?.visible ) continue;
			const { geom } = design;
			const { params } = entry;
			const frame = pitFrame( entry.state );
			const world = ( [ u, v ] ) => {

				const { east, north } = pitToEnu( frame, u, v );
				return [ - east, north ];

			};
			// Square bends (slide rail, sheet piles): each leg's walls run on to the corner on the outside;
			// the shader's across is the trench frame's the other way round (x is west).
			const bends = design.shoring.bends;
			const past = i => {

				const [ before, after ] = [ bends[ i - 1 ], bends[ i ] ];
				const reach = bend => bend && geom.square ? bend.setback : 0;
				return [ reach( before ), - ( before?.outside ?? 0 ), reach( after ), - ( after?.outside ?? 0 ) ];

			};
			geom.path.legs.forEach( ( leg, i ) => legs.push( { a: world( leg.a ), b: world( leg.b ), half: geom.width / 2, back: GROUND_BACK[ design.shoring.system ] ?? 0, floors: [ floorAt( geom.levels, params, leg.s0 ), floorAt( geom.levels, params, leg.s1 ) ], grounds: [ groundAlong( geom, leg.s0 ), groundAlong( geom, leg.s1 ) ], past: past( i ) } ) );

		}

		shoreGround.setLegs( legs );

	};
	models.addEventListener( 'hide', () => shapeGround() );
	models.addEventListener( 'visibility', () => shapeGround() );

	registerKind( TRENCH, {
		label: 'Trench',
		layer: 'Trenches',
		build: buildTrench,
		// Never null: a path cut to fewer than two points keeps a stub, which the tool and the
		// handles don't make.
		normalize: p => normaliseTrench( p ) ?? normaliseTrench( { ...p, points: [ [ 0, - 1 ], [ 0, 1 ] ] } ),
		save: saveTrench,
		// The ground as it was, the lowest round it: what's drawn in it is placed by its own levels.
		snap: 'lowest-original',
		solid: false,
		buildOnly: true,
		// The pipe, its bedding and any trench boxes are real things on site: shown outside build mode
		// too. Its centreline, edges and cap aren't.
		shownOutsideBuild: () => true,
		// Its box is mostly ground beside the path.
		contains: ( entry, point ) => nearestOnPath( pathOf( entry.params.points ), point.x, - point.z ).d <= trenchWidth( entry.params ) / 2 + CLICK_REACH,
		// A copy isn't linked to the manholes the original runs between.
		pasted: params => ( { ...params, startManhole: '', endManhole: '' } ),
		fields: TRENCH_FIELDS(),
		actionsFirst: true,
		actionsSection: 'Dig',
		readoutsSection: 'Quantities',
		actions: [
			{ label: 'Dig', run: entry => dig( entry ) },
			{ label: 'Spoil pile', run: entry => spoil( entry ) },
			{ label: 'Profile', run: entry => profile.open( entry ) },
		],
		readouts: [
			{ label: 'length', get: entry => lengthText( entry.params ) },
			{ label: 'grade', get: entry => gradeText( levelsOf( entry ) ) },
			{ label: 'inverts', get: entry => invertsText( entry ) },
			{ label: 'width at the floor', get: entry => `${ trenchWidth( entry.params ).toFixed( 2 ) } m` },
			{ label: 'depth to the floor', get: entry => depthText( entry ) },
			{ label: 'least cover', get: entry => coverText( entry ) },
			{ label: 'most cover', get: entry => mostCoverText( entry ) },
			{ label: 'cut (bank)', get: entry => `${ cutOf( entry ).toFixed( 1 ) } m³` },
			{ label: `loose (×${ SWELL })`, get: entry => `${ ( cutOf( entry ) * SWELL ).toFixed( 1 ) } m³` },
			{ label: 'truck loads', get: entry => loads( cutOf( entry ) * SWELL ) },
			{ label: 'bedding', get: entry => `${ quantities( entry ).bedding.toFixed( 1 ) } m³` },
			{ label: 'pipe or duct bank', get: entry => `${ quantities( entry ).pipe.toFixed( 1 ) } m³` },
			{ label: 'backfill', get: entry => `${ quantities( entry ).backfill.toFixed( 1 ) } m³` },
			{ label: 'surplus to haul', get: entry => `${ quantities( entry ).surplus.toFixed( 1 ) } m³ loose: ${ loads( quantities( entry ).surplus ) }` },
			{ label: 'trench boxes', note: true, get: entry => boxesText( entry ) },
			{ label: 'shoring', note: true, get: entry => shoringText( entry ) },
			{ label: 'clear under the lowest strut', get: entry => clearText( entry ) },
			{ label: 'checks', note: true, section: 'Notes', get: entry => flagsText( entry ) },
			{ label: 'planning aid', note: true, section: 'Notes', get: entry => designOf( entry )?.shoring?.system ? `${ PLANNING_AID } ${ SHORING_AID }` : PLANNING_AID },
		],
		// A handle on each point and a plus on each leg (open: no loop); 2 to 50 points, no longer
		// than 1 km. Dug again when the handle is let go, as working out the ground along it takes
		// too long to do at every move.
		resize: {
			shape: 'points',
			points: params => params.points,
			withPoints: ( params, points ) => points.length > MAX_POINTS ? params : { ...params, points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			valid: params => pathOf( params.points ).length <= MAX_LENGTH,
			heights: entry => {

				const geom = designOf( entry )?.geom;
				if ( ! geom ) return null;
				return geom.path.points.map( ( _, i ) => groundAlong( geom, i === 0 ? 0 : geom.path.legs[ i - 1 ].s1 ) - entry.state.up );

			},
			label: params => resizeText( params ),
		},
	} );

	// What the P panel works out from the design and the terrain's cut: bedding and the pipe from the
	// design, the backfill what's left of the cut, the surplus what they put out.
	function quantities( entry ) {

		const geom = designOf( entry )?.geom;
		if ( ! geom ) return { bedding: 0, pipe: 0, backfill: 0, surplus: 0 };
		const { bedding, pipe } = trenchVolumes( geom, entry.params );
		const cut = cutOf( entry );
		return { bedding, pipe, backfill: Math.max( 0, cut - bedding - pipe ), surplus: ( bedding + pipe ) * SWELL };

	}

	// Its levels and the label while dragging: the grade the design last worked out for the selected
	// trench (working the ground out on each move is too slow), or a fixed one's own.
	function resizeText( params ) {

		const { length, legs } = pathOf( params.points );
		const selected = sidebar.getSelected?.();
		const levels = selected?.kind === TRENCH ? levelsOf( selected ) : null;
		const grade = params.invertBy === 'level' && params.invertStart !== null && params.invertEnd !== null && length > 0 ? ( params.invertStart - params.invertEnd ) / length * 100 : levels?.grade;
		const bends = legs.length - 1;
		return [ `${ length.toFixed( 1 ) } m`, bends ? `${ bends } bend${ bends > 1 ? 's' : '' }` : '', Number.isFinite( grade ) ? `${ grade.toFixed( 2 ) } %` : '', shortPipe( params ) ].filter( Boolean ).join( ' · ' );

	}

	function invertsText( entry ) {

		const levels = levelsOf( entry );
		if ( ! levels ) return '';
		const { params } = entry;
		const links = designOf( entry )?.links ?? {};
		const how = ( from, depth, link, drop ) => from === 'level' ? 'fixed' : from === 'manhole' ? `from ${ link?.label ?? 'its manhole' }${ drop > 0 ? `, drop ${ drop.toFixed( 2 ) }` : '' }` : `${ depth.toFixed( 2 ) } m down`;
		return `start ${ levels.invertStart.toFixed( 2 ) } (${ how( levels.from.start, params.depthStart, links.start, params.startDrop ) }) → end ${ levels.invertEnd.toFixed( 2 ) } (${ how( levels.from.end, params.depthEnd, links.end, params.endDrop ) })`;

	}

	function depthText( entry ) {

		const geom = designOf( entry )?.geom;
		if ( ! geom ) return '';
		let least = Infinity;
		for ( let s = 0; s < geom.path.length + GROUND_STEP; s += GROUND_STEP ) least = Math.min( least, geom.depthAt( Math.min( s, geom.path.length ) ) );
		return `least ${ least.toFixed( 2 ) } m, most ${ geom.maxDepth.toFixed( 2 ) } m`;

	}

	function coverText( entry ) {

		const geom = designOf( entry )?.geom;
		if ( ! geom ) return '';
		const { least, at } = coverAlong( geom, entry.params );
		return `${ least.toFixed( 2 ) } m at ${ chainage( at ) }${ least < entry.params.minCover ? ` (under ${ entry.params.minCover } m)` : '' }`;

	}

	function mostCoverText( entry ) {

		const geom = designOf( entry )?.geom;
		if ( ! geom ) return '';
		const { most, mostAt } = coverAlong( geom, entry.params );
		return `${ most.toFixed( 2 ) } m at ${ chainage( mostAt ) }`;

	}

	function boxesText( entry ) {

		const geom = designOf( entry )?.geom;
		if ( ! geom?.boxed ) return '';
		return trenchBoxes( geom, geom.faces ).map( box => {

			const name = geom.path.legs.length > 1 ? `Leg ${ box.index + 1 }, ${ box.leg.length.toFixed( 1 ) } m` : `${ box.leg.length.toFixed( 1 ) } m`;
			if ( box.lengths.length === 0 ) return `${ name }: too short for a box`;
			const high = box.stack.filter( ft => ft === box.stack[ 0 ] ).length;
			const counts = [ ...new Set( box.lengths ) ].map( long => `${ box.lengths.filter( l => l === long ).length * high } × ${ box.stack[ 0 ] } × ${ long } ft` ).join( ' + ' );
			const stackers = box.stack.length > high ? ` + ${ box.lengths.length } stacker${ box.lengths.length > 1 ? 's' : '' }` : '';
			// Where the boxes are stacked for less than the leg's deepest: which, and to what.
			const less = box.boxes.map( ( one, k ) => [ k + 1, stackText( one.stack ) ] ).filter( ( [ , text ] ) => text !== stackText( box.stack ) );
			const steps = less.length ? `; box${ less.length > 1 ? 'es' : '' } ${ ranges( less.map( ( [ k ] ) => k ) ) } ${ [ ...new Set( less.map( ( [ , text ] ) => text ) ) ].join( ' or ' ) }` : '';
			return `${ name }: ${ counts }${ stackers }, ${ ( box.across - 0.24 ).toFixed( 2 ) } m between panels${ steps }`;

		} ).join( '. ' ) + '.';

	}

	// The shoring other than boxes: what it's made of, from its plan.
	function shoringText( entry ) {

		const shoring = designOf( entry )?.shoring;
		if ( ! shoring?.system || shoring.system === 'box' ) return '';
		return `${ capitalise( shoring.label ) }: ${ shoring.summary }.`;

	}

	// How much room the pipe has under the shoring's lowest spreader, cylinder or strut.
	function clearText( entry ) {

		const shoring = designOf( entry )?.shoring;
		if ( ! shoring?.system ) return '';
		if ( ! shoring.lowest ) return 'nothing across: clear to the top';
		const { height, radius } = shoring.lowest;
		const need = pipeRoom( entry.params );
		const what = { box: 'spreaders', hydraulic: 'cylinders', 'slide-rail': 'struts', 'sheet-piles': 'struts' }[ shoring.system ];
		return `${ height.toFixed( 2 ) } m over the floor (${ what }), ${ ( height - radius ).toFixed( 2 ) } m clear; the ${ entry.params.carries === 'duct' ? 'duct bank' : 'pipe' } needs ${ need.toFixed( 2 ) } m${ height - radius < need - 1e-9 ? ': it doesn\'t fit under them' : '' }`;

	}

	function flagsText( entry ) {

		const geom = designOf( entry )?.geom;
		if ( ! geom ) return '';
		const shoring = designOf( entry )?.shoring?.flags ?? [];
		return [ ...trenchFlags( entry.params, geom ), ...shoring ].map( flag => `${ flag.text } (${ flag.source })` ).join( ' ' );

	}

	// The P panel: what goes in it, its levels, its sides and where its spoil goes (with headings, as a
	// pit's fields have).
	function TRENCH_FIELDS() {

		const fields = [
			{ key: 'carries', label: 'what goes in it', options: CARRIES, section: 'Pipe' },
			{ key: 'material', label: 'pipe', options: MATERIALS, when: isPipe, section: 'Pipe' },
			...[ 'pvc', 'hdpe', 'rcp' ].map( material => ( { key: 'size', label: 'size', options: sizeOptions( material ), when: params => isPipe( params ) && params.material === material, section: 'Pipe' } ) ),
			{ key: 'od', label: 'outside diameter (m)', min: 0.05, max: 3, step: 0.005, when: params => isPipe( params ) && params.material === 'custom', section: 'Pipe' },
			{ key: 'ductWidth', label: 'duct bank width (m)', min: 0.1, max: 3, step: 0.05, when: params => ! isPipe( params ), section: 'Pipe' },
			{ key: 'ductHeight', label: 'duct bank height (m)', min: 0.1, max: 3, step: 0.05, when: params => ! isPipe( params ), section: 'Pipe' },
			// 0 works it out: the label says what to.
			{ key: 'width', label: params => params.width > 0 ? 'width at the floor (m, 0 = auto)' : `width at the floor (0 = ${ trenchWidth( params ).toFixed( 2 ) } m)`, min: 0, max: 20, step: 0.05, section: 'Pipe' },
			{ key: 'clearance', label: 'clearance each side (m)', min: 0, max: 1.5, step: 0.05, section: 'Pipe' },
			{ key: 'bedding', label: 'bedding (m)', min: 0, max: 0.6, step: 0.025, section: 'Pipe' },
			// Switching keeps the inverts where they are: the levels or depths they have now are written in.
			{ key: 'invertBy', label: 'inverts by', options: INVERTS_BY, section: 'Levels', patch: ( value, params, entry ) => {

				const levels = levelsOf( entry );
				if ( ! levels ) return { invertBy: value };
				if ( value === 'level' ) return { invertBy: value, invertStart: round( levels.invertStart, 3 ), invertEnd: round( levels.invertEnd, 3 ) };
				const depth = ( ground, invert, fallback ) => Number.isFinite( ground ) ? round( Math.min( 20, Math.max( 0.3, ground - invert ) ), 3 ) : fallback;
				return { invertBy: value, depthStart: depth( levels.groundStart, levels.invertStart, params.depthStart ), depthEnd: depth( levels.groundEnd, levels.invertEnd, params.depthEnd ) };

			} },
			{ key: 'depthStart', label: 'depth to the invert at the start (m)', min: 0.3, max: 20, step: 0.05, when: ( params, entry ) => byDepth( params ) && ! linked( entry, 'start' ), section: 'Levels' },
			{ key: 'depthEnd', label: 'depth to the invert at the end (m)', min: 0.3, max: 20, step: 0.05, when: ( params, entry ) => byDepth( params ) && ! linked( entry, 'end' ), section: 'Levels' },
			// Until one is typed in, what the depth gives.
			{ key: 'invertStart', label: 'invert at the start (m)', step: 0.01, when: ( params, entry ) => byLevel( params ) && ! linked( entry, 'start' ), section: 'Levels', get: ( params, entry ) => params.invertStart ?? round( levelsOf( entry )?.invertStart ?? 0, 3 ) },
			{ key: 'invertEnd', label: 'invert at the end (m)', step: 0.01, when: ( params, entry ) => byLevel( params ) && ! linked( entry, 'end' ), section: 'Levels', get: ( params, entry ) => params.invertEnd ?? round( levelsOf( entry )?.invertEnd ?? 0, 3 ) },
			// Typed in, it moves the end's invert (falling from first to last).
			{ key: 'grade', label: 'grade (%, falling to the end)', step: 0.01, section: 'Levels', get: ( params, entry ) => round( levelsOf( entry )?.grade ?? 0, 2 ), patch: ( value, params, entry ) => {

				const levels = levelsOf( entry );
				return levels ? gradePatch( value, params, levels ) : {};

			}, when: ( params, entry ) => ! ( levelsOf( entry )?.from.start === 'manhole' && levelsOf( entry )?.from.end === 'manhole' ) },
			// At a linked manhole: how far above its invert the pipe comes in, or, at the end it falls
			// from (the start, falling first to last), leaves.
			{ key: 'startDrop', label: ( params, entry ) => dropLabel( entry, 'start' ), min: 0, max: 5, step: 0.05, when: ( params, entry ) => linked( entry, 'start' ), section: 'Levels' },
			{ key: 'endDrop', label: ( params, entry ) => dropLabel( entry, 'end' ), min: 0, max: 5, step: 0.05, when: ( params, entry ) => linked( entry, 'end' ), section: 'Levels' },
			{ key: 'minCover', label: 'least cover (m, a warning)', min: 0, max: 5, step: 0.05, section: 'Levels' },
			{ key: 'method', label: 'sides', options: TRENCH_METHODS, section: 'Sides & support' },
			{ key: 'soil', label: 'soil (WorkSafeBC)', options: SOIL_OPTIONS, section: 'Sides & support' },
			// Behind hydraulic shores' rails, where the faces between them would ravel.
			{ key: 'sheeting', label: 'sheeting behind the rails', options: SHEETINGS, when: params => params.method === 'hydraulic', section: 'Sides & support' },
			{ key: 'slopeBy', label: params => `slope (${ ratio( slopeOf( params ) ) })`, options: SLOPE_FROM, when: params => params.method === 'slope', section: 'Sides & support' },
			{ key: 'slope', label: 'slope (h : v)', min: 0, max: 4, step: 0.05, when: params => params.method === 'slope' && params.slopeBy === 'custom', section: 'Sides & support' },
			{ key: 'benchHeight', label: 'bench height (m, 0 = auto)', min: 0, step: 0.1, when: params => params.method === 'bench', section: 'Sides & support' },
			{ key: 'benchWidth', label: 'bench width (m, 0 = auto)', min: 0, step: 0.1, when: params => params.method === 'bench', section: 'Sides & support' },
			{ key: 'spoil', label: 'spoil pile', options: SPOIL_SIDES, section: 'Site' },
		];
		return fields;

	}

	// --- the design in the terrain ---------------------------------------------------------

	register( TRENCH, ( entry, { order, progress } ) => trenchDesign( entry, { order, progress } ) );

	// What a trench does to the ground: a cut design for each 50 m piece of its path (parts, which
	// earthworks.js puts in the terrain), all digging the one surface (trench-design.js), from the
	// ground under its centreline as it was. Its geometry and levels are the last refresh's.
	function trenchDesign( entry, { order, progress } ) {

		let frame = null;
		const design = {
			geom: null,
			parts: [],
			// The ground along it, to 5 cm, as of the last refresh.
			groundKey: '',
			refresh() {

				const { state, params } = entry;
				frame = pitFrame( state );
				const path = pathOf( params.points );
				const n = Math.ceil( path.length / GROUND_STEP - 1e-9 ) + 1;
				const along = new Float64Array( n );
				for ( let k = 0; k < n; k ++ ) {

					const [ u, v ] = pointAt( path, Math.min( path.length, k * GROUND_STEP ) );
					const { east, north } = pitToEnu( frame, u, v );
					along[ k ] = terrain.groundAt( - east, north ) ?? models.originalHeight?.( - east, north ) ?? state.up;

				}

				design.groundKey = [ ...along ].map( y => Math.round( y * 20 ) ).join();
				// A linked end takes its invert from its manhole (and its drop into it), and the pipe
				// stops at the manhole's wall.
				const ends = { start: network?.linkOf( params.startManhole, params.startDrop ) ?? null, end: network?.linkOf( params.endManhole, params.endDrop ) ?? null };
				design.geom = trenchGeometry( params, { along, step: GROUND_STEP }, { start: ends.start && { invert: ends.start.invert }, end: ends.end && { invert: ends.end.invert } } );
				// Each end's leg as a direction on the site.
				const onSite = ( [ du, dv ] ) => [ du * frame.cos + dv * frame.sin, - du * frame.sin + dv * frame.cos ];
				const { legs } = design.geom.path;
				design.geom.trim = { start: ends.start?.reach( onSite( legs[ 0 ].dir ) ) ?? 0, end: ends.end?.reach( onSite( legs[ legs.length - 1 ].dir ) ) ?? 0 };
				design.links = ends;
				// Where its shoring stops at each joined manhole: that pit's shoring's outside face, or its
				// floor's edge where the pit is sloped (manhole-shoring.js junctionFace), along the way the
				// trench leaves it.
				const away = { start: onSite( legs[ 0 ].dir ), end: onSite( legs[ legs.length - 1 ].dir.map( d => - d ) ) };
				design.faces = {};
				for ( const end of [ 'start', 'end' ] ) if ( ends[ end ]?.junction ) design.faces[ end ] = ends[ end ].junction( away[ end ], floorAt( design.geom.levels, params, end === 'start' ? 0 : legs[ legs.length - 1 ].s1 ) );
				design.geom.faces = { start: design.faces.start?.face ?? 0, end: design.faces.end?.face ?? 0 };
				// The shoring along it (trench-shoring.js), stopping there.
				design.shoring = trenchShoring( design.geom, params, design.faces );
				design.parts.length = design.geom.pieces.length;
				design.geom.pieces.forEach( ( piece, i ) => {

					design.parts[ i ] ??= part();
					design.parts[ i ].box = sceneBounds( trenchBounds( design.geom, piece ) );

				} );
				// The P panel's levels and figures are this design's: shown afresh (it was refreshed for
				// the change before this was), and the profile if it's open on this trench.
				panel.refresh?.( entry );
				profile.refresh( entry );

			},
			// A flatten area came, went or changed: true if the ground along it is different now.
			onZones() {

				const before = design.groundKey;
				design.refresh();
				return design.groundKey !== before;

			},
			place: content => fitTrench( entry, content, design ),
			label: cut => labelOf( entry, design, cut ),
		};
		// One piece of the path: dug to the whole trench's surface, so where the pieces' boxes overlap
		// the terrain takes it once.
		const part = () => {

			const p = {
				type: 'cut',
				top: CUT,
				order,
				box: null,
				bounds: () => p.box,
				height: ( x, z ) => {

					const [ u, v ] = toPit( frame, x, z );
					return trenchSurfaceAt( design.geom, u, v, design.geom.maxDepth * progress( entry ) );

				},
				heightFinal: ( x, z ) => {

					const [ u, v ] = toPit( frame, x, z );
					return trenchSurfaceAt( design.geom, u, v );

				},
				inside: ( x, z, ground ) => trenchInside( design.geom, ...toPit( frame, x, z ), ground ),
			};
			return p;

		};
		// A box in the trench's frame as a box in the scene: round its four corners.
		const sceneBounds = ( { minU, maxU, minV, maxV } ) => {

			const xs = [], zs = [];
			for ( const [ u, v ] of [ [ minU, minV ], [ maxU, minV ], [ maxU, maxV ], [ minU, maxV ] ] ) {

				const { east, north } = pitToEnu( frame, u, v );
				xs.push( - east );
				zs.push( north );

			}

			return { minX: Math.min( ...xs ), maxX: Math.max( ...xs ), minZ: Math.min( ...zs ), maxZ: Math.max( ...zs ) };

		};
		return design;

	}

	// "Trench · 70 m · 8 in PVC · 1.00 % · 132 m³ cut", over the middle of the path.
	function labelOf( entry, design, cut ) {

		const { geom } = design;
		const { params, state } = entry;
		const middle = geom.path.length / 2;
		const [ u, v ] = pointAt( geom.path, middle );
		const { east, north } = pitToEnu( pitFrame( state ), u, v );
		const text = `Trench · ${ format( geom.path.length ) } m · ${ shortPipe( params ) } · ${ geom.levels.grade.toFixed( 2 ) } % · ${ format( cut ) } m³ cut`;
		return { text, anchor: new Vector3( - east, groundAlong( geom, middle ) + LABEL_HEIGHT, north ) };

	}

	// --- what's drawn in it ----------------------------------------------------------------

	// The pipe or duct bank on its bedding along each leg, trench boxes where it has them, and in build
	// mode its centreline, the floor's edges and the top of the cut's edges, with a see-through cap
	// along it to click. Built again whenever its levels, path, ground or what's in it change by more
	// than a couple of centimetres. In the content's frame: x along u, z along -v, y up from the
	// item's height.
	function fitTrench( entry, content, design ) {

		const { geom } = design;
		if ( ! geom ) return;
		const { params, state } = entry;
		content.position.y = 0;
		const step = v => Math.round( v / FIT_STEP );
		const key = JSON.stringify( [ step( state.up ), step( geom.levels.invertStart ), step( geom.levels.invertEnd ), step( geom.trim?.start ?? 0 ), step( geom.trim?.end ?? 0 ), design.groundKey, saveTrench( params ), design.shoring?.ends ?? null ] );
		if ( content.userData.trenchKey === key ) return;
		content.userData.trenchKey = key;
		for ( const old of content.children.filter( child => child.name === 'Trench pipe and lines' || child.name === 'Trench cap' ) ) {

			content.remove( old );
			old.traverse( o => {

				if ( ! o.geometry?.userData.shared ) o.geometry?.dispose();

			} );

		}

		const fitted = buildFitted( params, geom, state.up, design.shoring );
		useFastRaycast( fitted );
		drawnAfterGround( fitted );
		// Build-only parts follow build mode as models.js shows them.
		fitted.traverse( o => {

			if ( o.userData.buildOnly ) o.visible = models.buildMode;

		} );
		content.add( fitted );
		shapeGround();

	}

	// --- the tool ----------------------------------------------------------------------------

	// While a path is drawn: the line so far and on to the pointer, and its length by the pointer.
	let preview = null;
	const stopPreview = () => {

		if ( ! preview ) return;
		scene.remove( preview.line );
		preview.line.geometry.dispose();
		preview.label.remove();
		preview = null;

	};
	sidebar.addTool( {
		name: 'Trench',
		hint: 'Click its path, double-click to end',
		title: 'Click along the trench\'s path, double-click to end: a pipe trench, 1.8 m to the invert at each end, its sides sloped for the soil. Press P for the pipe, levels and shoring (a trench box, hydraulic shores, slide rail or sheet piles).',
		icon: TRENCH_ICON,
		mode: 'line',
		closes: false,
		onChange: ( points, cursor ) => {

			const all = [ ...points, ...cursor ? [ cursor ] : [] ];
			if ( ! preview ) {

				const line = new Line( new BufferGeometry(), drawLine );
				line.renderOrder = 1002;
				line.frustumCulled = false;
				line.raycast = () => {};
				const label = document.createElement( 'div' );
				label.className = 'handle-label row-label drawing-label';
				document.body.append( label );
				scene.add( line );
				preview = { line, label };

			}

			preview.line.geometry.dispose();
			preview.line.geometry = new BufferGeometry().setFromPoints( all.map( p => p.clone().setY( p.y + 0.1 ) ) );
			let length = 0;
			for ( let i = 1; i < all.length; i ++ ) length += Math.hypot( all[ i ].x - all[ i - 1 ].x, all[ i ].z - all[ i - 1 ].z );
			const end = all[ all.length - 1 ];
			const spot = end && toScreen( end, camera, canvas.getBoundingClientRect() );
			preview.label.hidden = ! spot?.visible || all.length < 2;
			if ( spot ) preview.label.style.transform = `translate( ${ spot.x.toFixed( 1 ) }px, ${ ( spot.y - 26 ).toFixed( 1 ) }px ) translate( -50%, -100% )`;
			const text = `${ length.toFixed( 1 ) } m · ${ Math.max( 0, all.length - 2 ) } bend${ all.length === 3 ? '' : 's' } · ${ DEFAULT_DEPTH } m to the invert${ points.length >= MAX_POINTS ? ' · 50 points at most' : '' }`;
			if ( preview.label.textContent !== text ) preview.label.textContent = text;

		},
		onCancel: stopPreview,
		onDone: async points => {

			stopPreview();
			const world = points.slice( 0, MAX_POINTS ).map( p => {

				const { east, north } = localToEnu( p );
				return [ east, north ];

			} );
			const placed = pathPlacement( world, 0 );
			const params = newTrenchParams( placed.points );
			const path = normaliseTrench( params );
			if ( ! path ) throw new Error( 'the points are all in one place' );
			if ( pathOf( path.points ).length > MAX_LENGTH ) throw new Error( `longer than ${ MAX_LENGTH } m: draw it in parts` );
			const entry = await models.load( { kind: TRENCH, params, east: placed.east, north: placed.north, heading: 0, up: null } );
			dig( entry );
			return entry;

		},
	} );

	// --- actions -----------------------------------------------------------------------------

	// A ridge of the swollen cut beside a leg, on the side the params say, SPOIL_TRENCH + 2 m back
	// from the top of the cut (WorkSafeBC 20.90(1) asks for 0.6 m) where it's deepest along the
	// pile. Where a leg runs into the pit round a manhole its end joins, the pile stops SPOIL_TRENCH
	// short of that pit's top, so it doesn't slump into it. The leg with the most room left beside
	// it; the longest, whole, where none has 2 m.
	async function spoil( entry ) {

		settle( entry );
		const design = designOf( entry );
		const loose = cutOf( entry ) * SWELL;
		if ( ! design?.geom || loose < 0.5 ) {

			toast( 'Nothing to pile up: this trench hasn\'t cut into the ground.' );
			return null;

		}

		const { geom } = design;
		const { legs } = geom.path;
		const clear = link => link ? link.pitReach() + SPOIL_TRENCH : 0;
		const room = legs.map( leg => ( {
			leg,
			s0: leg.s0 + ( leg === legs[ 0 ] ? clear( design.links?.start ) : 0 ),
			s1: leg.s1 - ( leg === legs[ legs.length - 1 ] ? clear( design.links?.end ) : 0 ),
		} ) );
		let pick = room.reduce( ( a, b ) => b.s1 - b.s0 > a.s1 - a.s0 ? b : a );
		if ( pick.s1 - pick.s0 < 2 ) {

			const longest = legs.reduce( ( a, b ) => b.length > a.length ? b : a );
			pick = { leg: longest, s0: longest.s0, s1: longest.s1 };

		}

		const { leg, s0, s1 } = pick;
		const middle = ( s0 + s1 ) / 2;
		let D = 0;
		for ( let s = s0; s < s1 + GROUND_STEP; s += GROUND_STEP ) D = Math.max( D, geom.depthAt( Math.min( s, s1 ) ) );
		const top = geom.width / 2 + runAt( geom.profileAt( D ), D );
		const side = entry.params.spoil === 'left' ? - 1 : 1;
		const [ du, dv ] = leg.dir;
		const frame = pitFrame( entry.state );
		const heading = ( ( Math.atan2( du, dv ) * 180 / Math.PI + entry.state.heading ) % 360 + 360 ) % 360;
		return spoilBeside( { loose, long: s1 - s0, place: clear => {

			const out = side * ( top + SPOIL_TRENCH + clear );
			const [ u, v ] = pointAt( geom.path, middle );
			// To the right of the leg's way is ( dv, -du ).
			return { ...pitToEnu( frame, u + dv * out, v - du * out ), heading: Math.round( heading * 100 ) / 100 };

		} } );

	}

	return {
		spoil,
		quantities,
		profile,
		designOf,
		// Set by manholes.js: the manholes linked ends take their inverts from.
		link: api => {

			network = api;

		},
	};

}

// --- building --------------------------------------------------------------------------------

// What the kind builds before the ground under it is known (and what's selected and measured): the
// cap along the path, flat, and a placeholder for what fitTrench draws in it.
function buildTrench( params ) {

	const group = new Group();
	group.name = 'Trench';
	group.add( capOf( params, null ) );
	const fitted = new Group();
	fitted.name = 'Trench pipe and lines';
	group.add( fitted );
	return group;

}

// A see-through ribbon the width of the top of the cut along the path, a few centimetres over the
// ground (flat at the item's height before the ground is known), to click and to see it by.
function capOf( params, fit ) {

	const path = pathOf( params.points );
	const halfAt = fit ? fit.topHalf : () => trenchWidth( params ) / 2;
	const positions = [];
	for ( const leg of path.legs ) {

		const [ du, dv ] = leg.dir;
		const steps = Math.max( 1, Math.ceil( leg.length / 2 ) );
		for ( let k = 0; k < steps; k ++ ) {

			const quad = [ k / steps, ( k + 1 ) / steps ].map( t => {

				const s = leg.s0 + leg.length * t;
				const [ u, v ] = [ leg.a[ 0 ] + du * leg.length * t, leg.a[ 1 ] + dv * leg.length * t ];
				const y = fit ? fit.groundAt( s ) + 0.04 : 0.04;
				const h = halfAt( s );
				// Right and left of the way it runs; in the content's frame z is -v.
				return [ [ u + dv * h, y, - ( v - du * h ) ], [ u - dv * h, y, - ( v + du * h ) ] ];

			} );
			const [ [ a, b ], [ c, d ] ] = quad;
			positions.push( ...a, ...c, ...b, ...b, ...c, ...d );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	const cap = new Mesh( geometry, capMaterial );
	cap.name = 'Trench cap';
	cap.renderOrder = 1;
	cap.userData.noCollide = true;
	cap.userData.buildOnly = true;
	return cap;

}

const _m = new Matrix4();
const _q = new Quaternion();
const _e = new Euler();
const _p = new Vector3();
const _s = new Vector3( 1, 1, 1 );

// Everything drawn in the trench, in the content's frame, `up` being the item's height, with its
// shoring as `shoring` (trench-shoring.js) plans it.
function buildFitted( params, geom, up, shoring = null ) {

	const group = new Group();
	group.name = 'Trench pipe and lines';
	const { levels, path, width } = geom;
	const parts = new Parts();
	const y = level => level - up;
	const at = ( leg, t ) => [ leg.a[ 0 ] + leg.dir[ 0 ] * t, leg.a[ 1 ] + leg.dir[ 1 ] * t ];
	// A piece laid along a leg from s0 to s1, its front (-z) the way the path runs, pitched to the
	// grade, its middle `lift` above the invert there.
	const along = ( leg, s0, s1, lift, scale = 1 ) => {

		const [ u0, v0 ] = at( leg, s0 - leg.s0 ), [ u1, v1 ] = at( leg, s1 - leg.s0 );
		const [ y0, y1 ] = [ y( invertAt( levels, s0 ) ), y( invertAt( levels, s1 ) ) ];
		// Turned so -z runs along it on plan (as a heading turns an item), then pitched to the grade.
		_q.setFromEuler( _e.set( Math.atan2( y1 - y0, s1 - s0 ), Math.atan2( - leg.dir[ 0 ], leg.dir[ 1 ] ), 0, 'YXZ' ) );
		_p.set( ( u0 + u1 ) / 2, ( y0 + y1 ) / 2 + lift, - ( v0 + v1 ) / 2 );
		return _m.compose( _p, _q, _s.set( 1, 1, scale ) );

	};
	const od = outsideHeight( params );
	const pipe = pipeOf( params );
	const material = params.carries === 'duct' ? PAINTS.duct : PAINTS[ params.material ] ?? PAINTS.custom;
	// Which model, if one fits.
	const model = params.carries === 'duct'
		? ( Math.abs( params.ductWidth - MODELS.duct.width ) <= MODEL_FIT && Math.abs( params.ductHeight - MODELS.duct.height ) <= MODEL_FIT ? MODELS.duct : null )
		: ( params.material === 'rcp' && params.size === 36 ? MODELS.rcp36 : null );
	// At an end linked to a manhole the pipe and its bedding stop at the manhole's wall.
	const last = path.legs.length - 1;
	for ( const [ i, leg ] of path.legs.entries() ) {

		const s0 = leg.s0 + ( i === 0 ? geom.trim?.start ?? 0 : 0 );
		const s1 = leg.s1 - ( i === last ? geom.trim?.end ?? 0 : 0 );
		if ( s1 - s0 < 0.01 ) continue;
		// Bedding under it, the trench's width, from the floor up to the invert, carried on round the
		// bend's outside.
		const reach = i < last ? width / 2 : 0;
		const back = i > 0 ? width / 2 : 0;
		if ( params.bedding > 0 ) {

			const length = s1 - s0 + reach + back;
			const geometry = new BoxGeometry( width, params.bedding, length );
			parts.add( PAINTS.bedding, geometry.applyMatrix4( along( leg, s0 - back, s1 + reach, - params.bedding / 2 ) ) );

		}

		if ( model ) {

			// Laid end to end from the start of the leg; the last one cut to fit.
			const t = template( model.id );
			const count = Math.ceil( ( s1 - s0 ) / model.length - 0.02 );
			for ( let k = 0; k < count; k ++ ) {

				const a = s0 + k * model.length;
				const b = Math.min( s1, a + model.length );
				if ( b - a < 0.05 ) continue;
				const centre = params.carries === 'duct' ? - t.minY : od / 2 - ( t.minY + t.maxY ) / 2;
				const m = along( leg, a, b, centre, ( b - a ) / model.length );
				for ( const { geometry, material: paint } of t.meshes ) parts.add( paint, geometry.clone().applyMatrix4( m ) );

			}

		} else if ( params.carries === 'duct' ) {

			parts.add( material, new BoxGeometry( params.ductWidth, params.ductHeight, s1 - s0 ).applyMatrix4( along( leg, s0, s1, params.ductHeight / 2 ) ) );

		} else {

			// A plain pipe, with a ball at each bend so the legs meet.
			const r = pipe.od / 2;
			parts.add( material, new CylinderGeometry( r, r, s1 - s0, 28, 1 ).rotateX( Math.PI / 2 ).applyMatrix4( along( leg, s0, s1, r ) ) );
			if ( i > 0 ) {

				const [ u, v ] = leg.a;
				parts.add( material, new SphereGeometry( r, 28, 14 ).translate( u, y( invertAt( levels, leg.s0 ) ) + r, - v ) );

			}

		}

	}

	// The shoring: trench boxes, hydraulic shores, slide rail or sheet piles, each member where the
	// plan puts it (shoring-runs.js). How many of each, for the tests.
	const counts = shoring?.system ? buildTrenchShoring( parts, shoring, { x: u => u, z: ( u, v ) => - v, y } ) : null;

	parts.build( group );
	group.userData.boxes = counts?.boxes ?? 0;
	group.userData.shoring = counts;
	// Each mesh named for what it is: the pipe (by material), a library model's, the bedding, the
	// shoring's members.
	const names = new Map( [ ...SHORING_NAMES, ...Object.entries( PAINTS ).map( ( [ key, paint ] ) => [ paint, { bedding: 'bedding', duct: 'duct bank' }[ key ] ?? `pipe: ${ key }` ] ) ] );
	if ( model ) for ( const { material: paint } of template( model.id ).meshes ) names.set( paint, `model: ${ model.id }` );
	for ( const mesh of group.children ) {

		mesh.name = names.get( mesh.material ) ?? 'trench box';
		mesh.castShadow = mesh.receiveShadow = true;

	}

	// Build-only: the centreline (dashed, on the ground), the floor's edges (dashed) and the top of the
	// cut's (where the profile for the depth there meets the ground), leg by leg.
	const ground = s => y( groundAlong( geom, s ) );
	const topHalf = s => {

		const D = geom.depthAt( s );
		return width / 2 + runAt( geom.profileAt( D ), D );

	};
	const centre = [], floors = [], tops = [];
	for ( const leg of path.legs ) {

		const n = Math.max( 1, Math.ceil( leg.length / GROUND_STEP ) );
		const [ du, dv ] = leg.dir;
		for ( let k = 0; k < n; k ++ ) {

			const [ sa, sb ] = [ leg.s0 + leg.length * k / n, leg.s0 + leg.length * ( k + 1 ) / n ];
			const point = ( s, out, level ) => {

				const [ u, v ] = at( leg, s - leg.s0 );
				return [ u + dv * out, level, - ( v - du * out ) ];

			};
			centre.push( ...point( sa, 0, ground( sa ) + 0.06 ), ...point( sb, 0, ground( sb ) + 0.06 ) );
			for ( const side of [ - 1, 1 ] ) {

				const floor = s => y( floorAt( levels, params, s ) ) + 0.03;
				floors.push( ...point( sa, side * width / 2, floor( sa ) ), ...point( sb, side * width / 2, floor( sb ) ) );
				tops.push( ...point( sa, side * topHalf( sa ), ground( sa ) + 0.06 ), ...point( sb, side * topHalf( sb ), ground( sb ) + 0.06 ) );

			}

		}

	}

	const lines = [ [ centre, centreLine ], [ floors, floorLine ], [ tops, edgeLine ] ].map( ( [ positions, paint ] ) => {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
		const line = new LineSegments( geometry, paint );
		if ( paint.isLineDashedMaterial ) line.computeLineDistances();
		line.raycast = () => {};
		line.userData.noCollide = line.userData.buildOnly = true;
		return line;

	} );
	group.add( ...lines );
	group.add( capOf( params, { groundAt: ground, topHalf } ) );
	return group;

}


// "8 in PVC", "600 mm pipe", "duct bank 0.50 × 0.40 m": what's in it, short.
function shortPipe( params ) {

	if ( params.carries === 'duct' ) return pipeOf( params ).label;
	return params.material === 'custom' ? `${ Math.round( params.od * 1000 ) } mm pipe` : `${ params.size } in ${ { pvc: 'PVC', hdpe: 'HDPE', rcp: 'RCP' }[ params.material ] }`;

}

function lengthText( params ) {

	const { length, legs } = pathOf( params.points );
	return `${ length.toFixed( 1 ) } m${ legs.length > 1 ? `, ${ legs.length } legs` : '' }`;

}

function gradeText( levels ) {

	if ( ! levels ) return '';
	return levels.grade < 0 ? `${ levels.grade.toFixed( 2 ) } % (rising to the end)` : `${ levels.grade.toFixed( 2 ) } %`;

}

// "1, 2, 3, 5" as "1-3, 5".
function ranges( list ) {

	const out = [];
	for ( const k of list ) {

		const last = out[ out.length - 1 ];
		if ( last && k === last[ 1 ] + 1 ) last[ 1 ] = k;
		else out.push( [ k, k ] );

	}

	return out.map( ( [ a, b ] ) => a === b ? `${ a }` : `${ a }-${ b }` ).join( ', ' );

}

function capitalise( text ) {

	return text.charAt( 0 ).toUpperCase() + text.slice( 1 );

}

function format( value ) {

	if ( value >= 100 ) return Math.round( value ).toLocaleString( 'en-CA' );
	return value >= 10 ? value.toFixed( 0 ) : value.toFixed( 1 );

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
