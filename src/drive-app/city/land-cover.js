// What grows where, seen from space: for the country round a place, each spot of its ground's cover (trees, scrub,
// grass, fields, bare earth, marsh...) and how tall the trees on it are. From two open maps of the whole world made from
// satellite pictures, a tile at a time through our own server (worker/drive/land.js): ESA's WorldCover, 10 m a point, and
// Meta's and the World Resources Institute's Canopy Height Maps, 8 to 14 m a point. The open map (place.js) knows where
// somebody drew a wood or a farm; this knows the hedge between two fields, the trees down a stream, the clearing.
//
// Plain JS, asked by place.js in the page, its workers and node, and by far.js for the land out to the horizon.
import { readSite, wrapLon } from './records.js';

export const LAND_CREDIT = ' · Land cover: © ESA WorldCover project, contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium (CC BY 4.0) · Tree heights: Canopy Height Maps v2, Meta and World Resources Institute (CC BY 4.0), adapted';
// ESA's classes, as they are in its files.
export const TREES = 10, SHRUBS = 20, GRASS = 30, CROPS = 40, BUILT = 50, EARTH = 60, ICE = 70, WET = 80, REEDS = 90, MANGROVE = 95, MOSS = 100;
// The canopy's in quarter metres; this where it isn't known.
export const UNKNOWN = 255;
const SIDE = 1024, LEAF = 512, DEGREES = 3;
// (Its tiles are smaller ground the further from the equator: past here the coarser ones do, a third of the bytes.)
const COARSE = 42;
// How long a place waits for it all (ms): it can be made without.
const PATIENCE = 9000;

const inflate = async bytes => new Uint8Array( await new Response( new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'deflate' ) ) ).arrayBuffer() );

// Which tile of the cover map a spot is in and where in it: [ its name, point across, point down ].
export function coverSpot( lat, lon, detail = 1 ) {

	lon = wrapLon( lon );
	const south = Math.floor( lat / DEGREES ) * DEGREES, west = Math.floor( lon / DEGREES ) * DEGREES, across = 36000 / detail, wide = Math.ceil( across / SIDE );
	const x = Math.min( across - 1, Math.floor( ( lon - west ) / DEGREES * across ) ), y = Math.min( across - 1, Math.floor( ( south + DEGREES - lat ) / DEGREES * across ) );
	const name = `${ south < 0 ? 'S' : 'N' }${ String( Math.abs( south ) ).padStart( 2, '0' ) }${ west < 0 ? 'W' : 'E' }${ String( Math.abs( west ) ).padStart( 3, '0' ) }`;
	return [ `cover=${ detail }/${ name }/${ Math.floor( y / SIDE ) * wide + Math.floor( x / SIDE ) }`, x % SIDE, y % SIDE ];

}

export function canopySpot( lat, lon, z = 13 ) {

	lon = wrapLon( lon );
	const n = 2 ** z * LEAF, x = Math.floor( ( lon + 180 ) / 360 * n ), y = Math.floor( ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * n );
	return [ `canopy=${ z }/${ Math.floor( x / LEAF ) }/${ Math.floor( y / LEAF ) }`, x % LEAF, y % LEAF ];

}

/**
 * A grid's cover and canopy.
 * @param grid { columns, rows, latAt( r ), lonAt( c ) } (r and c may be parts of one)
 * @param options read( path ): a site file's bytes or null; detail: 1 (10 m a point) or 16; canopy: whether that's wanted too
 * @returns { cover: ESA's class at each point, 0 not known; canopy: its trees' mean height, quarter metres, UNKNOWN; bytes }, or null
 *   where none of the cover came.
 */
