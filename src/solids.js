import { BufferAttribute, BufferGeometry, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial } from 'three';
import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { registerKind } from './kinds.js';
import { localToEnu } from './geo.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { ownToSite, siteToOwn } from './polygon-edit.js';
import { outlineTool } from './existing.js';
import { formatArea, formatLength, formatVolume, isImperial, parseLength } from './units.js';
import { stepOf } from './step-export.js';
import { SOLID, SolidError, edgesOf, figuresOf, meshOf, normaliseSolid, parsePath, parseProfile, pointsText, reshapeSolid, saveSolid, withSolid } from './solid-design.js';
import { draftedLines } from './markup-design.js';
import { isSimple, perimeter, polygonArea } from './polygon.js';

// Solids in the editor (solid-design.js on Manifold): the library's Solid tool (click round an
// outline in plan: 1 m up) and Sweep tool (click along a path: a 0.3 m square swept along it), the P
// panel's profile, plane, height, shape, fillets and chamfers, and the booleans (join, cut, overlap)
// and Split in the Precise menu (transform-tool.js addMenuItem). Their sharp edges are snapped to.
//
// { ready (a promise: Manifold loaded), combine( entries, op ), split( entry ), figures( entry ),
//   addTools() }

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 52h64v12H0z" fill="#5b4a3a"/><path d="M12 50V28l10-8h30v22l-10 8z" fill="#b5b1a8"/><path d="M12 28l10-8h30l-10 8z" fill="#d6d1c7"/><path d="M42 28l10-8v22l-10 8z" fill="#8f8b83"/><circle cx="27" cy="39" r="6" fill="#2a3844"/><path d="M12 50V28l10-8h30v22l-10 8zM12 28h30v22M42 28l10-8" fill="none" stroke="#e4e7ea" stroke-width="2" stroke-linejoin="round"/></svg>';
const SWEEP_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 52h64v12H0z" fill="#5b4a3a"/><path d="M8 50h22a16 16 0 0 0 16-16V14h10v20a26 26 0 0 1-26 26H8z" fill="#b5b1a8" stroke="#e4e7ea" stroke-width="2" stroke-linejoin="round"/><path d="M46 14h10l-3-5h-10z" fill="#d6d1c7" stroke="#e4e7ea" stroke-width="2" stroke-linejoin="round"/><path d="M13 55h17a21 21 0 0 0 21-21V20" fill="none" stroke="#c9813a" stroke-width="2.5" stroke-dasharray="4 3"/></svg>';
// How it's made, as the P panel offers it. Changing it turns the solid into one of the same size
// made the other way (reshapeSolid), rather than reading its outline as something else.
const SHAPES = { extruded: 'extrude', revolved: 'revolve', swept: 'sweep' };
const PLANES = { 'flat, pushed up': 'plan', 'standing, pushed through': 'elevation' };
const MARKUP = 'markup';
const round3 = v => Math.round( v * 1000 ) / 1000 + 0;
// Pushed up from a flat outline: the push/pull arrows work on its top, bottom and sides.
const pushable = p => p.shape === 'extrude' && p.plane !== 'elevation';
const CORNERS = { none: '', fillet: 'fillet', chamfer: 'chamfer' };
const OPS = { union: 'joined', subtract: 'cut', intersect: 'overlap' };
const paint = new MeshStandardMaterial( { color: 0xc4c9ce, roughness: 0.75, metalness: 0.05, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 } );
const broken = new MeshStandardMaterial( { color: 0xd04040, roughness: 0.8, transparent: true, opacity: 0.5 } );
const edgeLine = new LineBasicMaterial( { color: 0x2b3137 } );

let wasm = null;
const loading = Module( { locateFile: () => wasmUrl } ).then( m => {

	m.setup();
	wasm = m;
	return m;

} );

