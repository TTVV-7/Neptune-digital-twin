// The country past a built place's square: the squares next to it, fetched, worked out and shaped in the
// background (place-worker.js) as the car or the plane nears them, so the drive carries on over the edge
// with no loading screen. Each is planted as it's built, and what's only seen from close by (parked cars,
// shopfronts, flower beds) is set out as the ride comes near and put away behind it (dress.js).
// Each square is moved down exactly as the first one's nearest spot was, so the ground meets at the
// joins; those far behind are let go.
import { Group, Vector3 } from 'three';
import { useFastRaycast } from '../../raycast.js';
import { arriving } from './haze.js';
import { addLandmarks, buildOutskirt, roadGrid } from './build.js';
import { furnishSquare, plantSquare, rideIn } from './dress.js';
import { buildPlace } from './place.js';
import { BESIDE, makeBeside } from './square-maker.js';
import { slowly } from './slices.js';
import { raiseParts } from './square-shapes.js';
import { tileCity } from './tiles.js';
import { lotTest } from './car-parks.js';

const R = 6371008.8;
// How far (m) past where a square is asked for it's kept, so turning round at its edge doesn't fetch it again.
const KEEP = 350;
// The most the squares' shapes may take together (MB): midtown Manhattan's are over 100 MB for 2 km,
// and iPhone Safari kills a page somewhere past 1 GB, the first square, the rides and pictures included.
// Over it the furthest go first, and nothing new that far off is asked for until there's room.
const ROOM = { small: 170, large: 520 };
// How near the reach is behind the ride, of what it is ahead.
const BEHIND = 0.5;
// A square's a building's worth of shapes each (bytes), to reckon one by before any's been made.
const A_BUILDING = 26000;
// How long (s) a square takes to come out of the haze, and how long it's kept back for its trees (ms) unless it's near.
const FADE = 1.6, FOR_TREES = 3500;
// Never let go for room (m): what's this near is what you see and drive on.
const NEAR = 250;
// How near a square the ride has to be (m) for its close-up things to be set out, and how much further
// off they're put away again.
const FURNISH = { small: 200, large: 350 }, UNFURNISH = 250;

// The near things looked through each frame, in turn.
const NEAR_THINGS = [ [ 'yards', 'models' ], [ 'streetlife', 'shops', 'kerb' ], [ 'gardens', 'rooftops', 'fronts', 'entries', 'warehouseDoors', 'wagons', 'truckYards', 'homeYards', 'lotThings', 'mailBoxes', 'roadSigns', 'beach', 'soundWalls', 'ranges', 'rocks', 'golfThings', 'settlers', 'oilWells', 'quarries', 'zoo', 'racecourse', 'trades', 'works', 'power', 'worship', 'grounds', 'stands', 'platforms', 'sheds', 'services', 'openRoofs', 'gates', 'exitSigns', 'plots', 'poles', 'catenary', 'statues', 'windmills', 'pins', 'bulk', 'landings', 'breakwaters', 'weirs', 'streams', 'ditches' ] ];

// How far (m) from the ride a square is asked for. A phone waits till the ride's on its way to one: asked for
// from the middle of the first square, a ring of them was built as the page opened, some 250 MB of it, and
// iPhones closed the page. Till then the land out there is the plain land past it (wide-land.js).
export function reachOf( { small, flying, range, speed } ) {

	if ( flying ) return small ? 1800 : 2600;
	const fast = Math.abs( speed ) * 25;
	return Math.min( small ? Math.max( 500, fast ) : Math.max( 1300, range + 150, fast ), 2600 );

}

// The bytes a group's shapes hold, each array counted once.
export function weightOf( group ) {

	const seen = new Set();
	let bytes = 0;
	const add = array => { if ( array && ! seen.has( array.buffer ) ) { seen.add( array.buffer ); bytes += array.buffer.byteLength; } };
	group.traverse( o => {

		if ( o.isInstancedMesh ) { add( o.instanceMatrix.array ); add( o.instanceColor?.array ); return; }
		if ( ! o.geometry ) return;
		for ( const a of Object.values( o.geometry.attributes ) ) add( a.array ?? a.data?.array );
		add( o.geometry.index?.array );

	} );
	return bytes;

}

