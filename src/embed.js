import { DoubleSide, Group, MeshBasicMaterial, Vector3 } from 'three';
import { registerKind } from './kinds.js';
import { useFastRaycast } from './raycast.js';
import { drawnAfterGround } from './models.js';
import { Parts } from './shoring-models.js';
import { FORM_PAINT } from './concrete-models.js';
import { ADHESIVES } from './concrete-design.js';
import { EMBED, PATTERNS, ROD_SIZES, embedTakeoff, nextEmbedLabel, normaliseEmbed, nutAllowance, plateGrouted, rodDiameter, rodSpots, saveEmbed } from './embed-design.js';
import { embedConcrete } from './takeoff-design.js';
import { ringsOnSite, standing } from './pour-works.js';
import { EXISTING } from './existing-design.js';
import { EXTRUDE } from './extrude-design.js';
import { extrudeLevelsOf } from './extrude-levels.js';
import { insidePolygon } from './polygon.js';
import { elevationText } from './datum.js';
import { sizeText } from './rebar-sizes.js';

// Anchor rods (embed-design.js): a bolt circle or grid of rods set into a pour's top (or existing
// concrete's, drilled and epoxied), with their base plate, the grout under it and sleeves round their
// tops, drawn at real size. Placed with the Anchor rods tool (a click on a pour sets them into it),
// or by the MCP's add_embed; saved as their own kind, following the pour they're in (on: its id) to
// its top. Their P panel has their size, pattern, embedment and projection, how they're installed
// (cast in, or post-installed with an adhesive), the plate and grout, and the rod list with the
// checks.
//
// concrete, existing: concrete.js's and existing.js's (a pour's levels, an existing structure's).

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><rect x="8" y="34" width="48" height="26" fill="#b5b1a8"/><rect x="14" y="28" width="36" height="6" fill="#52687c"/><path d="M20 14v40M44 14v40" stroke="#c9ced3" stroke-width="4"/><path d="M16 22h8M40 22h8" stroke="#2b2d30" stroke-width="5"/><path d="M16 54h8M40 54h8" stroke="#2b2d30" stroke-width="4"/></svg>';
const sleeveMaterial = Object.assign( new MeshBasicMaterial( { color: 0x6a8fb0, transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false } ), { userData: { shared: true } } );

