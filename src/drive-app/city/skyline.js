// The city further off than its streets are drawn: every building worth seeing from there as a plain block of
// its size and colour, out to a few km, so there's always a skyline ahead and a square's real buildings
// (outskirts.js) come up out of what already stood there.
// Its blocks come from the open map's building tiles: made ahead of time into small files
// (skyline-files.js), or read here off the page's thread (?skyline=1: place-worker.js calls blocksIn).
// They're drawn a cell of the outskirts' grid at a time, and each cell is one instanced box: 76 bytes a
// building, against some 26,000 for a real one.
import { calmed } from './calmed.js';
import { farWindows } from './far-windows.js';
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';

const R = 6371008.8, Z = 14;
// How far out (m) it goes, and the least a building has to be for a block (m high, or m2 of ground).
const REACH = { small: 3000, large: 4500 }, LEAST = { small: { high: 15, area: 900 }, large: { high: 9, area: 400 } };
// What a building's taken to be where the map doesn't say (m).
const USUAL = 7;
// A block's numbers: east, north, along, across (m), turn (radians), height, colour.
export const PER = 7;

// A map tile's buildings as blocks, in metres from [ lat0, lon0 ]. read( x, y ): the tile's layers ( vector tile );
// heightOf: place.js's.
export function blocksOf( layers, x, y, { lat0, lon0, cos, small, heightOf } ) {

	const out = [], least = small ? LEAST.small : LEAST.large, n = 2 ** Z;
	for ( const name of [ 'building', 'building_part' ] ) {

		const L = layers[ name ];
		for ( let i = 0; i < ( L?.length ?? 0 ); i ++ ) {

			const f = L.feature( i ), p = f.properties;
			// (One mapped in parts is those: its outline's as high as the highest.)
			if ( f.type !== 3 || p.is_underground || name === 'building' && p.has_parts ) continue;
			const high = heightOf( p ) ?? USUAL;
			const ring = f.loadGeometry()[ 0 ], E = L.extent;
			// (One that crosses a tile's edge is in both: it's the tile's that its first corner's in.)
			if ( ! ring || ring.length < 4 || ring[ 0 ].x < 0 || ring[ 0 ].x >= E || ring[ 0 ].y < 0 || ring[ 0 ].y >= E ) continue;
			const at = ring.map( q => [ ( ( x + q.x / E ) / n * 360 - 180 - lon0 ) * Math.PI / 180 * R * cos, ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + q.y / E ) / n ) ) ) - lat0 * Math.PI / 180 ) * R ] );
			const block = boxed( at );
			if ( ! block || high < least.high && block[ 2 ] * block[ 3 ] < least.area ) continue;
			out.push( block[ 0 ], block[ 1 ], block[ 2 ], block[ 3 ], block[ 4 ], high, Number.parseInt( /^#[0-9a-f]{6}$/i.test( p.facade_color ?? '' ) ? p.facade_color.slice( 1 ) : '0', 16 ) );

		}

	}

	return out;

}

// How high (m) a building is likely to be by the ground it covers (m2), where the map doesn't say.
export const guessed = area => area < 350 ? 6.5 : area < 1200 ? 9 : area < 6000 ? 12 : 10;

