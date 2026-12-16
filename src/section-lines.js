import './section-lines.css';
import { BoxGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3 } from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { registerKind } from './kinds.js';
import { localToEnu } from './geo.js';
import { passesHitFilters } from './walk.js';
import { setFromView, worldPerPixel as metresPerPixel } from './view-ray.js';
import { pitFrame, pitToEnu, planExcavation } from './excavation-design.js';
import { structureSize } from './manhole-design.js';
import { EXISTING } from './existing-design.js';
import { EXTRUDE } from './extrude-design.js';
import { extrudeLevelsOf } from './extrude-levels.js';
import { sectionTiers, solidShape } from './extrude-shape.js';
import { SECTION, lineOfSection, looksText, nextLetter, normalizeSection, saveSection, sectionName } from './site-section.js';
import { setUpSiteSectionCard } from './site-section-card.js';
import { barSources, dowelSources, embedSource } from './section-sources.js';
import { EMBED, onTop, plateGrouted } from './embed-design.js';

// Section lines anywhere on the site, as a drawing's A-A: the Section tool (with the markup tools)
// is two clicks, A and B, both snapping as a markup's points do (snap-view.js), then a click on the
// side it looks toward. A `section` item is placed: a chain line (long dash, short dash, as
// AutoCAD's section line) across the site, heavier at its ends, with an arrow at each end pointing
// the way it looks and its letter by each (A, then B, C ... the next free letter), so it reads A-A.
// It's a placed kind (kinds.js), so it's saved with the layout, moved, copied, deleted, undone and
// locked like any item, its two dots dragged (snapping) to move its ends, and the Show panel lists
// them as Sections. Its P panel has its letter, which way it looks and how deep the drawing goes;
// Open section (or a double-click on it) opens the drawing (site-section-card.js) of everything it
// cuts (site-section.js), which follows what it cuts as it changes.
//
// A section's config: { kind: 'section', name: 'Section A-A', east, north, up, heading, params } with
// params { points: [ [ e, n ], [ e, n ] ] (from its origin, as if it faced north), label, looks,
// below } (site-section.js normalizeSection; looks and below saved only when not 1 and 2).

const COLOUR = 0xff6b5a;
// On a locked drawing layer: this see-through (as markups.js's).
const GREYED = 0.6;
// Pixels, at any distance.
const LINE_PX = 2.5;
const END_PX = 6;
const ARM_PX = 34;
const HEAD_PX = 12;
const PICK_PX = 14;
const LABEL_RANGE = 3000;
const DRAWN_LAST = 20;
// Clicks closer than this (m) are one point.
const MIN_LENGTH = 0.5;

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M6 44h52" stroke="#8a8f86" stroke-width="2"/><path d="M12 44V30l10-4 10 6 10-2 10 4v10" fill="#6b5640" opacity=".8"/><path d="M8 20h10M22 20h2M28 20h10M42 20h2M48 20h8" stroke="#ff6b5a" stroke-width="3"/><path d="M10 20v-8M54 20v-8" stroke="#ff6b5a" stroke-width="3"/><path d="M5 13l5-6 5 6zM49 13l5-6 5 6z" fill="#ff6b5a"/><text x="18" y="14" font-family="sans-serif" font-size="10" font-weight="700" fill="#eef2f5">A</text><text x="38" y="14" font-family="sans-serif" font-size="10" font-weight="700" fill="#eef2f5">A</text></svg>';

const X_AXIS = new Vector3( 1, 0, 0 );
const _a = new Vector3();
const _b = new Vector3();
const _v = new Vector3();
const _ndc = new Vector2();

const round = ( v, places = 2 ) => Math.round( v * 10 ** places ) / 10 ** places;

// --- what's drawn ----------------------------------------------------------------------------------