export function setUpEmbeds( { models, panel, sidebar, datum = null, concrete = null, existing = null, toast } ) {

	const embeds = () => models.entries.filter( e => e.kind === EMBED && ! e.placing );
	const configs = () => models.entries.filter( e => ! e.placing && e.params ).map( e => models.toConfig( e ) );
	// What it's set in, by id: a pour or an existing structure.
	const intoOf = entry => entry.params.on ? models.entries.find( e => e.id === entry.params.on && ! e.placing ) ?? null : null;
	// The level of the concrete's top it stands out of.
	function topOf( entry ) {

		const into = intoOf( entry );
		if ( into && concrete?.isPour( into ) ) return concrete.designOf( into ).levels.top;
		// Existing work cut for partial demo: its cut.
		if ( into && existing && into.kind === EXISTING ) return standing( existing.levelsOf( into ), into.params.status ).top;
		if ( into && into.kind === EXTRUDE ) return standing( extrudeLevelsOf( into ), into.params.status ).top;
		return entry.params.top ?? entry.state.up;

	}

	function fit( entry ) {

		const content = entry.pivot?.children[ 0 ];
		if ( content ) content.position.y = topOf( entry ) - entry.state.up;

	}

	const take = entry => {

		const config = models.toConfig( entry );
		return embedTakeoff( entry.params, embedConcrete( config, configs() ) );

	};
	const round3 = v => Math.round( v * 1000 ) / 1000;
	registerKind( EMBED, {
		// Every P panel edit is a step Ctrl+Z takes back (placement.js).
		undoable: true,
		label: 'Anchor rods',
		layer: 'Anchor rods',
		build: params => buildEmbed( params ),
		normalize: normaliseEmbed,
		save: saveEmbed,
		// The pour (or existing work) they're set in, by id: deleted with it (sidebar.js).
		follows: params => params.on || null,
		// On the ground under it until fit() raises it to the concrete's top.
		snap: 'median',
		solid: false,
		buildOnly: true,
		shownOutsideBuild: () => true,
		fields: [
			{ key: 'label', label: 'label', type: 'text', section: 'Rods' },
			{ key: 'size', label: 'rod size', options: Object.fromEntries( Object.keys( ROD_SIZES ).map( s => [ s, s ] ) ), section: 'Rods' },
			{ key: 'pattern', label: 'pattern', options: { 'bolt circle': PATTERNS[ 0 ], 'grid': PATTERNS[ 1 ] }, section: 'Rods' },
			{ key: 'diameter', label: 'bolt circle (m)', min: 0.05, max: 5, step: 0.01, when: p => p.pattern === 'circle', section: 'Rods' },
			{ key: 'count', label: 'rods', min: 1, max: 64, step: 1, when: p => p.pattern === 'circle', section: 'Rods' },
			{ key: 'rows', label: 'rows', min: 1, max: 20, step: 1, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'cols', label: 'columns', min: 1, max: 20, step: 1, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'spacingX', label: 'across (m)', min: 0.02, max: 5, step: 0.01, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'spacingY', label: 'along (m)', min: 0.02, max: 5, step: 0.01, when: p => p.pattern === 'grid', section: 'Rods' },
			{ key: 'embed', label: 'embedded (m)', min: 0.03, max: 3, step: 0.01, section: 'Rods' },
			{ key: 'projection', label: 'out of the concrete (m)', min: 0.01, max: 2, step: 0.01, section: 'Rods' },
			{ key: 'sleeveDia', label: 'sleeves (m across, 0 = none)', min: 0, max: 0.3, step: 0.005, section: 'Rods' },
			{ key: 'sleeveLength', label: 'sleeves long (m)', min: 0, max: 2, step: 0.01, when: p => p.sleeveDia > 0, section: 'Rods' },
			{ key: 'install', label: 'installed', options: { 'cast in new, drilled into existing': '', 'cast in': 'cast-in', 'post-installed (drilled, adhesive)': 'post-installed' }, section: 'Rods' },
			{ key: 'adhesive', label: 'adhesive', options: Object.fromEntries( Object.entries( ADHESIVES ).map( ( [ key, a ] ) => [ `${ a.name } (${ a.cartridge } mL)`, key ] ) ), when: p => p.install !== 'cast-in', section: 'Rods' },
			{ key: 'template', label: 'setting template', type: 'boolean', when: p => p.install !== 'post-installed', section: 'Rods' },
			{ key: 'plateWidth', label: 'base plate across (m, 0 = none)', min: 0, max: 3, step: 0.01, section: 'Plate' },
			{ key: 'plateLength', label: 'base plate along (m)', min: 0, max: 3, step: 0.01, when: p => p.plateWidth > 0, section: 'Plate' },
			{ key: 'plateThickness', label: 'base plate thick (m)', min: 0.005, max: 0.15, step: 0.001, when: p => p.plateWidth > 0, section: 'Plate' },
			{ key: 'grout', label: 'non-shrink grout under it (m)', min: 0, max: 0.2, step: 0.005, when: p => p.plateWidth > 0, section: 'Plate' },
		],
		readoutsSection: 'Takeoff',
		readouts: [
			{ label: 'set in', get: entry => {

				const into = intoOf( entry );
				return `${ into ? `${ into.params.label || into.state.name } (its top, ${ elevationText( topOf( entry ), datum?.el ?? null ) })` : `nothing: at ${ elevationText( topOf( entry ), datum?.el ?? null ) }` }`;

			} },
			{ label: 'rods', get: entry => {

				const t = take( entry );
				// Sizes as the pour they're in writes them: mm by CSA, inches by ACI.
				const mm = m => sizeText( m, t.code );
				return `${ t.rods.map( r => `${ r.mark }: ${ r.count } × ${ r.size } × ${ mm( r.length ) }` ).join( '; ' ) }; ${ t.nuts } nuts, ${ t.washers } washers${ t.template ? ', a template' : '' }${ t.adhesive ? `; ${ t.hole.count } holes ${ t.hole.words } × ${ mm( t.hole.depth ) }, ${ t.adhesive.cartridges } × ${ t.adhesive.cartridge } mL ${ t.adhesive.key }` : '' }${ t.grout ? `; grout ${ t.grout.volume.toFixed( 3 ) } m³ (${ t.grout.bags } bags)` : '' }`;

			} },
			{ label: 'checks', note: true, section: 'Notes', get: entry => take( entry ).flags.map( f => `${ f.text } (${ f.source })` ).join( ' ' ) },
		],
	} );
	// Moved or turned with the pour they're in. Where each was last seen (east, north, heading), and
	// where the rods stand in their pour's frame: after a batch of changes (follow), rods whose pour
	// moved and they didn't are put back where they stood in it; rods moved themselves (or with it, a
	// selection of both) keep where they now are. An undone move of the pour takes them back too.
	const seen = new WeakMap(); // entry -> { east, north, heading }
	const inFrame = new WeakMap(); // rods -> { into, u, v, turn }
	const at = entry => ( { east: entry.state.east, north: entry.state.north, heading: entry.state.heading } );
	const moved = ( was, entry ) => !! was && ( was.east !== entry.state.east || was.north !== entry.state.north || was.heading !== entry.state.heading );
	const turn = ( e, n, degrees ) => {

		const a = degrees * Math.PI / 180;
		return [ e * Math.cos( a ) + n * Math.sin( a ), n * Math.cos( a ) - e * Math.sin( a ) ];

	};
	let following = false;
	function follow() {

		following = false;
		for ( const entry of embeds() ) {

			const into = intoOf( entry );
			const frame = inFrame.get( entry );
			if ( into && frame?.into === into && moved( seen.get( into ), into ) && ! moved( seen.get( entry ), entry ) ) {

				const [ e, n ] = turn( frame.u, frame.v, into.state.heading );
				entry.state.east = round3( into.state.east + e );
				entry.state.north = round3( into.state.north + n );
				entry.state.heading = ( ( into.state.heading + frame.turn ) % 360 + 360 ) % 360;
				models.apply( entry );

			} else if ( into ) {

				const [ u, v ] = turn( entry.state.east - into.state.east, entry.state.north - into.state.north, - into.state.heading );
				inFrame.set( entry, { into, u, v, turn: entry.state.heading - into.state.heading } );

			} else inFrame.delete( entry );
			seen.set( entry, at( entry ) );
			if ( into ) seen.set( into, at( into ) );

		}

	}
	const later = () => {

		if ( following ) return;
		following = true;
		queueMicrotask( follow );

	};
	// A pour gaining or losing rods redraws its bars: a pedestal with rods in it laps none above
	// (rebar-design.js lapsAbove).
	const setIn = new WeakMap(); // rods -> { on: the id of what they were set in, plated }, last seen
	const redrawInto = id => {

		const into = id ? models.entries.find( e => e.id === id && ! e.placing ) : null;
		if ( into && concrete?.isPour( into ) ) {

			concrete.fit( into );
			panel.refresh?.( into );

		}

	};
	const rodsMoved = entry => {

		// Grout under their plate, too: it's the pour's grout there (pour-works.js groutOf).
		const was = setIn.get( entry ) ?? { on: '', plated: false };
		const now = models.entries.includes( entry ) ? { on: entry.params.on ?? '', plated: plateGrouted( entry.params ) } : { on: '', plated: false };
		if ( was.on === now.on && was.plated === now.plated ) return;
		setIn.set( entry, now );
		redrawInto( was.on );
		if ( now.on !== was.on ) redrawInto( now.on );

	};
	models.addEventListener( 'add', ( { entry } ) => {

		if ( entry.kind === EMBED ) {

			fit( entry );
			rodsMoved( entry );

		}

		later();

	} );
	models.addEventListener( 'remove', ( { entry } ) => entry.kind === EMBED && rodsMoved( entry ) );
	models.addEventListener( 'change', ( { entry } ) => {

		if ( entry.kind === EMBED ) {

			fit( entry );
			rodsMoved( entry );

		}

		// The pour they're in moved, or its levels changed: they follow its top.
		else if ( entry.id ) for ( const e of embeds() ) if ( e.params.on === entry.id ) fit( e );
		if ( entry.kind === EMBED || ( entry.id && embeds().some( e => e.params.on === entry.id ) ) ) later();

	} );
	datum?.onChange( () => {

		for ( const entry of embeds() ) panel.refresh?.( entry );

	} );

	const addTool = () => sidebar.addTool( {
		name: 'Anchor rods',
		hint: 'Click a pour to set them in',
		title: 'Click a pour (or an existing structure) to set anchor rods in its top: four 3/4" rods in a 300 mm bolt circle, 300 mm embedded and 150 mm out. Press P for their size, a grid, the base plate and grout, and the rod list with its checks.',
		icon: ICON,
		mode: 'point',
		onDone: async ( { east, north } ) => {

			const into = models.entries.filter( e => ! e.placing && ( concrete?.isPour( e ) || e.kind === EXISTING || e.kind === EXTRUDE ) ).find( e => ( ringsOnSite( models.toConfig( e ) ) ?? [] ).some( ring => insidePolygon( ring, east, north ) ) );
			const label = nextEmbedLabel( embeds().map( e => e.params.label ) );
			const params = { label, ...into ? { on: models.idOf( into ) } : {} };
			const entry = await models.load( { kind: EMBED, name: label, params, east, north, heading: into?.state.heading ?? 0, up: null } );
			toast?.( into ? `${ label }: anchor rods set in ${ into.params.label || into.state.name }. Press P for their size and pattern.` : `${ label }: anchor rods (in no pour: click one to set them in it). Press P for their size and pattern.` );
			return entry;

		},
	} );

	return { embeds, fit, topOf, addTool };

}