export async function landCover( { columns, rows, latAt, lonAt }, { read = readSite, detail = 1, canopy = true, patience = PATIENCE } = {} ) {

	if ( typeof DecompressionStream === 'undefined' ) return null;
	const tiles = new Map(), z = Math.abs( latAt( rows >> 1 ) ) > COARSE ? 12 : 13;
	let bytes = 0, late = false, timer;
	const ask = ( [ name ], side ) => {

		if ( ! tiles.has( name ) ) tiles.set( name, { points: null, side } );

	};
	// (Every tile a corner or an edge of the grid touches: none's smaller than a place's side by much, so every 16th point does.)
	for ( let r = 0; ; r = Math.min( rows - 1, r + 16 ) ) {

		for ( let c = 0; ; c = Math.min( columns - 1, c + 16 ) ) {

			ask( coverSpot( latAt( r ), lonAt( c ), detail ), SIDE );
			if ( canopy ) ask( canopySpot( latAt( r ), lonAt( c ), z ), LEAF );
			if ( c === columns - 1 ) break;

		}

		if ( r === rows - 1 ) break;

	}

	const all = Promise.all( [ ...tiles ].map( async ( [ name, tile ] ) => {

		try {

			const packed = await read( `/api/land?${ name }` );
			if ( late || ! packed?.length ) return;
			const points = await inflate( packed );
			if ( late || points.length !== tile.side ** 2 ) return;
			bytes += packed.length;
			tile.points = points;

		} catch { /* this one's part goes by the open map alone */ }

	} ) );
	await Promise.race( [ all, new Promise( done => { timer = setTimeout( done, patience ); } ) ] );
	clearTimeout( timer );
	late = true;
	if ( ! [ ...tiles ].some( ( [ name, { points } ] ) => points && name.startsWith( 'cover' ) ) ) return null;
	const cover = new Uint8Array( columns * rows ), tall = canopy ? new Uint8Array( columns * rows ).fill( UNKNOWN ) : null;
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const [ name, x, y ] = coverSpot( latAt( r ), lonAt( c ), detail );
		cover[ r * columns + c ] = tiles.get( name )?.points?.[ y * SIDE + x ] ?? 0;

	}

	if ( tall ) {

		// (A cell's mean, by four spots in it.)
		const down = [], along = [], lat = latAt( rows >> 1 ), lon = lonAt( columns >> 1 );
		for ( let r = 0; r < rows * 2; r ++ ) { const [ name, , y ] = canopySpot( latAt( r / 2 - 0.25 ), lon, z ); down.push( [ name.slice( name.lastIndexOf( '/' ) ), y ] ); }
		for ( let c = 0; c < columns * 2; c ++ ) { const [ name, x ] = canopySpot( lat, lonAt( c / 2 - 0.25 ), z ); along.push( [ name.slice( 0, name.lastIndexOf( '/' ) ), x ] ); }
		for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

			let sum = 0, of = 0;
			for ( let k = 0; k < 4; k ++ ) {

				const [ row, y ] = down[ r * 2 + ( k >> 1 ) ], [ column, x ] = along[ c * 2 + ( k & 1 ) ], h = tiles.get( column + row )?.points?.[ y * LEAF + x ];
				// (Over 100 m: no tree, a mark for no picture there.)
				if ( h !== undefined && h <= 100 ) { sum += h; of ++; }

			}

			if ( of ) tall[ r * columns + c ] = Math.min( 254, Math.round( sum / of * 4 ) );

		}

	}

	return { cover, canopy: tall, bytes };

}

/**
 * The trees to plant on each spot of a ground, by its canopy: how tall ones there are, and how many m² of the spot there are to
 * each. One spot's mean says too little by itself (a hedge half across it, an oak alone), so the tallest round it says how tall they are.
 * @returns ( i ) => null (none), or { tall (m), each (m² to a tree) }
 */
export function canopyTrees( { columns, rows, canopy }, { forest = 100 } = {} ) {

	const known = i => canopy[ i ] === UNKNOWN ? 0 : canopy[ i ] / 4;
	return i => {

		const here = known( i );
		if ( here < 0.8 ) return null;
		const c = i % columns, r = ( i - c ) / columns;
		let tall = 0, full = 0, of = 0;
		for ( let dr = - 1; dr <= 1; dr ++ ) for ( let dc = - 1; dc <= 1; dc ++ ) if ( r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < columns ) { const h = known( i + dr * columns + dc ); tall = Math.max( tall, h ); of ++; if ( h > 2.5 ) full ++; }
		tall = Math.max( 3, tall );
		const share = Math.min( 1, here / ( tall * 0.7 ) );
		// In a wood, as many as a wood has, more of them where they're small; in a hedge or a row, or alone, they stand closer.
		const each = full > of * 0.7 ? Math.min( 140, forest ) * Math.min( 1.4, Math.max( 0.6, tall / 18 ) ) : 45 + tall * 1.2;
		return { tall, each: each / share };

	};

}
