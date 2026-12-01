import {
	BoxGeometry,
	BufferGeometry,
	CircleGeometry,
	CylinderGeometry,
	Float32BufferAttribute,
	Group,
	LineBasicMaterial,
	LineLoop,
	Matrix4,
	MeshStandardMaterial,
	Vector3,
} from 'three';
import { registerKind } from './kinds.js';
import { Parts, SHEET } from './shoring-models.js';
import { MANHOLE_NAMES, buildTrenchShoring } from './shoring-runs.js';
import { SHEETINGS } from './shoring-sizes.js';
import { CORNER_REACH } from './shoring-ground.js';
import { junctionFace, manholeShoring, trenchConnection } from './manhole-shoring.js';
import { template } from './trenches.js';
import { SLOPE_FROM, SOIL_OPTIONS, outlines, pitFrame, pitToEnu, ratio, slopeOf } from './excavation-design.js';
import { BEDDING, SWELL, leavesAt, pathOf, pathPlacement, pipeOf } from './trench-design.js';
import {
	PIT_METHODS,
	RAIL_POSTS,
	RIM_BY,
	TYPES,
	TYPE_OPTIONS,
	connectionInvert,
	defaultsFor,
	isShoredPit,
	manholeFlags,
	manholeLevels,
	manholePit,
	manholeVolumes,
	newManholeParams,
	nextLabel,
	normaliseManhole,
	saveManhole,
	snapEnd,
	structureReach,
	structureSize,
} from './manhole-design.js';
import { profileRun } from './trench-profile.js';

// Manholes, catch basins, utility vaults and handholes (the Manhole tool), each set in its own pit,
// and the trenches joined to them. The design is manhole-design.js's; this is the kind (saved and
// moved like any placed thing, turned but not resized), the tool, the structure drawn from the
// library's precast models, its pit (an excavation's, dug through earthworks.js's pitDesign), its
// label and P panel, and the links: a trench end dropped near a structure snaps to its middle and is
// linked to it by its id (models.idOf), takes its invert from it, and moves with it.
// docs/earthworks.md explains it for users.

export const MANHOLE = 'manhole';

// Labels stand this far above the rim.
const LABEL_HEIGHT = 1.2;
// A trench end within this of a manhole's middle is on it (m).
const ON = 0.01;
const PLANNING_AID = 'A planning aid, not a design or a compliance check: the rim and inverts are shown and checked, not designed; the pit\'s slopes for soil B and C are OSHA\'s, for comparison; have a qualified person check the ground for stable faces (WorkSafeBC 20.81(1)(b)).';
const SHORING_AID = 'The pit\'s shoring is laid out from typical sizes and tables; real shoring is used to its maker\'s tabulated data, or a professional engineer\'s design for sheet piles (WorkSafeBC 20.81(1)(f), 20.78).';
// How far behind the pit's cut line the ground's wall goes up behind each system (shoring-ground.js):
// a box's panels and a brace's sheeting on the line, slide rail panels just in front of it, sheet
// piles centred on it, the ground up to their outer flanges, as shoring.js has a pit's.
const GROUND_BACK = { box: 0, 'slide-rail': - 0.02, 'sheet-piles': SHEET.depth / 2 + 0.02, hydraulic: 0 };

const MANHOLE_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M4 20h12l4 36h24l4-36h12v40H4z" fill="#5b4a3a"/><path d="M16 20l4 36h24l4-36" fill="#6d5a47" stroke="#d9822b" stroke-width="2"/><rect x="23" y="18" width="18" height="36" fill="#a9a49a" stroke="#4a4844"/><rect x="26" y="22" width="12" height="28" fill="#3a3835"/><ellipse cx="32" cy="17" rx="10" ry="3" fill="#2d2e2f" stroke="#8a8f86"/><path d="M4 20h12M48 20h12" stroke="#8a8f86" stroke-width="3"/><path d="M41 46h19" stroke="#3f7f4f" stroke-width="5"/></svg>';

const shared = material => Object.assign( material, { userData: { shared: true } } );
const CONCRETE = shared( new MeshStandardMaterial( { color: 0xa9a49a, roughness: 0.92 } ) );
const LID = shared( new MeshStandardMaterial( { color: 0x8f8b83, roughness: 0.85 } ) );
const IRON = shared( new MeshStandardMaterial( { color: 0x2d2e2f, roughness: 0.7, metalness: 0.4 } ) );
const pitLine = shared( new LineBasicMaterial( { color: 0xd9822b } ) );

