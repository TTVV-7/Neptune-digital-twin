import { faceMap, keepFaces } from './face-renumber.js';
import { COLUMN_LIFT, FOOTING_LIFT, SLAB_LIFT, WALL_LIFT, pourLift } from './lift.js';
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
import { FORM_PAINT, pour, tieHoles } from './concrete-models.js';
import { buildForms } from './formwork-runs.js';
import { buildRebar } from './rebar-runs.js';
import { setUpBarListCard } from './bar-list-card.js';
import { elevationText } from './datum.js';
import { againstFaces, againstOf, applyAgainst, facesText, facesWords, inFrontOrder, pourFaces } from './against-design.js';
import { epoxyDowels, withDowels } from './dowel-design.js';
import { EXISTING } from './existing-design.js';
import { coveredOf, groutOf, standing, topRings, touchingTiers, workTiers } from './pour-works.js';
import { takeoff } from './takeoff-design.js';
import { EXTRUDE, extrudeRebar } from './extrude-design.js';
import { extrudeLevelsOf } from './extrude-levels.js';
import { tiersOf } from './extrude-shape.js';
import { barList, barTotals, pourRebar, projectBarList } from './rebar-design.js';
import { EMBED, onTop, plateGrouted } from './embed-design.js';
import { BAR_OPTIONS, sizeText as sizeWords } from './rebar-sizes.js';
import { pitFrame, pitToEnu, toPit } from './excavation-design.js';
import { MAX_POINTS, nearestOnPath, pathOf, pathPlacement } from './trench-design.js';
import { insidePolygon, isSimple, nearestOnPolygon, perimeter, polygonArea } from './polygon.js';
import { BOARD_MOST, EXPOSURE_OPTIONS, FC, FT2, INCH, LB, PLY_OPTIONS, STUD_OPTIONS, SURFACE_OPTIONS, TIE_OPTIONS } from './concrete-sizes.js';
import { CEMENTS, PLACEMENTS } from './form-pressure.js';
import { columnForms, footingForms, wallForms } from './formwork-design.js';
import { slabFalsework } from './falsework-design.js';
import {
	ADHESIVES,
	BEAM_OPTIONS,
	BRACE_SIDES,
	CODES,
	COLUMN,
	COLUMN_FORMS,
	COLUMN_LEVEL_BY,
	COLUMN_SECTIONS,
	FOOTING,
	FOOTING_FORMS,
	FOOTING_SHAPES,
	LEVEL_BY,
	PREFIX,
	SLAB,
	SLAB_LEVEL_BY,
	SLAB_SUPPORTS,
	STAGES,
	STATUSES,
	WALL,
	WALL_FORMS,
	WALL_LEVEL_BY,
	columnLength,
	concreteOrder,
	dropOutline,
	dropsAtColumns,
	existingFlags,
	existingPlan,
	isExisting,
	isLoop,
	newColumnParams,
	newFootingParams,
	newSlabParams,
	newWallParams,
	nextLabel,
	normaliseColumn,
	normaliseFooting,
	normaliseSlab,
	normaliseWall,
	padUnder,
	pourFlags,
	pourLevels,
	pourShape,
	saveColumn,
	saveFooting,
	saveSlab,
	saveWall,
	standsOn,
	unstripped,
} from './concrete-design.js';

// Concrete pours: footings (a strip along a path, or a pad), walls (along a path, on the ground, at a
// level or standing on the strip footing they're drawn over), suspended slabs (an outline at a soffit
// level, on post shores or frame towers, or on grade) and columns (square, rectangular or round, on
// the ground, at a level or on a pad footing), each drawn at real size with the forms or falsework a
// crew would build for it (formwork-design.js lays forms out from the concrete's pressure,
// falsework-design.js a slab's shoring from its weight and the ground under each shore,
// formwork-runs.js draws them), its concrete, and in its P panel what it takes: concrete to order,
// form contact area, studs, walers, ties, shores, clamps and braces, the pressure or load they're laid
// out for, with flags and their sources. The design is concrete-design.js's; this is the kinds (saved
// and moved like any placed thing, their points dragged with the shared handles), the Footing, Wall,
// Slab and Column tools, the P panels, the stages (bars, formed, poured, stripped), the Show panel's
// Formwork and Rebar rows, and the links from a wall or column to the footing it stands on
// (models.idOf), which it follows when the footing moves. The bars in each pour are
// rebar-design.js's (drawn by rebar-runs.js), with its bar list in a card (bar-list-card.js), for the
// pour or for every pour. docs/concrete.md explains it for users.

// Said in every pour's P panel: what the figures are, and aren't.
const PLANNING_AID = 'A planning aid, not a design or a compliance check: nothing here sizes a footing or wall for its loads. Forms and shores laid out from typical capacities and the standard three-span checks; the formwork and falsework actually built are to a professional engineer\'s design where WorkSafeBC Part 20 and CSA S269.1 require one, and the reinforcement is the structural engineer\'s: this only checks how it\'s detailed.';
// A pour's path is clicked within this far of its width (m).
const CLICK_REACH = 0.5;
const CURTAINS = { 'by its thickness': 0, 'one, down the middle': 1, 'two, one at each face': 2 };
const TIE_TYPES = { 'hoops (circular ties)': 'ties', 'a spiral': 'spiral' };

const SLAB_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 56h64v8H0z" fill="#5b4a3a"/><path d="M0 56h64" stroke="#8a8f86" stroke-width="2"/><rect x="4" y="10" width="56" height="7" fill="#b5b1a8"/><rect x="2" y="17" width="60" height="2" fill="#c9813a"/><path d="M6 20h52" stroke="#c9ced3" stroke-width="3"/><path d="M8 23h48" stroke="#c9ced3" stroke-width="3.5"/><path d="M14 25v29M32 25v29M50 25v29" stroke="#c4512b" stroke-width="3"/><path d="M14 25v12M32 25v12M50 25v12" stroke="#c4512b" stroke-width="2"/><path d="M10 55h10M28 55h10M46 55h10" stroke="#9a764b" stroke-width="2.5"/><path d="M2 9h2v10H2z" fill="#c9813a"/><path d="M60 9h2v10h-2z" fill="#c9813a"/></svg>';
const COLUMN_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 56h64v8H0z" fill="#5b4a3a"/><path d="M0 56h64" stroke="#8a8f86" stroke-width="2"/><rect x="24" y="6" width="16" height="50" fill="#b5b1a8"/><rect x="21" y="6" width="3" height="50" fill="#c9813a"/><rect x="40" y="6" width="3" height="50" fill="#c9813a"/><path d="M18 12h28M18 22h28M18 33h28M18 45h28" stroke="#2b2d30" stroke-width="3"/><path d="M43 20l16 35" stroke="#3a8a4c" stroke-width="3"/><path d="M55 55h8" stroke="#2b2d30" stroke-width="3"/></svg>';
const FOOTING_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 40h64v24H0z" fill="#5b4a3a"/><path d="M0 40h64" stroke="#8a8f86" stroke-width="2"/><rect x="18" y="30" width="28" height="12" fill="#b5b1a8"/><rect x="14" y="29" width="4" height="13" fill="#c9813a"/><rect x="46" y="29" width="4" height="13" fill="#c9813a"/><path d="M11 26v24M53 26v24" stroke="#b89463" stroke-width="3"/><path d="M9 27h46" stroke="#b89463" stroke-width="3"/><path d="M11 30l-8 10M53 30l8 10" stroke="#b89463" stroke-width="2.5"/><path d="M24 38h16" stroke="#2b2d30" stroke-width="1.6"/></svg>';
const WALL_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M0 54h64v10H0z" fill="#5b4a3a"/><path d="M0 54h64" stroke="#8a8f86" stroke-width="2"/><rect x="20" y="8" width="10" height="46" fill="#b5b1a8"/><rect x="17" y="8" width="3" height="46" fill="#c9813a"/><rect x="30" y="8" width="3" height="46" fill="#c9813a"/><path d="M33 14h6M33 24h6M33 34h6M33 44h6M11 14h6M11 24h6M11 34h6M11 44h6" stroke="#9a764b" stroke-width="3"/><path d="M14 14v40M36 14v40" stroke="#b89463" stroke-width="2"/><path d="M39 22l19 32" stroke="#3a8a4c" stroke-width="3"/><path d="M54 53h8" stroke="#2b2d30" stroke-width="3"/><path d="M8 19h40M8 39h40" stroke="#e4e7ea" stroke-width="1"/></svg>';

const shared = material => Object.assign( material, { userData: { shared: true } } );
const capMaterial = shared( new MeshBasicMaterial( { color: 0x9aa7b4, transparent: true, opacity: 0.18, side: DoubleSide, depthWrite: false } ) );
const outlineLine = shared( new LineBasicMaterial( { color: 0xd9d4c8 } ) );
const drawLine = shared( new LineBasicMaterial( { color: 0xc9813a, depthTest: false, transparent: true } ) );

// The kinds' own: their normalise, save, and their forms plan.
const KINDS = {
	[ FOOTING ]: { normalise: normaliseFooting, save: saveFooting, forms: footingForms },
	[ WALL ]: { normalise: normaliseWall, save: saveWall, forms: wallForms },
	[ SLAB ]: { normalise: normaliseSlab, save: saveSlab, forms: slabFalsework },
	[ COLUMN ]: { normalise: normaliseColumn, save: saveColumn, forms: columnForms },
};
const isPour = entry => !! KINDS[ entry?.kind ];