// Which squares to let go of ({ away, far, bytes } each: how far off it is, and `far`, the same with what's
// behind counted as further): everything past `reach` + KEEP, then the furthest while they're over `room`.
export function letGo( squares, reach, room ) {

	const gone = squares.filter( s => s.away > reach + KEEP );
	const kept = squares.filter( s => s.away <= reach + KEEP ).sort( ( a, b ) => b.far - a.far );
	let bytes = kept.reduce( ( sum, s ) => sum + s.bytes, 0 );
	while ( bytes > room && kept.length && kept[ 0 ].away > NEAR ) {

		const furthest = kept.shift();
		bytes -= furthest.bytes;
		gone.push( furthest );

	}

	return gone;

}

// Whether there's room for one more square ({ away, far, bytes }, its bytes as reckoned beforehand): as things are, or
// once those well further off are let go of. (Made all the same, it was let go of the moment it was done.)
export function hasRoom( next, squares, room ) {

	if ( next.away <= NEAR ) return true;
	const staying = squares.filter( s => s.far < next.far * 1.25 || s.away <= NEAR );
	return staying.reduce( ( sum, s ) => sum + s.bytes, next.bytes ) <= room;

}

// How far a spot (e east, n north of the ride) counts as being: what's behind counts as further, so what's
// asked for and kept is mostly what's ahead. `sides`: how much nearer the reach is behind than ahead (0 to 1).
export function farAs( away, e, n, heading, sides ) {

	const long = Math.hypot( e, n );
	if ( away <= NEAR || long < 1 ) return away;
	const h = heading * Math.PI / 180, ahead = ( e * Math.sin( h ) + n * Math.cos( h ) ) / long;
	const t = Math.min( 1, Math.max( 0, ( ahead + 0.3 ) / 0.9 ) );
	return away / ( sides + ( 1 - sides ) * t * t * ( 3 - 2 * t ) );

}

