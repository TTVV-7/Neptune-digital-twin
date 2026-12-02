import {
	BufferGeometry,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	Line,
	LineBasicMaterial,
	LineLoop,
	Mesh,
	MeshBasicMaterial,
	ShapeUtils,
	Vector2,
} from 'three';
import { registerKind } from './kinds.js';
import { localToEnu } from './geo.js';
import { toScreen } from './handles.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { Parts } from './shoring-models.js';
import { FORM_PAINT, existingPaint, pour } from './concrete-models.js';
import { MAX_POINTS, pathPlacement } from './trench-design.js';
import { insidePolygon, isSimple, nearestOnPolygon, perimeter, polygonArea } from './polygon.js';
import { EXISTING, EXISTING_COLOUR, EXISTING_LEVEL_BY, EXISTING_STATUSES, existingColour, existingLevels, existingNotes, existingShape, nextExistingLabel, normaliseExisting, saveExisting } from './existing-design.js';
import { elevationText } from './datum.js';

// Existing structures (existing-design.js): what's already on site that new work is built on,
// against or into, or that comes out: an old foundation, a wall, a pedestal, a slab. The Existing
// structure tool is clicked round its outline as the Slab tool is (double-click, or a click on the
// first corner, closes it); it's 1 m tall on the ground until its P panel says otherwise (its bottom
// at a level, its height or its top), drawn hatched grey (or its own colour) while it's existing and
// red while it's to be demolished. Saved, moved, copied and locked like any placed thing, its corners
// dragged with the shared handles; the Show panel lists them as Existing structures. Concrete pours
// stand on them, are cast against them and are dowelled into them (concrete.js).
//
// datum: the project's datum (datum-setting.js): levels are shown and typed as geodetic EL while it's
// set.

const CLICK_REACH = 0.5;
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 50h64v14H0z" fill="#5b4a3a"/><path d="M0 50h64" stroke="#8a8f86" stroke-width="2"/><path d="M8 50V24h30v10h18v16z" fill="#9a9c9e"/><path d="M8 30l6-6M8 38l14-14M8 46l22-22M14 50l24-24M22 50l16-16M30 50l8-8M38 50l12-12M46 50l10-10M54 50l2-2" stroke="#5d6064" stroke-width="1.6"/><path d="M8 50V24h30v10h18v16" fill="none" stroke="#e4e7ea" stroke-width="2"/><path d="M24 24V12h10v12" fill="none" stroke="#c9813a" stroke-width="2.5" stroke-dasharray="3 2"/></svg>';

const shared = material => Object.assign( material, { userData: { shared: true } } );
const capMaterial = shared( new MeshBasicMaterial( { color: 0x9aa7b4, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false } ) );
const outlineLine = shared( new LineBasicMaterial( { color: 0xd9d4c8 } ) );
const drawLine = shared( new LineBasicMaterial( { color: 0x9a9c9e, depthTest: false, transparent: true } ) );

