import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, LineBasicMaterial, Mesh, MeshBasicMaterial, ShapeUtils, Vector2 } from 'three';
import { registerKind } from './kinds.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { Parts } from './shoring-models.js';
import { FORM_PAINT } from './concrete-models.js';
import { MAX_POINTS } from './trench-design.js';
import { insidePolygon, isSimple, nearestOnPolygon, perimeter, polygonArea } from './polygon.js';
import { EXPOSURE_OPTIONS, FC, FT2, LB } from './concrete-sizes.js';
import { BAR_OPTIONS } from './rebar-sizes.js';
import { againstOf, facesText } from './against-design.js';
import { elevationText } from './datum.js';
import { solidInto, solidOutlines, verifyTag } from './extrude-models.js';
import { EXTRUDE, EXTRUDE_FORMS, EXTRUDE_LEVEL_BY, EXTRUDE_STATUSES, demoOf, extrudeFaces, extrudeFlags, extrudeForms, extrudeLevels, extrudeOrder, extrudeRebar, extrudeShape, nextExtrudeLabel, normaliseExtrude, saveExtrude } from './extrude-design.js';
import { solidShape } from './extrude-shape.js';
import { cutActions, extrasFields, outlineTool } from './existing.js';

// Extruded pours (extrude-design.js): a pour of any outline between its bottom and its top, in tiers
// (steps: an L-shaped notched block is one element) with chamfered edges, new (its exact volume, the
// footing forms' job-built ply round each tier's faces, a mat of bars only if asked for), existing
// (hatched grey; cut for partial demo, existing below and red above) or demo. The Extruded pour tool
// is clicked round its outline as the Slab tool is; P has its levels, chamfers, faces cast against,
// bars and, existing, its condition, VERIFY ON SITE and the cut. Its tiers come from Claude (MCP
// add_concrete element extrude, steps) and are kept as they are; the editor draws them.

const CLICK_REACH = 0.5;
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 52h64v12H0z" fill="#5b4a3a"/><path d="M8 52V30h48v22z" fill="#b5b1a8"/><path d="M8 30l6-8h20v8z" fill="#cfcac0"/><path d="M14 22h20v8H8z" fill="none" stroke="#e4e7ea" stroke-width="2"/><path d="M8 52V30h48v22M34 30v-8" fill="none" stroke="#e4e7ea" stroke-width="2"/><path d="M56 30l-4-4" stroke="#c9813a" stroke-width="2.5"/></svg>';

const shared = material => Object.assign( material, { userData: { shared: true } } );
const capMaterial = shared( new MeshBasicMaterial( { color: 0x9aa7b4, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false } ) );
const outlineLine = shared( new LineBasicMaterial( { color: 0xd9d4c8 } ) );

