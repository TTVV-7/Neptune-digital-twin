import { faceMap, keepFaces } from './face-renumber.js';
import { BufferGeometry, DoubleSide, Vector3, Float32BufferAttribute, Group, LineBasicMaterial, Mesh, MeshBasicMaterial, ShapeUtils, Vector2 } from 'three';
import { registerKind } from './kinds.js';
import { EXTRUDE_LIFT, pourLift } from './lift.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { Parts } from './shoring-models.js';
import { FORM_PAINT } from './concrete-models.js';
import { MAX_POINTS } from './trench-design.js';
import { insidePolygon, isSimple, nearestOnPolygon, perimeter, polygonArea } from './polygon.js';
import { EXPOSURE_OPTIONS, FC, FT2, LB } from './concrete-sizes.js';
import { BAR_OPTIONS, BARS } from './rebar-sizes.js';
import { againstOf, facesText } from './against-design.js';
import { BULKHEAD_PLY, BULKHEAD_STUD, KEYWAY, bulkheadsText, parseBulkheads } from './bulkhead-design.js';
import { elevationText } from './datum.js';
import { solidInto, solidOutlines, verifyTag } from './extrude-models.js';
import { EXTRUDE, EXTRUDE_FORMS, EXTRUDE_LEVEL_BY, EXTRUDE_STATUSES, STAGES, demoOf, extrudeFaces, extrudeFlags, extrudeForms, extrudeLevels, extrudeOrder, extrudeRebar, extrudeShape, nextExtrudeLabel, normaliseExtrude, saveExtrude } from './extrude-design.js';
import { solidShape, tiersOf } from './extrude-shape.js';
import { cutActions, extrasFields, outlineTool } from './existing.js';
import { EXISTING } from './existing-design.js';
import { extrudeDowels, standing, supportItem, tiersOnSite, toSite, topUnder, withExtrudeDowels } from './pour-works.js';
import { buildRebar } from './rebar-runs.js';
import { buildForms } from './formwork-runs.js';
import { setExtrudeLevels } from './extrude-levels.js';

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