export function setUpExisting( { scene, camera, canvas, models, sidebar, panel, datum = null, toast } ) {

	const structures = () => models.entries.filter( e => e.kind === EXISTING && ! e.placing );
	const levelsOf = entry => existingLevels( entry.params, entry.state.up );
	const el = level => elevationText( level, datum?.el ?? null );

	// Drawn at its levels: its bottom at y = 0 of the content, the content raised or lowered to it.
	function fit( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( ! content ) return;
		content.position.y = levelsOf( entry ).bottom - entry.state.up;

	}

	registerKind( EXISTING, {
		label: 'Existing structure',
		layer: 'Existing structures',
		build: params => buildExisting( params ),
		normalize: normaliseExisting,
		save: saveExisting,
		// Its bottom on the lowest ground under it, dug or not.
		snap: 'lowest',
		solid: false,
		buildOnly: true,
		shownOutsideBuild: () => true,
		contains: ( entry, point ) => insidePolygon( entry.params.points, point.x, - point.z ) || nearestOnPolygon( entry.params.points, point.x, - point.z )[ 2 ] <= CLICK_REACH,
		fields: [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'status', label: 'status', options: EXISTING_STATUSES, section: 'Size' },
			{ key: 'colour', label: 'colour', type: 'color', section: 'Size', when: params => params.status !== 'demo', get: params => params.colour || EXISTING_COLOUR },
			{ key: 'height', label: 'height (m)', min: 0.05, max: 100, step: 0.05, section: 'Size' },
			{ key: 'levelBy', label: 'bottom', options: EXISTING_LEVEL_BY, section: 'Level' },
			// Until one is typed in, the level it has now; as geodetic EL while the datum's set.
			{ key: 'bottom', label: () => datum?.el !== null && datum?.el !== undefined ? 'bottom EL (m)' : 'bottom level (m)', step: 0.001, when: params => params.levelBy === 'level', section: 'Level',
				get: ( params, entry ) => toShown( params.bottom ?? round( levelsOf( entry ).bottom, 3 ) ),
				patch: value => ( { bottom: fromShown( value ) } ) },
			// Its top: typing one in sets its height over its bottom.
			{ key: 'top', label: () => datum?.el !== null && datum?.el !== undefined ? 'top EL (m)' : 'top level (m)', step: 0.001, section: 'Level',
				get: ( params, entry ) => toShown( round( levelsOf( entry ).top, 3 ) ),
				patch: ( value, params, entry ) => ( { height: round( Math.max( 0.05, fromShown( value ) - levelsOf( entry ).bottom ), 3 ) } ) },
		],
		readoutsSection: 'Quantities',
		readouts: [
			{ label: 'size', get: entry => {

				const shape = existingShape( entry.params );
				return `${ shape.area.toFixed( 2 ) } m², ${ shape.perimeter.toFixed( 1 ) } m round, ${ entry.params.height.toFixed( 2 ) } m tall: ${ shape.volume.toFixed( 2 ) } m³`;

			} },
			{ label: 'levels', get: entry => {

				const levels = levelsOf( entry );
				return `bottom ${ el( levels.bottom ) } (${ entry.params.levelBy === 'level' && entry.params.bottom !== null ? 'set' : 'on the ground' }), top ${ el( levels.top ) }`;

			} },
			{ label: 'notes', note: true, section: 'Notes', get: entry => existingNotes( entry.params, existingShape( entry.params ) ).map( flag => `${ flag.text } (${ flag.source })` ).join( ' ' ) },
		],
		resize: {
			shape: 'points',
			closed: true,
			points: params => params.points,
			withPoints: ( params, points ) => points.length > MAX_POINTS ? params : { ...params, points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			valid: params => isSimple( params.points ),
			dimensions: true,
			live: true,
			label: params => `${ params.points.length } corners · ${ perimeter( params.points ).toFixed( 1 ) } m round · ${ polygonArea( params.points ).toFixed( 1 ) } m² · ${ params.height.toFixed( 2 ) } m tall`,
		},
	} );

	// A level shown, and typed, as geodetic EL while the datum's set.
	function toShown( level ) {

		return datum?.el !== null && datum?.el !== undefined ? round( level + datum.el, 3 ) : level;

	}

	function fromShown( value ) {

		const n = Number( value );
		return datum?.el !== null && datum?.el !== undefined ? round( n - datum.el, 3 ) : n;

	}

	models.addEventListener( 'add', ( { entry } ) => entry.kind === EXISTING && fit( entry ) );
	models.addEventListener( 'change', ( { entry } ) => entry.kind === EXISTING && fit( entry ) );
	datum?.onChange( () => {

		for ( const entry of structures() ) panel.refresh?.( entry );

	} );

	// --- the tool: round its outline, as the Slab tool ----------------------------------------------

	let preview = null;
	const stopPreview = () => {

		if ( ! preview ) return;
		scene.remove( preview.line );
		preview.line.geometry.dispose();
		preview.label.remove();
		preview = null;

	};
	const drawing = ( points, cursor ) => {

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
		const text = `${ length.toFixed( 1 ) } m · existing structure outline`;
		if ( preview.label.textContent !== text ) preview.label.textContent = text;

	};

	// The tool, added after the concrete tools (earthworks.js), beside them in the library.
	const addTool = () => sidebar.addTool( {
		name: 'Existing structure',
		hint: 'Click round its outline, double-click to end',
		title: 'Click round an existing structure\'s outline corner by corner (an old foundation, a wall, a pedestal), double-click (or click the first corner) to close it: 1 m tall on the ground, hatched grey. Press P for its bottom and top (as EL when the project has a datum), its colour, and demo (to be demolished, drawn red). New pours stand on it, are cast against it and are dowelled into it.',
		icon: ICON,
		mode: 'line',
		closes: true,
		onChange: drawing,
		onCancel: stopPreview,
		onDone: async points => {

			stopPreview();
			const world = points.slice( 0, MAX_POINTS ).map( p => {

				const { east, north } = localToEnu( p );
				return [ east, north ];

			} );
			const { east, north, points: outline } = pathPlacement( world, 0 );
			const last = outline[ outline.length - 1 ];
			const closed = outline.length > 3 && last[ 0 ] === outline[ 0 ][ 0 ] && last[ 1 ] === outline[ 0 ][ 1 ] ? outline.slice( 0, - 1 ) : outline;
			if ( closed.length < 3 ) throw new Error( 'an outline needs three corners or more' );
			if ( ! isSimple( closed ) ) throw new Error( 'its edges cross: click round it the other way' );
			const label = nextExistingLabel( structures().map( e => e.params.label ) );
			const entry = await models.load( { kind: EXISTING, name: label, params: { label, points: closed }, east, north, heading: 0, up: null } );
			toast?.( `${ label }: an existing structure, 1 m tall on the ground. Press P for its levels.` );
			return entry;

		},
	} );

	return { structures, levelsOf, fit, addTool };

}