export function setUpExtrude( { scene, camera, canvas, models, sidebar, datum = null, toast } ) {

	const pours = () => models.entries.filter( e => e.kind === EXTRUDE && ! e.placing );
	const levelsOf = entry => extrudeLevels( entry.params, entry.state.up );
	const el = level => elevationText( level, datum?.el ?? null );
	const datumSet = () => datum?.el !== null && datum?.el !== undefined;
	const toShown = level => datumSet() ? round( level + datum.el, 3 ) : level;
	const fromShown = value => datumSet() ? round( Number( value ) - datum.el, 3 ) : Number( value );
	const isNew = params => params.status === 'new';

	function fit( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( content ) content.position.y = levelsOf( entry ).bottom - entry.state.up;

	}

	registerKind( EXTRUDE, {
		label: 'Extruded pour',
		layer: 'Concrete',
		build: params => buildExtrude( params ),
		normalize: normaliseExtrude,
		save: saveExtrude,
		snap: 'lowest',
		solid: false,
		buildOnly: true,
		shownOutsideBuild: () => true,
		contains: ( entry, point ) => insidePolygon( entry.params.points, point.x, - point.z ) || nearestOnPolygon( entry.params.points, point.x, - point.z )[ 2 ] <= CLICK_REACH,
		fields: [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'status', label: 'status', options: EXTRUDE_STATUSES, section: 'Size' },
			{ key: 'height', label: 'height (m)', min: 0.05, max: 30, step: 0.05, section: 'Size', when: params => ! params.steps },
			{ key: 'levelBy', label: 'bottom', options: EXTRUDE_LEVEL_BY, section: 'Level' },
			{ key: 'bottom', label: () => datumSet() ? 'bottom EL (m)' : 'bottom level (m)', step: 0.001, when: params => params.levelBy === 'level', section: 'Level',
				get: ( params, entry ) => toShown( params.bottom ?? round( levelsOf( entry ).bottom, 3 ) ),
				patch: value => ( { bottom: fromShown( value ) } ) },
			{ key: 'top', label: () => datumSet() ? 'top EL (m)' : 'top level (m)', step: 0.001, section: 'Level', when: params => ! params.steps,
				get: ( params, entry ) => toShown( round( levelsOf( entry ).top, 3 ) ),
				patch: ( value, params, entry ) => ( { height: round( Math.max( 0.05, fromShown( value ) - levelsOf( entry ).bottom ), 3 ) } ) },
			...extrasFields( { el: () => datum?.el ?? null, levelsOf, kind: EXTRUDE } ),
			{ key: 'fc', label: 'strength f\'c', options: FC, section: 'Concrete', when: isNew },
			{ key: 'exposure', label: 'exposure (CSA A23.1)', options: EXPOSURE_OPTIONS, section: 'Concrete', when: isNew },
			{ key: 'forms', label: 'forms', options: EXTRUDE_FORMS, section: 'Forms', when: isNew },
			{ key: 'against', label: 'cast against (faces: 1, 3 or all)', type: 'text', section: 'Forms', when: isNew, get: params => facesText( params.against ), patch: value => ( { against: againstOf( value ) } ) },
			...[ 'csa', 'aci' ].map( code => ( { key: 'barSize', label: 'bars', options: BAR_OPTIONS( code ), section: 'Rebar', when: params => isNew( params ) && params.code === code } ) ),
			{ key: 'barAt', label: 'bottom mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar', when: isNew },
			{ key: 'topBarAt', label: 'top mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar', when: isNew },
		],
		readoutsSection: 'Quantities',
		readouts: [
			{ label: 'size', get: entry => {

				const shape = extrudeShape( entry.params );
				const tiers = shape.tiers.length > 1 ? `${ shape.tiers.length } tiers, ` : '';
				return `${ tiers }${ shape.area.toFixed( 2 ) } m² on plan, ${ entry.params.height.toFixed( 2 ) } m tall: ${ shape.volume.toFixed( 3 ) } m³`;

			} },
			{ label: 'levels', get: entry => {

				const levels = levelsOf( entry );
				return `bottom ${ el( levels.bottom ) } (${ entry.params.levelBy === 'level' && entry.params.bottom !== null ? 'set' : 'on the ground' }), top ${ el( levels.top ) }`;

			} },
			{ label: 'order', get: entry => {

				if ( ! isNew( entry.params ) ) {

					const demo = demoOf( entry.params, extrudeShape( entry.params ), levelsOf( entry ) );
					return demo ? `${ demo.volume.toFixed( 2 ) } m³ to break out (about ${ demo.tonnes.toFixed( 1 ) } t)${ demo.cut ? `, ${ demo.below.toFixed( 2 ) } m³ left; saw cut ${ demo.cut.length.toFixed( 2 ) } m round` : '' }` : 'nothing to order (existing)';

				}

				const order = extrudeOrder( entry.params, extrudeShape( entry.params ).volume );
				return `${ order.neat.toFixed( 2 ) } m³ neat, order ${ order.order.toFixed( 2 ) } m³ (${ order.waste } % waste)`;

			} },
			{ label: 'forms', get: entry => {

				if ( ! isNew( entry.params ) ) return '';
				const forms = extrudeForms( entry.params, levelsOf( entry ), { ground: entry.state.up } );
				return forms.system === 'earth' ? 'cast against the earth' : `${ forms.contact.toFixed( 2 ) } m² contact (${ Math.round( forms.contact / FT2 ) } ft², faces 1-${ extrudeFaces( entry.params ).length })${ forms.summary ? `: ${ forms.summary }` : '' }`;

			} },
			{ label: 'rebar', get: entry => {

				if ( ! isNew( entry.params ) ) return '';
				const rebar = extrudeRebar( entry.params );
				return rebar.bars.length ? `${ rebar.total.toFixed( 1 ) } kg (${ Math.round( rebar.total / LB ) } lb)` : 'none';

			} },
			{ label: 'notes', note: true, section: 'Notes', get: entry => {

				const levels = levelsOf( entry );
				const shape = extrudeShape( entry.params );
				const flags = [ ...extrudeFlags( entry.params, shape, levels ), ...isNew( entry.params ) ? [ ...extrudeForms( entry.params, levels, { ground: entry.state.up } ).flags, ...extrudeRebar( entry.params ).flags ] : [] ];
				return flags.map( flag => `${ flag.text }${ flag.source ? ` (${ flag.source })` : '' }` ).join( ' ' );

			} },
		],
		actions: cutActions( levelsOf ),
		resize: {
			shape: 'points',
			closed: true,
			points: params => params.points,
			withPoints: ( params, points ) => points.length > MAX_POINTS || params.steps ? params : { ...params, points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			valid: params => isSimple( params.points ),
			dimensions: true,
			live: true,
			label: params => `${ params.points.length } corners · ${ perimeter( params.points ).toFixed( 1 ) } m round · ${ polygonArea( params.points ).toFixed( 1 ) } m² · ${ params.height.toFixed( 2 ) } m tall`,
		},
	} );

	models.addEventListener( 'add', ( { entry } ) => entry.kind === EXTRUDE && fit( entry ) );
	models.addEventListener( 'change', ( { entry } ) => entry.kind === EXTRUDE && fit( entry ) );

	const addTool = () => outlineTool( { scene, camera, canvas, sidebar }, {
		name: 'Extruded pour',
		hint: 'Click round its outline, double-click to end',
		title: 'Click round a pour of any outline corner by corner (a pile cap, an equipment base, a notched block), double-click (or click the first corner) to close it: 1 m tall on the ground. Press P for its levels, chamfers, the faces cast against, bars, and status (existing or demo: its condition, VERIFY ON SITE and a cut for partial demo). Its forms are job-built ply round its faces.',
		icon: ICON,
		what: 'extruded pour outline',
		make: async ( { east, north, points } ) => {

			const label = nextExtrudeLabel( pours().map( e => e.params.label ) );
			const entry = await models.load( { kind: EXTRUDE, name: label, params: { label, points }, east, north, heading: 0, up: null } );
			toast?.( `${ label }: an extruded pour, 1 m tall on the ground. Press P for its levels and chamfers.` );
			return entry;

		},
	} );

	return { pours, levelsOf, fit, addTool };

}