export function setUpConcrete( { scene, camera, canvas, models, sidebar, panel, terrain, layers, toast, datum = null, existing = null } ) {

	// The Show panel's Formwork and Rebar rows: off hides every pour's forms, or bars.
	let formsShown = true;
	let barsShown = true;
	// Others drawn with forms and bars (extruded pours, extrude.js): told when the Show panel's rows
	// change.
	const shownListeners = [];
	const shownChanged = () => shownListeners.forEach( fn => fn() );
	const pours = () => models.entries.filter( e => isPour( e ) && ! e.placing );
	const footings = () => pours().filter( e => e.kind === FOOTING );
	// What a pour stands on, by its id: a new footing (a wall's or column's), or existing work.
	const byId = id => id ? [ ...footings().filter( e => ! isExisting( e.params ) ), ...existingWork() ].find( e => e.id === id ) ?? null : null;
	const isWork = entry => entry.kind === EXISTING || entry.kind === EXTRUDE || isExisting( entry.params );
	const labelOf = entry => entry.params.label || PREFIX[ entry.kind ];
	// An existing or demo pour's P panel has its size, level and status only (its readouts its size,
	// levels and notes): every other field is hidden while it's one.
	const forNewOnly = params => ! isExisting( params );
	const statusField = { key: 'status', label: 'status', options: STATUSES, section: 'Size' };
	// Faces cast against existing work or the earth, by number (against-design.js), in the Forms
	// section (a slab's Shoring): typed in, or found touching existing work.
	const againstField = section => ( { key: 'against', label: 'cast against (faces: 1, 3 or all)', type: 'text', section, get: params => facesText( params.against ), patch: ( value, params, entry ) => {

		const against = againstOf( value );
		// A round column has no faces to name: all round, or none (the numbers are kept, and left out).
		if ( entry?.kind === COLUMN && params?.section === 'round' && Array.isArray( against ) && against.length ) toast?.( 'A round column is cast against all round or not at all: face numbers are left out (type all)' );
		// Typed as its faces readout numbers them; a pad or column saved in the old order takes the
		// front-first one from here on.
		return entry ? inFrontOrder( entry.kind, params, against ) : { against };

	} } );
	// The dowels drilled and epoxied into existing work it stands on or is cast against (a wall's and
	// a column's into what it stands on are its verticals'): their size and spacing.
	const intoWork = params => params.levelBy === 'footing' || params.against === 'all' || params.against.length > 0 || !! params.dowelInto;
	// Into nothing but the new footing it stands on: its dowels are cast in, not drilled and epoxied.
	const castOnly = params => {

		const footing = params.levelBy === 'footing' ? byId( params.on ) : null;
		return !! footing && footing.kind === FOOTING && ! isExisting( footing.params ) && ! ( params.against === 'all' || params.against.length > 0 ) && ( ! params.dowelInto || params.dowelInto === params.on );

	};
	const dowelFields = () => [
		...[ 'csa', 'aci' ].map( code => ( { key: 'dowelSize', label: params => castOnly( params ) ? 'cast-in dowels' : 'epoxied dowels', options: BAR_OPTIONS( code ), when: params => params.code === code && intoWork( params ), section: 'Rebar' } ) ),
		{ key: 'dowelAt', label: params => `${ castOnly( params ) ? 'cast-in' : 'epoxied' } dowels apart (m, 0 = none)`, min: 0, max: 1, step: 0.025, when: intoWork, section: 'Rebar' },
		// Given: how many (else by spacing), how deep, how far out, the adhesive, and where (top or faces).
		{ key: 'dowelCount', label: 'dowels (count, 0 = by spacing)', min: 0, max: 500, step: 1, when: intoWork, section: 'Rebar' },
		{ key: 'dowelEmbed', label: 'dowels embedded (m, 0 = typical)', min: 0, max: 3, step: 0.01, when: intoWork, section: 'Rebar' },
		{ key: 'dowelProjection', label: 'dowels out (m, 0 = a lap)', min: 0, max: 3, step: 0.01, when: intoWork, section: 'Rebar' },
		{ key: 'adhesive', label: 'adhesive', options: Object.fromEntries( Object.entries( ADHESIVES ).map( ( [ key, a ] ) => [ `${ a.name } (${ a.cartridge } mL)`, key ] ) ), when: params => intoWork( params ) && ! castOnly( params ), section: 'Rebar' },
		{ key: 'dowelFace', label: 'dowels into (top, or faces: 2, 4)', type: 'text', when: intoWork, section: 'Rebar',
			get: params => params.dowelFace === 'top' ? 'top' : Array.isArray( params.dowelFace ) ? params.dowelFace.join( ', ' ) : '',
			patch: value => {

				const t = String( value ?? '' ).trim().toLowerCase();
				if ( t === 'top' ) return { dowelFace: 'top' };
				const faces = t.split( /[\s,;]+/ ).map( Number ).filter( n => Number.isInteger( n ) && n >= 1 );
				return { dowelFace: faces.length ? [ ...new Set( faces ) ].sort( ( a, b ) => a - b ) : '' };

			} },
	];
	// The pour it goes in (for the takeoff's trucks), and grout on its top.
	const groupFields = () => [
		{ key: 'pour', label: 'pour (Pour 1: the takeoff groups by it)', type: 'text', section: 'Size', when: forNewOnly },
		{ key: 'grout', label: 'non-shrink grout on top (m, 0 = none)', min: 0, max: 0.2, step: 0.005, section: 'Level', when: ( params, entry ) => forNewOnly( params ) && entry?.kind !== SLAB },
	];
	function gated( fields ) {

		const section = fields.some( field => field.section === 'Forms' ) ? 'Forms' : 'Shoring';
		const at = fields.map( field => field.section ).lastIndexOf( section );
		fields = [ ...fields.slice( 0, at + 1 ), againstField( section ), ...fields.slice( at + 1 ), ...dowelFields(), ...groupFields() ];
		return fields.flatMap( field => field.key === 'label' ? [ field, statusField ] : [ field ] ).map( field => field.section === 'Size' || field.section === 'Level' ? field : { ...field, when: ( params, entry ) => forNewOnly( params ) && ( field.when ? field.when( params, entry ) : true ) } );

	}


	// --- the design of each, worked out afresh ----------------------------------------------------

	// A pour's points (a strip's or wall's path, a pad's outline) on the site: [ [ east, north ], ... ].
	const onSite = ( entry, list ) => {

		const frame = pitFrame( entry.state );
		return list.map( ( [ u, v ] ) => {

			const { east, north } = pitToEnu( frame, u, v );
			return [ east, north ];

		} );

	};
	// A footing as standsOn takes it.
	const footingOnSite = entry => entry.params.shape === 'pad'
		? { id: entry.id, shape: 'pad', outline: onSite( entry, pourShape( FOOTING, entry.params ).outline[ 0 ] ) }
		: { id: entry.id, shape: 'strip', path: onSite( entry, entry.params.points ), width: entry.params.width };
	// A footing's levels on the ground under it.
	const footingLevels = entry => pourLevels( FOOTING, entry.params, entry.state.up );
	// What a pour stands on as standsOn takes it: a footing's strip or pad, or existing work's
	// outline (as a pad's).
	const supportOnSite = support => ! isWork( support ) || ( support.kind === FOOTING && support.params.shape !== 'pad' ) ? footingOnSite( support ) : { id: support.id, shape: 'pad', outline: topRings( tiersOn( support ) )[ 0 ] };
	const supportTop = support => isWork( support ) ? workLevels( support ).top : footingLevels( support ).top;
	// Whether a wall's path is within a footing or existing work, a column's middle over a pad or
	// existing work, or a footing's outline (a strip's path) on existing work.
	const isOn = ( entry, support ) => {

		const site = supportOnSite( support );
		if ( entry.kind === WALL ) return standsOn( onSite( entry, entry.params.points ), site );
		if ( entry.kind === COLUMN ) return site.shape === 'pad' && !! padUnder( [ entry.state.east, entry.state.north ], [ site ] );
		if ( entry.kind === FOOTING && isWork( support ) ) return standsOn( onSite( entry, entry.params.shape === 'pad' ? pourShape( FOOTING, entry.params ).outline[ 0 ] : entry.params.points ), site );
		return false;

	};
	// The footing (or existing work) a pour is set on and stands on, or null (and whether it's off
	// one it's set on). A slab never stands on one.
	function footingOf( entry ) {

		if ( entry.kind === SLAB || entry.params.levelBy !== 'footing' ) return { footing: null, off: false };
		const footing = byId( entry.params.on );
		const on = footing && ! models.isHidden( footing ) && isOn( entry, footing );
		return { footing: on ? footing : null, off: ! on };

	}

	// --- existing work: what new pours stand on, are cast against and are dowelled into ----------

	// Existing structures, existing extruded pours and existing pours (not hidden; nor demo, which
	// comes out).
	const extrudes = () => models.entries.filter( e => e.kind === EXTRUDE && ! e.placing );
	const existingWork = () => [ ...existing?.structures() ?? [], ...extrudes(), ...pours().filter( e => isExisting( e.params ) ) ].filter( e => ! models.isHidden( e ) && e.params.status === 'existing' );
	// Its outline rings on the site, and its levels (existing work cut for partial demo, to its cut).
	const ringsOf = other => other.kind === EXISTING || other.kind === EXTRUDE ? tiersOf( other.params ).map( t => onSite( other, t.points ) ) : pourShape( other.kind, other.params ).outline.map( ring => onSite( other, ring ) );
	const workLevels = other => other.kind === EXISTING ? standing( existing.levelsOf( other ), other.params.status ) : other.kind === EXTRUDE ? standing( extrudeLevelsOf( other ), other.params.status ) : designOf( other ).levels;
	// What's there of it tier by tier (pour-works.js tiersOnSite's): [ { rings, bottom, top } ].
	const tiersOn = other => other.kind === EXISTING || other.kind === EXTRUDE ? workTiers( tiersOf( other.params ), workLevels( other ), ring => onSite( other, ring ) ) : [ { rings: ringsOf( other ), bottom: workLevels( other ).bottom, top: workLevels( other ).top } ];
	// The existing work a pour's faces lie on (within 25 mm on plan, and sharing height with it, tier
	// by tier): [ { entry, label, faces: [ n ], spans } ].
	function touchingOf( entry, levels = designOf( entry ).levels ) {

		const faces = pourFaces( entry.kind, entry.params ).map( face => ( { ...face, a: onSite( entry, [ face.a ] )[ 0 ], b: onSite( entry, [ face.b ] )[ 0 ], bottom: levels.bottom, top: levels.top } ) );
		const out = [];
		for ( const other of existingWork() ) {

			if ( other === entry ) continue;
			const hit = touchingTiers( faces, tiersOn( other ) );
			if ( hit ) out.push( { entry: other, label: other.params.label || other.state.name, ...hit } );

		}

		return out;

	}

	// The ground's level under a point [ u, v ] of a pour's frame, dug or not: where a slab's shores
	// stand. The terrain's surface where it's been sampled, else the ground as it was, else its own.
	const groundUnder = entry => {

		const frame = pitFrame( entry.state );
		return ( u, v ) => {

			const { east, north } = pitToEnu( frame, u, v );
			return terrain?.surfaceAt?.( - east, north ) ?? models.originalHeight?.( - east, north ) ?? entry.state.up;

		};

	};

	// { shape, levels, plan, order, flags, footing }: everything the P panel and the drawing need.
	function designOf( entry ) {

		const { params } = entry;
		const shape = pourShape( entry.kind, params );
		const { footing, off } = footingOf( entry );
		const levels = pourLevels( entry.kind, params, entry.state.up, { footingTop: footing ? supportTop( footing ) : null } );
		// Existing or demo: drawn as it is, with nothing to form, place or order.
		if ( isExisting( params ) ) return { shape, levels, plan: existingPlan( params ), order: null, flags: existingFlags( params, shape ), footing, rebar: rebarOf( entry, shape, levels, null ) };
		// The ground beside it, from its bottom: where braces land and stakes are driven. A wall on a
		// footing has no stakes (it's the footing under it).
		const ground = levels.ground - levels.bottom;
		// The forms, off any faces cast against existing work or the earth (against-design.js): those
		// lying on existing work only as far up as it goes, the rest all the way up.
		const touching = againstFaces( entry.kind, params ).length ? touchingOf( entry, levels ) : [];
		const plan = applyAgainst( entry.kind === SLAB ? slabFalsework( params, shape, levels, groundUnder( entry ), { columns: columnsIn( entry ) } ) : KINDS[ entry.kind ].forms( params, shape, levels, { ground } ), entry.kind, params, { covered: coveredOf( touching, levels ) } );
		if ( footing ) {

			plan.members = plan.members.filter( m => m.type !== 'stake' );
			if ( plan.quantities.stakes ) plan.quantities.stakes.count = 0;

		}

		const order = concreteOrder( entry.kind, params, shape.volume );
		// Its bars (a new footing's cast-in dowels hooked in it), and dowels drilled and epoxied into
		// the existing work it stands on or is cast against (dowel-design.js).
		const cast = footing && ! isWork( footing ) ? footing : null;
		const bars = rebarOf( entry, shape, levels, cast );
		const rebar = withDowels( bars, dowelsOf( entry, shape, levels, footing && isWork( footing ) ? footing : null, bars, touching, cast ), params, entry.kind );
		// Anchor rods with grout under their base plate on it: theirs is the grout there, its own isn't
		// drawn or counted (pour-works.js groutOf).
		const plates = entry.id ? models.entries.filter( e => e.kind === EMBED && ! e.placing && e.params?.on === entry.id && plateGrouted( e.params ) ).map( e => e.params.label || e.state.name ) : [];
		const grout = groutOf( entry.kind, params, shape, plates );
		const flags = [ ...pourFlags( entry.kind, params, shape, levels, { offFooting: off, footingStage: cast?.params.stage ?? null } ), ...plan.flags, ...rebar.flags, ...grout ? [ grout.flag ] : [] ];
		return { shape, levels, plan, order, flags, footing, rebar, grout };

	}

	// A pour's dowels into the existing work it stands on (`support`) and the existing work its
	// against faces lie on (`touching`, touchingOf's), in its own frame: worked out again only when
	// its params, its levels, its bars or that work change.
	const dowelPlans = new WeakMap();
	function dowelsOf( entry, shape, levels, support, rebar, touching, fresh = null ) {

		const workKey = work => [ work.id, work.kind, work.kind === EXISTING || work.kind === EXTRUDE ? work.params : KINDS[ work.kind ].save( work.params ), work.state.east, work.state.north, work.state.heading, workLevels( work ) ];
		// Given dowelInto: that item (existing work, drilled and epoxied; a new footing, cast in).
		const into = entry.params.dowelInto ? [ ...pours(), ...existing?.structures() ?? [], ...extrudes() ].find( e => e.id === entry.params.dowelInto && e !== entry && ! models.isHidden( e ) ) ?? null : null;
		const key = JSON.stringify( [ KINDS[ entry.kind ].save( entry.params ), entry.state.east, entry.state.north, entry.state.heading, levels.bottom, levels.top, support ? workKey( support ) : null, touching.map( t => [ workKey( t.entry ), t.faces ] ), into ? workKey( into ) : null, fresh ? workKey( fresh ) : null ] );
		const known = dowelPlans.get( entry );
		if ( known?.key === key && known.rebar === rebar ) return known.plan;
		const frame = pitFrame( entry.state );
		const toFrame = ring => ring.map( ( [ e, n ] ) => toPit( frame, - e, n ) );
		const labelOfWork = work => work.params.label || work.state.name;
		// As pour-works.js's dowelsOf: into what it stands on, or the faces lying on what it's given.
		const work = into ? ( isWork( into ) ? into : null ) : support;
		let on = null;
		if ( work && ( ! into || work === support ) ) {

			const theirs = workLevels( work );
			on = { label: labelOfWork( work ), rings: topRings( tiersOn( work ) ).map( toFrame ), depth: theirs.top - theirs.bottom };

		}

		const target = into && ! isWork( into ) ? into : ! into ? fresh : null;
		const cast = target && entry.params.dowelFace === 'top' ? { label: labelOfWork( target ), depth: workLevels( target ).top - workLevels( target ).bottom } : null;
		const faces = [];
		const mine = againstFaces( entry.kind, entry.params );
		const lying = into && work && ! on ? touchingOf( entry, levels ).filter( t => t.entry === work ) : ! into && mine.length ? touching.map( t => ( { ...t, faces: t.faces.filter( n => mine.some( f => f.n === n ) ) } ) ) : [];
		for ( const touch of lying ) {

			// Tier by tier: each tier's outline, from its bottom to its top (or the cut).
			for ( const face of pourFaces( entry.kind, entry.params ).filter( f => touch.faces.includes( f.n ) ) ) {

				for ( const tier of touch.spans[ face.n ] ) faces.push( { face, label: touch.label, rings: tier.rings.map( toFrame ), y0: tier.bottom - levels.bottom, y1: tier.top - levels.bottom } );

			}

		}

		const plan = epoxyDowels( entry.kind, entry.params, shape, { on, faces, rebar, cast } );
		dowelPlans.set( entry, { key, rebar, plan } );
		return plan;

	}

	// A pour's bars (rebar-design.js), worked out again only when its params or its footing's change.
	const rebarPlans = new WeakMap();
	function rebarOf( entry, shape, levels, footing ) {

		// Anchor rods set in it (a pedestal): nothing's cast on it, its bars stop under its top.
		const capped = !! entry.id && models.entries.some( e => e.kind === EMBED && ! e.placing && e.params?.on === entry.id && onTop( e.params ) );
		const key = JSON.stringify( [ KINDS[ entry.kind ].save( entry.params ), footing ? saveFooting( footing.params ) : null, capped ] );
		const known = rebarPlans.get( entry );
		if ( known?.key === key ) return known.plan;
		const plan = pourRebar( entry.kind, entry.params, shape, levels, { on: footing ? { params: footing.params } : null, capped } );
		rebarPlans.set( entry, { key, plan } );
		return plan;

	}

	// --- the kinds -------------------------------------------------------------------------------

	// What an existing or demo pour leaves out: everything but its size, levels and notes.
	const forNew = readout => ( { ...readout, get: entry => isExisting( entry.params ) ? '' : readout.get( entry ) } );
	const sharedReadouts = [
		{ label: 'size', get: entry => sizeText( entry ) },
		{ label: 'levels', get: entry => levelsText( entry ) },
		...[ { label: 'concrete', get: entry => concreteText( designOf( entry ) ) },
		{ label: 'form contact', get: entry => {

			const { plan, shape } = designOf( entry );
			if ( ! ( plan.contact > 0 ) ) return plan.against ? 'none: cast against on every face' : 'none: cast against the earth';
			// Less the faces cast against.
			const less = plan.against?.area ? `, ${ plan.against.area.toFixed( 2 ) } m² less on face${ plan.against.faces.length > 1 ? 's' : '' } ${ plan.against.faces.join( ', ' ) }, cast against` : '';
			const area = `${ plan.contact.toFixed( 2 ) } m² (${ Math.round( plan.contact / FT2 ).toLocaleString( 'en-CA' ) } ft²)${ less }`;
			if ( entry.kind !== SLAB ) return area;
			if ( entry.params.support === 'on-grade' ) return `${ area }: its edges`;
			return `${ area }: deck ${ shape.deckArea.toFixed( 2 ) }, edges ${ shape.edges.toFixed( 2 ) }${ shape.drops ? `, drops' sides ${ shape.drops.toFixed( 2 ) }` : '' }`;

		} },
		// Its faces by number, the way each faces: what cast against names.
		{ label: 'faces', section: 'Forms', get: entry => entry.kind === COLUMN && entry.params.section === 'round' ? '' : facesWords( entry.kind, entry.params, entry.state.heading ) },
		{ label: 'pressure', get: entry => pressureText( entry ) },
		{ label: 'formwork', note: true, get: entry => {

			const { plan } = designOf( entry );
			return `${ capitalise( plan.label ) }: ${ plan.summary }.`;

		} },
		{ label: 'fastest pour', get: entry => fastestText( entry ) },
		...rebarReadouts() ].map( forNew ),
		{ label: 'checks', note: true, section: 'Notes', get: entry => designOf( entry ).flags.map( flag => `${ flag.level === 'stop' ? 'Stop: ' : '' }${ flag.text } (${ flag.source })` ).join( ' ' ) },
		forNew( { label: 'planning aid', note: true, section: 'Notes', get: () => PLANNING_AID } ),
	];

	// A slab's: its load, its shoring and reshores in place of the pressure and the forms.
	const slabReadouts = [
		...sharedReadouts.slice( 0, 5 ),
		...[ { label: 'load', get: entry => {

			const { load } = designOf( entry ).plan;
			return load ? `${ load.total.toFixed( 1 ) } kPa: ${ load.dead.toFixed( 1 ) } dead, ${ load.forms.toFixed( 1 ) } forms, ${ load.live.toFixed( 1 ) } live${ entry.params.buggies ? ' (motorized buggies)' : '' } (ACI 347)` : '';

		} },
		{ label: 'shoring', note: true, get: entry => {

			const { plan } = designOf( entry );
			return `${ capitalise( plan.label ) }: ${ plan.summary }.`;

		} },
		{ label: 'reshores', get: entry => {

			const { plan } = designOf( entry );
			const { reshores } = entry.params;
			return reshores && plan.quantities.reshores ? `${ reshores } level${ reshores > 1 ? 's' : '' } below: up to ${ plan.quantities.reshores } (at the shores' grid)` : '';

		} },
		...rebarReadouts() ].map( forNew ),
		...sharedReadouts.slice( - 2 ),
	];

	// The bars: their mass by size and per m³, the laps and the covers, in the code's units.
	function rebarReadouts() {

		return [
			{ label: 'rebar', section: 'Rebar', get: entry => rebarText( entry ) },
			{ label: 'laps', section: 'Rebar', get: entry => lapsText( entry ) },
			{ label: 'cover', section: 'Rebar', get: entry => coverText( entry ) },
		];

	}

	const common = {
		// Every P panel edit is a step Ctrl+Z takes back (placement.js).
		undoable: true,
		// Its bottom on the lowest ground under it, dug or not: a footing in a dug pit sits on its floor.
		snap: 'lowest',
		solid: false,
		buildOnly: true,
		// Forms and concrete are real things on site, shown outside build mode too; the outline and the
		// see-through cap aren't.
		shownOutsideBuild: () => true,
		readoutsSection: 'Quantities',
		readouts: sharedReadouts,
		actions: [ againstAction( 'Forms' ), ...barListActions() ],
	};

	// Finds the faces lying on existing work (within 25 mm) and casts them against it: one step to
	// undo.
	function againstAction( section ) {

		return { label: 'Faces against existing work', section, undoable: true, when: forNewOnly, run: entry => {

			const touching = touchingOf( entry );
			// A round column has no faces to name: all round, or none.
			if ( entry.kind === COLUMN && entry.params.section === 'round' ) {

				toast?.( touching.length ? `A round column is cast against all round or not at all: type all in cast against to cast ${ labelOf( entry ) } against ${ touching.map( t => t.label ).join( ' and ' ) } all round` : `${ labelOf( entry ) } doesn't lie on existing work (an existing structure, or existing concrete) within 25 mm` );
				return null;

			}

			if ( ! touching.length ) {

				toast?.( `None of ${ labelOf( entry ) }'s faces lies on existing work (an existing structure, or existing concrete) within 25 mm` );
				return null;

			}

			const faces = [ ...new Set( touching.flatMap( t => t.faces ) ) ].sort( ( a, b ) => a - b );
			toast?.( `${ labelOf( entry ) }: face${ faces.length > 1 ? 's' : '' } ${ faces.join( ', ' ) } cast against ${ touching.map( t => t.label ).join( ' and ' ) }` );
			return inFrontOrder( entry.kind, entry.params, faces );

		} };

	}

	// The bar list card's buttons, in the Rebar section: this pour's, and every pour's.
	function barListActions() {

		return [
			{ label: 'Bar list', section: 'Rebar', when: forNewOnly, run: entry => {

				barCard.open( { entry } );

			} },
			{ label: 'Bar list (all pours)', section: 'Rebar', when: forNewOnly, run: () => {

				barCard.open( { all: true } );

			} },
			{ label: 'Takeoff (CSV)', section: 'Quantities', run: () => downloadTakeoff() },
		];

	}

	// What a wall or column stands on, by id (a footing's; follow.js keeps to those).
	const standingOn = params => params.levelBy === 'footing' && params.on || null;
	// A copy pasted without what it stood on stands on the ground, and its dowels given into that
	// (dowelInto) are left out with it.
	const offWhatItStoodOn = params => params.levelBy === 'footing' ? { ...params, levelBy: 'ground', on: '', ...params.dowelInto && params.dowelInto === params.on ? { dowelInto: '' } : {} } : params;

	registerKind( FOOTING, {
		...common,
		build: params => buildPour( FOOTING, params ),
		label: 'Footing',
		layer: 'Footings',
		normalize: normaliseFooting,
		save: saveFooting,
		// Its box is mostly ground beside a long strip.
		contains: ( entry, point ) => {

			const { params } = entry;
			if ( params.shape === 'pad' ) return Math.abs( point.x ) <= params.width / 2 + CLICK_REACH && Math.abs( point.z ) <= params.length / 2 + CLICK_REACH;
			return nearestOnPath( pathOf( params.points ), point.x, - point.z ).d <= params.width / 2 + CLICK_REACH;

		},
		fields: gated( FOOTING_FIELDS() ),
		lift: { ...pourLift( FOOTING_LIFT ), levels: entry => designOf( entry ).levels, el: level => elText( level ) },
		resize: {
			shape: params => params.shape === 'pad' ? 'rect' : 'points',
			points: params => params.points ?? [],
			withPoints: ( params, points, change ) => points.length > MAX_POINTS ? params : { ...keepFaces( params, faceMap( FOOTING, params, change ) ), points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			live: true,
			label: params => params.shape === 'pad' ? `pad ${ params.width.toFixed( 2 ) } × ${ params.length.toFixed( 2 ) } m` : `${ pathOf( params.points ).length.toFixed( 1 ) } m · ${ params.width.toFixed( 2 ) } × ${ params.depth.toFixed( 2 ) } m`,
		},
	} );

	registerKind( WALL, {
		...common,
		build: params => buildPour( WALL, params ),
		label: 'Concrete wall',
		layer: 'Concrete walls',
		normalize: normaliseWall,
		save: saveWall,
		contains: ( entry, point ) => nearestOnPath( pathOf( entry.params.points ), point.x, - point.z ).d <= entry.params.thickness / 2 + CLICK_REACH,
		// Standing on a footing, it moves, turns, is deleted and is copied with it (follow.js); a copy
		// pasted without it stands on the ground.
		follows: standingOn,
		followsKinds: [ FOOTING ],
		pasted: offWhatItStoodOn,
		fields: gated( WALL_FIELDS() ),
		lift: { ...pourLift( WALL_LIFT ), levels: entry => designOf( entry ).levels, el: level => elText( level ) },
		resize: {
			shape: 'points',
			points: params => params.points,
			withPoints: ( params, points, change ) => points.length > MAX_POINTS ? params : { ...keepFaces( params, faceMap( WALL, params, change ) ), points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			live: true,
			label: params => `${ pathOf( params.points ).length.toFixed( 1 ) } m · ${ params.thickness.toFixed( 2 ) } × ${ params.height.toFixed( 2 ) } m`,
		},
	} );

	registerKind( SLAB, {
		...common,
		// Its soffit is a height over the ground as it was (the middle of it), not a pit dug under it:
		// the shores standing in a pit are just longer.
		snap: 'median-original',
		build: params => buildPour( SLAB, params ),
		label: 'Slab',
		layer: 'Slabs',
		normalize: normaliseSlab,
		save: saveSlab,
		readouts: slabReadouts,
		contains: ( entry, point ) => insidePolygon( entry.params.points, point.x, - point.z ) || nearestOnPolygon( entry.params.points, point.x, - point.z )[ 2 ] <= CLICK_REACH,
		fields: gated( SLAB_FIELDS() ),
		lift: { ...pourLift( SLAB_LIFT, 'soffit', { grounded: params => params.support === 'on-grade' } ), levels: entry => designOf( entry ).levels, el: level => elText( level ) },
		actionsSection: 'Drops',
		actions: [
			{ label: 'Drops at the columns under it', undoable: true, when: params => params.support !== 'on-grade' && ! isExisting( params ), run: entry => {

				const drops = dropsAtColumns( entry.params, columnsIn( entry ).map( c => c.at ) );
				if ( ! drops.length ) {

					toast?.( `No columns under ${ labelOf( entry ) }: place them with the Column tool first.` );
					return null;

				}

				return { drops };

			} },
			againstAction( 'Shoring' ),
			{ label: 'Clear drops', undoable: true, when: params => params.drops.length > 0 && ! isExisting( params ), run: () => ( { drops: [] } ) },
			...barListActions(),
		],
		resize: {
			shape: 'points',
			closed: true,
			points: params => params.points,
			withPoints: ( params, points, change ) => points.length > MAX_POINTS ? params : { ...keepFaces( params, faceMap( SLAB, params, change ) ), points: points.map( ( [ u, v ] ) => [ u, v ] ) },
			valid: params => isSimple( params.points ),
			dimensions: true,
			live: true,
			label: params => `${ params.points.length } corners · ${ perimeter( params.points ).toFixed( 1 ) } m round · ${ polygonArea( params.points ).toFixed( 1 ) } m² · ${ Math.round( params.thickness * 1000 ) } mm`,
		},
	} );

	registerKind( COLUMN, {
		...common,
		build: params => buildPour( COLUMN, params ),
		label: 'Column',
		layer: 'Columns',
		normalize: normaliseColumn,
		save: saveColumn,
		contains: ( entry, point ) => Math.abs( point.x ) <= entry.params.width / 2 + CLICK_REACH && Math.abs( point.z ) <= columnLength( entry.params ) / 2 + CLICK_REACH,
		// As a wall: it follows the footing it stands on.
		follows: standingOn,
		followsKinds: [ FOOTING ],
		pasted: offWhatItStoodOn,
		fields: gated( COLUMN_FIELDS() ),
		lift: { ...pourLift( COLUMN_LIFT ), levels: entry => designOf( entry ).levels, el: level => elText( level ) },
		resize: {
			shape: params => params.section === 'round' ? 'circle' : 'rect',
			radius: params => params.width / 2,
			withRadius: ( params, radius ) => ( { width: Math.round( radius * 2 * 1000 ) / 1000 } ),
			live: true,
			label: params => `${ params.section === 'round' ? `${ Math.round( params.width * 1000 ) } mm round` : `${ Math.round( params.width * 1000 ) } × ${ Math.round( columnLength( params ) * 1000 ) } mm` } · ${ params.height.toFixed( 2 ) } m`,
		},
	} );

	// The columns standing under a slab (their middles inside its outline): { at: [ u, v ] in its
	// frame, half: their half sizes }, turned with it as they're placed.
	function columnsIn( slab ) {

		const frame = pitFrame( slab.state );
		return pours().filter( e => e.kind === COLUMN && ! models.isHidden( e ) ).map( e => ( { at: toPit( frame, - e.state.east, e.state.north ), half: [ e.params.width / 2, columnLength( e.params ) / 2 ] } ) ).filter( c => insidePolygon( slab.params.points, ...c.at ) );

	}

	// Levels as the P panels show and take them: geodetic EL while the project's datum is set
	// (datum.js), else above the site point.
	const hasDatum = () => datum?.el !== null && datum?.el !== undefined;
	const toShown = level => hasDatum() ? round( level + datum.el, 3 ) : level;
	const fromShown = value => hasDatum() ? round( Number( value ) - datum.el, 3 ) : Number( value );
	const elText = level => elevationText( level, datum?.el ?? null );
	datum?.onChange( () => {

		for ( const entry of pours() ) panel.refresh?.( entry );

	} );

	// The P panels' fields, in sections: size, level, forms, the pour, the concrete, the view.
	// size: the key its top is from ({ key: 'depth' or 'height', min, max }): its top level, typed in,
	// changes that, its bottom kept (as the MCP's top and top_el do).
	function levelFields( options, size ) {

		return [
			{ key: 'levelBy', label: 'bottom', options, section: 'Level' },
			// Until one is typed in, the level it has now.
			{ key: 'bottom', label: () => hasDatum() ? 'bottom EL (m)' : 'bottom level (m)', step: 0.01, when: params => params.levelBy === 'level', section: 'Level', get: ( params, entry ) => toShown( params.bottom ?? round( designOf( entry ).levels.bottom, 3 ) ), patch: value => ( { bottom: fromShown( value ) } ) },
			{ key: 'top', label: () => hasDatum() ? 'top EL (m)' : 'top level (m)', step: 0.01, section: 'Level', get: ( params, entry ) => toShown( round( designOf( entry ).levels.top, 3 ) ), patch: ( value, params, entry ) => {

				const bottom = designOf( entry ).levels.bottom;
				const want = round( fromShown( value ) - bottom, 3 );
				if ( ! Number.isFinite( want ) ) return {};
				if ( want < size.min || want > size.max ) toast?.( `Its top is ${ size.min }–${ size.max } m over its bottom (${ elText( bottom ) }): ${ size.key } ${ want < size.min ? size.min : size.max } m` );
				return { [ size.key ]: Math.min( size.max, Math.max( size.min, want ) ) };

			} },
		];

	}

	function pourFields( when ) {

		return [
			{ key: 'rate', label: 'pour rate (m/h, rise in the form)', min: 0.1, max: 10, step: 0.1, when, section: 'Pour' },
			{ key: 'temp', label: 'concrete temperature (°C)', min: - 10, max: 40, step: 1, when, section: 'Pour' },
			{ key: 'density', label: 'unit weight (kg/m³)', min: 1800, max: 2500, step: 10, when, section: 'Pour' },
			{ key: 'cement', label: 'cement', options: CEMENTS, when, section: 'Pour' },
			{ key: 'placement', label: 'placed', options: PLACEMENTS, when, section: 'Pour' },
		];

	}

	function concreteFields() {

		return [
			{ key: 'fc', label: 'strength f\'c', options: FC, section: 'Concrete' },
			{ key: 'exposure', label: 'exposure (CSA A23.1)', options: EXPOSURE_OPTIONS, section: 'Concrete' },
			// Until one is typed in, the kind's (10 % cast against the earth, else 5).
			{ key: 'waste', label: 'waste over neat (%)', min: 0, max: 25, step: 0.5, section: 'Concrete', get: ( params, entry ) => concreteOrder( entry.kind, params, 0 ).waste },
			{ key: 'stage', label: 'show', options: STAGES, section: 'View' },
		];

	}

	// A bar size's dropdown for the pour's code: metric sizes by CSA, # sizes by ACI (each code's
	// field shown while it's the pour's).
	function sizeFields( key, label, when = () => true ) {

		return [ 'csa', 'aci' ].map( code => ( { key, label, options: BAR_OPTIONS( code ), when: ( params, entry ) => params.code === code && when( params, entry ), section: 'Rebar' } ) );

	}

	// The bars every pour has: the code they're detailed by (switching it converts every size in the
	// pour), the cover and the largest aggregate.
	function barFields() {

		return [
			// One step to undo: the code and every size it converted.
			{ key: 'code', label: 'bars by', options: CODES, undoable: true, section: 'Rebar' },
			{ key: 'cover', label: 'cover (mm, 0 = by exposure)', min: 0, max: 150, step: 5, section: 'Rebar' },
			{ key: 'aggregate', label: 'largest aggregate (mm)', min: 10, max: 40, step: 1, section: 'Rebar' },
		];

	}

	function FOOTING_FIELDS() {

		const strip = params => params.shape !== 'pad';
		return [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'shape', label: 'shape', options: FOOTING_SHAPES, section: 'Size' },
			{ key: 'width', label: params => strip( params ) ? 'width (m)' : 'width, across (m)', min: 0.2, max: 10, step: 0.05, section: 'Size' },
			{ key: 'length', label: 'length, along (m)', min: 0.2, max: 20, step: 0.05, when: params => ! strip( params ), section: 'Size' },
			{ key: 'depth', label: 'depth (m)', min: 0.1, max: 3, step: 0.025, section: 'Size' },
			...levelFields( LEVEL_BY, { key: 'depth', min: 0.1, max: 3 } ),
			{ key: 'forms', label: 'forms', options: FOOTING_FORMS, section: 'Forms' },
			{ key: 'surface', label: 'surface left', options: SURFACE_OPTIONS, when: params => params.forms === 'ply' || params.depth > BOARD_MOST, section: 'Forms' },
			...pourFields( params => params.forms === 'ply' ),
			...concreteFields(),
			...barFields(),
			...sizeFields( 'longSize', 'bars along', strip ),
			{ key: 'longCount', label: 'bars along, how many', min: 0, max: 20, step: 1, when: strip, section: 'Rebar' },
			{ key: 'topCount', label: 'bars along the top', min: 0, max: 20, step: 1, when: strip, section: 'Rebar' },
			...sizeFields( 'crossSize', 'cross bars', strip ),
			{ key: 'crossAt', label: 'cross bars apart (m, 0 = none)', min: 0, max: 1, step: 0.025, when: strip, section: 'Rebar' },
			...sizeFields( 'matSize', 'mat bars', params => ! strip( params ) ),
			{ key: 'matAt', label: 'bottom mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, when: params => ! strip( params ), section: 'Rebar' },
			{ key: 'topMatAt', label: 'top mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, when: params => ! strip( params ), section: 'Rebar' },
			// Its epoxied dowels into existing work it stands on: round its edge, or a grid over it.
			{ key: 'dowelGrid', label: 'epoxied dowels as a grid over it (else round its edge)', type: 'boolean', when: params => params.levelBy === 'footing', section: 'Rebar' },
		];

	}

	function SLAB_FIELDS() {

		const suspended = params => params.support !== 'on-grade';
		return [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'thickness', label: 'thickness (m)', min: 0.075, max: 1.5, step: 0.025, section: 'Size' },
			{ key: 'levelBy', label: 'soffit', options: SLAB_LEVEL_BY, when: suspended, section: 'Level' },
			{ key: 'height', label: 'soffit over the ground (m)', min: 0.5, max: 30, step: 0.05, when: params => suspended( params ) && params.levelBy === 'height', section: 'Level' },
			// Until one is typed in, the soffit it has now.
			{ key: 'soffit', label: () => hasDatum() ? 'soffit EL (m)' : 'soffit level (m)', step: 0.01, when: params => suspended( params ) && params.levelBy === 'level', section: 'Level', get: ( params, entry ) => toShown( params.soffit ?? round( designOf( entry ).levels.bottom, 3 ) ), patch: value => ( { soffit: fromShown( value ) } ) },
			{ key: 'support', label: 'support', options: SLAB_SUPPORTS, section: 'Shoring' },
			{ key: 'beams', label: 'joists and stringers', options: BEAM_OPTIONS, when: suspended, section: 'Shoring' },
			{ key: 'buggies', label: 'motorized buggies (3.6 kPa live)', type: 'boolean', when: suspended, section: 'Shoring' },
			{ key: 'reshores', label: 'levels reshored below', min: 0, max: 3, step: 1, when: suspended, section: 'Shoring' },
			...concreteFields(),
			...barFields(),
			...sizeFields( 'botSize', 'bottom mat' ),
			{ key: 'botAt', label: 'bottom mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar' },
			...sizeFields( 'topSize', 'top mat' ),
			{ key: 'topAt', label: 'top mat apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar' },
		];

	}

	function COLUMN_FIELDS() {

		const isRound = params => params.section === 'round';
		return [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'section', label: 'section', options: COLUMN_SECTIONS, section: 'Size' },
			{ key: 'width', label: params => isRound( params ) ? 'diameter (m)' : params.section === 'rect' ? 'width, across (m)' : 'side (m)', min: 0.15, max: 3, step: 0.025, section: 'Size' },
			{ key: 'length', label: 'length, along (m)', min: 0.15, max: 3, step: 0.025, when: params => params.section === 'rect', section: 'Size' },
			{ key: 'height', label: 'height (m)', min: 0.3, max: 15, step: 0.05, section: 'Size' },
			...levelFields( COLUMN_LEVEL_BY, { key: 'height', min: 0.3, max: 15 } ),
			{ key: 'forms', label: 'forms', options: COLUMN_FORMS( 'square' ), when: params => ! isRound( params ), section: 'Forms' },
			{ key: 'forms', label: 'forms', options: COLUMN_FORMS( 'round' ), when: isRound, section: 'Forms' },
			{ key: 'surface', label: 'surface left', options: SURFACE_OPTIONS, when: params => params.forms === 'job-built', section: 'Forms' },
			...pourFields( () => true ),
			...concreteFields(),
			...barFields(),
			{ key: 'barCount', label: 'verticals, how many', min: 0, max: 64, step: 1, section: 'Rebar' },
			...sizeFields( 'barSize', 'verticals' ),
			{ key: 'tieType', label: 'held by', options: TIE_TYPES, when: isRound, section: 'Rebar' },
			...sizeFields( 'tieSize', 'ties' ),
			{ key: 'tieAt', label: params => isRound( params ) && params.tieType === 'spiral' ? 'spiral pitch (m, 0 = 75 mm clear)' : 'ties apart (m, 0 = the most allowed)', min: 0, max: 1, step: 0.025, section: 'Rebar' },
			// auto laps them unless grout or anchor rods are on its top; yes laps them even then (warned).
			{ key: 'lapAbove', label: 'verticals lapped above for the next lift', options: { 'auto: not under grout or a base plate': 'auto', yes: 'yes', no: 'no' }, section: 'Rebar', get: params => params.lapAbove === true ? 'yes' : params.lapAbove === false ? 'no' : 'auto', patch: value => ( { lapAbove: value === 'yes' ? true : value === 'no' ? false : 'auto' } ) },
		];

	}

	function WALL_FIELDS() {

		const jobBuilt = params => params.forms === 'job-built';
		return [
			{ key: 'label', label: 'label', type: 'text', section: 'Size' },
			{ key: 'thickness', label: 'thickness (m)', min: 0.1, max: 1.5, step: 0.025, section: 'Size' },
			{ key: 'height', label: 'height (m)', min: 0.3, max: 12, step: 0.05, section: 'Size' },
			...levelFields( WALL_LEVEL_BY, { key: 'height', min: 0.3, max: 12 } ),
			{ key: 'forms', label: 'forms', options: WALL_FORMS, section: 'Forms' },
			{ key: 'ply', label: 'sheathing', options: PLY_OPTIONS, when: jobBuilt, section: 'Forms' },
			{ key: 'stud', label: 'studs', options: STUD_OPTIONS, when: jobBuilt, section: 'Forms' },
			{ key: 'waler', label: 'walers (doubled)', options: STUD_OPTIONS, when: jobBuilt, section: 'Forms' },
			{ key: 'tie', label: 'ties', options: TIE_OPTIONS, when: jobBuilt, section: 'Forms' },
			{ key: 'surface', label: 'surface left', options: SURFACE_OPTIONS, when: jobBuilt, section: 'Forms' },
			{ key: 'braces', label: 'pipe braces', options: BRACE_SIDES, section: 'Forms' },
			...pourFields( () => true ),
			...concreteFields(),
			...barFields(),
			...sizeFields( 'vertSize', 'verticals' ),
			{ key: 'vertAt', label: 'verticals apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar' },
			...sizeFields( 'horizSize', 'horizontals' ),
			{ key: 'horizAt', label: 'horizontals apart (m, 0 = none)', min: 0, max: 1, step: 0.025, section: 'Rebar' },
			{ key: 'curtains', label: 'curtains', options: CURTAINS, section: 'Rebar' },
			{ key: 'dowels', label: 'dowels into the footing', type: 'boolean', when: params => params.levelBy === 'footing', section: 'Rebar' },
		];

	}

	// --- readouts --------------------------------------------------------------------------------

	// "20.0 m strip, 0.60 × 0.30 m, 3 legs", "pad 1.50 × 1.50 × 0.40 m", "10.0 m long, 0.20 m thick,
	// 2.40 m tall".
	function sizeText( entry ) {

		const { params } = entry;
		if ( entry.kind === SLAB ) {

			const drops = params.drops.length ? `, ${ params.drops.length } drop panel${ params.drops.length > 1 ? 's' : '' }` : '';
			return `${ polygonArea( params.points ).toFixed( 1 ) } m², ${ perimeter( params.points ).toFixed( 1 ) } m round, ${ params.thickness.toFixed( 3 ).replace( /0$/, '' ) } m thick${ drops }${ params.support === 'on-grade' ? ', on grade' : '' }`;

		}

		if ( entry.kind === COLUMN ) {

			// By ACI, its section in inches ("11-3/4 in × 11-3/4 in"); its height in metres as the site's
			// levels are, with feet and inches after.
			const aci = params.code === 'aci';
			const section = aci
				? ( params.section === 'round' ? `${ sizeWords( params.width, 'aci' ) } round` : `${ sizeWords( params.width, 'aci' ) } × ${ sizeWords( columnLength( params ), 'aci' ) }` )
				: params.section === 'round' ? `${ Math.round( params.width * 1000 ) } mm round` : `${ Math.round( params.width * 1000 ) } × ${ Math.round( columnLength( params ) * 1000 ) } mm`;
			return `${ section }, ${ params.height.toFixed( 2 ) } m tall${ aci ? ` (${ sizeWords( params.height, 'aci' ) })` : '' }`;

		}

		if ( entry.kind === FOOTING && params.shape === 'pad' ) return `pad ${ params.width.toFixed( 2 ) } × ${ params.length.toFixed( 2 ) } m, ${ params.depth.toFixed( 2 ) } m deep`;
		const { length, legs } = pathOf( params.points );
		const shape = isLoop( params.points ) ? ', a loop' : legs.length > 1 ? `, ${ legs.length } legs` : '';
		if ( entry.kind === WALL ) return `${ length.toFixed( 1 ) } m long${ shape }, ${ params.thickness.toFixed( 2 ) } m thick, ${ params.height.toFixed( 2 ) } m tall`;
		return `${ length.toFixed( 1 ) } m strip${ shape }, ${ params.width.toFixed( 2 ) } m wide, ${ params.depth.toFixed( 2 ) } m deep`;

	}

	function levelsText( entry ) {

		const { levels, footing } = designOf( entry );
		if ( entry.kind === SLAB ) {

			const how = entry.params.support === 'on-grade' ? 'on grade' : entry.params.levelBy === 'level' && entry.params.soffit !== null ? 'set' : `${ entry.params.height.toFixed( 2 ) } m over the ground`;
			return `soffit ${ elText( levels.bottom ) } (${ how }), top ${ elText( levels.top ) }`;

		}

		const how = entry.params.levelBy === 'level' && entry.params.bottom !== null ? 'set' : footing ? `on ${ labelOf( footing ) }` : 'on the ground';
		return `bottom ${ elText( levels.bottom ) } (${ how }), top ${ elText( levels.top ) }`;

	}

	function pressureText( entry ) {

		const { plan } = designOf( entry );
		const p = plan.pressure;
		if ( ! p ) return '';
		const { params } = entry;
		const psf = Math.round( p.design * 1000 / 47.880259 ).toLocaleString( 'en-CA' );
		const cement = { gu: 'GU', 'gu-retarded': 'with a retarder', blend: 'a blend', 'blend-retarded': 'a blend with a retarder', 'high-scm': 'high slag or fly ash' }[ params.cement ];
		const how = p.formula === 'head' ? `the full liquid head, ${ ( p.head * 1000 / ( params.density * 9.81 ) ).toFixed( 2 ) } m` : `${ params.rate } m/h at ${ params.temp } °C, ${ cement }${ p.formula === 'least' ? ', the least (30 Cw)' : '' }`;
		return `${ p.design.toFixed( 1 ) } kPa (${ psf } psf): ${ how } (ACI 347)`;

	}

	function fastestText( entry ) {

		const { plan } = designOf( entry );
		const fastest = plan.pressure?.maxRate;
		if ( fastest === null || fastest === undefined ) return '';
		const { params } = entry;
		if ( ! Number.isFinite( fastest ) ) return `any rate: the full head is under ${ plan.pressure.rating } kPa`;
		return fastest > 0 ? `${ fastest } m/h at ${ params.temp } °C for ${ plan.pressure.rating } kPa` : `none: even the least pressure is over ${ plan.pressure.rating } kPa`;

	}

	// "412.3 kg (909 lb): 15M 380.1 kg, 10M 32.2 kg; 86 kg/m³".
	function rebarText( entry ) {

		const { rebar, shape } = designOf( entry );
		if ( ! rebar.bars.length ) return 'none: plain concrete';
		const sizes = Object.entries( rebar.mass ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).map( ( [ size, kg ] ) => `${ size } ${ kg.toFixed( 1 ) } kg` ).join( ', ' );
		const sheet = rebar.sheet ? `; ${ rebar.count.toLocaleString( 'en-CA' ) } bars, drawn as hatched sheets` : '';
		return `${ rebar.total.toFixed( 1 ) } kg (${ Math.round( rebar.total / LB ).toLocaleString( 'en-CA' ) } lb): ${ sizes }; ${ Math.round( rebar.total / shape.volume ) } kg/m³${ sheet }`;

	}

	// A lap as the code gives it: mm by CSA, whole inches by ACI (however long).
	const lapUnits = ( m, code ) => code === 'aci' ? `${ Math.round( m / INCH ) } in` : sizeWords( m, code );

	// "15M 600 mm, top bars 800 mm (CSA A23.3 class B at 25 MPa)"; a column's verticals in compression.
	function lapsText( entry ) {

		const { rebar } = designOf( entry );
		const { code, fc } = entry.params;
		const source = code === 'aci' ? `ACI 318 class B at ${ Math.round( fc * 145.038 / 10 ) * 10 } psi` : `CSA A23.3 class B at ${ fc } MPa`;
		const tension = Object.entries( rebar.laps ).map( ( [ size, m ] ) => `${ size } ${ lapUnits( m, code ) }${ rebar.topLaps[ size ] ? `, top bars ${ lapUnits( rebar.topLaps[ size ], code ) }` : '' }` );
		const compression = Object.entries( rebar.compression ).map( ( [ size, m ] ) => `${ size } ${ lapUnits( m, code ) } in compression (${ code === 'aci' ? 'ACI 318 25.5.5' : 'CSA A23.3 12.16' })` );
		return [ tension.length ? `${ tension.join( '; ' ) } (${ source })` : '', ...compression ].filter( Boolean ).join( '; ' );

	}

	// "75 bottom, 40 sides and top (F-2)", in mm by CSA, inches by ACI.
	function coverText( entry ) {

		const { rebar } = designOf( entry );
		if ( ! rebar.bars.length ) return '';
		const { code, exposure } = entry.params;
		const units = mm => sizeWords( mm / 1000, code );
		const { bottom, sides, top } = rebar.covers;
		const rest = sides === top ? `${ units( sides ) } sides and top` : `${ units( sides ) } sides, ${ units( top ) } top`;
		const what = entry.params.cover > 0 ? 'as set' : exposure;
		return bottom === sides && sides === top ? `${ units( sides ) } all round (${ what })` : `${ units( bottom ) } bottom, ${ rest } (${ what })`;

	}

	// --- drawing ---------------------------------------------------------------------------------

	// The forms and the concrete drawn in a pour's content at its levels (its bottom at y = 0 of the
	// fitted group, the content raised or lowered to its bottom), built again when its params, the
	// ground beside it or the Formwork row change; the stage shows and hides what's built.
	function fit( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( ! content ) return;
		const design = designOf( entry );
		const { levels, plan, shape } = design;
		content.position.y = levels.bottom - entry.state.up;
		// A slab's shores follow the ground under each.
		const feet = entry.kind === SLAB ? plan.members.filter( m => m.type === 'sill' ).map( m => `${ round( m.a[ 0 ], 2 ) } ${ round( m.a[ 1 ], 2 ) } ${ round( m.a[ 2 ], 2 ) }` ).join() : '';
		// What it stands on (a footing, or existing work and its levels) and its bars with the dowels
		// into existing work.
		const under = design.footing ? [ design.footing.kind, design.footing.params, round( levels.bottom, 3 ) ] : null;
		const key = JSON.stringify( [ KINDS[ entry.kind ].save( entry.params ), round( levels.ground - levels.bottom, 2 ), under, feet, design.rebar.count, design.rebar.total, design.grout?.thickness ?? 0 ] );
		if ( content.userData.pourKey !== key ) {

			content.userData.pourKey = key;
			for ( const old of content.children.filter( child => child.name === 'forms' || child.name === 'concrete' || child.name === 'reshores' || child.name === 'rebar' ) ) {

				content.remove( old );
				old.traverse( o => o.geometry?.dispose() );

			}

			const forms = new Parts();
			const counts = buildForms( forms, plan, { skip: [ 'reshore' ] } );
			const formGroup = forms.build();
			formGroup.name = 'forms';
			// A slab's reshores, shown once it's stripped.
			const reshores = new Parts();
			counts.reshore = buildForms( reshores, plan, { only: [ 'reshore' ] } ).reshore ?? 0;
			if ( ! counts.reshore ) delete counts.reshore;
			const reshoreGroup = reshores.build();
			reshoreGroup.name = 'reshores';
			const concrete = new Parts();
			const status = entry.params.status;
			pour( concrete, shape.outline, 0, shape.height, status === 'existing' ? FORM_PAINT.existing : status === 'demo' ? FORM_PAINT.demo : FORM_PAINT.concrete );
			// Grout on its top, a thin layer.
			if ( design.grout?.thickness > 0 ) pour( concrete, shape.outline, shape.height, shape.height + design.grout.thickness, FORM_PAINT.grout );
			// A slab's drop panels, under it.
			for ( const drop of entry.kind === SLAB ? entry.params.drops : [] ) pour( concrete, [ dropOutline( drop ) ], - drop[ 4 ], 0, status === 'existing' ? FORM_PAINT.existing : status === 'demo' ? FORM_PAINT.demo : FORM_PAINT.concrete );
			// Stripped, the ties' holes show in its faces.
			for ( const m of plan.members ) if ( m.type === 'tie' ) tieHoles( concrete, m );
			const concreteGroup = concrete.build();
			concreteGroup.name = 'concrete';
			// The bars and their chairs (a footing's on concrete blocks).
			const bars = new Parts();
			const marks = buildRebar( bars, design.rebar, { blocks: entry.kind === FOOTING } );
			const rebarGroup = bars.build();
			rebarGroup.name = 'rebar';
			for ( const group of [ formGroup, reshoreGroup, concreteGroup, rebarGroup ] ) {

				for ( const mesh of group.children ) {

					mesh.name = group.name;
					mesh.castShadow = mesh.receiveShadow = true;

				}

				useFastRaycast( group );
				drawnAfterGround( group );
				content.add( group );

			}

			content.userData.forms = { system: plan.system, counts, quantities: plan.quantities, spacing: plan.spacing, pressure: plan.pressure?.design ?? null };
			content.userData.rebar = { marks, count: design.rebar.count, total: design.rebar.total, chairs: design.rebar.chairs.length, sheet: design.rebar.sheet };
			if ( entry.kind === SLAB ) content.userData.falsework = { shores: plan.quantities.shores.count, frames: plan.quantities.frames?.count ?? 0, legs: plan.quantities.legs ?? 0, reshores: plan.quantities.reshores, grid: plan.grid, load: plan.load?.total ?? null };

		}

		show( entry );

	}

	// What the stage shows: bars only (a suspended slab's on its deck), formed, poured with the forms
	// on, or stripped; the forms only while the Formwork row is on, the bars while the Rebar row is.
	function show( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( ! content ) return;
		// Existing or demo concrete is shown as it is, whatever its stage.
		const stage = isExisting( entry.params ) ? 'stripped' : entry.params.stage;
		// A suspended slab's mats are tied on its deck: its falsework shows with them.
		const onDeck = stage === 'bars' && entry.kind === SLAB && entry.params.support !== 'on-grade';
		for ( const child of content.children ) {

			if ( child.name === 'forms' ) child.visible = formsShown && ( stage === 'formed' || stage === 'poured' || onDeck );
			else if ( child.name === 'reshores' ) child.visible = formsShown && stage === 'stripped';
			else if ( child.name === 'concrete' ) child.visible = stage === 'poured' || stage === 'stripped';
			else if ( child.name === 'rebar' ) child.visible = barsShown && ( stage === 'bars' || stage === 'formed' );
			else if ( child.userData.buildOnly ) child.visible = models.buildMode;

		}

	}

	// --- links: walls on footings ----------------------------------------------------------------

	// A pour changed, moved or was snapped: drawn afresh, and the walls and columns on a footing with
	// it.
	const refreshWalls = footing => {

		if ( ! footing.id ) return;
		for ( const wall of pours() ) {

			if ( wall.kind === SLAB || wall.params.on !== footing.id ) continue;
			fit( wall );
			panel.refresh?.( wall );

		}

	};
	// A column placed, moved or taken away: the slabs over it shored round it again.
	const refreshSlabs = () => {

		for ( const slab of pours() ) {

			if ( slab.kind !== SLAB ) continue;
			fit( slab );
			panel.refresh?.( slab );

		}

	};
	// Existing work placed, changed, moved or taken away: the pours on it, cast against it or
	// dowelled into it drawn afresh.
	const refreshOnWork = work => {

		if ( ! work || work.placing || ! ( work.kind === EXISTING || isExisting( work.params ) ) ) return;
		for ( const entry of pours() ) {

			if ( entry === work || isExisting( entry.params ) ) continue;
			if ( entry.params.levelBy !== 'footing' && ! ( entry.params.against === 'all' || entry.params.against.length ) ) continue;
			fit( entry );
			panel.refresh?.( entry );

		}

	};
	models.addEventListener( 'add', ( { entry } ) => {

		refreshOnWork( entry );
		if ( ! isPour( entry ) ) return;
		fit( entry );
		if ( entry.kind === FOOTING ) refreshWalls( entry );
		if ( entry.kind === COLUMN ) refreshSlabs();

	} );
	models.addEventListener( 'change', ( { entry } ) => {

		refreshOnWork( entry );
		if ( ! isPour( entry ) ) return;
		fit( entry );
		if ( ! entry.placing ) refreshWalls( entry );
		if ( entry.kind === COLUMN && ! entry.placing ) refreshSlabs();

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		refreshOnWork( entry );
		if ( isPour( entry ) || entry.kind === EXISTING ) refreshWalls( entry );
		if ( entry.kind === COLUMN ) refreshSlabs();

	} );
	// A footing hidden or shown again: the walls on it stand on it, or on the ground.
	const onHidden = () => {

		for ( const footing of [ ...footings(), ...existingWork() ] ) refreshWalls( footing );

	};
	models.addEventListener( 'hide', onHidden );
	models.addEventListener( 'visibility', onHidden );
	models.addEventListener( 'buildmode', () => pours().forEach( show ) );
	// Dug or filled under them: each pour's ground read again now, not at its next snap; a slab's
	// shores stand on the ground under each.
	terrain?.addEventListener( 'change', () => {

		for ( const entry of pours() ) {

			if ( entry.state.snap ) models.snap( entry );
			if ( entry.kind !== SLAB ) continue;
			fit( entry );
			panel.refresh?.( entry );

		}

	} );

	// --- the Show panel --------------------------------------------------------------------------

	// The new extruded pours (extrude.js) are counted here too: their forms and bars follow these rows.
	const newExtrudes = () => extrudes().filter( entry => entry.params.status === 'new' );

	layers.addLayer( 'formwork', {
		name: 'Formwork',
		count: () => pours().filter( entry => ! isExisting( entry.params ) ).filter( entry => entry.params.stage === 'formed' || entry.params.stage === 'poured' || ( entry.params.stage === 'bars' && entry.kind === SLAB && entry.params.support !== 'on-grade' ) ).filter( entry => ! ( entry.kind === FOOTING && entry.params.forms === 'earth' ) ).length
			+ newExtrudes().filter( entry => ( entry.params.stage === 'formed' || entry.params.stage === 'poured' ) && entry.params.forms !== 'earth' ).length,
		setShown: on => {

			formsShown = on;
			pours().forEach( show );
			shownChanged();

		},
	} );

	layers.addLayer( 'rebar', {
		name: 'Rebar',
		count: () => pours().filter( entry => ! isExisting( entry.params ) && ( entry.params.stage === 'bars' || entry.params.stage === 'formed' ) ).filter( entry => designOf( entry ).rebar.bars.length ).length
			+ newExtrudes().filter( entry => ( entry.params.stage === 'bars' || entry.params.stage === 'formed' ) && extrudeRebar( entry.params ).bars.length ).length,
		setShown: on => {

			barsShown = on;
			pours().forEach( show );
			shownChanged();

		},
	} );

	// --- the bar list card ---------------------------------------------------------------------

	// What the card shows: a pour's list, or every pour's (in the order they were placed), worked out
	// afresh whenever a pour changes while it's open.
	const barCard = setUpBarListCard( {
		toast,
		listOf: what => {

			if ( what.all ) {

				const all = pours().filter( entry => ! models.isHidden( entry ) && ! isExisting( entry.params ) ).map( entry => ( { label: labelOf( entry ), plan: designOf( entry ).rebar } ) );
				const { rows, totals } = projectBarList( all );
				const codes = new Set( pours().map( entry => entry.params.code ) );
				return { title: 'Bar list: all pours', file: 'all-pours', rows, totals, code: codes.size === 1 ? [ ...codes ][ 0 ] : 'csa', where: `${ all.length } pour${ all.length === 1 ? '' : 's' }` };

			}

			const { entry } = what;
			if ( ! models.entries.includes( entry ) ) return null;
			const rows = barList( designOf( entry ).rebar, labelOf( entry ) );
			return { title: `Bar list: ${ labelOf( entry ) }`, file: labelOf( entry ), rows, totals: barTotals( rows ), code: entry.params.code, where: sizeText( entry ) };

		},
	} );
	for ( const type of [ 'add', 'change', 'remove' ] ) models.addEventListener( type, ( { entry } ) => {

		if ( isPour( entry ) ) barCard.refresh();

	} );

	// --- the tools -------------------------------------------------------------------------------

	// While a path is drawn: the line so far and on to the pointer, and its length by the pointer.
	let preview = null;
	const stopPreview = () => {

		if ( ! preview ) return;
		scene.remove( preview.line );
		preview.line.geometry.dispose();
		preview.label.remove();
		preview = null;

	};
	const drawing = what => ( points, cursor ) => {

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
		const closing = cursor && points.length >= 3 && cursor === points[ 0 ];
		const text = `${ length.toFixed( 1 ) } m · ${ what }${ closing ? ' · closes the loop' : '' }${ points.length >= MAX_POINTS ? ' · 50 points at most' : '' }`;
		if ( preview.label.textContent !== text ) preview.label.textContent = text;

	};
	// The clicked points as a path placed as the trench tool places one: its origin the middle of the
	// box round it, facing north.
	const placed = points => {

		const world = points.slice( 0, MAX_POINTS ).map( p => {

			const { east, north } = localToEnu( p );
			return [ east, north ];

		} );
		return pathPlacement( world, 0 );

	};

	sidebar.addTool( {
		name: 'Footing',
		hint: 'Click its path, double-click to end',
		title: 'Click along a strip footing\'s centreline, double-click to end (a click on the first point makes a loop): 0.6 m wide, 0.3 m deep, in lumber side boards on stakes. Press P for a pad footing, its size, level and forms (ply, or cast against the earth), and what it takes.',
		icon: FOOTING_ICON,
		mode: 'line',
		closes: true,
		onChange: drawing( 'strip footing 0.6 × 0.3 m' ),
		onCancel: stopPreview,
		onDone: async points => {

			stopPreview();
			const { east, north, points: path } = placed( points );
			const label = nextLabel( FOOTING, footings().map( e => e.params.label ) );
			if ( pathOf( normaliseFooting( { points: path } ).points ).length < 0.2 ) throw new Error( 'the points are all in one place' );
			const params = newFootingParams( path, label );
			// Drawn on existing work: it stands on it, dowelled into it.
			const site = onSite( { state: { east, north, heading: 0 } }, path );
			const under = existingWork().find( work => standsOn( site, supportOnSite( work ) ) );
			if ( under ) Object.assign( params, { levelBy: 'footing', on: models.idOf( under ) } );
			const entry = await models.load( { kind: FOOTING, name: label, params, east, north, heading: 0, up: null } );
			if ( under ) toast?.( `${ label } stands on ${ under.params.label || under.state.name }, dowelled into it (drilled and epoxied).` );
			return entry;

		},
	} );

	sidebar.addTool( {
		name: 'Wall',
		hint: 'Click its centreline, double-click to end',
		title: 'Click along a concrete wall\'s centreline, double-click to end (a click on the first point makes a loop): 0.2 m thick, 2.4 m tall, in job-built ply forms. Drawn over a strip footing, it stands on it. Press P for its size, forms (hand-set or gang panels), the pour and what it takes.',
		icon: WALL_ICON,
		mode: 'line',
		closes: true,
		onChange: drawing( 'wall 0.2 × 2.4 m' ),
		onCancel: stopPreview,
		onDone: async points => {

			stopPreview();
			const { east, north, points: path } = placed( points );
			const label = nextLabel( WALL, pours().filter( e => e.kind === WALL ).map( e => e.params.label ) );
			const params = newWallParams( path, label );
			if ( pathOf( normaliseWall( params ).points ).length < 0.2 ) throw new Error( 'the points are all in one place' );
			// Drawn within a footing: it stands on it.
			const site = onSite( { state: { east, north, heading: 0 } }, path );
			const under = [ ...footings().filter( f => ! isExisting( f.params ) ), ...existingWork() ].find( footing => ! models.isHidden( footing ) && standsOn( site, supportOnSite( footing ) ) );
			if ( under ) Object.assign( params, { levelBy: 'footing', on: models.idOf( under ) } );
			// A footing is poured and stripped before the wall on it is formed: shown so.
			const unpoured = under && ! isWork( under ) && unstripped( under.params.stage );
			if ( unpoured ) models.setParams( under, { stage: 'stripped' } );
			const entry = await models.load( { kind: WALL, name: label, params, east, north, heading: 0, up: null } );
			if ( under ) toast?.( `${ label } stands on ${ under.params.label || under.state.name }${ unpoured ? ', shown poured and stripped (its stage, in its P panel)' : isWork( under ) ? ', dowelled into it (drilled and epoxied)' : '' }.` );
			return entry;

		},
	} );

	sidebar.addTool( {
		name: 'Slab',
		hint: 'Click round its outline, double-click to end',
		title: 'Click round a suspended slab\'s outline corner by corner, double-click (or click the first corner) to close it: 200 mm thick, its soffit 3 m over the ground, on steel post shores under aluminium joists and stringers. Press P for its level, thickness, shoring (aluminium shores, frame towers, or on grade), reshores, drop panels at the columns under it, and what it takes.',
		icon: SLAB_ICON,
		mode: 'line',
		closes: true,
		onChange: drawing( 'slab outline' ),
		onCancel: stopPreview,
		onDone: async points => {

			stopPreview();
			const { east, north, points: outline } = placed( points );
			// Closed whether or not the last click was on the first corner.
			const params = newSlabParams( isLoop( outline ) ? outline.slice( 0, - 1 ) : outline, nextLabel( SLAB, pours().filter( e => e.kind === SLAB ).map( e => e.params.label ) ) );
			if ( params.points.length < 3 ) throw new Error( 'a slab needs three corners or more' );
			if ( ! isSimple( params.points ) ) throw new Error( 'its edges cross: click round it the other way' );
			return models.load( { kind: SLAB, name: params.label, params, east, north, heading: 0, up: null } );

		},
	} );

	sidebar.addTool( {
		name: 'Column',
		hint: 'Click where it stands',
		title: 'Click where a column stands: 400 mm square, 3 m tall, in job-built ply with column clamps. Dropped on a pad footing, it stands on it. Press P for a rectangular or round one (a fibre tube or a steel form), its forms, the pour and what it takes.',
		icon: COLUMN_ICON,
		mode: 'point',
		onDone: async ( { east, north } ) => {

			const label = nextLabel( COLUMN, pours().filter( e => e.kind === COLUMN ).map( e => e.params.label ) );
			const params = newColumnParams( label );
			// Dropped on a pad: it stands on it, the pad shown poured and stripped.
			const pad = [ ...footings().filter( f => ! isExisting( f.params ) && f.params.shape === 'pad' ), ...existingWork() ].find( footing => ! models.isHidden( footing ) && padUnder( [ east, north ], [ supportOnSite( footing ) ] ) );
			if ( pad ) Object.assign( params, { levelBy: 'footing', on: models.idOf( pad ) } );
			const unpoured = pad && ! isWork( pad ) && unstripped( pad.params.stage );
			if ( unpoured ) models.setParams( pad, { stage: 'stripped' } );
			const entry = await models.load( { kind: COLUMN, name: label, params, east, north, heading: 0, up: null } );
			if ( pad ) toast?.( `${ label } stands on ${ pad.params.label || pad.state.name }${ unpoured ? ', shown poured and stripped (its stage, in its P panel)' : isWork( pad ) ? ', dowelled into it (drilled and epoxied)' : '' }.` );
			return entry;

		},
	} );

	// The project's takeoff (takeoff-design.js) by pour group, from each pour's design as drawn here,
	// saved as a CSV file.
	function takeoffNow( groupBy = 'pour' ) {

		const designs = new Map();
		const items = models.entries.filter( e => ! e.placing && e.params && ! models.isHidden( e ) ).map( e => {

			const item = models.toConfig( e );
			if ( isPour( e ) ) designs.set( item, designOf( e ) );
			return item;

		} );
		return takeoff( items, { groupBy, designs } );

	}

	function downloadTakeoff() {

		const table = takeoffNow();
		if ( ! table.rows.length ) {

			toast?.( 'Nothing to take off: no new or demo concrete, or anchor rods' );
			return;

		}

		const url = URL.createObjectURL( new Blob( [ table.csv ], { type: 'text/csv' } ) );
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = 'takeoff.csv';
		link.click();
		setTimeout( () => URL.revokeObjectURL( url ), 1000 );

	}

	// For tests: each pour's design, drawn afresh, the footing of an id, and the bar list card.
	return { designOf, fit, byId, isPour, barCard, takeoffNow, onShown: fn => shownListeners.push( fn ), get formsShown() {

		return formsShown;

	}, get barsShown() {

		return barsShown;

	} };

}

// --- building --------------------------------------------------------------------------------

// What the kind builds: the pour's outline on plan at its bottom and its top, and a see-through cap
// over its top to click and see it by in build mode; fit() adds the forms and the concrete at its
// levels. Its bottom at y = 0, x = u, z = -v (a slab's bottom is its soffit).
function buildPour( kind, params ) {

	const group = new Group();
	group.name = 'Concrete pour';
	const shape = pourShape( kind, params );
	const top = shape.height;
	for ( const ring of shape.outline ) {

		for ( const y of [ 0.02, top + 0.01 ] ) {

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new Float32BufferAttribute( ring.flatMap( ( [ u, v ] ) => [ u, y, - v ] ), 3 ) );
			const line = new LineLoop( geometry, outlineLine );
			line.raycast = () => {};
			line.userData.noCollide = line.userData.buildOnly = true;
			group.add( line );

		}

	}

	// The cap: the outline's area at its top (a loop's ring between its two rings).
	const rings = [ ...shape.outline ].sort( ( a, b ) => Math.abs( ShapeUtils.area( b.map( toV2 ) ) ) - Math.abs( ShapeUtils.area( a.map( toV2 ) ) ) );
	const contour = rings[ 0 ].map( toV2 );
	const holes = rings.slice( 1 ).map( ring => ring.map( toV2 ) );
	const triangles = ShapeUtils.triangulateShape( contour, holes );
	const all = [ ...contour, ...holes.flat() ];
	const positions = [];
	for ( const tri of triangles ) for ( const k of tri ) positions.push( all[ k ].x, top + 0.02, - all[ k ].y );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( positions, 3 ) );
	const cap = new Mesh( geometry, capMaterial );
	cap.name = 'Concrete cap';
	cap.renderOrder = 1;
	cap.userData.noCollide = true;
	cap.userData.buildOnly = true;
	group.add( cap );
	return group;

}

const toV2 = ( [ u, v ] ) => new Vector2( u, v );

// "4.80 m³ neat (6.28 yd³) + 5 % = 5.04 m³: order 5.25 m³".
function concreteText( { order } ) {

	return `${ order.neat.toFixed( 2 ) } m³ neat (${ order.yd3.toFixed( 2 ) } yd³) + ${ order.waste } % = ${ order.total.toFixed( 2 ) } m³: order ${ order.order.toFixed( 2 ) } m³`;

}

function capitalise( text ) {

	return text.charAt( 0 ).toUpperCase() + text.slice( 1 );

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
