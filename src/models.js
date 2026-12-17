import { Box3, EventDispatcher, Group, LoadingManager, MathUtils, Raycaster, REVISION, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { dracoLoader } from './world.js';
import { enuToLocal, headingToYaw, localToEnu } from './geo.js';
import { useFastRaycast } from './raycast.js';
import { frontToYaw } from './library.js';
import { getKind, kindParams } from './kinds.js';
import { MAX_GROUND_ERROR, fitPlane, fitPoints, fitSurface, sameFit, surfaceLayout, surfacePoints } from './grade.js';
import { addHitFilter, passesHitFilters } from './walk.js';
import { PLACED_ORDER, drawnAfterGround } from './draw-order.js';
import { normaliseRange } from './phases.js';
import { keptList } from './precision.js';

const DOWN = new Vector3( 0, - 1, 0 );
const _box = new Box3();
const _center = new Vector3();
const _origin = new Vector3();
const _local = new Vector3();

// Snapped models re-check the ground this often, because sharper tiles keep loading in.
const SNAP_INTERVAL = 0.5;
// How long (ms) a frame may spend reading the ground an area follows (readSurface).
const SURFACE_BUDGET = 6;
// Ground is sampled on a 3x3 grid reaching this far outside the footprint, and the median
// height is used. A sample on the roof of Google's copy of the same building, or past the
// berth edge in the water, is outvoted by the ones on the surrounding ground.
const SNAP_MARGIN = 2;
// The ground an area follows, smoothed (readSurface), is never this far (m) from the plane fitted
// through the same ground: a reading that far out is something else, read again.
const SURFACE_SANE = 50;
// A smoothed ground read from coarser tiles than the plane through it now is read again, at most this
// often (s).
const SURFACE_REREAD = 5;
// Ground from tiles coarser than MAX_GROUND_ERROR (grade.js) is never snapped to.
const coarseHit = hit => ( hit.object.userData.tile?.geometricError ?? 0 ) > MAX_GROUND_ERROR;

// Loads your own glTF/GLB models and places them in the terminal frame.
// Each entry keeps an editable `state` that the placement panel changes.
// Dispatches 'add', 'change' and 'remove' events with the entry, 'hide' with the entry when it's
// hidden or shown by hand (setHidden), 'lock' with the entry when it's locked or unlocked
// (setLocked), 'layer' with the entry when it's put on a drawing layer (setLayer), 'phases' with the
// entry when its construction phases change (setPhases), and 'visibility' when what's hidden changes
// at all.
//
// An entry is hidden (isHidden) when it's hidden by hand, which is part of the plan and saved
// with it, or when `concealed( entry )` says so: the Show panel (layers.js) sets that, for
// layers switched off and the Before view, which are up to each viewer. Hidden entries aren't
// drawn, can't be clicked, and don't block walking or driving; they stay where they are.
export class ModelManager extends EventDispatcher {

	constructor( { getGround, renderer } ) {

		super();

		this.group = new Group();
		this.group.name = 'models';
		this.entries = [];
		this.getGround = getGround;
		// Ground height at local (x, z) ignoring flatten areas and digging; set by flatten.js.
		this.originalHeight = null;
		this.raycaster = new Raycaster();
		this.raycaster.firstHitOnly = true;
		this.clock = 0;
		// Build mode (the library sidebar is open): some kinds are only drawn then.
		this.buildMode = false;
		// entry -> true while it's kept out of view for this viewer (see the top of the class).
		this.concealed = null;
		// entry -> true while it's on a locked drawing layer, or of a locked kind (layers.js): it can't
		// be selected at all, unlike an entry locked by itself.
		this.layerLocked = null;
		// The drawing layer new things go on (layers.js), or null.
		this.currentLayer = null;
		this.hiddenCount = 0;
		// Rays pass through hidden entries: walking, driving, zooming and clicking.
		addHitFilter( hit => this.hiddenCount === 0 || ! inHidden( hit.object ) );

		this.ktx2Loader = new KTX2Loader()
			.setTranscoderPath( `https://cdn.jsdelivr.net/npm/three@0.${ REVISION }.0/examples/jsm/libs/basis/` )
			.detectSupport( renderer );
		this.loader = this.createLoader();

	}

	createLoader( manager ) {

		return new GLTFLoader( manager )
			.setDRACOLoader( dracoLoader )
			.setKTX2Loader( this.ktx2Loader )
			.setMeshoptDecoder( MeshoptDecoder );

	}

	// config: an entry like those in MODELS (config.js). Built-in library pieces have `procedural`
	// instead of a url, and other kinds of things (flatten areas, stockpiles...) have `kind` and
	// `params` (see kinds.js). `url` and `loader` override where and how a file is loaded (drag and drop).
	// Loads still under way (sidebar.js waits for them before telling what was new: recordFresh).
	loading = 0;

	async load( config, url, loader = this.loader ) {

		this.loading ++;
		try {

			return await this.loadOne( config, url, loader );

		} finally {

			this.loading --;

		}

	}

	async loadOne( config, url, loader = this.loader ) {

		config = upgradeConfig( config );
		const kind = getKind( config.kind );
		if ( config.kind && ! kind ) throw new Error( `unknown kind "${ config.kind }"` );
		const params = kind ? kindParams( kind, config.params ) : null;

		let content;
		// A row of library items has to have the item's model first.
		if ( kind?.prepare ) await kind.prepare( params );
		if ( kind ) content = kind.build( params );
		// (procedural.js, the whole library of built-in pieces, is fetched only when one is placed, so
		// World Drive's first screen doesn't wait for it: its work rides come from there.)
		else if ( config.procedural ) content = ( await import( './procedural.js' ) ).buildProcedural( config.procedural );
		else content = ( await loader.loadAsync( url ?? new URL( config.url, document.baseURI ).href ) ).scene;
		useFastRaycast( content );

		// Turn the model so its front (if the config names one, as vehicles do) faces along the
		// heading. This happens before recentring, so the box below is measured the right way round.
		content.rotation.y = frontToYaw( config.front );
		content.updateMatrixWorld();

		// Recentre so east/north refer to the middle of the footprint and up to its base.
		// CAD exports often carry huge offsets (e.g. UTM coordinates) that would put the model kilometres away.
		// Kinds are built centred already. A machine whose box is mostly boom (a crane) gives the
		// point it stands and turns on instead, as metres ahead of the middle (pivot.ahead, negative
		// for behind), so turning or steering it doesn't swing its carrier round a point on the boom.
		const scale = config.scale ?? 1;
		const recenter = config.recenter !== false && ! kind;
		const pivotAhead = recenter ? ( Number( config.pivot?.ahead ) || 0 ) / scale : 0;
		if ( recenter ) {

			_box.setFromObject( content );
			_box.getCenter( _center );
			content.position.set( - _center.x, - _box.min.y, - _center.z + pivotAhead );

		}

		const pivot = new Group();
		pivot.name = config.name ?? kind?.label;
		drawnAfterGround( content );
		pivot.add( content );
		this.group.add( pivot );

		const entry = {
			pivot,
			url: config.url,
			recenter: config.recenter !== false,
			front: config.front,
			// In the model's own units (see recentring above).
			pivotAhead,
			// Kinds count as library items: saved with the layout, listed as placed.
			library: kind ? config.kind : config.library,
			kind: kind ? config.kind : null,
			params,
			procedural: config.procedural,
			// Still following the mouse in the library sidebar; not saved until placed.
			placing: !! config.placing,
			// From MODELS in config.js, which loads every time, rather than placed in this browser.
			inConfig: !! config.inConfig,
			// Saved for everyone by the admin (shared-items.js): its id there.
			sharedId: config.sharedId ?? null,
			// Its own id in the layout, given only once something refers to it (a markup pinned to
			// it, markups.js), and saved with it from then on.
			id: typeof config.id === 'string' && config.id ? config.id : null,
			// Hidden by hand (the selection toolbar's Hide): saved with the layout.
			hidden: config.hidden === true,
			// Locked in the editor (sidebar.js), so it isn't moved, turned, resized, changed or deleted
			// by accident: saved with the layout. Not the same as a Pro library item that's locked for
			// a free account (premium.js), which is about picking new ones.
			locked: config.locked === true,
			// Distances it keeps from other items (keep.js): [ { to, side, distance } ], or null.
			keep: keptList( config.keep ).length ? keptList( config.keep ) : null,
			// The drawing layer it's on (layers.js, cad-layers.js): its id, saved with it, or null. A new
			// thing being placed or drawn goes on the current layer.
			layer: typeof config.layer === 'string' && config.layer ? config.layer : config.placing ? this.currentLayer : null,
			// The construction phases it's in (layers.js, phases.js): { from, to } (phase ids, either
			// left out for an open end), saved with it, or null for every phase.
			phases: normaliseRange( config.phases ),
			footprint: new Box3().setFromObject( content ),
			state: {
				name: config.name ?? kind?.label ?? 'Model',
				east: config.east ?? 0,
				north: config.north ?? 0,
				up: config.up ?? 0,
				snap: config.up == null,
				heading: config.heading ?? 0,
				scale,
			},
			snapped: false,
			lastSnap: - Infinity,
			// How coarse the ground it was snapped to is (see snap()).
			groundError: Infinity,
			// How race mode left it, while it hasn't been moved since (see park()).
			parked: null,
		};

		const parked = config.parked;
		if ( [ parked?.rise, parked?.pitch, parked?.roll ].every( Number.isFinite ) ) {

			const { east, north, heading, up } = entry.state;
			entry.parked = { east, north, heading, up, rise: parked.rise, pitch: parked.pitch, roll: parked.roll };

		}

		this.entries.push( entry );
		this.showOrHide( entry );
		try {

			this.apply( entry );
			this.dispatchEvent( { type: 'add', entry } );

		} catch ( err ) {

			// Something keeping track of entries couldn't take this one: take it out again, or a
			// saved layout would keep it twice, placed and as an item that didn't load (layout.js).
			this.remove( entry );
			throw err;

		}

		return entry;

	}

	// Drag-and-dropped files load from blob URLs; the config keeps the file name. A .gltf saved as
	// separate files is dropped together with its .bin and textures, which are looked up by name.
	loadFile( file, placement, companions = [] ) {

		const urls = new Map( [ file, ...companions ].map( f => [ f.name, URL.createObjectURL( f ) ] ) );
		const manager = new LoadingManager();
		manager.setURLModifier( url => urls.get( decodeURIComponent( url.split( /[?#]/ )[ 0 ].split( '/' ).pop() ) ) ?? url );

		const config = {
			name: file.name.replace( /\.(glb|gltf)$/i, '' ),
			url: `models/${ file.name }`,
			...placement,
			up: null,
		};
		return this.load( config, urls.get( file.name ), this.createLoader( manager ) )
			.finally( () => urls.forEach( url => URL.revokeObjectURL( url ) ) );

	}

	apply( entry ) {

		const { pivot, state, parked } = entry;
		// Moved, turned or raised by hand since it was parked (see park()): it's placed as usual again.
		if ( parked && ( parked.east !== state.east || parked.north !== state.north || parked.heading !== state.heading || ( ! state.snap && parked.up !== state.up ) ) ) entry.parked = null;
		const { pitch = 0, roll = 0 } = entry.parked ?? {};
		enuToLocal( state.east, state.north, state.up, pivot.position );
		pivot.rotation.set( pitch * MathUtils.DEG2RAD, headingToYaw( state.heading ), roll * MathUtils.DEG2RAD, 'YXZ' );
		pivot.scale.setScalar( state.scale );
		entry.snapped = false;
		entry.groundError = Infinity;
		if ( state.snap ) this.snap( entry );
		this.dispatchEvent( { type: 'change', entry } );
		// Just placed, or got out of: no longer shown whatever its layer says.
		if ( this.showOrHide( entry ) ) this.dispatchEvent( { type: 'visibility' } );

	}

	// Leave a vehicle as it was driven (race mode, drive.js): where it stands now, tilted (pitch
	// and roll in degrees) to the ground under its wheels or tracks. Up a pile, down in a hole or on
	// a ramp, that ground isn't where snapping to the ground round the whole footprint would put it,
	// so it keeps its height above the snapped ground too, and follows that as sharper tiles load. It
	// stays like that, and is saved like that, until it's moved or turned. With no tilt (it was in
	// the air) it's snapped as usual.
	park( entry, tilt = null ) {

		const { east, north, heading, up, snap } = entry.state;
		const ground = tilt && snap ? this.groundHeight( entry ) : null;
		const parked = tilt && { east, north, heading, up, rise: ground === null ? 0 : round( up - ground ), pitch: round( tilt.pitch ), roll: round( tilt.roll ) };
		// Standing level where snapping would put it anyway: nothing to keep.
		entry.parked = parked && ( parked.rise || parked.pitch || parked.roll ) ? parked : null;
		this.apply( entry );

	}

	// Put the model's base on the ground around and under its footprint.
	snap( entry ) {

		const detail = { error: 0 };
		const ground = this.groundHeight( entry, detail );
		entry.lastSnap = this.clock;
		// Ground from coarser tiles than it already stands on doesn't move it: those far from the
		// camera, or the first to load after a reload, can be metres out. It keeps to the sharpest
		// ground it has had since it was placed or last moved.
		if ( ground === null || detail.error > entry.groundError ) return;
		entry.groundError = detail.error;

		const { pivot, state } = entry;
		// The ground's height, and how far above it the kind puts itself (a flatten area raised or
		// lowered, or at an exact finished height: snapLift).
		const groundMoved = entry.groundUp !== round( ground );
		entry.groundUp = round( ground );
		const lift = getKind( entry.kind )?.snapLift?.( entry.params, entry.groundUp ) ?? 0;
		const up = round( ground + ( entry.parked?.rise ?? 0 ) + lift );
		// Still reading the ground it follows (readSurface): snapped again next frame.
		entry.snapped = ! detail.pending;
		// Snapped to a plane through the ground, or a smoothed surface ('plane' below): what was
		// fitted is kept with it, and a change in that alone is a change too (a graded flatten area
		// follows it), when it's more than a centimetre or so anywhere (grade.js sameFit).
		const slope = detail.slope;
		const sloped = slope && ! sameFit( slope, entry.groundSlope );
		if ( sloped ) entry.groundSlope = slope;
		// (At an exact height the area stays put as the ground under it changes, but its batters
		// and the earth it moves don't.)
		if ( up !== state.up || sloped || ( groundMoved && lift ) ) {

			state.up = up;
			if ( entry.parked ) entry.parked.up = up;
			pivot.position.y = up;
			this.dispatchEvent( { type: 'change', entry } );

		}

	}

	// The ground height snapping puts the model on, or null where there's no ground yet. With
	// `detail`, detail.error is how coarse the coarsest ground it read was, for kinds that snap to
	// the ground as Google made it (see flatten.js), and 0 for the rest. `snapping` is true
	// meanwhile, for hit filters that should let it see the ground as it is (underground.js cuts
	// Google's mesh away over your models, but not for snapping).
	groundHeight( entry, detail = null ) {

		this.snapping = true;
		try {

			return this.readGround( entry, detail );

		} finally {

			this.snapping = false;

		}

	}

	readGround( entry, detail ) {

		const { pivot, state, footprint } = entry;
		// A kind's snap can depend on its params (a flatten area's on whether it's surfaced).
		const snap = getKind( entry.kind )?.snap;
		const mode = ( typeof snap === 'function' ? snap( entry.params ) : snap ) ?? 'median';
		const original = mode.endsWith( '-original' ) && this.originalHeight;
		pivot.updateMatrixWorld();
		if ( mode.startsWith( 'plane' ) ) return this.readPlane( entry, original, detail );

		// Round the kind's own rectangle where it gives one (centred at its x, z, 0 if left out), so
		// what's built further out (a pit's fence) doesn't change the ground it's read from.
		const margin = SNAP_MARGIN / state.scale;
		const rect = getKind( entry.kind )?.snapRect?.( entry.params );
		const [ x0, x1 ] = rect ? [ ( rect.x ?? 0 ) - rect.width / 2, ( rect.x ?? 0 ) + rect.width / 2 ] : [ footprint.min.x, footprint.max.x ];
		const [ z0, z1 ] = rect ? [ ( rect.z ?? 0 ) - rect.length / 2, ( rect.z ?? 0 ) + rect.length / 2 ] : [ footprint.min.z, footprint.max.z ];
		const xs = [ x0 - margin, ( x0 + x1 ) / 2, x1 + margin ];
		const zs = [ z0 - margin, ( z0 + z1 ) / 2, z1 + margin ];
		const ground = this.getGround();

		const heights = [];
		const sample = { error: 0 };
		let error = 0;
		for ( const x of xs ) {

			for ( const z of zs ) {

				pivot.localToWorld( _origin.set( x, 0, z ) );
				if ( original ) {

					sample.error = 0;
					const y = this.originalHeight( _origin.x, _origin.z, sample );
					if ( y === null || ! ( sample.error <= MAX_GROUND_ERROR ) ) continue;
					heights.push( y );
					error = Math.max( error, sample.error );
					continue;

				}

				_origin.y = 2000;
				this.raycaster.set( _origin, DOWN );
				const hit = this.raycaster.intersectObjects( ground, true ).find( h => h.object.isMesh && ! coarseHit( h ) && passesHitFilters( h ) );
				if ( hit ) heights.push( hit.point.y );

			}

		}

		if ( heights.length === 0 ) return null;
		if ( detail ) detail.error = error;

		heights.sort( ( a, b ) => a - b );
		const mid = heights.length >> 1;
		const median = heights.length % 2 ? heights[ mid ] : ( heights[ mid - 1 ] + heights[ mid ] ) / 2;
		// A flatten area goes down to the lowest ground around it, so whatever stands in it is cleared.
		return round( mode.startsWith( 'lowest' ) ? heights[ 0 ] : median );

	}

	// 'plane' snapping: a plane fitted through the ground over the kind's rectangle (snapRect, or
	// the footprint), its height at the middle returned and its slope in detail.slope, as { gx, gz }
	// in the entry's own frame (grade.js). Seven by seven readings, so bumps and what stood on the
	// ground don't tip it.
	readPlane( entry, original, detail ) {

		const { pivot, footprint } = entry;
		const rect = getKind( entry.kind )?.snapRect?.( entry.params );
		const width = rect?.width ?? footprint.max.x - footprint.min.x;
		const length = rect?.length ?? footprint.max.z - footprint.min.z;
		const ground = this.getGround();
		const samples = [];
		const sample = { error: 0 };
		let error = 0;
		for ( const [ x, z ] of fitPoints( width, length ) ) {

			pivot.localToWorld( _origin.set( x, 0, z ) );
			let y = null;
			if ( original ) {

				sample.error = 0;
				y = this.originalHeight( _origin.x, _origin.z, sample );
				if ( ! ( sample.error <= MAX_GROUND_ERROR ) ) y = null;
				else error = Math.max( error, sample.error );

			} else {

				_origin.y = 2000;
				this.raycaster.set( _origin, DOWN );
				const hit = this.raycaster.intersectObjects( ground, true ).find( h => h.object.isMesh && ! coarseHit( h ) && passesHitFilters( h ) );
				y = hit ? hit.point.y : null;

			}

			if ( y !== null ) samples.push( [ x, z, y ] );

		}

		const plane = fitPlane( samples );
		if ( ! plane ) return null;
		if ( detail ) {

			detail.error = error;
			detail.slope = { gx: Math.round( plane.gx * 1e5 ) / 1e5, gz: Math.round( plane.gz * 1e5 ) / 1e5 };

		}

		// A kind that follows the ground smoothed (a flatten area graded 'follow') wants the surface
		// too: until it's read, the plane stands in (detail.pending), or what was read before while
		// it's where it was.
		const smoothing = getKind( entry.kind )?.snapSmoothing?.( entry.params ) ?? 0;
		if ( smoothing > 0 ) {

			const { result, pending } = this.readSurface( entry, original, { width, length, smoothing, plane, error } );
			if ( detail && pending ) detail.pending = true;
			if ( result ) {

				if ( detail ) {

					detail.slope = result.fit;
					// As coarse as the coarsest it was read from, so a finer reading replaces it (snap()).
					detail.error = Math.max( error, result.error ?? 0 );

				}

				return round( result.c );

			}

		} else delete entry.surfaceJob;

		return round( plane.c );

	}

	// The ground under and round an area read on surfaceLayout's grid (up to 33 × 33 readings) and
	// smoothed (grade.js fitSurface). That's a lot of raycasts against Google's tiles, so they're
	// read a few milliseconds' worth a frame and kept: read again only when the area is moved,
	// turned, resized or smoothed differently, or the ground under it changes (the 7 × 7 plane
	// through it does: sharper tiles). { result, pending }: result is { c, fit } or null.
	readSurface( entry, original, { width, length, smoothing, plane, error } ) {

		const { pivot, state } = entry;
		const place = [ state.east, state.north, state.heading, width, length, smoothing, !! original ].join();
		const ground = [ Math.round( plane.c * 100 ), Math.round( plane.gx * 1e4 ), Math.round( plane.gz * 1e4 ), error ].join();
		let job = entry.surfaceJob;
		// Read from coarser tiles than the plane is now (tiles changed while it read, a few
		// milliseconds a frame, as the camera moved): read again, now and then.
		const coarser = job?.done && job.error > error * 2 + 1 && this.clock - job.finished > SURFACE_REREAD;
		if ( ! job || job.place !== place || ( job.done && job.ground !== ground ) || coarser ) {

			// Read again where it was: what was read before stands until this is.
			const kept = job?.place === place ? job.result : null;
			const layout = surfaceLayout( width, length, smoothing );
			const points = surfacePoints( layout );
			job = entry.surfaceJob = { place, ground, layout, points, heights: new Array( points.length ).fill( null ), next: 0, done: false, result: kept, error: 0, finished: 0 };

		}

		if ( ! job.done ) {

			const scene = this.getGround();
			const sample = { error: 0 };
			const end = performance.now() + SURFACE_BUDGET;
			while ( job.next < job.points.length ) {

				const [ x, z ] = job.points[ job.next ];
				pivot.localToWorld( _origin.set( x, 0, z ) );
				let y = null;
				if ( original ) {

					y = this.originalHeight( _origin.x, _origin.z, sample );
					// What the coarsest of Google's tiles says isn't the ground (MAX_GROUND_ERROR).
					if ( ! ( sample.error <= MAX_GROUND_ERROR ) ) y = null;
					else job.error = Math.max( job.error, sample.error );

				} else {

					_origin.y = 2000;
					this.raycaster.set( _origin, DOWN );
					const hit = this.raycaster.intersectObjects( scene, true ).find( h => h.object.isMesh && ! coarseHit( h ) && passesHitFilters( h ) );
					y = hit ? hit.point.y : null;

				}

				job.heights[ job.next ++ ] = y;
				if ( job.next % 16 === 0 && performance.now() > end ) break;

			}

			if ( job.next < job.points.length ) return { result: job.result, pending: true };
			job.done = true;
			job.finished = this.clock;
			let fitted = fitSurface( job.layout, job.heights, smoothing, width, length );
			// Absurd: nowhere near the plane through the same ground. Not taken; read again.
			if ( fitted && ! ( Math.abs( fitted.c - plane.c ) <= SURFACE_SANE + error ) ) {

				fitted = null;
				job.ground = null;

			}

			// Nothing to speak of changed: the same fit, so nothing is made again for it.
			if ( fitted && job.result && sameFit( fitted.fit, job.result.fit ) && Math.abs( fitted.c - job.result.c ) < 0.01 ) job.ground = ground;
			else if ( fitted ) {

				job.result = fitted;
				job.result.error = job.error;

			}

			job.heights = null;

		}

		return { result: job.result, pending: ! job.done || ( job.ground === null && ! job.result ) };

	}

	// Tiles stream in and sharpen after a model loads: snap as soon as there is ground, then
	// keep re-checking so the model follows the finer tiles. Only one model is checked per
	// frame, the one waiting longest, so many models don't all raycast in the same frame.
	update( dt ) {

		this.clock += dt;
		let next = null;
		for ( const entry of this.entries ) {

			if ( ! entry.state.snap || entry.driving || getKind( entry.kind )?.snap === false ) continue;
			const due = ! entry.snapped || this.clock - entry.lastSnap >= SNAP_INTERVAL;
			if ( due && ( ! next || entry.lastSnap < next.lastSnap ) ) next = entry;

		}

		if ( next ) this.snap( next );

	}

	// The entry whose model contains this object (e.g. a raycast hit), if any.
	entryFor( object ) {

		for ( let o = object; o; o = o.parent ) {

			const entry = this.entries.find( e => e.pivot === o );
			if ( entry ) return entry;

		}

		return null;

	}

	// Whether a world-space point is inside one of the models' boxes, turned with the model.
	contains( point ) {

		return this.entries.some( entry => {

			const kind = getKind( entry.kind );
			if ( kind?.solid === false || entry.pivot.userData.hidden ) return false;
			entry.pivot.updateWorldMatrix( true, false );
			entry.pivot.worldToLocal( _local.copy( point ) );
			if ( ! entry.footprint.containsPoint( _local ) ) return false;
			// A row's box is mostly the space between its copies.
			return kind?.contains ? kind.contains( entry, _local ) : true;

		} );

	}

	remove( entry ) {

		const index = this.entries.indexOf( entry );
		if ( index === - 1 ) return;
		this.entries.splice( index, 1 );
		if ( entry.pivot.userData.hidden ) this.hiddenCount --;
		this.group.remove( entry.pivot );
		dispose( entry.pivot );
		this.dispatchEvent( { type: 'remove', entry } );

	}

	// Change a kind's params (an area's size, a stockpile's material...) and rebuild it.
	setParams( entry, params ) {

		const kind = getKind( entry.kind );
		if ( ! kind ) return;
		entry.params = kindParams( kind, { ...entry.params, ...params } );
		const old = entry.pivot.children[ 0 ];
		entry.pivot.remove( old );
		dispose( old );
		const content = kind.build( entry.params );
		useFastRaycast( content );
		entry.footprint = new Box3().setFromObject( content );
		drawnAfterGround( content );
		entry.pivot.add( content );
		this.apply( entry );

	}

	// Build mode is on while the library sidebar is open; kinds marked buildOnly show only then.
	setBuildMode( on ) {

		this.buildMode = on;
		for ( const entry of this.entries ) this.showOrHide( entry );
		this.dispatchEvent( { type: 'buildmode', on } );

	}

	// Whether an entry is kept out of view: hidden by hand or concealed (see the top of the class).
	// What's being placed always shows.
	isHidden( entry ) {

		if ( entry.placing || entry.driving ) return false;
		return entry.hidden || !! this.concealed?.( entry );

	}

	// Hide an entry by hand, or show it again. It's saved like that.
	setHidden( entry, hidden ) {

		if ( entry.hidden === hidden ) return;
		entry.hidden = hidden;
		this.dispatchEvent( { type: 'hide', entry } );
		this.refreshHidden( [ entry ] );

	}

	// Lock an entry in the editor, or unlock it. It's saved like that.
	setLocked( entry, locked ) {

		if ( entry.locked === locked ) return;
		entry.locked = locked;
		this.dispatchEvent( { type: 'lock', entry } );

	}

	// Put an entry on a drawing layer (an id), or on none (null). It's saved like that.
	setLayer( entry, layer ) {

		const value = typeof layer === 'string' && layer ? layer : null;
		if ( entry.layer === value ) return;
		entry.layer = value;
		this.dispatchEvent( { type: 'layer', entry } );
		this.refreshHidden( [ entry ] );

	}

	// Put an entry in construction phases ({ from, to }, phase ids), or in every phase (null). It's
	// saved like that.
	setPhases( entry, phases ) {

		const value = normaliseRange( phases );
		if ( JSON.stringify( entry.phases ) === JSON.stringify( value ) ) return;
		entry.phases = value;
		this.dispatchEvent( { type: 'phases', entry } );
		this.refreshHidden( [ entry ] );

	}

	// Whether an entry is on a locked drawing layer, or of a locked kind (see the constructor).
	isLayerLocked( entry ) {

		return !! this.layerLocked?.( entry );

	}

	// Work out again which entries are drawn, after `concealed` changes what it says.
	refreshHidden( entries = this.entries ) {

		let changed = false;
		for ( const entry of entries ) changed = this.showOrHide( entry ) || changed;
		if ( changed ) this.dispatchEvent( { type: 'visibility' } );

	}

	// Draw the entry or not, as build mode and hiding say. True if whether it's hidden changed.
	showOrHide( entry ) {

		const { pivot } = entry;
		const hidden = this.isHidden( entry );
		const kind = getKind( entry.kind );
		// A buildOnly kind can keep part of itself in view outside build mode (a flatten area's
		// gravel): then only its parts marked userData.buildOnly (the red box) come and go.
		const partly = !! kind?.buildOnly && !! kind.shownOutsideBuild?.( entry.params );
		pivot.visible = ! hidden && ( ! kind?.buildOnly || this.buildMode || partly );
		if ( kind?.buildOnly ) pivot.traverse( o => {

			if ( o.userData.buildOnly ) o.visible = this.buildMode || ! partly;

		} );
		if ( !! pivot.userData.hidden === hidden ) return false;
		pivot.userData.hidden = hidden;
		this.hiddenCount += hidden ? 1 : - 1;
		return true;

	}

	// Whether anything placed changes how Google's mesh is drawn.
	altersMap() {

		return this.entries.some( entry => getKind( entry.kind )?.altersMap );

	}

	moveTo( entry, position, heading ) {

		const { east, north } = localToEnu( position );
		entry.state.east = round( east );
		entry.state.north = round( north );
		if ( heading !== undefined ) entry.state.heading = round( heading );
		this.apply( entry );

	}

	// An item's id, for what's linked to it (a markup pinned to it, a trench's end at a manhole): given
	// one the first time it's asked for (an i and 8 letters or digits), and saved with it from then on
	// (the 'id' event: layout.js saves).
	idOf( entry ) {

		if ( ! entry.id ) {

			entry.id = `i${ Math.random().toString( 36 ).slice( 2, 10 ).padEnd( 8, '0' ) }`;
			this.dispatchEvent( { type: 'id', entry } );

		}

		return entry.id;

	}

	toConfig( entry ) {

		const { state } = entry;
		// A kind may leave params at their defaults out of what's saved (kinds.js save), so layouts
		// saved before it had them save again as they were.
		const kind = getKind( entry.kind );
		const params = kind?.save ? kind.save( entry.params ) : { ...entry.params };
		const config = {
			name: state.name,
			...( entry.kind ? { kind: entry.kind, params } : entry.procedural ? { procedural: entry.procedural } : { url: entry.url } ),
			// To the millimetre (and a hundredth of a degree): what's typed or snapped exactly
			// (precision.js) is saved as it is.
			east: mm( state.east ),
			north: mm( state.north ),
			up: state.snap ? null : mm( state.up ),
			heading: round( state.heading ),
			scale: state.scale,
		};
		if ( entry.parked ) {

			const { rise, pitch, roll } = entry.parked;
			config.parked = { rise, pitch, roll };

		}

		if ( ! entry.recenter ) config.recenter = false;
		if ( entry.front ) config.front = entry.front;
		if ( entry.hidden ) config.hidden = true;
		if ( entry.locked ) config.locked = true;
		if ( entry.keep?.length ) config.keep = entry.keep.map( k => ( { ...k } ) );
		if ( entry.layer ) config.layer = entry.layer;
		if ( entry.phases ) config.phases = { ...entry.phases };
		if ( entry.pivotAhead ) config.pivot = { ahead: round( entry.pivotAhead * state.scale ) };
		if ( entry.library && ! entry.kind ) config.library = entry.library;
		if ( entry.id ) config.id = entry.id;
		return config;

	}

}

// Layouts saved before kinds existed stored flatten areas as { zone: { width, length } }.
function upgradeConfig( config ) {

	if ( ! config.zone ) return config;
	const { zone, library, ...rest } = config;
	return { ...rest, kind: 'flatten-zone', params: { ...zone } };

}

// What's placed is drawn after the ground and a flatten area's surface (draw-order.js).
export { PLACED_ORDER, drawnAfterGround };

// Whether an object is part of a hidden entry (see showOrHide).
function inHidden( object ) {

	for ( let o = object; o; o = o.parent ) if ( o.userData.hidden ) return true;
	return false;

}

function dispose( object ) {

	object.traverse( o => {

		// A row draws its copies as instances (rows.js): their matrices go too, but the item's own
		// geometry is shared by every row of it and stays.
		if ( o.isInstancedMesh ) o.dispose();
		if ( ! o.geometry?.userData.shared ) o.geometry?.dispose();
		// Built-in pieces share materials between copies; those stay.
		const materials = Array.isArray( o.material ) ? o.material : [ o.material ];
		materials.forEach( m => m && ! m.userData.shared && m.dispose() );

	} );

}

function round( v ) {

	return Math.round( v * 100 ) / 100;

}

function mm( v ) {

	return Math.round( v * 1000 ) / 1000 + 0;

}