// --- building --------------------------------------------------------------------------------------

// Its body extruded from y = 0 to its height (fit() raises it to its bottom), hatched in its colour
// or red and see-through to come out, with its outline at the bottom and top and a see-through cap
// to click it by in build mode.
function buildExisting( params ) {

	const group = new Group();
	group.name = 'Existing structure';
	const content = new Group();
	const shape = existingShape( params );
	const body = new Parts();
	const colour = existingColour( params );
	pour( body, shape.outline, 0, shape.height, params.status === 'demo' ? FORM_PAINT.demo : existingPaint( parseInt( colour.slice( 1 ), 16 ) ) );
	const meshes = body.build();
	meshes.name = 'existing';
	for ( const mesh of meshes.children ) {

		mesh.name = 'existing';
		mesh.castShadow = mesh.receiveShadow = params.status !== 'demo';

	}

	useFastRaycast( meshes );
	drawnAfterGround( meshes );
	content.add( meshes );
	for ( const y of [ 0.02, shape.height + 0.01 ] ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new Float32BufferAttribute( params.points.flatMap( ( [ u, v ] ) => [ u, y, - v ] ), 3 ) );
		const line = new LineLoop( geometry, outlineLine );
		line.raycast = () => {};
		line.userData.noCollide = line.userData.buildOnly = true;
		content.add( line );

	}

	const contour = params.points.map( ( [ u, v ] ) => new Vector2( u, v ) );
	const positions = [];
	for ( const tri of ShapeUtils.triangulateShape( contour, [] ) ) for ( const k of tri ) positions.push( contour[ k ].x, shape.height + 0.02, - contour[ k ].y );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	const cap = new Mesh( geometry, capMaterial );
	cap.name = 'Existing cap';
	cap.renderOrder = 1;
	cap.userData.noCollide = cap.userData.buildOnly = true;
	content.add( cap );
	group.add( content );
	return group;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