// All of a map tile's buildings as blocks, the ones that cover most first: from-above.js's. tile: [ z, x, y ], x as it runs
// on past the date line; tileOf: as blocksIn's. (The smaller copies of the tiles, under z14, say nothing of a building but its outline.)
export async function tileBlocks( { tile: [ z, x, y ], lat0, lon0, cos }, tileOf, heightOf ) {

	const n = 2 ** z, got = await tileOf( z, ( x % n + n ) % n, y ), list = [], whole = z === Z;
	for ( const name of whole ? [ 'building', 'building_part' ] : [ 'building' ] ) {

		const L = got?.layers[ name ];
		for ( let i = 0; i < ( L?.length ?? 0 ); i ++ ) {

			const f = L.feature( i ), p = f.properties;
			if ( f.type !== 3 || p.is_underground || name === 'building' && p.has_parts ) continue;
			const ring = f.loadGeometry()[ 0 ], E = L.extent;
			if ( ! ring || ring.length < 4 || ring[ 0 ].x < 0 || ring[ 0 ].x >= E || ring[ 0 ].y < 0 || ring[ 0 ].y >= E ) continue;
			const block = boxed( ring.map( q => [ ( ( x + q.x / E ) / n * 360 - 180 - lon0 ) * Math.PI / 180 * R * cos, ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * ( y + q.y / E ) / n ) ) ) - lat0 * Math.PI / 180 ) * R ] ) );
			if ( ! block || block[ 2 ] * block[ 3 ] < 25 ) continue;
			list.push( [ ...block, ( whole ? heightOf( p ) : null ) ?? guessed( block[ 2 ] * block[ 3 ] ), Number.parseInt( /^#[0-9a-f]{6}$/i.test( p.facade_color ?? '' ) ? p.facade_color.slice( 1 ) : '0', 16 ) ] );

		}

	}

	list.sort( ( a, b ) => b[ 2 ] * b[ 3 ] - a[ 2 ] * a[ 3 ] );
	return { blocks: Float32Array.from( list.flat() ), bytes: got?.bytes ?? 0 };

}

// A ring's box, turned as its longest side is: [ east, north, along, across, turn ], drawn in until it's no bigger than the ring, so it doesn't stand out into the street.
export function boxed( ring ) {

	let long = 0, turn = 0, area = 0;
	for ( let i = 0; i + 1 < ring.length; i ++ ) {

		const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ i + 1 ], d = Math.hypot( bx - ax, by - ay );
		area += ( ( ax - ring[ 0 ][ 0 ] ) * ( by - ring[ 0 ][ 1 ] ) - ( bx - ring[ 0 ][ 0 ] ) * ( ay - ring[ 0 ][ 1 ] ) ) / 2;
		if ( d > long ) { long = d; turn = Math.atan2( by - ay, bx - ax ); }

	}

	const c = Math.cos( turn ), s = Math.sin( turn );
	let u0 = Infinity, u1 = - Infinity, v0 = Infinity, v1 = - Infinity;
	for ( const [ x, y ] of ring ) {

		const u = x * c + y * s, v = y * c - x * s;
		u0 = Math.min( u0, u ); u1 = Math.max( u1, u ); v0 = Math.min( v0, v ); v1 = Math.max( v1, v );

	}

	const along = u1 - u0, across = v1 - v0, fill = Math.abs( area ) / ( along * across );
	if ( ! ( along > 1 && across > 1 ) ) return null;
	const k = Math.sqrt( Math.min( 1, fill ) ), u = ( u0 + u1 ) / 2, v = ( v0 + v1 ) / 2;
	return [ u * c - v * s, u * s + v * c, along * k, across * k, turn ];

}

const tileX = lon => ( lon + 180 ) / 360 * 2 ** Z, tileY = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * 2 ** Z;

// The blocks of a square of ground ({ dx, dy, side }, m from [ lat0, lon0 ]): { blocks, bytes }. tileOf( z, x, y ):
// a map tile's { layers, bytes }. kept: the tiles' blocks read before (a Map), as a tile lies over several squares.
export async function blocksIn( { dx, dy, side, ...of }, tileOf, kept ) {

	const { lat0, lon0, cos } = of, lonAt = e => lon0 + e / ( R * cos ) * 180 / Math.PI, latAt = n => lat0 + n / R * 180 / Math.PI;
	const all = [], blocks = [];
	let bytes = 0;
	for ( let x = Math.floor( tileX( lonAt( dx - side / 2 ) ) ); x <= Math.floor( tileX( lonAt( dx + side / 2 ) ) ); x ++ ) for ( let y = Math.floor( tileY( latAt( dy + side / 2 ) ) ); y <= Math.floor( tileY( latAt( dy - side / 2 ) ) ); y ++ ) {

		const key = `${ x },${ y }`;
		if ( ! kept.has( key ) ) kept.set( key, tileOf( Z, x, y ).then( tile => { bytes += tile?.bytes ?? 0; return tile ? blocksOf( tile.layers, x, y, of ) : []; } ).catch( err => { kept.delete( key ); throw err; } ) );
		all.push( kept.get( key ) );

	}

	for ( const list of await Promise.all( all ) ) for ( let i = 0; i < list.length; i += PER ) {

		if ( Math.abs( list[ i ] - dx ) > side / 2 || Math.abs( list[ i + 1 ] - dy ) > side / 2 ) continue;
		for ( let k = 0; k < PER; k ++ ) blocks.push( list[ i + k ] );

	}

	return { blocks: Float32Array.from( blocks ), bytes };

}