export function setUpManholes( { models, sidebar, panel, designs, dig, cutOf, pitDesign, refresh, register, trenches, toast, shoreGround = null } ) {

	const designOf = entry => designs.get( entry ) ?? null;
	const manholes = () => models.entries.filter( e => e.kind === MANHOLE && ! e.placing );
	const trenchList = () => models.entries.filter( e => e.kind === 'trench' && ! e.placing );
	const byId = id => id ? manholes().find( e => e.id === id ) ?? null : null;
	const levelsOf = entry => designOf( entry )?.levels ?? null;
	const labelOf = entry => entry.params.label || TYPES[ entry.params.type ].prefix;

	registerKind( MANHOLE, {
		label: 'Manhole',
		layer: 'Manholes & basins',
		build: buildStructure,
		normalize: normaliseManhole,
		save: saveManhole,
		// The rim follows the ground at the structure, as a pit's does.
		snap: 'median-original',
		solid: false,
		// The structure is a real thing on site, shown outside build mode too; the outline of its pit's
		// floor isn't.
		buildOnly: true,
		shownOutsideBuild: () => true,
		fields: MANHOLE_FIELDS(),
		actionsFirst: true,
		actionsSection: 'Dig',
		readoutsSection: 'Levels & quantities',
		actions: [
			{ label: 'Dig', run: entry => dig( entry ) },
			{ label: 'Profile', run: entry => openProfile( entry ) },
		],
		readouts: [
			{ label: 'rim', get: entry => levelText( entry, 'rim' ) },
			{ label: 'invert', get: entry => levelText( entry, 'invert' ) },
			{ label: 'bottom of the base', get: entry => levelText( entry, 'bottom' ) },
			{ label: 'structure', get: entry => structureText( entry.params ) },
			{ label: 'its pit', get: entry => pitText( entry ) },
			{ label: 'shoring', note: true, get: entry => shoringText( entry ) },
			{ label: 'cut (bank)', get: entry => `${ cutOf( entry ).toFixed( 1 ) } m³` },
			{ label: `loose (×${ SWELL })`, get: entry => `${ ( cutOf( entry ) * SWELL ).toFixed( 1 ) } m³` },
			{ label: 'structure in the ground', get: entry => volumeText( entry, 'structure' ) },
			{ label: 'bedding', get: entry => volumeText( entry, 'bedding' ) },
			{ label: 'backfill', get: entry => volumeText( entry, 'backfill' ) },
			{ label: 'surplus to haul', get: entry => volumeText( entry, 'surplus', ' loose' ) },
			{ label: 'pipes in', note: true, get: entry => connectionsText( entry ) },
			{ label: 'checks', note: true, section: 'Notes', get: entry => flagsText( entry ) },
			{ label: 'overlap', note: true, section: 'Notes', get: entry => connectionsOf( entry ).length ? `Where a trench meets ${ labelOf( entry ) }'s pit, the cut is counted once, with whichever was placed first, and so is the backfill it leaves: placed first, the trench's backfill takes in the ground round the structure inside its width, and this one's has that much less. Add the two for the whole.${ isShoredPit( entry.params ) ? ' The shoring of each is counted with its own: where the trench\'s shoring butts up to the pit\'s, neither counts the other\'s panels.' : '' }` : '' },
			{ label: 'planning aid', note: true, section: 'Notes', get: entry => isShoredPit( entry.params ) ? `${ PLANNING_AID } ${ SHORING_AID }` : PLANNING_AID },
		],
		resize: null,
	} );

	// The P panel: the structure, its levels and its pit's sides.
	function MANHOLE_FIELDS() {

		const isLevel = params => params.rimBy === 'level';
		return [
			// Another type takes its own depth and sump, unless they were changed by hand, and its own
			// prefix if the label was numbered for the old one.
			{ key: 'type', label: 'type', options: TYPE_OPTIONS, section: 'Structure', patch: ( value, params ) => {

				const [ was, now ] = [ defaultsFor( params.type ), defaultsFor( value ) ];
				const patch = { type: value };
				if ( params.depth === was.depth ) patch.depth = now.depth;
				if ( params.sump === was.sump ) patch.sump = now.sump;
				if ( new RegExp( `^${ TYPES[ params.type ].prefix }\\d+$` ).test( params.label ) ) patch.label = nextLabel( value, manholes().map( e => e.params.label ) );
				return patch;

			} },
			{ key: 'label', label: 'label', type: 'text', section: 'Structure' },
			{ key: 'depth', label: 'depth, rim to invert (m)', min: 0.3, max: 12, step: 0.05, section: 'Structure' },
			{ key: 'sump', label: 'sump below the invert (m)', min: 0, max: 2, step: 0.05, section: 'Structure' },
			{ key: 'rimBy', label: 'rim at', options: RIM_BY, section: 'Structure' },
			// Until one is typed in, the ground's.
			{ key: 'rimLevel', label: 'rim level (m)', step: 0.01, when: isLevel, section: 'Structure', get: ( params, entry ) => params.rimLevel ?? round( levelsOf( entry )?.rim ?? 0, 3 ) },
			{ key: 'clearance', label: 'room round it in its pit (m)', min: 0, max: 3, step: 0.05, section: 'Pit' },
			{ key: 'method', label: 'sides', options: PIT_METHODS, section: 'Pit' },
			{ key: 'railPosts', label: 'slide rail posts', options: RAIL_POSTS, when: params => params.method === 'slide-rail', section: 'Pit' },
			{ key: 'sheeting', label: 'sheeting behind the walers', options: SHEETINGS, when: params => params.method === 'hydraulic', section: 'Pit' },
			{ key: 'soil', label: 'soil (WorkSafeBC)', options: SOIL_OPTIONS, section: 'Pit' },
			{ key: 'slopeBy', label: params => `slope (${ ratio( slopeOf( params ) ) })`, options: SLOPE_FROM, when: params => params.method === 'slope', section: 'Pit' },
			{ key: 'slope', label: 'slope (h : v)', min: 0, max: 4, step: 0.05, when: params => params.method === 'slope' && params.slopeBy === 'custom', section: 'Pit' },
			{ key: 'benchHeight', label: 'bench height (m, 0 = auto)', min: 0, step: 0.1, when: params => params.method === 'bench', section: 'Pit' },
			{ key: 'benchWidth', label: 'bench width (m, 0 = auto)', min: 0, step: 0.1, when: params => params.method === 'bench', section: 'Pit' },
		];

	}

	function levelText( entry, which ) {

		const levels = levelsOf( entry );
		if ( ! levels ) return '';
		const how = which === 'rim' ? ( entry.params.rimBy === 'level' && entry.params.rimLevel !== null ? ' (fixed)' : ' (the ground)' ) : '';
		return `${ levels[ which ].toFixed( 2 ) } m${ how }`;

	}

	function pitText( entry ) {

		const design = designOf( entry );
		if ( ! design?.final ) return '';
		const { floorSize } = outlines( design.final );
		const size = `${ floorSize ? `${ floorSize.width.toFixed( 2 ) } × ${ floorSize.length.toFixed( 2 ) } m` : 'none' }, ${ design.final.depth.toFixed( 2 ) } m deep`;
		const plan = shoringOf( entry );
		if ( ! plan?.system ) return `floor ${ size }`;
		const what = plan.system === 'box' ? `manhole box ${ plan.quantities.size } inside` : plan.system === 'slide-rail' ? `slide rail on ${ plan.railPosts } posts` : plan.label;
		return `${ size }, shored: ${ what }${ plan.system === 'box' || plan.system === 'slide-rail' ? `, ${ plan.stack.join( ' + ' ) } ft` : '' }`;

	}

	// The pit's shoring: what it's made of, from its plan.
	function shoringText( entry ) {

		const plan = shoringOf( entry );
		if ( ! plan?.system ) return '';
		return `${ plan.label.replace( /^./, c => c.toUpperCase() ) }: ${ plan.summary }.`;

	}

	// The trenches joined to it as its shoring plan takes them (manhole-shoring.js trenchConnection):
	// the way each leaves its middle, its width, pipe and levels at that end.
	function shoringConnections( entry ) {

		const out = [];
		for ( const c of connectionsOf( entry ) ) {

			const geom = trenches.designOf( c.entry )?.geom;
			if ( ! geom ) continue;
			const { legs } = geom.path;
			const dir = c.end === 'start' ? legs[ 0 ].dir : legs[ legs.length - 1 ].dir.map( d => - d );
			const frame = pitFrame( c.entry.state );
			const siteDir = [ dir[ 0 ] * frame.cos + dir[ 1 ] * frame.sin, - dir[ 0 ] * frame.sin + dir[ 1 ] * frame.cos ];
			out.push( trenchConnection( { name: c.entry.state.name, params: c.entry.params, geom, end: c.end, siteDir, heading: entry.state.heading } ) );

		}

		return out;

	}

	// The pit's shoring plan (manhole-shoring.js), or null while its levels aren't known: from its
	// levels, the highest ground at the pit's corners and the trenches joined to it, worked out again
	// only when one of them changes.
	const plans = new WeakMap();
	function shoringOf( entry ) {

		const levels = levelsOf( entry );
		if ( ! levels ) return null;
		if ( ! isShoredPit( entry.params ) ) return manholeShoring( entry.params, { levels } );
		const pit = manholePit( entry.params, levels.ground );
		const frame = pitFrame( entry.state );
		const corners = [ [ 1, 1 ], [ 1, - 1 ], [ - 1, - 1 ], [ - 1, 1 ] ].map( ( [ su, sv ] ) => {

			const { east, north } = pitToEnu( frame, su * pit.width / 2, sv * pit.length / 2 );
			return models.originalHeight?.( - east, north ) ?? levels.ground;

		} );
		const groundHigh = Math.max( levels.ground, ...corners.filter( Number.isFinite ) );
		const connections = shoringConnections( entry );
		const key = JSON.stringify( [ saveManhole( entry.params ), entry.state.heading, round( levels.rim, 2 ), round( levels.ground, 2 ), round( groundHigh, 2 ), connections.map( c => [ c.name, c.dir.map( d => round( d, 3 ) ), round( c.width, 3 ), c.method, round( c.od, 3 ), round( c.height, 3 ), round( c.invert, 2 ), round( c.floor, 2 ) ] ) ] );
		const cached = plans.get( entry );
		if ( cached?.key === key ) return cached.plan;
		const plan = manholeShoring( entry.params, { levels, groundHigh, connections } );
		plans.set( entry, { key, plan } );
		return plan;

	}

	// What its pit holds, from the terrain's cut: { structure, bedding, backfill, surplus } (m³), or
	// null while its levels aren't known.
	function volumesOf( entry ) {

		const levels = levelsOf( entry );
		return levels ? manholeVolumes( entry.params, levels, cutOf( entry ) ) : null;

	}

	function volumeText( entry, which, loose = '' ) {

		const volumes = volumesOf( entry );
		return volumes ? `${ volumes[ which ].toFixed( 1 ) } m³${ loose }` : '';

	}

	// The trenches joined to it: [ { entry, end, invert, crown, drop, out } ], out true where the pipe
	// leaves it (as its grade runs, trench-design.js leavesAt).
	function connectionsOf( entry ) {

		if ( ! entry.id ) return [];
		const out = [];
		for ( const trench of trenchList() ) {

			for ( const end of [ 'start', 'end' ] ) {

				if ( trench.params[ `${ end }Manhole` ] !== entry.id ) continue;
				const levels = trenches.designOf( trench )?.geom?.levels;
				out.push( { entry: trench, end, invert: levels ? levels[ `invert${ end === 'start' ? 'Start' : 'End' }` ] : null, crown: levels ? levels[ `invert${ end === 'start' ? 'Start' : 'End' }` ] + ( pipeOf( trench.params ).od ?? trench.params.ductHeight ) : null, drop: trench.params[ `${ end }Drop` ], out: leavesAt( end, levels?.grade ?? 0 ) } );

			}

		}

		return out;

	}

	// "Trench (8 in PVC) at 9.60", "…, drop 0.30".
	function connectionsText( entry ) {

		const list = connectionsOf( entry );
		if ( ! list.length ) return 'None yet: drop a trench\'s end on it to join them.';
		return list.map( c => `${ c.entry.state.name } (${ pipeOf( c.entry.params ).label }) ${ c.out ? 'out' : 'in' } at ${ c.invert === null ? '…' : c.invert.toFixed( 2 ) }${ c.drop > 0 ? `, drop ${ c.drop.toFixed( 2 ) }` : '' }` ).join( '. ' ) + '.';

	}

	function flagsText( entry ) {

		const levels = levelsOf( entry );
		const design = designOf( entry );
		if ( ! levels || ! design?.final ) return '';
		const connections = connectionsOf( entry ).filter( c => c.invert !== null ).map( c => ( { name: c.entry.state.name, invert: c.invert, crown: c.crown, out: c.out } ) );
		const vertical = entry.params.method === 'slope' && slopeOf( entry.params ) === 0;
		return [ ...manholeFlags( entry.params, levels, connections, { pitDepth: design.final.depth, vertical } ), ...shoringOf( entry )?.flags ?? [] ].map( flag => `${ flag.text } (${ flag.source })` ).join( ' ' );

	}

	// --- the design in the terrain -------------------------------------------------------------

	// A manhole's pit is a pit (earthworks.js pitDesign) fed the excavation params manholePit makes,
	// dug from the ground under it. With a fixed rim the structure's levels come from that rim, and
	// its pit is still dug from the ground: refreshed again if the ground it found moved it.
	register( MANHOLE, ( entry, ctx ) => {

		let ground = entry.state.up;
		const design = pitDesign( entry, { ...ctx, paramsOf: e => manholePit( e.params, ground ) } );
		const refreshPit = design.refresh;
		design.refresh = () => {

			refreshPit();
			if ( Math.abs( design.rim - ground ) > 1e-4 ) {

				ground = design.rim;
				refreshPit();

			}

			design.levels = manholeLevels( entry.params, design.rim );

		};
		design.onZones = () => {

			const before = design.rim;
			design.refresh();
			return design.rim !== before;

		};
		// The structure with its rim at the rim, and its pit's shoring.
		design.place = content => {

			content.position.y = design.levels.rim - entry.state.up;
			fitShoring( entry, content );

		};
		design.label = () => {

			const { rim, invert } = design.levels;
			return { text: `${ labelOf( entry ) } · rim ${ rim.toFixed( 2 ) } · inv ${ invert.toFixed( 2 ) }`, anchor: new Vector3( - entry.state.east, Math.max( rim, design.rim ) + LABEL_HEIGHT, entry.state.north ) };

		};
		return design;

	} );

	// --- links -----------------------------------------------------------------------------------

	// What a trench's end linked to id takes from it: its invert (with the drop), how far its wall
	// is along a direction, how far its pit's top reaches out from its middle (the most, either way
	// across, for the trench's spoil pile to keep clear of), and its label. Null while there's no such manhole (deleted: the link
	// stays, for Undo) or its levels aren't known yet.
	trenches.link( {
		linkOf: ( id, drop ) => {

			const entry = byId( id );
			const levels = entry && levelsOf( entry );
			if ( ! levels ) return null;
			return {
				invert: connectionInvert( levels, drop ),
				reach: dir => structureReach( entry.params, entry.state.heading, dir ),
				pitReach: () => {

					const geom = designOf( entry )?.geom;
					if ( ! geom ) return 0;
					const { u0, u1, v0, v1 } = outlines( geom ).top;
					return Math.max( - u0, u1, - v0, v1 );

				},
				// Where the trench's shoring stops: the pit's shoring's outside face, or where a sloped
				// pit's side comes up to the trench's floor (`floor`, a level).
				junction: ( dir, floor = levels.pitFloor ) => junctionFace( entry.params, entry.state.heading, dir, labelOf( entry ), floor - levels.pitFloor ),
				label: labelOf( entry ),
				entry,
			};

		},
	} );

	// A trench's end points on the site: [ [ east, north ], [ east, north ] ].
	const endsOf = trench => {

		const frame = pitFrame( trench.state );
		const { points } = trench.params;
		return [ points[ 0 ], points[ points.length - 1 ] ].map( ( [ u, v ] ) => {

			const { east, north } = pitToEnu( frame, u, v );
			return [ east, north ];

		} );

	};
	// The structures a trench end can snap to.
	const targets = () => manholes().filter( e => ! models.isHidden( e ) ).map( e => ( { entry: e, east: e.state.east, north: e.state.north, reach: Math.max( ...structureSize( e.params ).outside ) / 2 } ) );

	// A trench's ends: each near a structure goes to its middle and is linked to it; one linked to a
	// structure that's there but now out of reach lets go (one linked to a structure that isn't there
	// keeps its link, unused, for Undo, and one linked to a hidden structure keeps it, as hidden
	// things stay where they are). Both ends never join the same structure: a short lead has
	// both in its reach, and the one already joined to it (or else the nearer) keeps it, the other
	// snapping only to another. Done within the change that moved it, so it's in the same step.
	// Returns true if it changed anything.
	let busy = false;
	function reconcile( trench ) {

		if ( busy || trench.placing || ! models.entries.includes( trench ) ) return false;
		const near = targets();
		const ends = endsOf( trench );
		const patch = {};
		const world = ends.map( p => [ ...p ] );
		const hits = ends.map( p => snapEnd( p, near ) );
		if ( hits[ 0 ] && hits[ 0 ] === hits[ 1 ] ) {

			const id = models.idOf( hits[ 0 ].entry );
			const away = ( [ e, n ] ) => Math.hypot( e - hits[ 0 ].east, n - hits[ 0 ].north );
			const kept = trench.params.startManhole === id ? 0 : trench.params.endManhole === id ? 1 : away( ends[ 1 ] ) < away( ends[ 0 ] ) ? 1 : 0;
			const other = 1 - kept;
			hits[ other ] = snapEnd( ends[ other ], near.filter( m => m !== hits[ kept ] ) );

		}

		for ( const [ k, end ] of [ [ 0, 'start' ], [ 1, 'end' ] ] ) {

			const key = `${ end }Manhole`;
			const hit = hits[ k ];
			if ( hit ) {

				const id = models.idOf( hit.entry );
				if ( Math.hypot( ends[ k ][ 0 ] - hit.east, ends[ k ][ 1 ] - hit.north ) > ON ) world[ k ] = [ hit.east, hit.north ];
				if ( trench.params[ key ] !== id ) patch[ key ] = id;

			} else {

				const linked = byId( trench.params[ key ] );
				if ( linked && ! models.isHidden( linked ) ) patch[ key ] = '';

			}

		}

		const moved = world.some( ( p, k ) => p[ 0 ] !== ends[ k ][ 0 ] || p[ 1 ] !== ends[ k ][ 1 ] );
		if ( ! moved && Object.keys( patch ).length === 0 ) return false;
		busy = true;
		try {

			if ( moved ) {

				// The path with its ends moved, placed as the tool places a new one: its origin the middle
				// of the box round it, turned as it is.
				const frame = pitFrame( trench.state );
				const all = trench.params.points.map( ( [ u, v ] ) => {

					const { east, north } = pitToEnu( frame, u, v );
					return [ east, north ];

				} );
				all[ 0 ] = world[ 0 ];
				all[ all.length - 1 ] = world[ 1 ];
				const placed = pathPlacement( all, trench.state.heading );
				if ( pathOf( placed.points ).length > 0.05 ) {

					Object.assign( trench.state, { east: placed.east, north: placed.north } );
					patch.points = placed.points;

				}

			}

			models.setParams( trench, patch );

		} finally {

			busy = false;

		}

		return true;

	}

	// Where each manhole was, turned and set, so a change that moved it is told from one that didn't
	// (the snap bringing sharper ground, say).
	const seen = new Map();
	const placement = entry => JSON.stringify( [ entry.state.east, entry.state.north, entry.state.heading, entry.params ] );
	// A manhole moved, turned or changed: the trench ends linked to it go with it, and every trench
	// joined to it takes its levels afresh. One placed links the trench ends in reach (one shown
	// again does too: shown, below).
	function follow( manhole ) {

		const before = seen.get( manhole );
		const now = placement( manhole );
		seen.set( manhole, now );
		for ( const trench of trenchList() ) {

			const joined = manhole.id && ( trench.params.startManhole === manhole.id || trench.params.endManhole === manhole.id );
			if ( joined ) {

				if ( before !== now && moveEnds( trench, manhole ) ) continue;
				refresh( trench );

			} else if ( before === undefined || before !== now ) reconcile( trench );

		}

	}

	// The ends of a trench linked to a manhole put on its middle; true if they moved.
	function moveEnds( trench, manhole ) {

		const ends = endsOf( trench );
		const at = [ manhole.state.east, manhole.state.north ];
		const world = ends.map( ( p, k ) => trench.params[ k ? 'endManhole' : 'startManhole' ] === manhole.id ? at : p );
		if ( world.every( ( p, k ) => Math.hypot( p[ 0 ] - ends[ k ][ 0 ], p[ 1 ] - ends[ k ][ 1 ] ) <= ON ) ) return false;
		const frame = pitFrame( trench.state );
		const all = trench.params.points.map( ( [ u, v ] ) => {

			const { east, north } = pitToEnu( frame, u, v );
			return [ east, north ];

		} );
		all[ 0 ] = world[ 0 ];
		all[ all.length - 1 ] = world[ 1 ];
		const placed = pathPlacement( all, trench.state.heading );
		busy = true;
		try {

			Object.assign( trench.state, { east: placed.east, north: placed.north } );
			models.setParams( trench, { points: placed.points } );

		} finally {

			busy = false;

		}

		return true;

	}

	// The manholes each trench was last seen joined to, so both the ones it joins and the ones it
	// left list it afresh in their P panels.
	const joinedTo = new Map();
	const relist = trench => {

		const ids = [ trench.params.startManhole, trench.params.endManhole ].filter( Boolean );
		for ( const id of new Set( [ ...joinedTo.get( trench ) ?? [], ...ids ] ) ) {

			const manhole = byId( id );
			if ( manhole ) panel.refresh?.( manhole );

		}

		joinedTo.set( trench, ids );

	};
	const onTrench = trench => {

		reconcile( trench );
		relist( trench );
		// The manholes it joins: their shoring's openings where it comes in.
		for ( const id of [ trench.params.startManhole, trench.params.endManhole ] ) {

			const manhole = byId( id );
			const content = manhole?.pivot?.children[ 0 ];
			if ( content && designOf( manhole )?.levels ) fitShoring( manhole, content );

		}

	};
	models.addEventListener( 'add', ( { entry } ) => {

		if ( entry.placing ) return;
		if ( entry.kind === MANHOLE ) follow( entry );
		else if ( entry.kind === 'trench' ) onTrench( entry );

	} );
	models.addEventListener( 'change', ( { entry } ) => {

		if ( entry.kind === MANHOLE ) follow( entry );
		else if ( entry.kind === 'trench' ) onTrench( entry );

	} );
	// The manholes hidden, by hand or with their layer switched off. One shown again links the trench
	// ends in its reach, and lets go of those that were moved out of it while it was hidden.
	const hidden = new Set();
	const shown = () => {

		let again = false;
		for ( const manhole of manholes() ) {

			if ( ! models.isHidden( manhole ) ) again = hidden.delete( manhole ) || again;
			else hidden.add( manhole );

		}

		if ( again ) for ( const trench of trenchList() ) reconcile( trench );

	};
	models.addEventListener( 'hide', shown );
	models.addEventListener( 'visibility', shown );
	models.addEventListener( 'add', ( { entry } ) => {

		if ( entry.kind === MANHOLE && ! entry.placing && models.isHidden( entry ) ) hidden.add( entry );

	} );
	// Taken away: the trenches joined to it fall back on their own levels (their links stay).
	models.addEventListener( 'remove', ( { entry } ) => {

		// A trench taken away: the manholes it joined no longer list it.
		if ( entry.kind === 'trench' ) {

			for ( const id of joinedTo.get( entry ) ?? [] ) {

				const manhole = byId( id );
				if ( manhole ) panel.refresh?.( manhole );

			}

			joinedTo.delete( entry );

		}

		if ( entry.kind !== MANHOLE ) return;
		seen.delete( entry );
		hidden.delete( entry );
		if ( entry.id ) for ( const trench of trenchList() ) if ( trench.params.startManhole === entry.id || trench.params.endManhole === entry.id ) refresh( trench );

	} );

	// --- the pit's shoring --------------------------------------------------------------------

	// The pit's shoring drawn in the structure's content (its rim at y = 0, x across, z along -v, as a
	// trench's), built again when its plan changes; shown outside build mode too, as the structure is.
	function fitShoring( entry, content ) {

		const plan = shoringOf( entry );
		const levels = levelsOf( entry );
		const key = plan?.system ? JSON.stringify( [ plan.members.length, plan.summary, round( levels.rim, 2 ), plan.outline, plan.stack, plan.sides.map( side => side.openings.map( o => [ round( o.t0, 3 ), round( o.t1, 3 ), round( o.top, 2 ) ] ) ) ] ) : '';
		if ( content.userData.shoringKey === key ) return;
		content.userData.shoringKey = key;
		for ( const old of content.children.filter( child => child.name === 'Manhole shoring' ) ) {

			content.remove( old );
			old.traverse( o => o.geometry?.dispose() );

		}

		if ( plan?.system ) {

			const parts = new Parts();
			const counts = buildTrenchShoring( parts, plan, { x: u => u, z: ( u, v ) => - v, y: level => level - levels.rim } );
			const group = parts.build();
			group.name = 'Manhole shoring';
			group.userData.shoring = counts;
			group.userData.plan = { system: plan.system, outline: plan.outline, stack: plan.stack, top: plan.depth + levels.pitFloor - levels.rim };
			for ( const mesh of group.children ) {

				mesh.name = MANHOLE_NAMES.get( mesh.material ) ?? 'manhole box';
				mesh.castShadow = mesh.receiveShadow = true;

			}

			content.add( group );

		}

		shoreGround?.reshape();

	}

	// The ground's walls straight up behind each shored pit's shoring, for every one that's shown
	// (shoring.js hands them to shoring-ground.js after the excavations').
	shoreGround?.addGroundSource( () => manholes().filter( entry => isShoredPit( entry.params ) && levelsOf( entry ) && ! models.isHidden?.( entry ) && entry.pivot?.visible !== false ).map( entry => {

		const levels = levelsOf( entry );
		const pit = manholePit( entry.params, levels.ground );
		const back = GROUND_BACK[ entry.params.method ] ?? 0;
		const [ hw, hl ] = [ pit.width / 2, pit.length / 2 ];
		// Sides 1 and 3 stand across v at hl and run along u; 2 and 4 the other way.
		const sides = [ hl, hw, hl, hw ].map( ( line, k ) => {

			const along = k % 2 ? hl : hw;
			return { line, back, from: - along - CORNER_REACH, to: along + CORNER_REACH };

		} );
		return { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, rim: levels.ground, sides };

	} ) );
	models.addEventListener( 'remove', () => shoreGround?.reshape() );

	// --- the profile -----------------------------------------------------------------------------

	// The run a trench is in, from manhole to manhole (trench-profile.js profileRun), for the
	// profile card: { title, where, runs, entries }; alone( trench ) for one between no manholes.
	function runOf( trench, alone ) {

		if ( trench.kind !== 'trench' ) return null;
		const geomOf = entry => trenches.designOf( entry )?.geom ?? null;
		const list = trenchList().filter( e => geomOf( e ) );
		if ( ! geomOf( trench ) ) return null;
		const structures = new Map();
		for ( const m of manholes() ) {

			const levels = levelsOf( m );
			if ( ! m.id || ! levels ) continue;
			const size = structureSize( m.params );
			structures.set( m.id, { label: labelOf( m ), rim: levels.rim, invert: levels.invert, bottom: levels.bottom, width: Math.min( ...size.outside ), entry: m } );

		}

		const run = profileRun( { key: trench, params: trench.params }, { trenches: list.map( e => ( { key: e, params: e.params } ) ), structures } );
		// A trench on its own, between no manholes: as the trench draws it.
		if ( run.length === 1 && ! run[ 0 ].start && ! run[ 0 ].end ) return alone( trench );
		const runs = run.map( r => ( { geom: geomOf( r.key ), params: r.key.params, reversed: r.reversed, start: r.start, end: r.end, name: run.length > 1 ? r.key.state.name : '', shoring: trenches.designOf( r.key )?.shoring ?? null } ) );
		const length = runs.reduce( ( sum, r ) => sum + r.geom.path.length, 0 );
		const names = [ runs[ 0 ].start?.label, ...runs.map( r => r.end?.label ) ].filter( Boolean );
		return {
			title: `Profile · ${ names.length ? names.join( ' – ' ) : trench.state.name }, ${ length.toFixed( 1 ) } m`,
			where: runs.length > 1 ? `${ runs.length } trenches end to end through ${ names.slice( 1, - 1 ).join( ', ' ) || 'their manholes' }, chainage from ${ names[ 0 ] ?? 'the first' }, levels from the middle of each structure.` : names.length ? `From ${ runs[ 0 ].start?.label ?? 'its first point' } (0+000, left) to ${ runs[ 0 ].end?.label ?? 'its last point' }, along the centreline, from the middle of each structure.` : 'From its first point (0+000, left) to its last, along the centreline.',
			runs,
			// What it's drawn from: drawn again when any of them changes.
			entries: [ ...run.map( r => r.key ), ...run.flatMap( r => [ r.start?.entry, r.end?.entry ] ) ].filter( Boolean ),
		};

	}

	trenches.profile.setRunOf( runOf );

	// A manhole's Profile: the run through it, along the first trench joined to it.
	function openProfile( entry ) {

		const first = connectionsOf( entry )[ 0 ];
		if ( ! first ) {

			toast( `No trench joined to ${ labelOf( entry ) } yet: drop a trench's end on it first.` );
			return;

		}

		trenches.profile.open( first.entry );

	}

	// --- the tool --------------------------------------------------------------------------------

	sidebar.addTool( {
		name: 'Manhole',
		hint: 'Click where it goes',
		title: 'Click to set a 1200 mm manhole there, 2.4 m to its invert, in its own pit. Press P for a catch basin, vault or handhole, and its levels. Trench ends dropped near it join it.',
		icon: MANHOLE_ICON,
		mode: 'point',
		onDone: async ( { east, north, heading } ) => {

			const label = nextLabel( 'manhole', manholes().map( e => e.params.label ) );
			const entry = await models.load( { kind: MANHOLE, name: label, params: newManholeParams( 'manhole', label ), east, north, heading: Math.round( heading ), up: null } );
			dig( entry );
			return entry;

		},
	} );

	return { connectionsOf, reconcile, runOf, byId, shoringOf };

}

