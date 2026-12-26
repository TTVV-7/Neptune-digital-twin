// The buildings below, flown over high or fast: only them, as plain blocks (skyline.js's), on the simple land
// (wide-land.js). None of it asks our server: the open map keeps smaller copies of its building tiles, fewer and
// bigger buildings each, and one of those does for 50 km2 far off (z12) or 12 km2 nearer (z13). They don't say how
// high a building is, so those are guessed by their size; near and slow the full tiles are read, with real heights.
// They stand in cells, a z14 tile each. A cell's blocks are in order of size, so fewer are drawn the further off it is.
import { calmed } from './calmed.js';
import { farWindows } from './far-windows.js';
import { PER, PLAIN } from './skyline.js';
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';

const R = 6371008.8, FINE = 14;
// How far out it goes (m), how small a building is still drawn (so much of how far off it is), and over what height (m)
// there's nothing to see of them through the haze, so none are read.
export const ABOVE = { small: { reach: 7000, least: 0.007, ceiling: 6000 }, large: { reach: 13000, least: 0.004, ceiling: 9000 } };
// Which copy a cell so far off (m, up as well as along) is read from, and how fast (m/s) that's still worth it.
const FULL = { near: 2600, slow: 150 }, HALF = { near: 6500, slow: 600 }, COARSE = 12;
// At once, kept to be read again, how long (ms) till one that failed is asked for again, and between two looks.
const AT_ONCE = 3, KEPT = 48, AGAIN = 20000, EVERY = 120;

export const levelFor = ( off, speed ) => off < FULL.near && speed < FULL.slow ? FINE : off < HALF.near && speed < HALF.slow ? 13 : COARSE;

// How many of a cell's blocks, biggest first (`areas`, m2), are drawn from `off` m away.
export function drawnOf( areas, off, least ) {

	const smallest = ( off * least ) ** 2;
	let low = 0, high = areas.length;
	while ( low < high ) { const mid = low + high >> 1; if ( areas[ mid ] >= smallest ) low = mid + 1; else high = mid; }
	return low;

}

/**
 * @param at { lat0, lon0, cos } where the drive's metres are from
 * @param ask( { tile: [ z, x, y ], lat0, lon0, cos } ) => { blocks } (skyline.js's tileBlocks, off the page's thread)
 * @param ground( east, north ) => the simple land's height there (m), or null while there's none
 * @param skip( east, north ) => true where a famous tower's own shape stands instead
 */