// Greys and browns for those the map has no colour for.
export const PLAIN = [ 0x8d8a85, 0xa39d94, 0x7c7f84, 0x8f7a6b, 0xb0aaa0, 0x6f7780 ];

// The blocks but those where `skip( east, north )`.
export function leaveOut( blocks, skip ) {

	const left = [];
	for ( let i = 0; i < blocks.length; i += PER ) if ( ! skip( blocks[ i ], blocks[ i + 1 ] ) ) left.push( ...blocks.subarray( i, i + PER ) );
	return left.length === blocks.length ? blocks : Float32Array.from( left );

}

/**
 * @param half, side the first square's half side and the outskirts' squares' side (m)
 * @param ask( { dx, dy, side } ) => { blocks, bytes } (square-maker.js)
 * @param ground( east, north ) => the far country's height there (m), or null while there's none
 * @param ready( { traverse } ) => their shaders made, before they're drawn: a promise
 * @param shown() => outskirts.js's squares in view
 * @param skip( east, north ) => true where a famous tower's own shape stands instead (far-towers.js)
 */
export function createSkyline( { scene, half, side, small = false, ask, ground, shown, ready = async () => {}, skip = null } ) {

	const reach = small ? REACH.small : REACH.large;
	const box = new BoxGeometry( 1, 1, 1 ).translate( 0, 0.5, 0 );
	// (Without its underside: the sides are +x, -x, top, underside, +z, -z, six corners each.)
	box.setIndex( [ ...box.index.array ].filter( ( _, i ) => i < 18 || i >= 24 ) );
	box.clearGroups();
	const from = { value: 0 };
	// Two of them: `all`, and `past`, whose blocks nearer than `from` are left out: their real ones are drawn.
	const material = past => {

		const made = new MeshLambertMaterial();
		made.onBeforeCompile = shader => {

			if ( ! past ) return farWindows( shader );
			shader.uniforms.pastFrom = from;
			farWindows( shader, { declare: 'uniform float pastFrom;', more: 'if ( distance( mid, cameraPosition.xz ) < pastFrom ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );' } );

		};
		made.customProgramCacheKey = () => past ? 'skyline-past' : 'skyline';
		return made;

	};
	const all = material( false ), past = material( true );
	const cells = new Map(), count = { bytes: 0, blocks: 0, cells: 0 };
	let readied = null, busy = false, gone = false, last = - Infinity;
	const m = new Matrix4(), q = new Quaternion(), up = new Vector3( 0, 1, 0 ), at = new Vector3(), size = new Vector3(), colour = new Color();
	const away = ( cell, east, north ) => Math.hypot( Math.max( 0, Math.abs( east - cell.dx ) - side / 2 ), Math.max( 0, Math.abs( north - cell.dy ) - side / 2 ) );

	async function make( cell ) {

		busy = true;
		try {

			const { blocks: all_, bytes } = await ask( { dx: cell.dx, dy: cell.dy, side } );
			count.bytes += bytes;
			const blocks = skip ? leaveOut( all_, skip ) : all_;
			if ( gone || cell.dropped ) return;
			cell.made = true;
			const n = blocks.length / PER;
			if ( ! n ) return;
			const mesh = new InstancedMesh( box, all, n );
			for ( let i = 0; i < n; i ++ ) {

				const [ e, north, along, across, turn, high, hex ] = blocks.subarray( i * PER, i * PER + PER ), y = ground( e, north ) ?? 0;
				// (East is -x and north z: a turn from east toward north is one the same way round y. Its foot goes
				// well down, as the ground's only roughly known. A little within its own walls.)
				m.compose( at.set( - e, y - 12, north ), q.setFromAxisAngle( up, turn - Math.PI ), size.set( Math.max( 1, along - 0.8 ), high + 12, Math.max( 1, across - 0.8 ) ) );
				mesh.setMatrixAt( i, m );
				mesh.setColorAt( i, colour.set( hex ? calmed( `#${ hex.toString( 16 ).padStart( 6, '0' ) }` ) : PLAIN[ i % PLAIN.length ] ).multiplyScalar( 0.85 ) );

			}

			mesh.name = 'skyline';
			mesh.raycast = () => {};
			mesh.matrixAutoUpdate = false;
			mesh.computeBoundingSphere();
			mesh.visible = false;
			// (Both materials' shaders, with the first of them.)
			await ( readied ??= Promise.resolve( ready( { traverse: fn => [ mesh, Object.create( mesh, { material: { value: past } } ) ].forEach( fn ) } ) ).catch( () => {} ) );
			if ( gone || cell.dropped ) { mesh.dispose(); return; }
			scene.add( mesh );
			cell.mesh = mesh;
			count.blocks += n;
			count.cells ++;

		} catch ( err ) {

			cell.failed = performance.now();
			console.warn( 'City Drive: no skyline', err?.message ?? err );

		} finally { busy = false; }

	}

	function drop( key, cell ) {

		cell.dropped = true;
		cells.delete( key );
		if ( ! cell.mesh ) return;
		scene.remove( cell.mesh );
		count.blocks -= cell.mesh.count;
		count.cells --;
		cell.mesh.dispose();

	}

	return {
		// Set while they're left out ( a slow phone or computer: main.js's steps ).
		off: false,
		reach, count, materials: [ all, past ],
		// Whether a square's ( "i,j" ) blocks stand.
		has( key ) { return ! this.off && !! cells.get( key )?.mesh; },
		// Each frame: range, how far the real buildings are drawn (m).
		update( { east, north, heading = 0, camera, range } ) {

			if ( this.off ) {

				for ( const cell of cells.values() ) if ( cell.mesh ) cell.mesh.visible = false;
				return;

			}

			from.value = range;
			const real = new Set( shown().filter( tile => tile.shown === 1 ).map( tile => `${ tile.i },${ tile.j }` ) ), ce = - camera.position.x, cn = camera.position.z;
			for ( const cell of cells.values() ) if ( cell.mesh ) {

				// (Whole while its square hasn't come, else only what's past where that one's drawn.)
				const stands = cell.core || real.has( cell.key );
				cell.mesh.material = stands ? past : all;
				cell.mesh.visible = ! stands || Math.hypot( Math.abs( ce - cell.dx ) + side / 2, Math.abs( cn - cell.dy ) + side / 2 ) > range;

			}

			const now = performance.now();
			if ( now - last < 200 || ground( 0, 0 ) === null ) return;
			last = now;
			for ( const [ key, cell ] of [ ...cells ] ) if ( ( cell.made || cell.failed ) && ( away( cell, east, north ) > reach + 600 || now - cell.failed > 20000 ) ) drop( key, cell );
			if ( busy ) return;
			const h = heading * Math.PI / 180, ie = Math.floor( ( east + half ) / side ), jn = Math.floor( ( north + half ) / side ), span = Math.ceil( reach / side );
			let best = null, least = Infinity;
			for ( let i = ie - span; i <= ie + span; i ++ ) for ( let j = jn - span; j <= jn + span; j ++ ) {

				const key = `${ i },${ j }`;
				if ( cells.has( key ) ) continue;
				const cell = { i, j, key, dx: - half + ( i + 0.5 ) * side, dy: - half + ( j + 0.5 ) * side }, off = away( cell, east, north );
				if ( off > reach ) continue;
				// What's ahead first.
				const e = cell.dx - east, n = cell.dy - north, ahead = ( e * Math.sin( h ) + n * Math.cos( h ) ) / Math.max( 1, Math.hypot( e, n ) );
				const d = off * ( ahead > 0.3 ? 1 : 2 );
				if ( d < least ) { least = d; best = cell; }

			}

			if ( ! best ) return;
			best.core = Math.abs( best.dx ) < half && Math.abs( best.dy ) < half;
			cells.set( best.key, best );
			make( best );

		},
		dispose() {

			gone = true;
			for ( const [ key, cell ] of [ ...cells ] ) drop( key, cell );
			box.dispose();
			all.dispose();
			past.dispose();

		},
	};

}