// The line in its own content (x east... as a markup's: [ e, n ] -> ( e, 0, -n )), its long dashes
// and dots by length (a pattern every PATTERN of the line, so it reads as a chain line at any size),
// its ends heavier, and at each end an arm out the way it looks with an arrowhead, scaled to the
// screen each frame.
function buildSection( params ) {

	const group = new Group();
	group.name = 'section';
	const parts = { scaled: [], labels: [], picks: [] };
	group.userData.section = parts;
	const [ a, b ] = params.points.map( ( [ e, n ] ) => new Vector3( e, 0, - n ) );
	const length = a.distanceTo( b );
	if ( length < 1e-6 ) return group;
	const along = b.clone().sub( a ).normalize();
	// It looks to the left of A -> B (looks 1) or to its right: in content, left of along is
	// ( along.z, 0, -along.x ) turned... on plan (east, north) left of ( de, dn ) is ( -dn, de ).
	const [ de, dn ] = [ along.x, - along.z ];
	const normal = new Vector3( - dn * params.looks, 0, - de * params.looks );
	const thin = new LineMaterial( { color: COLOUR, linewidth: LINE_PX, transparent: true, depthTest: false, depthWrite: false } );
	const heavy = new LineMaterial( { color: COLOUR, linewidth: END_PX, transparent: true, depthTest: false, depthWrite: false } );
	const solid = new MeshBasicMaterial( { color: COLOUR, transparent: true, depthTest: false, depthWrite: false } );
	// Painted its drawing layer's colour, and greyed, by setUpSectionLines' paint.
	parts.materials = [ thin, heavy, solid ];
	const segments = ( list, material ) => {

		const geometry = new LineSegmentsGeometry().setPositions( list.flatMap( ( [ p, q ] ) => [ p.x, p.y, p.z, q.x, q.y, q.z ] ) );
		const object = new LineSegments2( geometry, material );
		object.renderOrder = DRAWN_LAST;
		object.raycast = () => {};
		group.add( object );

	};

	// The heavy ends (AutoCAD's cutting plane line): an eighth of it each, 1 to 4 m.
	const end = Math.min( length / 3, Math.max( 1, Math.min( 4, length / 8 ) ) );
	const at = t => a.clone().addScaledVector( along, t );
	segments( [ [ at( 0 ), at( end ) ], [ at( length - end ), at( length ) ] ], heavy );
	// Long dash, gap, dot, gap (ISO 128's chain line, 0.75 : 0.1 : 0.05 : 0.1) between them.
	const pattern = Math.min( 6, Math.max( 1, ( length - 2 * end ) / 8 ) );
	const chain = [];
	for ( let t = end + pattern * 0.1; t < length - end; t += pattern ) {

		chain.push( [ at( t ), at( Math.min( length - end, t + pattern * 0.75 ) ) ] );
		const dot = t + pattern * 0.85;
		if ( dot + pattern * 0.05 < length - end ) chain.push( [ at( dot ), at( dot + pattern * 0.05 ) ] );

	}

	if ( chain.length ) segments( chain, thin );

	// The arms and arrows at each end: a holder at the end turned so its x runs the way it looks.
	for ( const [ i, p ] of [ a, b ].entries() ) {

		const holder = new Group();
		holder.position.copy( p );
		holder.quaternion.setFromUnitVectors( X_AXIS, normal );
		const arm = new LineSegmentsGeometry().setPositions( [ 0, 0, 0, 1, 0, 0 ] );
		const line = new LineSegments2( arm, heavy );
		line.renderOrder = DRAWN_LAST;
		line.raycast = () => {};
		holder.add( line );
		const cone = new ConeGeometry( HEAD_PX / ARM_PX * 0.45, HEAD_PX / ARM_PX, 12 );
		cone.rotateZ( - Math.PI / 2 );
		cone.translate( 1 - HEAD_PX / ARM_PX / 2, 0, 0 );
		const head = new Mesh( cone, solid );
		head.renderOrder = DRAWN_LAST;
		head.raycast = () => {};
		holder.add( head );
		group.add( holder );
		parts.scaled.push( { object: holder, px: ARM_PX } );
		// The letter beyond the arrow's end, past the line's end.
		parts.labels.push( { holder, end: i, outward: i === 0 ? along.clone().negate() : along.clone() } );

	}

	// An invisible box along it to click, sized to the screen each frame.
	const pick = new Mesh( new BoxGeometry( 1, 1, 1 ), new MeshBasicMaterial( { visible: false } ) );
	pick.userData.sectionPick = true;
	group.add( pick );
	parts.picks.push( { mesh: pick, a: a.clone(), b: b.clone() } );
	return group;

}

// --- setting up ------------------------------------------------------------------------------------