// data: the first square (place.js's city); shared: its ground materials by mesh name (the
// weather's wet and snow reach the new squares through them); decodeElevation: for building on the
// page where a worker can't be had; tight: hold half as much (the browser ran out of memory before);
// dress(): what the squares are dressed with, asked for as each is ({ kinds, wild, trees, models, crowd, grass, lights, onHit }: dress.js's, the
// last ones null till they've loaded), or nothing; arrivals: arrivals.js's, which brings each square into view a
// little at a time (all at once without it); prepare( group, shops ): a last
// change to a square's materials, before their shaders are made; onDrop( tile ): one let go of.
export function createOutskirts( { data, scene, look = null, shared = {}, shadows = false, flat = new Set(), small = false, tight = false, decodeElevation = null, dress = null, arrivals = null, prepare = null, onDrop = null, onColumn = null, places: askPlaces = null } ) {

	const H = data.size[ 0 ] / 2, [ lat0, lon0 ] = data.origin, cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	// The squares' side: about 1.3 km (so each is soon made, and less is held that's out of sight), a whole
	// share of the first one's (so they fit round it), on its grid.
	let k = Math.max( 1, Math.round( H / ( small ? 600 : 700 ) ) );
	while ( k > 1 && ( H / k ) % data.ground.spacing > 1e-6 ) k --;
	const S = 2 * H / k;
	const g = data.ground;
	const shift = { columns: g.columns, rows: g.rows, spacing: g.spacing, half: H, values: g.moved, wonder: data.wonder ?? null };
	const tiles = new Map(); // 'i,j' -> { i, j, dx, dy, state: 'making' | 'ready' | 'failed', ... }
	let hidden = false, ready = [], colliders = [], making = 0, dressing = false, gone = false, last = - Infinity, coming = null;
	// What each square made so far came to (bytes), and what the first would be if it were one of them.
	const known = new Map(), guess = Math.min( 6e7, ( data.buildings?.length ?? 1000 ) * A_BUILDING * S * S / ( 4 * H * H ) );
	const reckon = key => known.get( key ) ?? ( known.size ? [ ...known.values() ].reduce( ( a, b ) => a + b, 0 ) / known.size : guess );
	const room = ( small ? ROOM.small : ROOM.large ) * ( tight ? 0.5 : 1 ) * 1048576;
	const local = new Vector3(), camera0 = new Vector3();

	// Its map and its shapes, made in the background (square-maker.js); on the page itself where that can't be.
	const core = { cos, shift, region: data.region, kit: { region: data.region, styles: data.styles, origin: data.origin }, look };
	const makeSquare = async ask => {

		try {

			const { city, made } = await makeBeside( ask, core );
			return { city, raise: () => slowly( raiseParts( city, made, { look } ), { pause: async () => { await pause(); return true; } } ) };

		} catch ( err ) {

			if ( ! err.noWorker ) throw err;
			const { city } = await buildPlace( { lat: ask.lat, lon: ask.lon, half: ask.half, name: 'Outskirts', decodeElevation, cos, region: data.region, shift: { ...shift, dx: - ask.dx, dy: - ask.dy } } );
			return { city, raise: null };

		}

	};

	const pause = () => new Promise( resolve => setTimeout( resolve, 40 ) );
	// The same, false once the square's been let go of.
	const still = tile => async () => { await pause(); return ! gone && ! tile.dropped; };
	// Somewhere to put a square's things together, out of sight till they're all there.
	const holder = ( group, name ) => {

		const own = new Group();
		own.name = name;
		own.visible = ! arrivals;
		group.add( own );
		own.updateWorldMatrix( true, false );
		return own;

	};
	const centre = ( i, j ) => [ - H + ( i + 0.5 ) * S, - H + ( j + 0.5 ) * S ];
	const inCore = ( i, j ) => i >= 0 && i < k && j >= 0 && j < k;
	const indexOf = ( east, north ) => [ Math.floor( ( east + H ) / S ), Math.floor( ( north + H ) / S ) ];
	// How far a spot is from a square (0 inside it).
	const away = ( tile, east, north ) => Math.hypot( Math.max( 0, Math.abs( east - tile.dx ) - S / 2 ), Math.max( 0, Math.abs( north - tile.dy ) - S / 2 ) );
	const list = () => {

		ready = [ ...tiles.values() ].filter( tile => tile.state === 'ready' );
		colliders = ready.map( tile => tile.colliders );

	};

	async function make( tile ) {

		making ++;
		const began = performance.now();
		try {

			// (The businesses there, asked for along with it.)
			const places = askPlaces?.( { lat: lat0 + tile.dy / R * 180 / Math.PI, lon: lon0 + tile.dx / ( R * cos ) * 180 / Math.PI }, S * 0.71 ) ?? null;
			const { city, raise } = await makeSquare( { lat: lat0 + tile.dy / R * 180 / Math.PI, lon: lon0 + tile.dx / ( R * cos ) * 180 / Math.PI, half: S / 2, dx: tile.dx, dy: tile.dy } );
			if ( gone || tile.dropped ) return;
			const fetched = performance.now() - began;
			const built = raise ? await raise() : await buildOutskirt( city, { look, pause } );
			if ( raise ) { await addLandmarks( city, built.colliders, built.heightAt ); await pause(); }
			if ( gone || tile.dropped ) { built.group.traverse( o => o.geometry?.dispose() ); return; }
			const { group } = built;
			group.position.set( - tile.dx, 0, tile.dy );
			group.traverse( o => {

				if ( ! o.isMesh ) return;
				if ( shared[ o.name ] && ! Array.isArray( o.material ) ) o.material = shared[ o.name ];
				if ( shadows ) { o.receiveShadow = true; o.castShadow = ! flat.has( o.name ); }

			} );
			// (Not seen till it's ready to be: reveal().)
			group.visible = false;
			scene.add( group );
			group.updateMatrixWorld( true );
			await pause();
			tile.cull = tileCity( group, { skip: new Set( [ 'far', 'water', 'stand', 'platform', 'shed', 'shed-glass', 'service', 'service-name', 'bulk', 'landing' ] ), purse: arrivals?.purse } );
			useFastRaycast( built.colliders );
			const roadsNear = roadGrid( { roads: city.roads, trams: city.trams } );
			await pause();
			prepare?.( group );
			await arrivals?.ready( group, still( tile ) );
			if ( gone || tile.dropped ) { scene.remove( group ); group.traverse( o => o.geometry?.dispose() ); return; }
			// (Driven on from here: what's planted comes up along the streets a moment later.)
			Object.assign( tile, { state: 'ready', group, airport: city.airport ?? null, dogRuns: city.plots?.runs ?? null, zoo: city.zoo ?? null, roads: city.roads, stairs: city.stairs, lanes: city.lanes ?? null, names: city.names ?? city.street?.names ?? null, roadsNear, onLot: lotTest( city.lots ), footprints: built.footprints, bytes: weightOf( group ), colliders: built.colliders, heightAt: built.heightAt, under: built.under, ground: city.ground, counts: { buildings: city.buildings.length, roads: city.roads.length }, since: performance.now() } );
			known.set( tile.key, tile.bytes );
			list();
			const kit = dress?.();
			tile.planting = !! kit?.kinds;
			if ( kit?.kinds ) try {

				const square = { city, footprints: built.footprints, at: built.heightAt, onWalk: built.onWalk, crossings: built.crossings, under: built.under, roadsNear, town: built.paving };
				const planted = await plantSquare( square, { ...kit, look, shadows, parent: holder( group, 'planted' ), pause: still( tile ), places } );
				if ( ! planted ) return;
				Object.assign( tile, { square, planted, props: planted.props, bytes: weightOf( group ) } );
				known.set( tile.key, tile.bytes );
				if ( planted.sports?.solid ) { tile.colliders.add( planted.sports.solid ); planted.sports.solid.updateWorldMatrix( true, false ); useFastRaycast( planted.sports.solid ); }
				if ( planted.airport?.solid ) { tile.colliders.add( planted.airport.solid ); planted.airport.solid.updateWorldMatrix( true, false ); useFastRaycast( planted.airport.solid ); }
				tile.planting = false;
				tile.lit = kit.lights?.join( { lamps: planted.lamps, at: built.heightAt, dx: tile.dx, dy: tile.dy } ) ?? null;
				if ( tile.lit?.heads ) { group.add( tile.lit.heads ); tile.lit.heads.updateWorldMatrix( false, false ); }
				Object.assign( tile.counts, { planted: planted.props.count, took: planted.took } );
				await arrivals?.unveil( group.getObjectByName( 'planted' ), still( tile ) );

			} catch ( err ) { console.warn( 'City Drive: nothing planted', err?.message ?? err ); } finally { tile.planting = false; }

			console.info( 'City Drive: next area', JSON.stringify( { at: [ tile.i, tile.j ], side: S, fetched: Math.round( fetched ), all: Math.round( performance.now() - began ), ...tile.counts } ) );

		} catch ( err ) {

			if ( gone || tile.dropped ) return;
			tile.state = 'failed';
			tile.failed = performance.now();
			console.warn( 'City Drive: no next area', tile.i, tile.j, err?.message ?? err );

		} finally { making --; }

	}

	// A square let into view, out of the haze (haze.js), once its trees are there to be seen with it: sooner
	// where the ride's nearly at it. One at a time.
	function reveal( tile, off, now, dt ) {

		if ( ! tile.shown && ! coming && ( ! tile.planting || off < NEAR * 1.6 || now - tile.since > FOR_TREES ) ) {

			tile.shown = 0.001;
			coming = tile;

		}

		if ( coming !== tile ) return;
		tile.shown = Math.min( 1, tile.shown + Math.min( dt, 0.1 ) / ( off < NEAR ? 0.4 : FADE ) );
		arriving.set( - tile.dx, tile.dy, S / 2, tile.shown );
		if ( tile.shown === 1 ) coming = null;

	}

	// Its close-up things (dress.js's furnishSquare), set out while the ride's near.
	async function furnish( tile ) {

		const kit = dress();
		dressing = true;
		tile.dressing = 'on';
		const hung = holder( tile.group, 'near things' );
		try {

			const made = await furnishSquare( tile.square, tile.planted, { ...kit, look, small, shadows, walk: shared.sidewalks, parent: hung, dx: tile.dx, dy: tile.dy, pause: still( tile ) } );
			if ( ! made ) return;
			tile.near = made;
			// (What a car runs into, the steps up to the doors, and what it goes down: a street's stairs.)
			for ( const solid of [ made.fronts?.solid, made.streetlife?.solid, made.stands?.solid, made.platforms?.solid, made.sheds?.solid, made.openRoofs?.solid, made.services?.solid, made.bulk?.solid, made.wagons?.solid, made.truckYards?.solid, made.beach?.solid, made.soundWalls?.solid, made.ranges?.solid, made.settlers?.solid, made.oilWells?.solid, made.quarries?.solid, made.zoo?.solid, made.racecourse?.solid, made.rocks?.solid, made.trades?.solid, made.landings?.solid, made.breakwaters?.solid, made.exitSigns?.solid ] ) if ( solid ) { tile.colliders.add( solid ); solid.updateWorldMatrix( true, false ); useFastRaycast( solid ); }
			tile.shopLit = kit.lights?.join( { shops: made.shops?.lights ?? [], at: tile.heightAt, dx: tile.dx, dy: tile.dy } ) ?? null;
			tile.dressed = { bytes: weightOf( made.group ) + ( made.lawn?.bytes ?? 0 ) + ( made.shops?.bytes ?? 0 ), took: made.took };
			tile.bytes += tile.dressed.bytes;
			tile.dressing = 'done';
			tile.hung = hung;
			list();
			prepare?.( null, made.shops );
			await arrivals?.unveil( hung, async () => await still( tile )() && tile.near === made );

		} catch ( err ) { tile.dressing = 'failed'; console.warn( 'City Drive: next area left plain', err?.message ?? err ); } finally { dressing = false; }

	}

	function unfurnish( tile ) {

		if ( ! tile.near ) return;
		tile.shopLit?.leave();
		for ( const solid of [ tile.near.fronts?.solid, tile.near.streetlife?.solid ] ) { solid?.removeFromParent(); solid?.traverse( o => o.geometry?.dispose() ); }
		tile.near.dispose();
		tile.hung.removeFromParent();
		tile.bytes -= tile.dressed.bytes;
		tile.near = tile.dressed = tile.shopLit = tile.dressing = null;

	}

	// What moves or comes and goes in the squares, by the camera and the ride in each one's own metres.
	const eye = { position: local };
	let turn = 0;
	function tend( tile, { east, north, dt, clock, driver, reachFar } ) {

		const { planted, near } = tile;
		if ( ! planted ) return;
		const ride = tile.ride ??= rideIn( driver, tile.dx, tile.dy ), e = east - tile.dx, n = north - tile.dy;
		if ( reachFar ) planted.props.reach.far = reachFar;
		planted.props.update( eye, ride, dt, e, n );
		planted.smash.update( ride, dt, e, n );
		planted.signals?.update( local, dt, clock );
		planted.airport?.update( local, driver.wind );
		for ( const up of [ planted.elevated, planted.overpasses ] ) if ( up ) { up.update( local ); onColumn?.( away( tile, east, north ) < 20 && ! ride.aircraft?.on ? up.hold( ride ) : 0 ); }
		// (The small things a part each frame, in turn, as main.js's showNear().)
		const jumped = ! tile.eye || tile.eye.distanceToSquared( local ) > 20 * 20 || tile.knocked !== planted.smash.version;
		( tile.eye ??= new Vector3() ).copy( local );
		tile.knocked = planted.smash.version;
		for ( const [ i, names ] of NEAR_THINGS.entries() ) if ( jumped || i === turn || tile.new !== near ) for ( const name of names ) ( name === 'yards' ? planted.yards : near?.[ name ] )?.update( local );
		tile.new = near;
		// (People only where the camera is: they'd not be seen from the next square.)
		if ( near?.walkers ) {

			near.walkers.group.visible = away( tile, - camera0.x, camera0.z ) < 60;
			if ( near.walkers.group.visible ) near.walkers.update( local, dt, ride, { clock } );
			if ( near.cyclists && ( near.cyclists.group.visible = near.walkers.group.visible ) ) near.cyclists.update( local, dt, ride, clock );
			if ( near.skiers && ( near.skiers.group.visible = away( tile, - camera0.x, camera0.z ) < 300 ) ) near.skiers.update( local, dt, ride );

		}

	}

	function drop( key, tile ) {

		tile.dropped = true;
		if ( coming === tile ) { coming = null; arriving.w = 1; }
		tiles.delete( key );
		if ( ! tile.group ) return;
		unfurnish( tile );
		tile.lit?.leave();
		onDrop?.( tile );
		scene.remove( tile.group );
		// (The planted things' shapes are the kit's own, shared: only their lists of places go.)
		tile.group.traverse( o => o.isInstancedMesh ? o.dispose() : o.geometry?.dispose() );
		tile.planted?.dispose();

	}

	return {
		side: S,
		get ready() { return ready; },
		// Those in view, or coming into it.
		get shown() { return hidden ? [] : ready.filter( tile => tile.shown ); },
		// The dealers' and libraries' names and lights, after dark.
		glow( much ) { for ( const tile of ready ) for ( const material of tile.near?.trades?.glowing ?? [] ) material.emissiveIntensity = much; },
		// What the car's rays may hit past the first square.
		colliders: () => colliders,
		// The square under a spot, if it's built: its ground, and the spot in its own metres.
		under( east, north ) {

			const [ i, j ] = indexOf( east, north );
			if ( inCore( i, j ) ) return null;
			const tile = tiles.get( `${ i },${ j }` );
			return tile?.state === 'ready' ? { tile, east: east - tile.dx, north: north - tile.dy } : null;

		},
		// The grass plot under a spot, once it's set out.
		lawn( east, north ) { return this.under( east, north )?.tile.near?.lawn ?? null; },
		// The parked cars set out, for their shadows (car-shadows.js).
		get parked() { return ready.filter( tile => tile.near?.models?.parked ).map( tile => ( { squares: tile.near.models.parked, dx: tile.dx, dy: tile.dy } ) ); },
		heightAt( east, north ) {

			const found = this.under( east, north );
			return found ? found.tile.heightAt( found.east, found.north ) : null;

		},
		roadsNear( east, north, reach ) {

			const found = this.under( east, north );
			if ( ! found ) return false;
			return found.tile.roadsNear( found.east, found.north, reach ) || !! found.tile.onLot?.( found.east, found.north );

		},
		// Each frame: asks for the squares the ride is coming to (the nearest first, what's ahead
		// before what's behind, one or two at a time), lets go of those left far behind, and hides what's out of sight.
		// high: none of them are drawn, asking: whether more are asked for (wide-land.js).
		update( { east, north, heading = 0, speed = 0, flying = false, driving = true, camera, range = 2200, driver = null, dt = 0, from = { east, north }, clock = 0, reachFar = 0, high = false, asking = true } ) {

			hidden = high;
			camera0.copy( camera.position );
			turn = ( turn + 1 ) % NEAR_THINGS.length;
			for ( const tile of ready ) {

				local.set( camera.position.x + tile.dx, camera.position.y, camera.position.z - tile.dy );
				reveal( tile, away( tile, east, north ), performance.now(), dt );
				tile.group.visible = ! high && !! tile.shown && away( tile, - camera.position.x, camera.position.z ) < range + 200;
				if ( ! tile.group.visible ) continue;
				tile.cull.update( local, range );
				if ( driver ) tend( tile, { ...from, dt, clock, driver, reachFar } );

			}

			const now = performance.now();
			if ( ! driving || now - last < 300 ) return;
			last = now;
			// (Past where the haze closes, so a square's there before it could be seen.)
			const reach = reachOf( { small, flying, range, speed } );
			const sides = flying ? 1 : BEHIND, farOf = ( tile, off ) => farAs( off, tile.dx - east, tile.dy - north, heading, sides );
			const squares = [];
			for ( const [ key, tile ] of tiles ) if ( tile.state !== 'making' ) { const off = away( tile, east, north ); squares.push( { key, tile, away: off, far: farOf( tile, off ), bytes: tile.bytes ?? 0 } ); }
			const cut = letGo( squares, reach, room );
			for ( const { key, tile } of cut ) drop( key, tile );
			// (So the frame's other parts, the car's rays among them, stop holding what's gone.)
			if ( cut.length ) list();
			// The close-up things: put away behind, and set out in the nearest square that hasn't any.
			// (Not flown over at speed: they'd be behind before they're out.)
			const out = small ? FURNISH.small : FURNISH.large;
			for ( const tile of ready ) if ( away( tile, east, north ) > out + UNFURNISH ) unfurnish( tile );
			if ( ! high && ! dressing && ! ( flying && Math.abs( speed ) > 70 ) && dress?.()?.models ) {

				const next = ready.filter( tile => tile.planted && ! tile.dressing && away( tile, east, north ) < out ).sort( ( a, b ) => away( a, east, north ) - away( b, east, north ) )[ 0 ];
				if ( next ) furnish( next );

			}

			if ( ! asking || making >= BESIDE ) return;
			const [ i0, j0 ] = indexOf( east, north ), span = Math.ceil( reach / S ) + 1;
			let best = null, bestD = Infinity, next = null;
			for ( let i = i0 - span; i <= i0 + span; i ++ ) for ( let j = j0 - span; j <= j0 + span; j ++ ) {

				if ( inCore( i, j ) ) continue;
				const key = `${ i },${ j }`, was = tiles.get( key );
				if ( was && ! ( was.state === 'failed' && now - was.failed > 20000 ) ) continue;
				const [ dx, dy ] = centre( i, j ), tile = { i, j, dx, dy, key };
				const off = away( tile, east, north ), far = farOf( tile, off );
				if ( far > reach ) continue;
				// (Of two as far off, the one more nearly ahead.)
				const d = far + Math.hypot( dx - east, dy - north ) * 0.05;
				if ( d < bestD ) { bestD = d; best = tile; next = { away: off, far, bytes: reckon( key ) }; }

			}

			if ( ! best || ! hasRoom( next, [ ...squares.filter( s => ! s.tile.dropped ), ...[ ...tiles.values() ].filter( tile => tile.state === 'making' ).map( tile => ( { away: 0, far: 0, bytes: reckon( tile.key ) } ) ) ], room ) ) return;
			best.state = 'making';
			tiles.set( best.key, best );
			make( best );

		},
		dispose() {

			gone = true;
			for ( const [ key, tile ] of [ ...tiles ] ) drop( key, tile );
			list();

		},
	};

}