// Its tiers from y = 0 up (fit() raises it to its bottom): new concrete, existing hatched grey, demo
// red; cut, existing below and demo above. Outlines round each tier, a see-through cap to click it
// by, and VERIFY ON SITE over it when tagged.
function buildExtrude( params ) {

	const group = new Group();
	group.name = 'Extruded pour';
	const content = new Group();
	const shape = solidShape( params );
	const paint = params.status === 'new' ? FORM_PAINT.concrete : params.status === 'demo' ? FORM_PAINT.demo : FORM_PAINT.existing;
	const cut = cutOf( params );
	const body = solidInto( new Parts(), shape.tiers, { paint, cut, below: FORM_PAINT.existing, above: FORM_PAINT.demo } );
	const meshes = body.build();
	meshes.name = 'extrude';
	for ( const mesh of meshes.children ) {

		mesh.name = 'extrude';
		mesh.castShadow = mesh.receiveShadow = params.status !== 'demo';

	}

	useFastRaycast( meshes );
	drawnAfterGround( meshes );
	content.add( meshes );
	for ( const line of solidOutlines( shape.tiers, outlineLine, cut ) ) content.add( line );
	if ( params.verify && params.status !== 'new' ) content.add( verifyTag( shape.height ) );
	// A cap over its top tier's outline, to click it by.
	const top = shape.tiers.reduce( ( a, b ) => b.to > a.to ? b : a );
	const contour = top.ring.map( ( [ u, v ] ) => new Vector2( u, v ) );
	const positions = [];
	for ( const tri of ShapeUtils.triangulateShape( contour, [] ) ) for ( const k of tri ) positions.push( contour[ k ].x, top.to + 0.02, - contour[ k ].y );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	const cap = new Mesh( geometry, capMaterial );
	cap.name = 'Extrude cap';
	cap.renderOrder = 1;
	cap.userData.noCollide = cap.userData.buildOnly = true;
	content.add( cap );
	group.add( content );
	return group;

}

function cutOf( params ) {

	if ( params.status !== 'existing' || params.levelBy !== 'level' || params.bottom === null || params.cutAt === null || ! Number.isFinite( params.cutAt ) ) return null;
	const at = params.cutAt - params.bottom;
	return at > 1e-3 && at < params.height - 1e-3 ? at : null;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