// The editor's context (main.js), and earthworks (earthworks.js: its terrain and the designs of
// pits, trenches and manholes) to draw the sections from. layers (layers.js): a section on a drawing
// layer of your own is drawn in its colour, and greyed while it's locked.
export function setUpSectionLines( { camera, canvas, models, sidebar, getGround, onUpdate, toast, snaps = null, earthworks, layers = null } ) {

	const history = sidebar.history;
	const raycaster = new Raycaster();
	const drawn = new Map(); // entry -> { content, elements }
	const root = document.createElement( 'div' );
	root.className = 'section-labels';
	document.getElementById( 'app' ).after( root );
	const sections = () => models.entries.filter( entry => entry.kind === SECTION );
	const letters = ( except = null ) => sections().filter( e => e !== except ).map( e => e.params.label );

	registerKind( SECTION, {
		label: 'Section',
		layer: 'Sections',
		build: buildSection,
		normalize: normalizeSection,
		save: saveSection,
		buildOnly: true,
		solid: false,
		snap: 'median',
		snapRect: () => ( { width: 0.5, length: 0.5 } ),
		// A copy is the next section: its own letter.
		pasted: params => ( { ...params, label: nextLetter( letters() ) } ),
		fields: [
			{ key: 'label', label: 'letter', type: 'text', patch: ( value, params, entry ) => {

				const label = String( value ).trim().toUpperCase();
				if ( ! /^[A-Z]{1,3}$/.test( label ) ) return {};
				// Another section's letter: kept as it was, so no two read the same.
				if ( label !== params?.label && letters( entry ).includes( label ) ) {

					toast( `Section ${ label }-${ label } is already on the site: give it another letter.` );
					return {};

				}

				return { label };

			}, undoable: true },
			{ key: 'looks', label: 'looks', options: { 'left of A → B': 'left', 'right of A → B': 'right' }, get: p => p.looks === - 1 ? 'right' : 'left', patch: value => ( { looks: value === 'right' ? - 1 : 1 } ), undoable: true },
			{ key: 'below', label: 'depth below (m)', min: 0.5, max: 20, step: 0.5, undoable: true },
		],
		readouts: [
			{ label: 'line', get: entry => lineText( entry ) },
			{ label: 'cuts', get: entry => cutsText( entry ) },
		],
		actions: [ { label: 'Open section', run: entry => card.open( entry ) } ],
		resize: {
			shape: 'points',
			fixed: true,
			snaps: true,
			live: true,
			points: params => params.points.map( ( [ e, n ] ) => [ e, n ] ),
			withPoints: ( params, list ) => ( { ...params, points: list.map( ( [ e, n ] ) => [ round( e, 3 ), round( n, 3 ) ] ) } ),
			label: params => `${ Math.hypot( params.points[ 1 ][ 0 ] - params.points[ 0 ][ 0 ], params.points[ 1 ][ 1 ] - params.points[ 0 ][ 1 ] ).toFixed( 2 ) } m`,
		},
	} );

	// Its name follows its letter.
	models.addEventListener( 'change', ( { entry } ) => {

		if ( entry.kind !== SECTION ) return;
		const name = sectionName( entry.params );
		if ( entry.state.name !== name ) entry.state.name = entry.pivot.name = name;

	} );

	const lineOf = entry => lineOfSection( { ...entry.state, params: entry.params } );

	function lineText( entry ) {

		const line = lineOf( entry );
		const p = q => `(${ q[ 0 ].toFixed( 1 ) }, ${ q[ 1 ].toFixed( 1 ) })`;
		return `${ line.length.toFixed( 2 ) } m, ${ p( line.a ) } to ${ p( line.b ) }, looking ${ looksText( line ) }`;

	}

	function cutsText( entry ) {

		const parts = card.partsOf( entry );
		return parts.length ? [ ...new Set( parts.map( p => p.name ) ) ].join( ', ' ) : 'nothing but the ground';

	}

	// --- what a section cuts, as site-section.js takes it --------------------------------------------

	const { terrain, designs, concrete, existing, embeds, extrude, datum } = earthworks ?? {};
	// A pour's or existing structure's outline rings on the site.
	const ringsOnSite = ( entry, rings ) => {

		const frame = pitFrame( entry.state );
		return rings.map( ring => ring.map( ( [ u, v ] ) => {

			const { east, north } = pitToEnu( frame, u, v );
			return [ east, north ];

		} ) );

	};
	const shown = entry => ! entry.placing && ! entry.driving && ! models.isHidden?.( entry );
	// Anchor rods with grout under their base plate set in it: theirs is the grout there.
	const plated = entry => !! entry.id && models.entries.some( e => e.kind === EMBED && ! e.placing && e.params?.on === entry.id && plateGrouted( e.params ) );
	function sources() {

		const before = ( e, n ) => {

			const y = terrain?.groundAt( - e, n ) ?? models.originalHeight?.( - e, n );
			return Number.isFinite( y ) ? y : null;

		};
		const after = ( e, n ) => {

			const y = terrain?.heightAt( - e, n );
			return Number.isFinite( y ) ? y : before( e, n );

		};
		const out = { groundBefore: before, groundAfter: after, pits: [], trenches: [], manholes: [], items: [], piles: [], concrete: [], dowels: [], bars: [], embeds: [], datum: datum?.el ?? null };
		for ( const entry of models.entries ) {

			if ( ! shown( entry ) ) continue;
			const { state } = entry;
			const design = designs?.get( entry );
			if ( entry.kind === 'excavation' ) out.pits.push( { name: state.name, design: planExcavation( entry.params ), frame: pitFrame( state ), rim: design?.rim ?? state.up ?? 0 } );
			else if ( entry.kind === 'trench' && design?.geom ) out.trenches.push( { name: state.name, geom: design.geom, params: entry.params, frame: pitFrame( state ) } );
			else if ( entry.kind === 'manhole' && design?.levels ) {

				const size = structureSize( entry.params );
				out.manholes.push( { name: entry.params.label || state.name, centre: [ state.east, state.north ], heading: state.heading, round: size.round, outside: size.outside, wall: size.wall, base: size.base, rim: design.levels.rim, invert: design.levels.invert, bottom: design.levels.bottom } );

			} else if ( concrete?.isPour( entry ) ) {

				const design = concrete.designOf( entry );
				const { shape, levels } = design;
				const name = entry.params.label || state.name;
				out.concrete.push( { name, rings: ringsOnSite( entry, shape.outline ), bottom: levels.bottom, top: levels.top, status: entry.params.status, ...design.grout?.thickness > 0 ? { grout: design.grout.thickness } : {} } );
				// Its bars, and its dowels, drilled and epoxied or cast in.
				out.dowels.push( ...dowelSources( state, name, design ) );
				out.bars.push( ...barSources( state, name, design ) );

			} else if ( ( entry.kind === EXISTING && existing ) || entry.kind === EXTRUDE ) {

				// Existing structures and extruded pours: tier by tier with their chamfers, a cut (existing
				// below, demo above), VERIFY ON SITE, condition and what they adjoin.
				const levels = entry.kind === EXTRUDE ? extrudeLevelsOf( entry ) : existing.levelsOf( entry );
				const p = entry.params;
				const tiers = sectionTiers( solidShape( p ), levels.bottom ).map( t => ( { rings: ringsOnSite( entry, [ t.points ] ), bottom: t.bottom, top: t.top, chamfer: t.chamfer } ) );
				const adjacent = ( p.adjacent ?? [] ).map( id => models.entries.find( other => other.id === id ) ).filter( Boolean ).map( other => other.params?.label || other.state.name );
				out.concrete.push( { name: p.label || state.name, tiers, bottom: levels.bottom, top: levels.top, status: p.status, cut: levels.cut ?? null, verify: p.verify === true, condition: p.condition || '', adjacent, ...entry.kind === EXTRUDE && p.status === 'new' && p.grout > 0 && ! plated( entry ) ? { grout: p.grout } : {} } );
				// A new extruded pour's bars, and its dowels (its dowels list), drilled and epoxied or cast in.
				const rebar = entry.kind === EXTRUDE ? extrude?.rebarOf?.( entry ) : null;
				if ( rebar?.dowels?.length ) out.dowels.push( ...dowelSources( state, p.label || state.name, { levels, rebar } ) );
				if ( rebar ) out.bars.push( ...barSources( state, p.label || state.name, { levels, rebar } ) );

			} else if ( entry.kind === EMBED && embeds && onTop( entry.params ) ) {

				// Anchor rods, their plate and grout, out of the top of what they're set in.
				const into = entry.params.on ? models.entries.find( other => other.id === entry.params.on ) : null;
				const work = into && ( into.kind === EXISTING || into.params?.status === 'existing' );
				out.embeds.push( embedSource( { ...state, params: entry.params }, embeds.topOf( entry ), !! work ) );

			} else if ( entry.kind === 'stockpile' ) out.piles.push( { name: state.name, heightAt: ( e, n ) => terrain?.pileAt( - e, n ) === entry ? ( after( e, n ) ?? 0 ) - ( before( e, n ) ?? 0 ) : 0 } );
			else if ( ! entry.kind && entry.footprint && ! entry.footprint.isEmpty() ) out.items.push( itemOf( entry ) );

		}

		return out;

	}

	// An item's box turned with it: its corners on plan, the level of its base and its height.
	function itemOf( entry ) {

		const box = entry.footprint;
		entry.pivot.updateWorldMatrix( true, false );
		const world = ( x, y, z ) => localToEnu( entry.pivot.localToWorld( _v.set( x, y, z ) ) );
		const corners = [ [ box.min.x, box.min.z ], [ box.max.x, box.min.z ], [ box.max.x, box.max.z ], [ box.min.x, box.max.z ] ].map( ( [ x, z ] ) => {

			const p = world( x, box.min.y, z );
			return [ p.east, p.north ];

		} );
		const base = world( box.min.x, box.min.y, box.min.z ).up;
		const top = world( box.min.x, box.max.y, box.min.z ).up;
		return { name: entry.state.name, corners, base, height: top - base };

	}

	const card = setUpSiteSectionCard( { models, getSources: sources, lineOf, onUpdate, toast, terrain, datum } );

	// --- drawing one: A, B, then the side it looks toward --------------------------------------------

	let draft = null; // { points: [ site points ], entry, pending, cursor, cancelled }
	let finishing = false;

	const tool = sidebar.addTool( {
		name: 'Section',
		hint: 'Cut a section anywhere (A-A)',
		title: 'Click A, then B, across whatever you want to see in section (pits, trenches, pipes, manholes, items); then click the side it looks toward. Points snap to corners and middles (F3). Open section in its P panel (or double-click it) for the drawing, to scale. Esc cancels',
		icon: ICON,
		mode: 'custom',
		snaps: true,
		onStart: () => start(),
		onPress: e => press( e ),
		onMove: e => move( e ),
		onCancel: () => cancel(),
		legend: ( { click, mouse } ) => legend( click, mouse ),
	} );

	function legend( click, mouse ) {

		const step = draft?.points.length ?? 0;
		const tap = [ `~${ click }` ];
		const rows = step === 0 ? [ [ tap, 'A: where the section starts' ] ] : step === 1 ? [ [ tap, 'B: where it ends' ] ] : [ [ tap, 'The side it looks toward' ] ];
		return { title: 'New section', rows: [
			...rows,
			[ [ 'Esc' ], 'Cancel' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			[ [ 'W', 'A', 'S', 'D' ], 'Move' ],
		], note: 'Points snap to corners and middles (F3).' };

	}

	function start() {

		draft = { points: [], entry: null, pending: null, cursor: null };
		document.body.classList.add( 'section-drawing' );

	}

	function cancel() {

		snaps?.clear();
		document.body.classList.remove( 'section-drawing' );
		const was = draft;
		draft = null;
		if ( finishing || ! was ) return;
		was.cancelled = true;
		if ( was.entry ) models.remove( was.entry );

	}

	// What's under the pointer, snapped: { east, north, up }.
	function pick( e ) {

		const from = draft?.points.length === 1 ? draft.points[ 0 ] : null;
		const snapped = snaps?.snap( e, { from } );
		if ( snapped ) return { east: snapped.east, north: snapped.north, up: snapped.up ?? 0 };
		const point = snaps?.pointAt( e.clientX, e.clientY ) ?? groundPoint( e );
		return point ? { east: point.east, north: point.north, up: point.up ?? 0 } : null;

	}

	function groundPoint( e ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( e.clientX - rect.left ) / rect.width * 2 - 1, - ( e.clientY - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( getGround(), true ).find( h => h.object.isMesh && passesHitFilters( h ) );
		return hit ? localToEnu( hit.point ) : null;

	}

	// Put the section's points at these places on the site: its origin at their middle, facing north.
	function placeAt( entry, points, params = {} ) {

		const east = round( ( points[ 0 ].east + points[ 1 ].east ) / 2 );
		const north = round( ( points[ 0 ].north + points[ 1 ].north ) / 2 );
		Object.assign( entry.state, { east, north, heading: 0 } );
		models.setParams( entry, { ...params, points: points.map( p => [ round( p.east - east, 3 ), round( p.north - north, 3 ) ] ) } );

	}

	// The side of A -> B a point is on: 1 to the left, -1 to the right.
	function sideOf( [ a, b ], p ) {

		const cross = ( b.east - a.east ) * ( p.north - a.north ) - ( b.north - a.north ) * ( p.east - a.east );
		return cross < 0 ? - 1 : 1;

	}

	async function begin( d, point ) {

		d.points.push( point );
		const label = nextLetter( letters() );
		const params = { points: [ [ 0, 0 ], [ 0.01, 0 ] ], label };
		d.pending = models.load( { kind: SECTION, name: sectionName( { label } ), params, east: point.east, north: point.north, up: null, heading: 0, placing: true } );
		const entry = await d.pending;
		if ( d.cancelled ) {

			models.remove( entry );
			return null;

		}

		d.entry = entry;
		follow( d );
		return entry;

	}

	function follow( d ) {

		if ( ! d.entry ) return;
		const cursor = d.cursor ?? d.points[ 0 ];
		const points = d.points.length >= 2 ? d.points.slice( 0, 2 ) : [ d.points[ 0 ], cursor ];
		if ( Math.hypot( points[ 1 ].east - points[ 0 ].east, points[ 1 ].north - points[ 0 ].north ) < 0.01 ) return;
		const looks = d.points.length >= 2 && d.cursor ? sideOf( points, d.cursor ) : 1;
		placeAt( d.entry, points, { looks } );

	}

	function move( e ) {

		const d = draft;
		if ( ! d ) return;
		const point = pick( e );
		if ( ! point ) return;
		d.cursor = point;
		follow( d );

	}

	async function press( e ) {

		e.preventDefault();
		const d = draft;
		if ( ! d || d.pending && ! d.entry ) return;
		const point = pick( e );
		if ( ! point ) return;
		if ( d.points.length === 0 ) {

			await begin( d, point );
			return;

		}

		if ( d.points.length === 1 ) {

			const a = d.points[ 0 ];
			if ( Math.hypot( point.east - a.east, point.north - a.north ) < MIN_LENGTH ) {

				toast( 'Click B away from A' );
				return;

			}

			d.points.push( point );
			d.cursor = point;
			follow( d );
			return;

		}

		d.cursor = point;
		follow( d );
		done( d );

	}

	function done( d ) {

		finishing = true;
		sidebar.cancelDrawing();
		finishing = false;
		const entry = d.entry;
		if ( ! entry || ! models.entries.includes( entry ) ) return null;
		entry.placing = false;
		recordAdded( entry );
		sidebar.select( entry );
		return entry;

	}

	// A section drawn: undone, it's taken away; redone, loaded again as it was.
	function recordAdded( entry ) {

		let current = entry;
		let config = null;
		history.push( {
			label: `add ${ entry.state.name.toLowerCase() }`,
			undo() {

				const now = history.resolve( current );
				if ( ! now ) return;
				config = models.toConfig( now );
				current = now;
				if ( sidebar.getSelection().includes( now ) ) sidebar.deselect();
				models.remove( now );

			},
			async redo() {

				if ( ! config ) return;
				const epoch = history.epoch;
				const loaded = await models.load( config );
				if ( history.epoch !== epoch ) {

					models.remove( loaded );
					return;

				}

				history.replace( current, loaded );
				current = loaded;
				sidebar.select( loaded );

			},
		} );

	}

	// --- its letters over the scene, and its click target -----------------------------------------------

	function track( entry ) {

		const content = entry.pivot.children[ 0 ];
		const parts = content?.userData.section;
		if ( ! parts ) return;
		const old = drawn.get( entry );
		if ( old?.content === content ) return;
		for ( const element of old?.elements ?? [] ) element.remove();
		for ( const { mesh } of parts.picks ) {

			const raycast = mesh.raycast;
			mesh.raycast = function ( ray, intersects ) {

				if ( models.buildMode ) raycast.call( this, ray, intersects );

			};

		}

		const elements = parts.labels.map( () => {

			const element = document.createElement( 'div' );
			element.className = 'section-letter';
			element.textContent = entry.params.label;
			root.append( element );
			return element;

		} );
		drawn.set( entry, { content, elements } );
		paint( entry );

	}

	// Its line and letters in its layer's colour (its own red on no layer), greyed while locked.
	function paint( entry ) {

		const shown = drawn.get( entry );
		const parts = shown?.content.userData.section;
		if ( ! parts ) return;
		const layer = layers?.drawingLayerOf( entry );
		const colour = layer ? layer.colour : `#${ COLOUR.toString( 16 ).padStart( 6, '0' ) }`;
		const greyed = !! layers?.isGreyed( entry );
		for ( const material of parts.materials ?? [] ) {

			material.color.set( colour );
			material.opacity = greyed ? GREYED : 1;

		}

		for ( const element of shown.elements ) {

			element.style.borderColor = layer ? colour : '';
			element.classList.toggle( 'greyed', greyed );

		}

	}

	layers?.onDrawingChange( entries => entries.filter( entry => entry.kind === SECTION ).forEach( paint ) );

	for ( const type of [ 'add', 'change' ] ) models.addEventListener( type, ( { entry } ) => {

		if ( entry.kind === SECTION ) track( entry );

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		const old = drawn.get( entry );
		if ( old ) {

			for ( const element of old.elements ) element.remove();
			drawn.delete( entry );

		}

		if ( card.isOpen( entry ) ) card.close();

	} );

	const worldPerPixel = point => metresPerPixel( camera, point, canvas.clientHeight );

	function place() {

		const rect = canvas.getBoundingClientRect();
		for ( const [ entry, { content, elements } ] of drawn ) {

			const parts = content.userData.section;
			const visible = isVisible( entry.pivot ) && ! entry.pivot.userData.hidden;
			content.updateWorldMatrix( true, false );
			for ( const { object, px } of parts.scaled ) {

				object.getWorldPosition( _v );
				object.scale.setScalar( px * worldPerPixel( _v ) );

			}

			parts.labels.forEach( ( { holder, outward }, i ) => {

				const element = elements[ i ];
				// Beyond the arm's end, a little out past the line's end.
				holder.updateWorldMatrix( true, false );
				holder.localToWorld( _a.set( 1.35, 0, 0 ) );
				_a.addScaledVector( _b.copy( outward ).transformDirection( content.matrixWorld ), 10 * worldPerPixel( _a ) );
				_v.copy( _a ).project( camera );
				const inView = visible && _v.z < 1 && Math.abs( _v.x ) < 1.2 && Math.abs( _v.y ) < 1.2 && camera.position.distanceTo( _a ) < LABEL_RANGE;
				if ( element.hidden !== ! inView ) element.hidden = ! inView;
				if ( ! inView ) return;
				const x = rect.left + ( _v.x + 1 ) / 2 * rect.width;
				const y = rect.top + ( 1 - _v.y ) / 2 * rect.height;
				element.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px ) translate( -50%, -50% )`;

			} );

			for ( const { mesh, a, b } of parts.picks ) {

				content.localToWorld( _a.copy( a ) );
				content.localToWorld( _b.copy( b ) );
				const length = _a.distanceTo( _b );
				_v.addVectors( _a, _b ).multiplyScalar( 0.5 );
				const across = PICK_PX * worldPerPixel( _v );
				mesh.position.copy( a ).add( b ).multiplyScalar( 0.5 );
				_b.copy( b ).sub( a );
				if ( _b.lengthSq() > 1e-10 ) mesh.quaternion.setFromUnitVectors( X_AXIS, _b.normalize() );
				mesh.scale.set( Math.max( length, across ), across, across );

			}

		}

	}

	onUpdate( () => place() );

	// A double-click on a section opens it.
	canvas.addEventListener( 'dblclick', e => {

		if ( ! models.buildMode || sidebar.getTool() ) return;
		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( e.clientX - rect.left ) / rect.width * 2 - 1, - ( e.clientY - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( models.group.children, true ).find( h => h.object.userData.sectionPick );
		const entry = hit && models.entryFor( hit.object );
		if ( entry?.kind === SECTION ) card.open( entry );

	} );

	const api = { tool, card, sources, open: entry => card.open( entry ), close: () => card.close(), lineOf };
	if ( window.twin ) window.twin.sections = api;
	return api;

}

function isVisible( object ) {

	for ( let o = object; o; o = o.parent ) if ( ! o.visible ) return false;
	return true;

}