export function setUpExtrude( { scene, camera, canvas, models, sidebar, datum = null, toast, concrete = null, existing = null } ) {

	const pours = () => models.entries.filter( e => e.kind === EXTRUDE && ! e.placing );
	const el = level => elevationText( level, datum?.el ?? null );
	const datumSet = () => datum?.el !== null && datum?.el !== undefined;
	const toShown = level => datumSet() ? round( level + datum.el, 3 ) : level;
	const fromShown = value => datumSet() ? round( Number( value ) - datum.el, 3 ) : Number( value );
	const isNew = params => params.status === 'new';

	// --- what it's set on (levelBy 'footing', on): its bottom the top of that under its outline ----

	// An entry as pour-works.js takes items.
	const configOf = e => ( { id: e.id, kind: e.kind, name: e.state.name, params: e.params, east: e.state.east, north: e.state.north, heading: e.state.heading } );
	const supportOf = entry => entry.params.levelBy === 'footing' && entry.params.on ? models.entries.find( e => e !== entry && e.id === entry.params.on && ! e.placing && e.params ) ?? null : null;
	// The levels of what it's set on, as the editor has them (the ground under each where it's on it).
	function supportLevels( support, depth ) {

		if ( support.kind === EXTRUDE ) return standing( levelsAt( support, depth + 1 ), support.params.status );
		if ( support.kind === EXISTING && existing ) return standing( existing.levelsOf( support ), support.params.status );
		if ( concrete?.isPour( support ) ) return concrete.designOf( support ).levels;
		return null;

	}

	function onTop( entry, depth ) {

		const support = depth < 5 ? supportOf( entry ) : null;
		const levels = support ? supportLevels( support, depth ) : null;
		if ( ! levels ) return null;
		const site = toSite( configOf( entry ) );
		const footprint = tiersOf( entry.params ).filter( t => t.from < 1e-6 ).map( t => t.points.map( site ) );
		return topUnder( tiersOnSite( configOf( support ), [], levels ), footprint );

	}

	const levelsAt = ( entry, depth = 0 ) => extrudeLevels( entry.params, entry.state.up, entry.params.levelBy === 'footing' ? onTop( entry, depth ) : null );
	const levelsOf = entry => levelsAt( entry );
	setExtrudeLevels( levelsOf );

	// --- its bars (as drawn, or the plain mats) and its dowels, worked out again as they change ----

	let version = 0;
	const designs = new WeakMap(); // entry -> { key, rebar }
	function rebarOf( entry ) {

		const p = entry.params;
		if ( ! isNew( p ) ) return null;
		const levels = levelsOf( entry );
		// Dowels follow what they go into (anything that changes); bars only its own params and levels.
		const key = `${ p.dowels.length ? `${ version } ${ entry.state.east } ${ entry.state.north } ${ entry.state.heading }` : '' } ${ levels.bottom }`;
		const cached = designs.get( entry );
		if ( cached?.key === key && cached.params === p ) return cached.rebar;
		let dowels = { groups: [], bars: [], flags: [] };
		if ( p.dowels.length ) {

			const self = configOf( entry );
			const items = [ ...models.entries.filter( e => e !== entry && ! e.placing && e.kind && e.params ).map( configOf ), self ];
			dowels = extrudeDowels( self, p, levels, items, supportItem( self, p, items ) );

		}

		const rebar = withExtrudeDowels( extrudeRebar( p ), dowels );
		designs.set( entry, { key, params: p, rebar } );
		return rebar;

	}

	function fit( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( ! content ) return;
		content.position.y = levelsOf( entry ).bottom - entry.state.up;
		// The bars (and dowels), built again only when they change.
		const rebar = rebarOf( entry );
		const key = rebar ? JSON.stringify( [ rebar.count, rebar.total, rebar.bars.map( b => b.runs?.length ?? 0 ), rebar.bars.map( b => b.runs?.[ 0 ] ?? null ) ] ) : '';
		if ( content.userData.barsKey !== key ) {

			content.userData.barsKey = key;
			for ( const old of content.children.filter( child => child.name === 'rebar' ) ) {

				content.remove( old );
				old.traverse( o => o.geometry?.dispose() );

			}

			if ( rebar?.bars.length ) {

				const parts = new Parts();
				buildRebar( parts, rebar );
				const group = parts.build();
				group.name = 'rebar';
				for ( const mesh of group.children ) mesh.name = 'rebar';
				useFastRaycast( group );
				drawnAfterGround( group );
				content.add( group );

			}

		}

		// Its forms: each tier's (extrude-design.js extrudeForms, the footing forms round its faces),
		// up from that tier's bottom; built again only when they change, and only while it's formed
		// or poured (its forms on).
		const formStage = isNew( entry.params ) && ( entry.params.stage === 'formed' || entry.params.stage === 'poured' );
		const levels = levelsOf( entry );
		const formsKey = formStage ? JSON.stringify( [ saveExtrude( entry.params ), round( levels.bottom, 3 ), round( entry.state.up, 2 ) ] ) : '';
		if ( content.userData.formsKey !== formsKey ) {

			content.userData.formsKey = formsKey;
			for ( const old of content.children.filter( child => child.name === 'forms' ) ) {

				content.remove( old );
				old.traverse( o => o.geometry?.dispose() );

			}

			const tiers = tiersOf( entry.params );
			const forms = formStage ? extrudeForms( entry.params, levels, { ground: entry.state.up } ) : null;
			const plans = forms?.tiers ?? [];
			// Its bulkheads (bulkhead-design.js): their ply, studs and keyway, with the forms.
			if ( forms?.bulkheads?.list.length ) {

				const parts = new Parts();
				for ( const b of forms.bulkheads.list ) buildBulkhead( parts, b );
				const group = parts.build();
				group.name = 'forms';
				for ( const mesh of group.children ) {

					mesh.name = 'forms';
					mesh.castShadow = mesh.receiveShadow = true;

				}

				useFastRaycast( group );
				drawnAfterGround( group );
				content.add( group );

			}

			for ( const { tier, plan } of plans ) {

				const parts = new Parts();
				buildForms( parts, plan );
				const group = parts.build();
				group.name = 'forms';
				group.position.y = tiers[ tier - 1 ]?.from ?? 0;
				for ( const mesh of group.children ) {

					mesh.name = 'forms';
					mesh.castShadow = mesh.receiveShadow = true;

				}

				useFastRaycast( group );
				drawnAfterGround( group );
				content.add( group );

			}

		}

		// The stage: bars only or formed show the bars, the concrete left out (its outlines kept);
		// poured or stripped, the concrete. Existing or demo, as it is. The forms and bars only while
		// the Show panel's Formwork and Rebar rows are on.
		const barsStage = isNew( entry.params ) && ( entry.params.stage === 'bars' || entry.params.stage === 'formed' );
		for ( const child of content.children ) if ( child.name === 'rebar' ) child.visible = barsStage && ( concrete?.barsShown ?? true );
		for ( const child of content.children ) if ( child.name === 'forms' ) child.visible = concrete?.formsShown ?? true;
		const solid = content.getObjectByName( 'extrude' );
		if ( solid ) solid.visible = ! barsStage;

	}

	// Refit what's set on it, or dowelled into it, when anything moves or changes.
	const refitAll = () => {

		version ++;
		for ( const e of pours() ) fit( e );

	};

	// Its bars as drawn (params.bars), field by field: a copy changed and kept (extrude-design.js
	// barsOf drops what's incomplete).
	const barsWith = ( params, change ) => {

		const bars = JSON.parse( JSON.stringify( params.bars ?? {} ) );
		change( bars );
		return { bars: Object.keys( bars ).length ? bars : null };

	};
	const sizeAt = text => {

		const m = String( text ).trim().match( /^(#?\d+M?)\s*@\s*([\d.]+)$/i );
		if ( ! m ) return null;
		const size = m[ 1 ].toUpperCase();
		const at = Number( m[ 2 ] );
		return BARS[ size ] && at > 0 ? { size, spacing: at >= 10 ? at / 1000 : at } : null;

	};
	const specText = s => s ? `${ s.size }@${ Math.round( s.spacing * 1000 ) }` : '';
	const facesText1 = faces => ( faces ?? [] ).map( f => `${ f.face } ${ specText( f ) }${ f.vertical && f.horizontal ? '' : f.vertical ? ' v' : ' h' }` ).join( '; ' );
	const facesFrom = text => String( text ).split( /[;\n]/ ).map( part => {

		const m = part.trim().match( /^(all|\d+)\s+(\S+(?:\s*@\s*\S+)?)\s*(v|h|vertical|horizontal)?$/i );
		const spec = m ? sizeAt( m[ 2 ] ) : null;
		if ( ! spec ) return null;
		const only = m[ 3 ]?.[ 0 ]?.toLowerCase();
		return { face: m[ 1 ].toLowerCase() === 'all' ? 'all' : Number( m[ 1 ] ), ...spec, ...only === 'v' ? { horizontal: false } : only === 'h' ? { vertical: false } : {} };

	} ).filter( Boolean );
	const midText = ( params, entry ) => ( params.bars?.mid ?? [] ).map( m => `${ toShown( round( levelsOf( entry ).bottom + m.at, 3 ) ) } ${ specText( m ) }` ).join( '; ' );
	const midFrom = ( text, entry ) => String( text ).split( /[;\n]/ ).map( part => {

		const m = part.trim().match( /^(-?[\d.]+)\s+(\S+(?:\s*@\s*\S+)?)$/ );
		const spec = m ? sizeAt( m[ 2 ] ) : null;
		return spec ? { at: round( fromShown( m[ 1 ] ) - levelsOf( entry ).bottom, 3 ), ...spec } : null;

	} ).filter( Boolean );
	const drawn = params => isNew( params ) && !! params.bars;
	// Its dowels as the P panel writes and reads them (extrude-design.js dowelsOf keeps the rest).
	const dowelsText = ( dowels, entry ) => dowels.map( d => {

		const into = d.into ? models.entries.find( e => e.id === d.into && ! e.placing ) : null;
		const face = typeof d.face === 'number' ? `face ${ d.face }` : d.face;
		return `${ d.count ? `${ d.count } ${ d.size }` : `${ d.size }@${ Math.round( d.spacing * 1000 ) }` } ${ face }${ into && into !== entry ? ` into ${ labelOfEntry( into ) }` : '' }`;

	} ).join( '; ' );
	const dowelFrom = ( text, entry, was = {} ) => {

		const m = text.match( /^(?:(\d+)\s+)?(#?\d+M?)(?:\s*@\s*([\d.]+))?\s+(bottom|against|(?:face\s*)?(\d+))(?:\s+into\s+(\S+))?$/i );
		if ( ! m || ( ! m[ 1 ] && ! m[ 3 ] ) ) return null;
		const size = m[ 2 ].toUpperCase();
		if ( ! BARS[ size ] ) return null;
		const into = m[ 6 ] ? named( entry, m[ 6 ] ) : null;
		if ( m[ 6 ] && ! into ) return null;
		const at = Number( m[ 3 ] );
		const face = m[ 5 ] ? Number( m[ 5 ] ) : m[ 4 ].toLowerCase();
		const { embed = 0, projection = 0, adhesive = 'epoxy' } = was ?? {};
		return { into: into ? models.idOf( into ) : '', face, size, count: m[ 1 ] ? Number( m[ 1 ] ) : 0, spacing: m[ 1 ] ? 0 : at >= 10 ? at / 1000 : at, embed, projection, adhesive };

	};
	// What it can be set on: a pour, an existing structure or another extruded pour, by its label.
	const named = ( entry, text ) => {

		const want = String( text ).trim().toLowerCase();
		return models.entries.find( e => e !== entry && ! e.placing && ( e.kind === EXTRUDE || e.kind === EXISTING || concrete?.isPour( e ) ) && [ e.params?.label, e.state.name ].some( n => n && String( n ).toLowerCase() === want ) ) ?? null;

	};
	const labelOfEntry = e => e ? e.params?.label || e.state.name : '';

	registerKind( EXTRUDE, {
		// Every P panel edit is a step Ctrl+Z takes back (placement.js).
		undoable: true,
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
		lift: { ...pourLift( EXTRUDE_LIFT, 'bottom', { stepped: params => !! params.steps } ), levels: entry => levelsOf( entry ), el },
		fields: [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'status', label: 'status', options: EXTRUDE_STATUSES, section: 'Size' },
			{ key: 'height', label: 'height (m)', min: 0.05, max: 30, step: 0.05, section: 'Size', when: params => ! params.steps },
			{ key: 'pour', label: 'pour (Pour 1: the takeoff groups by it)', type: 'text', section: 'Size', when: isNew },
			{ key: 'levelBy', label: 'bottom', options: EXTRUDE_LEVEL_BY, section: 'Level' },
			{ key: 'on', label: 'set on (its label)', type: 'text', section: 'Level', when: params => params.levelBy === 'footing',
				get: ( params, entry ) => labelOfEntry( supportOf( entry ) ) || ( params.on ? '(not there)' : '' ),
				patch: ( value, params, entry ) => {

					const other = named( entry, value );
					if ( ! other && String( value ).trim() ) toast?.( `Nothing labelled ${ String( value ).trim() } to set it on (a pour, an existing structure or an extruded pour).` );
					return other ? { on: models.idOf( other ) } : String( value ).trim() ? {} : { on: '' };

				} },
			{ key: 'grout', label: 'non-shrink grout on top (m, 0 = none)', min: 0, max: 0.2, step: 0.005, section: 'Level', when: isNew },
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
			// Construction joints: faces formed by a bulkhead, a keyway and dowels through it.
			{ key: 'bulkheads', label: 'bulkheads (2 keyway 15M@300 x600; 4)', type: 'text', section: 'Forms', when: isNew, get: params => bulkheadsText( params.bulkheads ),
				patch: value => {

					const { list, bad } = parseBulkheads( value );
					if ( bad.length ) toast?.( `Bulkheads as "2", "2 no keyway" or "2 keyway 15M@300 x600" (a face, its keyway, dowels through it at a spacing sticking out so far, mm); ${ bad.join( '; ' ) } isn't one.` );
					return { bulkheads: list };

				} },
			// A plain mat or two (no bars as drawn), or its bars as drawn: a cage (each face both
			// ways, top and bottom mats, U-bars at the edges), face by face, top, bottom and mid mats.
			...[ 'csa', 'aci' ].map( code => ( { key: 'barSize', label: 'bars', options: BAR_OPTIONS( code ), section: 'Rebar', when: params => isNew( params ) && ! params.bars && params.code === code } ) ),
			{ key: 'barAt', label: 'bottom mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar', when: params => isNew( params ) && ! params.bars },
			{ key: 'topBarAt', label: 'top mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar', when: params => isNew( params ) && ! params.bars },
			{ key: 'cageAt', label: 'cage: bars apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar', when: isNew,
				get: params => params.bars?.cage?.spacing ?? 0,
				patch: ( value, params ) => barsWith( params, b => {

					if ( ! ( value > 0 ) ) delete b.cage;
					else b.cage = { ...b.cage ?? { size: params.code === 'aci' ? '#6' : '20M' }, spacing: value };

				} ) },
			...[ 'csa', 'aci' ].map( code => ( { key: `cageSize${ code }`, label: 'cage: bars', options: BAR_OPTIONS( code ), section: 'Rebar', when: params => isNew( params ) && !! params.bars?.cage && params.code === code,
				get: params => params.bars?.cage?.size ?? '',
				patch: ( value, params ) => barsWith( params, b => {

					if ( b.cage ) b.cage.size = value;

				} ) } ) ),
			...[ 'csa', 'aci' ].map( code => ( { key: `cageFace${ code }`, label: 'cage: face bars', options: { 'as the mats': '', ...BAR_OPTIONS( code ) }, section: 'Rebar', when: params => isNew( params ) && !! params.bars?.cage && params.code === code,
				get: params => params.bars?.cage?.faceSize ?? '',
				patch: ( value, params ) => barsWith( params, b => {

					if ( value && b.cage ) b.cage.faceSize = value;
					else delete b.cage?.faceSize;

				} ) } ) ),
			{ key: 'cageFaceAt', label: 'cage: face bars apart (m, 0 = as the mats)', min: 0, max: 1, step: 0.025, section: 'Rebar', when: params => isNew( params ) && !! params.bars?.cage,
				get: params => params.bars?.cage?.faceSpacing ?? 0,
				patch: ( value, params ) => barsWith( params, b => {

					if ( value > 0 && b.cage ) b.cage.faceSpacing = value;
					else delete b.cage?.faceSpacing;

				} ) },
			{ key: 'facesBars', label: 'face bars (all 15M@300; 3 20M@200 v)', type: 'text', section: 'Rebar', when: isNew,
				get: params => facesText1( params.bars?.faces ),
				patch: ( value, params ) => barsWith( params, b => {

					const faces = facesFrom( value );
					if ( faces.length ) b.faces = faces;
					else delete b.faces;

				} ) },
			...[ [ 'top', 'top mat (20M@250, blank = none)' ], [ 'bottom', 'bottom mat (20M@250, blank = none)' ] ].map( ( [ which, label ] ) => ( { key: `${ which }Mat`, label, type: 'text', section: 'Rebar', when: isNew,
				get: params => specText( params.bars?.[ which ] ),
				patch: ( value, params ) => barsWith( params, b => {

					const spec = sizeAt( value );
					if ( spec ) b[ which ] = spec;
					else delete b[ which ];

				} ) } ) ),
			{ key: 'midMats', label: () => `mid mats (${ datumSet() ? 'EL' : 'level' } 20M@300; ...)`, type: 'text', section: 'Rebar', when: isNew,
				get: ( params, entry ) => midText( params, entry ),
				patch: ( value, params, entry ) => barsWith( params, b => {

					const mid = midFrom( value, entry );
					if ( mid.length ) b.mid = mid;
					else delete b.mid;

				} ) },
			// Its dowels, one group a part: "15M@300 bottom", "6 20M face 2", "15M@400 against into E1";
			// what each part leaves out (embedment, projection, adhesive) kept from the group it replaces.
			{ key: 'dowelsText', label: 'dowels (15M@300 bottom; 6 20M face 2 into E1)', type: 'text', section: 'Rebar', when: isNew,
				get: ( params, entry ) => dowelsText( params.dowels, entry ),
				patch: ( value, params, entry ) => {

					const parts = String( value ).split( /[;\n]/ ).map( part => part.trim() ).filter( Boolean );
					const dowels = parts.map( ( part, i ) => dowelFrom( part, entry, params.dowels[ i ] ) );
					const bad = parts.filter( ( part, i ) => ! dowels[ i ] );
					if ( bad.length ) {

						toast?.( `Dowels as "15M@300 bottom", "6 20M face 2" or "15M@400 against into E1" (bottom, against or a face number; into a label): ${ bad.join( '; ' ) } isn't one.` );
						return {};

					}

					return { dowels };

				} },
			{ key: 'barsCover', label: 'cover (mm, 0 = 75 to earth, 50 formed)', min: 0, max: 150, step: 5, section: 'Rebar', when: drawn,
				get: params => Math.round( ( params.bars?.cover ?? 0 ) * 1000 ),
				patch: ( value, params ) => barsWith( params, b => {

					if ( value > 0 ) b.cover = value / 1000;
					else delete b.cover;

				} ) },
			{ key: 'stage', label: 'show', options: STAGES, section: 'View', when: isNew },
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
				const support = supportOf( entry );
				const how = entry.params.levelBy === 'level' && entry.params.bottom !== null ? 'set' : support ? `set on ${ labelOfEntry( support ) }` : 'on the ground';
				return `bottom ${ el( levels.bottom ) } (${ how }), top ${ el( levels.top ) }`;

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
				const rebar = rebarOf( entry );
				if ( ! rebar.bars.length ) return 'none';
				const sizes = Object.entries( rebar.mass ?? {} ).filter( ( [ , kg ] ) => kg > 0 ).map( ( [ size, kg ] ) => `${ size } ${ kg.toFixed( 1 ) } kg` ).join( ', ' );
				return `${ rebar.total.toFixed( 1 ) } kg (${ Math.round( rebar.total / LB ) } lb)${ sizes ? `: ${ sizes }` : '' }`;

			} },
			{ label: 'dowels', get: entry => {

				if ( ! isNew( entry.params ) || ! entry.params.dowels.length ) return '';
				const bars = rebarOf( entry ).bars.filter( b => b.layer?.startsWith( 'dowels' ) );
				return bars.length ? bars.map( b => `${ b.count } ${ b.size } × ${ b.length.toFixed( 2 ) } m ${ b.layer.slice( 7 ) }` ).join( '; ' ) : 'none placed (see the notes)';

			} },
			{ label: 'notes', note: true, section: 'Notes', get: entry => {

				const levels = levelsOf( entry );
				const shape = extrudeShape( entry.params );
				const flags = [ ...extrudeFlags( entry.params, shape, levels ), ...isNew( entry.params ) ? [ ...extrudeForms( entry.params, levels, { ground: entry.state.up } ).flags, ...rebarOf( entry ).flags ] : [] ];
				return flags.map( flag => `${ flag.text }${ flag.source ? ` (${ flag.source })` : '' }` ).join( ' ' );

			} },
		],
		actions: cutActions( levelsOf ),
		resize: {
			shape: 'points',
			closed: true,
			points: params => params.points,
			withPoints: ( params, points, change ) => points.length > MAX_POINTS || params.steps ? params : { ...keepFaces( params, faceMap( EXTRUDE, params, change ) ), points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			valid: params => isSimple( params.points ),
			dimensions: true,
			live: true,
			label: params => `${ params.points.length } corners · ${ perimeter( params.points ).toFixed( 1 ) } m round · ${ polygonArea( params.points ).toFixed( 1 ) } m² · ${ params.height.toFixed( 2 ) } m tall`,
		},
	} );

	// One set on something or dowelled into it follows it: every extrude refitted while any is.
	const linked = () => pours().some( e => ( e.params.levelBy === 'footing' && e.params.on ) || e.params.dowels.length );
	const changed = ( { entry } ) => {

		if ( linked() ) refitAll();
		else if ( entry?.kind === EXTRUDE ) fit( entry );

	};
	models.addEventListener( 'add', changed );
	models.addEventListener( 'change', changed );
	models.addEventListener( 'remove', changed );
	// The Show panel's Formwork and Rebar rows.
	concrete?.onShown?.( () => pours().forEach( fit ) );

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

	// rebarOf( entry ): a new one's bars with its dowels (withExtrudeDowels'), or null.
	return { pours, levelsOf, rebarOf, fit, addTool };

}

// Its tiers from y = 0 up (fit() raises it to its bottom): new concrete, existing hatched grey, demo
// red; cut, existing below and demo above. Outlines round each tier, a see-through cap to click it
// by, and VERIFY ON SITE over it when tagged.
// A bulkhead on a face (bulkhead-design.js's list entry): its ply just outside the face, 2x4 studs
// upright on it, and the keyway on its inside along the joint's long way. ( u, y, -v ) as the bars.
const BULKHEAD_PAINT = FORM_PAINT.h20End;
function buildBulkhead( parts, b ) {

	const at = ( s, y, d ) => new Vector3( b.a[ 0 ] + b.dir[ 0 ] * s + b.out[ 0 ] * d, y, - ( b.a[ 1 ] + b.dir[ 1 ] * s + b.out[ 1 ] * d ) );
	const out = new Vector3( b.out[ 0 ], 0, - b.out[ 1 ] );
	const along = new Vector3( b.dir[ 0 ], 0, - b.dir[ 1 ] );
	const mid = b.from + b.height / 2;
	parts.beam( BULKHEAD_PAINT, at( 0, mid, BULKHEAD_PLY / 2 ), at( b.length, mid, BULKHEAD_PLY / 2 ), out, BULKHEAD_PLY, b.height );
	const d = BULKHEAD_PLY + BULKHEAD_STUD.d / 2;
	for ( let i = 0; i < b.studs; i ++ ) {

		const s = Math.min( b.length - BULKHEAD_STUD.b / 2, Math.max( BULKHEAD_STUD.b / 2, b.length * i / ( b.studs - 1 ) ) );
		parts.beam( FORM_PAINT.stud, at( s, b.from, d ), at( s, b.from + b.height, d ), along, BULKHEAD_STUD.b, BULKHEAD_STUD.d );

	}

	if ( ! b.keyway ) return;
	const k = - KEYWAY.depth / 2;
	if ( b.keyway.along === 'level' ) parts.beam( FORM_PAINT.waler, at( BULKHEAD_PLY, mid, k ), at( b.length - BULKHEAD_PLY, mid, k ), out, KEYWAY.depth, KEYWAY.width );
	else parts.beam( FORM_PAINT.waler, at( b.length / 2, b.from, k ), at( b.length / 2, b.from + b.height, k ), out, KEYWAY.depth, KEYWAY.width );

}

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