// --- building --------------------------------------------------------------------------------

// The structure, its rim (the top of its frame or lid) at y = 0 and its base's bottom at -height:
// the library's model where it has one, its sections carried on down as plain concrete for a deeper
// one or squeezed for a shallower one (to half; shallower still, a plain barrel or box with its
// lid), a handhole a plain box with its lid. A build-only outline marks its pit's floor.
function buildStructure( params ) {

	const group = new Group();
	group.name = 'Manhole';
	const t = TYPES[ params.type ];
	const size = structureSize( params );
	const H = size.height;
	const [ w, l ] = size.outside;
	const parts = new Parts();
	// A plain section from y0 down to y1 (below 0).
	const plain = ( top, bottom ) => {

		const h = top - bottom;
		if ( h < 0.005 ) return;
		const geometry = size.round ? new CylinderGeometry( w / 2, w / 2, h, 32 ) : new BoxGeometry( w, h, l );
		parts.add( CONCRETE, geometry.translate( 0, ( top + bottom ) / 2, 0 ) );

	};
	const model = t.model ? template( t.model ) : null;
	const tall = model ? model.maxY - model.minY : 0;
	if ( model && H >= tall / 2 ) {

		const k = Math.min( 1, H / tall );
		const m = new Matrix4().makeScale( 1, k, 1 ).multiply( new Matrix4().makeTranslation( 0, - model.maxY, 0 ) );
		for ( const { geometry, material } of model.meshes ) parts.add( material, geometry.clone().applyMatrix4( m ) );
		plain( - tall * k, - H );

	} else {

		plain( 0, - H );
		// Its lid: a cast-iron cover on a manhole, a concrete one on a box.
		if ( size.round ) parts.add( IRON, new CircleGeometry( 0.3, 28 ).rotateX( - Math.PI / 2 ).translate( 0, 0.003, 0 ) );
		else parts.add( LID, new BoxGeometry( w - 0.06, 0.04, l - 0.06 ).translate( 0, - 0.02 + 0.001, 0 ) );

	}

	parts.build( group );
	for ( const mesh of group.children ) {

		mesh.name = 'structure';
		mesh.castShadow = mesh.receiveShadow = true;

	}

	// The pit's floor, round the structure by its clearance, the bedding under it.
	const pit = manholePit( params, 0 );
	const y = - H - BEDDING + 0.02;
	const [ hw, hl ] = [ pit.width / 2, pit.length / 2 ];
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( [ - hw, y, - hl, hw, y, - hl, hw, y, hl, - hw, y, hl ], 3 ) );
	const floor = new LineLoop( geometry, pitLine );
	floor.name = 'Manhole pit floor';
	floor.raycast = () => {};
	floor.userData.noCollide = floor.userData.buildOnly = true;
	group.add( floor );
	return group;

}

// "1200 mm inside, 1.47 m outside, 2.60 m rim to base".
function structureText( params ) {

	const t = TYPES[ params.type ];
	const size = structureSize( params );
	const outside = size.round ? `${ size.outside[ 0 ].toFixed( 2 ) } m` : `${ size.outside[ 0 ].toFixed( 2 ) } × ${ size.outside[ 1 ].toFixed( 2 ) } m`;
	return `${ t.name }, ${ outside } outside, ${ size.height.toFixed( 2 ) } m rim to base`;

}

function round( value, digits ) {

	const f = 10 ** digits;
	return Math.round( value * f ) / f;

}
