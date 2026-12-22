// The country past a built place's square: the squares next to it, fetched and worked out in the
// background (place-worker.js) as the car or the plane nears them, and drawn lighter than the first
// (the ground, the streets and the buildings; nothing planted or set out), so the drive carries on
// over the edge with no loading screen. Each square is moved down exactly as the first one's nearest
// spot was, so the ground meets at the joins; those far behind are let go.
import { Vector3 } from 'three';
import { useFastRaycast } from '../../raycast.js';
import { buildOutskirt, roadGrid } from './build.js';
import { buildPlace } from './place.js';
import { tileCity } from './tiles.js';

const R = 6371008.8;
// How far (m) past where a square is asked for it's kept, so turning round at its edge doesn't fetch it again.
const KEEP = 350;
// The most the squares' shapes may take together (MB): midtown Manhattan's are over 100 MB for 2 km,
// and iPhone Safari kills a page somewhere past 1 GB, the first square, the rides and pictures included.
// Over it the furthest go first, and nothing new that far off is asked for until there's room.
const ROOM = { small: 170, large: 520 };
// Never let go for room (m): what's this near is what you see and drive on.
const NEAR = 250;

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

// Which squares to let go of ({ far, bytes } each), and how far out to ask for new ones from now on
// (`limit`, kept from call to call): everything past `reach` + KEEP, then the furthest while they're over `room`.
export function letGo( squares, reach, room, limit = Infinity ) {

	const gone = squares.filter( s => s.far > reach + KEEP );
	const kept = squares.filter( s => s.far <= reach + KEEP ).sort( ( a, b ) => b.far - a.far );
	let bytes = kept.reduce( ( sum, s ) => sum + s.bytes, 0 );
	if ( bytes < room * 0.6 ) limit = Infinity;
	while ( bytes > room && kept.length && kept[ 0 ].far > NEAR ) {

		const furthest = kept.shift();
		bytes -= furthest.bytes;
		limit = Math.min( limit, Math.max( NEAR, furthest.far * 0.7 ) );
		gone.push( furthest );

	}

	return { gone, limit };

}