export function setUpSolids( { scene, camera, canvas, models, sidebar, transform = null, toast = null, stepButton = null, getProjectName = () => null, getGrid = () => null } ) {

	// Per params object (an entry's, as built): { figures, edges } or { error }.
	const made = new WeakMap();
	const solids = () => models.entries.filter( e => e.kind === SOLID && ! e.placing );

	function build( params ) {

		const group = new Group();
		group.name = 'Solid';
		if ( ! wasm ) return group;
		try {

			const out = withSolid( wasm, params, solid => ( { ...meshOf( solid ), figures: figuresOf( solid ), edges: edgesOf( solid ) } ) );
			made.set( params, { figures: out.figures, edges: out.edges } );
			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( out.positions, 3 ) );
			geometry.setIndex( new BufferAttribute( out.index, 1 ) );
			geometry.computeVertexNormals();
			const mesh = new Mesh( geometry, paint );
			mesh.name = 'solid';
			mesh.castShadow = mesh.receiveShadow = true;
			const lines = new LineSegments( new EdgesGeometry( geometry, 25 ), edgeLine );
			lines.raycast = () => {};
			lines.userData.noCollide = true;
			group.add( mesh, lines );

		} catch ( error ) {

			// Can't be made as it is (a fillet too big for it): a red box where it was, and why.
			if ( ! ( error instanceof SolidError ) ) console.error( error );
			made.set( params, { error: error.message } );
			const mesh = new Mesh( new BufferGeometry().setFromPoints( [] ), broken );
			group.add( mesh );

		}

		useFastRaycast( group );
		drawnAfterGround( group );
		return group;

	}

	// What it's made of now (its params' figures), built if need be.
	const infoOf = entry => made.get( entry.params ) ?? {};
	const levelOf = entry => localToEnu( entry.pivot.position ).up;

	registerKind( SOLID, {
		undoable: true,
		label: 'Solid',
		layer: 'Solids',
		prepare: () => loading,
		build,
		normalize: normaliseSolid,
		save: saveSolid,
		snap: 'lowest',
		solid: false,
		// What P shows it (legend.js).
		settingsText: 'Height, outline, how it\'s made, fillets; exact position',
		snapShapes: entry => {

			const { edges = [] } = infoOf( entry );
			const up = levelOf( entry );
			const site = ( [ u, v, w ] ) => [ ...ownToSite( entry.state, [ u, v ] ), up + w ];
			return { polylines: edges.map( ( [ a, b ] ) => ( { name: entry.state.name, ref: entry, points: [ site( a ), site( b ) ], closed: false } ) ) };

		},
		// Push/Pull (handles.js): its top and bottom up and down (its height), and, pushed up from a flat
		// outline, each side of the outline out or in and its corners dragged. Moved up or down, its
		// level is its own (state.up), not a param: byLevel.
		lift: {
			byLevel: true,
			levels: entry => {

				const base = levelOf( entry );
				const f = infoOf( entry ).figures;
				return f ? { base, bottom: base + f.min[ 2 ], top: base + f.max[ 2 ] } : { base, bottom: base, top: base + ( entry.params.height ?? 0 ) };

			},
			top: ( params, levels, top ) => pushable( params ) && Number.isFinite( top ) ? { height: Math.max( 0.001, round3( top - levels.bottom ) ) } : null,
			bottom: ( params, levels, bottom ) => Number.isFinite( bottom ) ? {} : null,
		},
		resize: {
			shape: params => pushable( params ) ? 'points' : null,
			closed: true,
			points: params => params.profile,
			withPoints: ( params, points ) => ( { ...params, profile: points.map( ( [ u, v ] ) => [ u, v ] ) } ),
			valid: params => isSimple( params.profile ),
			dimensions: true,
			live: true,
			label: params => `${ params.profile.length } corners · ${ formatLength( perimeter( params.profile ) ) } round · ${ formatArea( polygonArea( params.profile ), 2 ) } · ${ formatLength( params.height ) } tall`,
		},
		fields: [
			{ key: 'label', label: 'label', type: 'text', section: 'Shape' },
			{ key: 'shape', label: 'made by', options: SHAPES, section: 'Shape', when: p => p.shape !== 'combine', undoable: true,
				patch: ( value, p, entry ) => value === p.shape ? {} : reshapeSolid( p, value, infoOf( entry ).figures ) },
			{ key: 'plane', label: 'drawn', options: PLANES, section: 'Shape', when: p => p.shape === 'extrude', undoable: true,
				patch: ( value, p, entry ) => value === p.plane ? {} : reshapeSolid( p, 'extrude', infoOf( entry ).figures, value ) },
			{ key: 'profile', label: p => p.shape === 'revolve' ? 'profile (radius, up; ... or w x h, ⌀d)' : p.shape === 'sweep' ? 'profile across the path (across, up; ... or w x h, ⌀d)' : p.plane === 'elevation' ? 'profile (across, up; ... or w x h, ⌀d)' : 'outline (east, north; ... or w x l, ⌀d)', type: 'text', section: 'Shape',
				when: p => p.shape !== 'combine',
				get: p => pointsText( p.profile ),
				patch: ( value, p ) => {

					const profile = parseProfile( value, p, parseLength );
					if ( ! profile ) toast?.( 'A profile is "2 x 1", "⌀0.6", or three points or more: "0, 0; 2, 0; 2, 1"' );
					return profile ? { profile } : {};

				} },
			{ key: 'height', label: p => p.plane === 'elevation' ? 'thickness (m)' : 'height (m)', min: 0.001, step: 0.01, section: 'Shape', when: p => p.shape === 'extrude' },
			{ key: 'angle', label: 'turned (°)', min: 1, max: 360, step: 1, section: 'Shape', when: p => p.shape === 'revolve' },
			{ key: 'path', label: 'path (right, front, up; ...)', type: 'text', section: 'Shape', when: p => p.shape === 'sweep',
				get: p => pointsText( p.path ?? [] ),
				patch: value => {

					const path = parsePath( value, parseLength );
					if ( ! path ) toast?.( 'A path is two points or more: "0, 0, 0; 5, 0, 0; 5, 5, 0"' );
					return path ? { path } : {};

				} },
			{ key: 'corner', label: 'profile corners', options: CORNERS, section: 'Edges', when: p => p.shape !== 'combine', patch: ( value, p ) => ( { corner: value, cornerSize: value ? p.cornerSize || 0.05 : 0 } ) },
			{ key: 'cornerSize', label: p => p.corner === 'fillet' ? 'fillet radius (m)' : 'chamfer (m)', min: 0, step: 0.005, section: 'Edges', when: p => !! p.corner },
			{ key: 'roundEdges', label: 'every edge rounded (m)', min: 0, step: 0.005, section: 'Edges', when: p => p.shape === 'extrude' },
		],
		readouts: [
			{ label: 'volume', get: entry => infoOf( entry ).figures ? formatVolume( infoOf( entry ).figures.volume, 3 ) : '' },
			{ label: 'surface', get: entry => infoOf( entry ).figures ? formatArea( infoOf( entry ).figures.area, 2 ) : '' },
			{ label: 'size', get: entry => infoOf( entry ).figures ? infoOf( entry ).figures.size.map( v => formatLength( v ) ).join( ' × ' ) : '' },
			{ label: 'made of', get: entry => entry.params.shape === 'combine' ? `${ entry.params.parts.length } parts, ${ OPS[ entry.params.op ] }` : '' },
			{ label: 'note', note: true, get: entry => infoOf( entry ).error ?? '' },
		],
		actions: [
			{ label: 'Split into its parts', when: p => p.shape === 'combine', run: entry => split( entry ) },
		],
	} );

	// --- booleans -------------------------------------------------------------------------------

	// The solids joined (union), the first cut by the rest (subtract), or where they all overlap
	// (intersect): one solid made of them as parts, where the first was. One step to undo.
	async function combine( entries, op ) {

		const list = entries.filter( e => e.kind === SOLID && ! e.placing );
		if ( list.length < 2 || list.length !== entries.length ) throw new Error( 'Select two solids or more (a Solid or a Sweep from the library) to join, cut or overlap' );
		if ( list.some( e => e.locked ) ) throw new Error( 'Unlock them first' );
		return combinePlaced( list, list.map( placementOf ), op );

	}

	// An entry's solid as a part: its params and where it is (its level as built, snapped or not).
	const placementOf = entry => ( { params: entry.params, east: entry.state.east, north: entry.state.north, up: levelOf( entry ), heading: entry.state.heading, name: entry.state.name, layer: entry.layer } );

	// Solids where they are (placements: { params, east, north, up, heading }) as one, the first's
	// place its own; the entries taken away (one step to undo).
	async function combinePlaced( gone, placements, op ) {

		await loading;
		const [ base ] = placements;
		const parts = placements.map( p => ( {
			params: saveSolid( p.params ),
			at: [ ...siteToOwn( base, [ p.east, p.north ] ), p.up - base.up ].map( v => Math.round( v * 1e6 ) / 1e6 ),
			heading: Math.round( ( ( p.heading - base.heading ) % 360 ) * 1e6 ) / 1e6,
		} ) );
		const params = { shape: 'combine', op, parts, label: '' };
		const check = withSolid( wasm, params, figuresOf );
		if ( ! ( check.volume > 1e-9 ) ) throw new Error( op === 'intersect' ? 'They don\'t overlap: nothing is left' : 'Nothing is left of it' );
		const verb = { union: 'join', subtract: 'cut', intersect: 'overlap' }[ op ];
		return replace( gone, [ { kind: SOLID, name: `${ base.name } ${ OPS[ op ] }`, params, east: base.east, north: base.north, up: base.up, heading: base.heading, ...base.layer ? { layer: base.layer } : {} } ], `${ verb } ${ placements.length } solids` );

	}

	// A new solid (a config: sketched on a face, sketch-tool.js) joined to a solid, or cut from it.
	async function addTo( entry, config, op ) {

		if ( entry.locked ) throw new Error( 'Unlock it first' );
		const added = { params: config.params, east: config.east, north: config.north, up: config.up, heading: config.heading ?? 0, name: config.name };
		return combinePlaced( [ entry ], [ placementOf( entry ), added ], op );

	}

	// A combined solid back into its parts, each where it was.
	async function split( entry ) {

		if ( entry.params.shape !== 'combine' ) throw new Error( 'Only a joined, cut or overlapped solid splits' );
		if ( entry.locked ) throw new Error( 'Unlock it first' );
		const up0 = levelOf( entry );
		const configs = entry.params.parts.map( ( part, i ) => {

			const [ east, north ] = ownToSite( entry.state, [ part.at[ 0 ], part.at[ 1 ] ] );
			return { kind: SOLID, name: `${ entry.state.name } ${ i + 1 }`, params: part.params, east, north, up: up0 + part.at[ 2 ], heading: ( ( entry.state.heading + part.heading ) % 360 + 360 ) % 360, ...entry.layer ? { layer: entry.layer } : {} };

		} );
		return replace( [ entry ], configs, `split ${ entry.state.name }` );

	}

	// Entries taken away and configs loaded in their place, as one step to undo.
	async function replace( gone, configs, label ) {

		const removal = sidebar.removalStep( '', gone );
		removal.redo();
		const placed = [];
		for ( const config of configs ) placed.push( await models.load( config ) );
		const added = sidebar.removalStep( '', placed );
		sidebar.history.push( {
			label,
			undo: async () => {

				added.redo();
				await removal.undo();

			},
			redo: async () => {

				removal.redo();
				await added.undo();

			},
		} );
		sidebar.select( placed[ 0 ] );
		if ( placed.length > 1 ) sidebar.setSelection?.( placed );
		return placed;

	}

	const figures = entry => infoOf( entry ).figures ?? null;

	// The Precise menu's booleans.
	const run = op => async entries => {

		try {

			const [ out ] = await combine( entries, op );
			const f = figures( out );
			toast?.( `${ out.state.name }: ${ f ? formatVolume( f.volume, 3 ) : '' }. Split it (P) to get the parts back` );

		} catch ( error ) {

			toast?.( error.message );

		}

	};
	const many = entries => entries.length >= 2 && entries.every( e => e.kind === SOLID );
	transform?.addMenuItem?.( { op: 'union', name: 'Join solids', title: 'The selected solids as one (union)', shown: many, run: run( 'union' ) } );
	transform?.addMenuItem?.( { op: 'subtract', name: 'Cut solids', title: 'The first selected solid with the others cut out of it (subtract)', shown: many, run: run( 'subtract' ) } );
	transform?.addMenuItem?.( { op: 'intersect', name: 'Overlap of solids', title: 'Only where the selected solids overlap (intersect)', shown: many, run: run( 'intersect' ) } );
	transform?.addMenuItem?.( { op: 'split', name: 'Split solid', title: 'A joined, cut or overlapped solid back into its parts', shown: entries => entries.length === 1 && entries[ 0 ].kind === SOLID && entries[ 0 ].params.shape === 'combine', run: async ( [ entry ] ) => {

		try {

			await split( entry );

		} catch ( error ) {

			toast?.( error.message );

		}

	} } );

	// --- a drawn outline pushed up ---------------------------------------------------------------

	// A markup drawn closed (a rectangle, a circle, a polyline closed into a polygon): its outline in
	// its own frame, or null.
	function outlineOf( entry ) {

		if ( entry?.kind !== MARKUP || entry.placing ) return null;
		const [ shape ] = draftedLines( entry.params );
		return shape?.closed && shape.points.length >= 3 ? shape.points : null;

	}

	// The outline made a solid pushed up `height` from where it was drawn, in its place (one step to
	// undo), selected with Push/Pull's arrow on its top to pull it to the height wanted.
	async function extrudeOutline( entry, height = 1 ) {

		const points = outlineOf( entry );
		if ( ! points ) throw new Error( 'Only a closed outline extrudes: a rectangle, a circle, or a polyline closed into a polygon' );
		if ( entry.locked ) throw new Error( 'Unlock it first' );
		await loading;
		const us = points.map( p => p[ 0 ] ), vs = points.map( p => p[ 1 ] );
		const [ cu, cv ] = [ ( Math.min( ...us ) + Math.max( ...us ) ) / 2, ( Math.min( ...vs ) + Math.max( ...vs ) ) / 2 ];
		const profile = points.map( ( [ u, v ] ) => [ round6( u - cu ), round6( v - cv ) ] );
		const [ east, north ] = ownToSite( entry.state, [ cu, cv ] );
		const up = Number.isFinite( entry.state.up ) ? round6( entry.state.up + Math.min( ...points.map( p => p[ 2 ] ?? 0 ) ) ) : null;
		const kind = { rectangle: 'rectangle', circle: 'circle' }[ entry.params.type ] ?? 'outline';
		const [ solid ] = await replace( [ entry ], [ { kind: SOLID, name: 'Solid', params: { shape: 'extrude', plane: 'plan', profile, height }, east: round6( east ), north: round6( north ), up, heading: entry.state.heading, ...entry.layer ? { layer: entry.layer } : {} } ], `extrude ${ kind }` );
		toast?.( `The ${ kind } is a solid ${ formatLength( height ) } tall: drag the arrow on its top (or click it to type the height)` );
		return solid;

	}

	const round6 = v => Math.round( v * 1e6 ) / 1e6 + 0;
	const extrudeNow = entry => extrudeOutline( entry ).then( solid => {

		// Push/Pull, so its top's arrow is there to pull.
		document.querySelector( '.tool-bar [data-tool="push"]' )?.click();
		sidebar.select?.( solid );
		return solid;

	}, error => toast?.( error.message ) );

	// Push/Pull pressed on a drawn outline: pushed up into a solid (Shapr3D's way with a sketch).
	sidebar.setPushOutline?.( entry => {

		if ( ! outlineOf( entry ) || entry.locked ) return false;
		extrudeNow( entry );
		return true;

	} );
	// And a button for it over the selected outline.
	sidebar.toolbar?.addButton?.( {
		name: 'extrude-outline',
		text: 'Extrude',
		title: 'Push it up into a solid (1 m, then drag its top arrow or type the height). Push/Pull (K) on it does the same',
		icon: '<path d="M4 16l8 4 8-4-8-4z"/><path d="M12 12V3M9 6l3-3 3 3"/>',
		shown: entry => !! outlineOf( entry ) && ! entry.locked,
		run: entry => extrudeNow( entry ),
	} );
	// And in the outline's P panel, once markups are there (main.js calls it after they start).
	function addOutlineAction( markupKind ) {

		if ( ! markupKind || markupKind.actions.some( a => a.label === 'Extrude into a solid' ) ) return;
		markupKind.actions.push( { label: 'Extrude into a solid', section: 'Actions', when: ( p, entry ) => !! outlineOf( entry ), run: entry => {

			extrudeNow( entry );

		} } );

	}

	// --- the library's tools --------------------------------------------------------------------

	function addTools() {

		outlineTool( { scene, camera, canvas, sidebar }, {
			name: 'Solid',
			hint: 'Click round its outline, double-click to end',
			title: 'A solid, for precise modelling: click round its outline (snapped, lengths typed), double-click to close it: 1 m up. Press P for its height, profile (typed: 2 x 1, ⌀0.6 or points), drawn in plan or elevation, extrude, revolve or sweep, and fillets or chamfers. Select two or more for Precise: Join, Cut, Overlap.',
			icon: ICON,
			what: 'solid outline',
			make: async ( { east, north, points } ) => {

				await loading;
				const entry = await models.load( { kind: SOLID, name: 'Solid', params: { shape: 'extrude', profile: points, height: 1 }, east, north, heading: 0, up: null } );
				toast?.( 'A solid, 1 m up. Press P for its height, profile, fillets and chamfers' );
				return entry;

			},
		} );

		sidebar.addTool( {
			name: 'Sweep',
			hint: 'Click along its path, double-click to end',
			title: 'A profile swept along a path (a curb, a pipe, a handrail): click along the path, double-click to end. A 0.3 m square at first: press P for its profile (typed: 0.15 x 0.45, ⌀0.3 or points) and the path\'s levels.',
			icon: SWEEP_ICON,
			mode: 'line',
			onDone: async points => {

				await loading;
				const site = points.map( p => localToEnu( p ) );
				const [ first ] = site;
				const path = site.map( p => [ p.east - first.east, p.north - first.north, 0 ] );
				if ( path.length < 2 ) throw new Error( 'a path needs two points or more' );
				const entry = await models.load( { kind: SOLID, name: 'Sweep', params: { shape: 'sweep', profile: [ [ - 0.15, 0 ], [ 0.15, 0 ], [ 0.15, 0.3 ], [ - 0.15, 0.3 ] ], path }, east: first.east, north: first.north, heading: 0, up: null } );
				toast?.( 'A sweep, a 0.3 m square along the path. Press P for its profile' );
				return entry;

			},
		} );

	}

	// --- STEP ---------------------------------------------------------------------------------------

	// The solids selected (or all of them) as a STEP file: { text, count, units, grid }.
	// A solid as placed: { name, mesh } (Manifold's getMesh()), in metres east, north and up from
	// the site point; null if it can't be made. For STEP here and IFC (ifc-export-button.js).
	function bodyOf( entry ) {

		if ( entry?.kind !== SOLID || ! wasm || infoOf( entry ).error ) return null;
		const { east, north, heading } = entry.state;
		const up = levelOf( entry );
		return withSolid( wasm, entry.params, solid => {

			const placed = solid.rotate( [ 0, 0, - heading ] );
			const there = placed.translate( [ east, north, up ] );
			try {

				return { name: entry.state.name, mesh: there.getMesh() };

			} finally {

				placed.delete();
				there.delete();

			}

		} );

	}

	function stepNow( { entries = null } = {} ) {

		const chosen = ( entries ?? sidebar.getSelection() ).filter( e => e.kind === SOLID );
		const list = chosen.length ? chosen : solids();
		const bodies = list.map( bodyOf ).filter( Boolean );

		const grid = getGrid();
		const units = isImperial() ? 'in' : 'mm';
		const text = stepOf( bodies, { name: String( getProjectName() || 'World Drive Build' ), units, at: grid ? ( x, y, z ) => [ ...grid.at( x, y ), z ] : undefined } );
		return { text, count: bodies.length, units, grid: grid?.name ?? null };

	}

	function downloadStep() {

		if ( ! wasm ) return toast?.( 'Solids are still loading' );
		const out = stepNow();
		if ( ! out.count ) {

			toast?.( 'No solids to export to STEP: make one with the library\'s Solid or Sweep (IFC exports the rest)' );
			return out;

		}

		const stem = String( getProjectName() || 'solids' ).trim().replace( /[^\w .-]+/g, '' ).replace( /\s+/g, '-' ).slice( 0, 60 ) || 'solids';
		const name = `${ stem }.step`;
		const url = URL.createObjectURL( new Blob( [ out.text ], { type: 'application/step' } ) );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = name;
		link.click();
		setTimeout( () => URL.revokeObjectURL( url ), 1000 );
		toast?.( `Saved ${ name }: ${ out.count } solid${ out.count === 1 ? '' : 's' } in ${ out.units === 'in' ? 'inches' : 'millimetres' }${ out.grid ? ` on ${ out.grid }` : ' from the site point' }` );
		return out;

	}

	stepButton?.addEventListener( 'click', () => downloadStep() );

	return { ready: loading, combine, addTo, split, figures, addTools, solids, bodyOf, stepNow, downloadStep, extrudeOutline, addOutlineAction, outlineOf };

}

// (For the tests: Manifold's module once loaded.)
export const manifoldReady = () => loading;