export function createFromAbove( { scene, at, ask, ground, small = false, skip = null, ready = async () => {} } ) {

	const { reach, least, ceiling } = small ? ABOVE.small : ABOVE.large, { lat0, lon0, cos } = at, n = 2 ** FINE;
	const box = new BoxGeometry( 1, 1, 1 ).translate( 0, 0.5, 0 );
	box.setIndex( [ ...box.index.array ].filter( ( _, i ) => i < 18 || i >= 24 ) );
	box.clearGroups();
	const material = new MeshLambertMaterial();
	material.onBeforeCompile = shader => farWindows( shader );
	material.customProgramCacheKey = () => 'skyline';
	const cells = new Map(), answers = new Map(), count = { asked: 0, bytes: 0 };
	let asking = 0, gone = false, last = - Infinity, readied = null;
	const m = new Matrix4(), q = new Quaternion(), up = new Vector3( 0, 1, 0 ), foot = new Vector3(), size = new Vector3(), colour = new Color();
	// (The longitude isn't brought back at the date line here: x runs on past the last tile.)
	const xOf = east => ( lon0 + east / ( R * cos ) * 180 / Math.PI + 180 ) / 360 * n, yOf = north => ( 1 - Math.asinh( Math.tan( ( lat0 + north / R * 180 / Math.PI ) * Math.PI / 180 ) ) / Math.PI ) / 2 * n;
	const eastOf = x => ( x / n * 360 - 180 - lon0 ) * Math.PI / 180 * R * cos, northOf = y => ( Math.atan( Math.sinh( Math.PI * ( 1 - 2 * y / n ) ) ) * 180 / Math.PI - lat0 ) * Math.PI / 180 * R;

	// A tile's answer, in the cells it covers.
	async function read( key, z, x, y ) {

		const entry = { key, cells: null, failed: 0 };
		answers.set( key, entry );
		asking ++;
		count.asked ++;
		try {

			const { blocks, bytes = 0 } = await ask( { tile: [ z, x, y ], lat0, lon0, cos } ), side = 2 ** ( FINE - z ), split = new Map();
			count.bytes += bytes;
			for ( let i = 0; i < blocks.length; i += PER ) {

				if ( skip?.( blocks[ i ], blocks[ i + 1 ] ) ) continue;
				const cx = Math.min( ( x + 1 ) * side - 1, Math.max( x * side, Math.floor( xOf( blocks[ i ] ) ) ) ), cy = Math.min( ( y + 1 ) * side - 1, Math.max( y * side, Math.floor( yOf( blocks[ i + 1 ] ) ) ) ), own = `${ cx },${ cy }`;
				let list = split.get( own );
				if ( ! list ) split.set( own, list = [] );
				list.push( i );

			}

			entry.blocks = blocks;
			entry.cells = split;

		} catch ( err ) {

			entry.failed = performance.now();
			console.warn( 'City Drive: no buildings below', err?.message ?? err );

		} finally { asking --; }

		for ( const old of answers.keys() ) { if ( answers.size <= KEPT ) break; if ( answers.get( old ).cells ) answers.delete( old ); }

	}

	function empty( cell ) {

		if ( ! cell.mesh ) return;
		scene.remove( cell.mesh );
		cell.mesh.dispose();
		cell.mesh = null;

	}

	// A cell's blocks, from a tile's answer.
	function fill( cell, level, { blocks, cells: split } ) {

		empty( cell );
		cell.level = level;
		const list = split.get( cell.key ) ?? [];
		if ( ! list.length ) return;
		const mesh = new InstancedMesh( box, material, list.length ), areas = new Float32Array( list.length );
		for ( const [ k, i ] of list.entries() ) {

			const [ e, north, along, across, turn, high, hex ] = blocks.subarray( i, i + PER ), y = Math.max( 0, ground( e, north ) ?? 0 );
			// (As skyline.js's, and a little inside those, where both stand.)
			m.compose( foot.set( - e, y - 12, north ), q.setFromAxisAngle( up, turn - Math.PI ), size.set( Math.max( 1, along - 1.4 ), high + 11.6, Math.max( 1, across - 1.4 ) ) );
			mesh.setMatrixAt( k, m );
			mesh.setColorAt( k, colour.set( hex ? calmed( `#${ hex.toString( 16 ).padStart( 6, '0' ) }` ) : PLAIN[ i / PER % PLAIN.length ] ).multiplyScalar( 0.85 ) );
			areas[ k ] = along * across;

		}

		mesh.name = 'from above';
		mesh.raycast = () => {};
		mesh.matrixAutoUpdate = false;
		mesh.computeBoundingSphere();
		mesh.visible = false;
		Object.assign( cell, { mesh, areas } );
		readied ??= Promise.resolve( ready( mesh ) ).catch( () => {} ).then( () => { readied.done = true; } );
		scene.add( mesh );

	}

	const offOf = ( cell, east, north, height ) => Math.hypot( Math.max( 0, Math.abs( east - cell.east ) - cell.side / 2 ), Math.max( 0, Math.abs( north - cell.north ) - cell.side / 2 ), height );

	return {
		cells, count, reach,
		// Each frame. wanted: whether more is read; shown: whether they're drawn; covered( east, north, side ) => whether
		// real buildings stand over a cell; height: over the ground (m).
		update( { east, north, height = 0, speed = 0, wanted, shown, covered = null } ) {

			for ( const cell of cells.values() ) if ( cell.mesh ) {

				const drawn = shown && height < ceiling && readied.done ? drawnOf( cell.areas, offOf( cell, east, north, height ), least ) : 0;
				cell.mesh.visible = drawn > 0 && ! covered?.( cell.east, cell.north, cell.side );
				cell.mesh.count = drawn;

			}

			const now = performance.now();
			if ( now - last < EVERY ) return;
			last = now;
			for ( const [ key, cell ] of [ ...cells ] ) if ( offOf( cell, east, north, 0 ) > reach + 2500 ) { empty( cell ); cells.delete( key ); }
			for ( const [ key, entry ] of answers ) if ( entry.failed && now - entry.failed > AGAIN ) answers.delete( key );
			if ( ! wanted || height > ceiling || gone ) return;
			const x0 = Math.floor( xOf( east - reach ) ), x1 = Math.floor( xOf( east + reach ) ), y0 = Math.max( 0, Math.floor( yOf( north + reach ) ) ), y1 = Math.min( n - 1, Math.floor( yOf( north - reach ) ) );
			// What's wanted and not there, nearest first.
			const want = [];
			for ( let x = x0; x <= x1; x ++ ) for ( let y = y0; y <= y1; y ++ ) {

				const key = `${ x },${ y }`;
				let cell = cells.get( key );
				if ( ! cell ) {

					cell = { key, x, y, east: ( eastOf( x ) + eastOf( x + 1 ) ) / 2, north: ( northOf( y ) + northOf( y + 1 ) ) / 2, side: eastOf( x + 1 ) - eastOf( x ), level: 0, mesh: null, areas: null };
					if ( offOf( cell, east, north, 0 ) > reach ) continue;
					cells.set( key, cell );

				}

				const off = offOf( cell, east, north, height ), level = levelFor( off, Math.abs( speed ) );
				// (The coarse one first, everywhere: one of those does for sixteen cells.)
				if ( cell.level < level ) want.push( { cell, level: cell.level ? level : COARSE, off: cell.level ? off + 1e5 : off } );

			}

			want.sort( ( a, b ) => a.off - b.off );
			let filled = 0;
			for ( const { cell, level } of want ) {

				const by = 2 ** ( FINE - level ), x = Math.floor( cell.x / by ), y = Math.floor( cell.y / by ), key = `${ level }/${ x }/${ y }`, entry = answers.get( key );
				if ( entry?.cells ) {

					// (On land that isn't laid yet it waits.)
					if ( filled < 4 && ground( cell.east, cell.north ) !== null ) { fill( cell, level, entry ); filled ++; }

				} else if ( ! entry && asking < AT_ONCE ) read( key, level, x, y );

			}

		},
		dispose() {

			gone = true;
			for ( const cell of cells.values() ) empty( cell );
			cells.clear();
			answers.clear();
			box.dispose();
			material.dispose();

		},
	};

}