// The rods (from embed below the concrete's top to their nut above it), their nuts and washers, the
// plate on its grout, the sleeves, at y = 0 the concrete's top.
export function buildEmbed( params ) {

	const group = new Group();
	group.name = 'Anchor rods';
	const content = new Group();
	const parts = new Parts();
	const d = rodDiameter( params );
	const spots = rodSpots( params );
	const grout = params.plateWidth > 0 ? params.grout : 0;
	const top = params.projection + nutAllowance( d );
	for ( const [ u, v ] of spots ) {

		parts.rod( FORM_PAINT.galv, d / 2, new Vector3( u, - params.embed, - v ), new Vector3( u, top, - v ), 10 );
		// The nut on top, and the heavy hex nut and plate washer on the embedded end.
		parts.rod( FORM_PAINT.hardware, d * 0.85, new Vector3( u, params.projection, - v ), new Vector3( u, params.projection + d, - v ), 6 );
		if ( params.install !== 'post-installed' ) parts.box( FORM_PAINT.hardware, [ d * 3, 0.006, d * 3 ], [ u, - params.embed, - v ] );
		if ( params.sleeveDia > 0 && params.sleeveLength > 0 ) parts.rod( sleeveMaterial, params.sleeveDia / 2, new Vector3( u, - params.sleeveLength, - v ), new Vector3( u, 0.001, - v ), 12 );

	}

	if ( params.plateWidth > 0 && params.plateLength > 0 ) {

		if ( grout > 0 ) parts.box( FORM_PAINT.grout, [ params.plateWidth + 0.1, grout, params.plateLength + 0.1 ], [ 0, 0, 0 ] );
		parts.box( FORM_PAINT.gang, [ params.plateWidth, params.plateThickness, params.plateLength ], [ 0, grout, 0 ] );

	}

	const meshes = parts.build();
	meshes.name = 'embed';
	for ( const mesh of meshes.children ) {

		mesh.name = 'embed';
		mesh.castShadow = mesh.receiveShadow = true;

	}

	useFastRaycast( meshes );
	drawnAfterGround( meshes );
	content.add( meshes );
	group.add( content );
	return group;

}