// data: the first square (place.js's city); shared: its ground materials by mesh name (the
// weather's wet and snow reach the new squares through them); decodeElevation: for building on the
// page where a worker can't be had; tight: hold half as much (the browser ran out of memory before); plant( city, heightAt, roadsNear ): its trees, shrubs and rocks
// (props.js's, thinned as the first square's), or nothing.
export function createOutskirts( { data, scene, look = null, shared = {}, shadows = false, flat = new Set(), small = false, tight = false, decodeElevation = null, plant = null } ) {

	const H = data.size[ 0 ] / 2, [ lat0, lon0 ] = data.origin, cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	// The squares' side: about 2 km (1.2 on a phone, so less is held that's out of sight), a whole share
	// of the first one's (so they fit round it), on its grid.
	let k = Math.max( 1, Math.round( H / ( small ? 600 : 1000 ) ) );
	while ( k > 1 && ( H / k ) % data.ground.spacing > 1e-6 ) k --;
	const S = 2 * H / k;
	const g = data.ground;
	const shift = { columns: g.columns, rows: g.rows, spacing: g.spacing, half: H, values: g.moved };
	const tiles = new Map(); // 'i,j' -> { i, j, dx, dy, state: 'making' | 'ready' | 'failed', ... }
	let ready = [], colliders = [], busy = false, gone = false, last = - Infinity, id = 0, limit = Infinity;
	const room = ( small ? ROOM.small : ROOM.large ) * ( tight ? 0.5 : 1 ) * 1048576;
	const local = new Vector3();

	// The map's part, in a worker; on the page itself where that fails.
	let worker = null, workerDead = false;
	const asked = new Map();
	const fetchSquare = ask => new Promise( ( resolve, reject ) => {

		if ( ! worker && ! workerDead ) try {

			worker = new Worker( new URL( './place-worker.js', import.meta.url ), { type: 'module' } );
			worker.onmessage = ( { data: answer } ) => {

				const waiting = asked.get( answer.id );
				asked.delete( answer.id );
				if ( answer.error ) waiting?.reject( new Error( answer.error ) ); else waiting?.resolve( answer.city );

			};
			worker.onerror = () => {

				workerDead = true;
				worker = null;
				for ( const [ , waiting ] of asked ) waiting.retry();
				asked.clear();

			};
			worker.postMessage( { core: { cos, shift, region: data.region } } );

		} catch { workerDead = true; worker = null; }

		const here = () => buildPlace( { lat: ask.lat, lon: ask.lon, half: ask.half, name: 'Outskirts', decodeElevation, cos, region: data.region, shift: { ...shift, dx: - ask.dx, dy: - ask.dy } } ).then( made => resolve( made.city ), reject );
		if ( ! worker ) { here(); return; }
		const n = ++ id;
		asked.set( n, { resolve, reject, retry: here } );
		worker.postMessage( { id: n, ...ask } );

	} );

	const pause = () => new Promise( resolve => setTimeout( resolve, 40 ) );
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

		busy = true;
		const began = performance.now();
		try {

			const city = await fetchSquare( { lat: lat0 + tile.dy / R * 180 / Math.PI, lon: lon0 + tile.dx / ( R * cos ) * 180 / Math.PI, half: S / 2, dx: tile.dx, dy: tile.dy } );
			if ( gone || tile.dropped ) return;
			const fetched = performance.now() - began;
			const built = await buildOutskirt( city, { look, pause } );
			if ( gone || tile.dropped ) { built.group.traverse( o => o.geometry?.dispose() ); return; }
			const { group } = built;
			group.position.set( - tile.dx, 0, tile.dy );
			group.traverse( o => {

				if ( ! o.isMesh ) return;
				if ( shared[ o.name ] && ! Array.isArray( o.material ) ) o.material = shared[ o.name ];
				if ( shadows ) { o.receiveShadow = true; o.castShadow = ! flat.has( o.name ); }

			} );
			scene.add( group );
			group.updateMatrixWorld( true );
			await pause();
			tile.cull = tileCity( group, { skip: new Set( [ 'far', 'water' ] ) } );
			useFastRaycast( built.colliders );
			tile.roads = city.roads;
			tile.roadsNear = roadGrid( { roads: city.roads } );
			await pause();
			if ( gone || tile.dropped ) { scene.remove( group ); group.traverse( o => o.geometry?.dispose() ); return; }
			try {

				tile.props = plant?.( { ground: city.ground, origin: city.origin, props: {}, roads: [] }, built.heightAt, tile.roadsNear ) ?? null;
				// (props.js keeps its squares' matrices still: set here once, each from its parent's.)
				if ( tile.props ) { group.add( tile.props.group ); tile.props.group.traverse( o => o.updateWorldMatrix( false, false ) ); }

			} catch ( err ) { console.warn( 'City Drive: nothing planted', err?.message ?? err ); }

			Object.assign( tile, { state: 'ready', group, footprints: built.footprints, bytes: weightOf( group ), colliders: built.colliders, heightAt: built.heightAt, under: built.under, ground: city.ground, counts: { buildings: city.buildings.length, roads: city.roads.length, planted: tile.props?.count } } );
			list();
			console.info( 'City Drive: next area', JSON.stringify( { at: [ tile.i, tile.j ], side: S, fetched: Math.round( fetched ), all: Math.round( performance.now() - began ), ...tile.counts } ) );

		} catch ( err ) {

			tile.state = 'failed';
			tile.failed = performance.now();
			console.warn( 'City Drive: no next area', tile.i, tile.j, err?.message ?? err );

		} finally { busy = false; }

	}

	function drop( key, tile ) {

		tile.dropped = true;
		tiles.delete( key );
		if ( ! tile.group ) return;
		scene.remove( tile.group );
		// (The planted things' shapes are the kit's own, shared: only their lists of places go.)
		tile.group.traverse( o => o.isInstancedMesh ? o.dispose() : o.geometry?.dispose() );
		tile.props?.dispose?.();

	}

	return {
		side: S,
		get ready() { return ready; },
		// What the car's rays may hit past the first square.
		colliders: () => colliders,
		// The square under a spot, if it's built: its ground, and the spot in its own metres.
		under( east, north ) {

			const [ i, j ] = indexOf( east, north );
			if ( inCore( i, j ) ) return null;
			const tile = tiles.get( `${ i },${ j }` );
			return tile?.state === 'ready' ? { tile, east: east - tile.dx, north: north - tile.dy } : null;

		},
		heightAt( east, north ) {

			const found = this.under( east, north );
			return found ? found.tile.heightAt( found.east, found.north ) : null;

		},
		roadsNear( east, north, reach ) {

			const found = this.under( east, north );
			if ( ! found ) return false;
			return found.tile.roadsNear( found.east, found.north, reach );

		},
		// Each frame: asks for the squares the ride is coming to (the nearest to where it's heading
		// first, one at a time), lets go of those left far behind, and hides what's out of sight.
		update( { east, north, heading = 0, speed = 0, flying = false, driving = true, camera, range = 2200 } ) {

			for ( const tile of ready ) {

				local.set( camera.position.x + tile.dx, camera.position.y, camera.position.z - tile.dy );
				tile.group.visible = away( tile, - camera.position.x, camera.position.z ) < range + 200;
				if ( ! tile.group.visible ) continue;
				tile.cull.update( local, range );
				tile.props?.update( { position: local }, { active: false }, 0, east - tile.dx, north - tile.dy );

			}

			const now = performance.now();
			if ( ! driving || now - last < 300 ) return;
			last = now;
			const reach = Math.min( flying ? ( small ? 1800 : 2600 ) : Math.max( small ? 1000 : 1300, Math.abs( speed ) * 25 ), 2600 );
			const squares = [];
			for ( const [ key, tile ] of tiles ) if ( tile.state !== 'making' ) squares.push( { key, tile, far: away( tile, east, north ), bytes: tile.bytes ?? 0 } );
			const cut = letGo( squares, reach, room, limit );
			limit = cut.limit;
			for ( const { key, tile } of cut.gone ) drop( key, tile );
			// (So the frame's other parts, the car's rays among them, stop holding what's gone.)
			if ( cut.gone.length ) list();
			if ( busy ) return;
			const h = heading * Math.PI / 180, ae = east + Math.sin( h ) * reach * 0.5, an = north + Math.cos( h ) * reach * 0.5;
			const [ i0, j0 ] = indexOf( east, north ), span = Math.ceil( reach / S ) + 1;
			let best = null, bestD = Infinity;
			for ( let i = i0 - span; i <= i0 + span; i ++ ) for ( let j = j0 - span; j <= j0 + span; j ++ ) {

				if ( inCore( i, j ) ) continue;
				const key = `${ i },${ j }`, was = tiles.get( key );
				if ( was && ! ( was.state === 'failed' && now - was.failed > 20000 ) ) continue;
				const [ dx, dy ] = centre( i, j ), tile = { i, j, dx, dy, key };
				if ( away( tile, east, north ) > Math.min( reach, limit ) ) continue;
				const d = Math.hypot( dx - ae, dy - an );
				if ( d < bestD ) { bestD = d; best = tile; }

			}

			if ( ! best ) return;
			best.state = 'making';
			tiles.set( best.key, best );
			make( best );

		},
		dispose() {

			gone = true;
			worker?.terminate();
			for ( const [ key, tile ] of [ ...tiles ] ) drop( key, tile );
			list();

		},
	};

}
