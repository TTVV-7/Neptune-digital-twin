// The far city's plain blocks (skyline.js) of the ready-made places (ready-spots.js), made ahead of time: one
// small file a place, where the map's own building tiles are megabytes. scripts/make-skylines.mjs makes them,
// into cities/skyline/<place>-<small or large>.gz: by hand, as the map's buildings hardly change.
import { fetchAgain } from '../fetch-again.js';
import { READY_SPOTS } from './ready-spots.js';
import { PER } from './skyline.js';

const R = 6371008.8, RAD = Math.PI / 180;
// How far round a place its file goes (m): its first square, then as far as a skyline does.
export const AROUND = { small: 5200, large: 6800 };
// How far (m) from a place's middle a drive may start and still have its file.
const NEAR = 3000;

export const skylineFile = ( id, small ) => `cities/skyline/${ id }-${ small ? 'small' : 'large' }.gz`;

// The place whose file a drive that starts at ( lat, lon ) has, and where its middle is from there (m), or null.
export function skylineSpot( lat, lon ) {

	let best = null;
	for ( const spot of READY_SPOTS ) {

		const east = ( spot.lon - lon ) * RAD * R * Math.cos( lat * RAD ), north = ( spot.lat - lat ) * RAD * R, away = Math.hypot( east, north );
		if ( away <= NEAR && ( ! best || away < best.away ) ) best = { spot, east, north, away };

	}

	return best;

}

// What a file holds of each block, a column at a time (alike numbers next to each other pack smaller): each to
// the nearest `step`, in two bytes.
const COLUMNS = [ { step: 0.5, signed: true }, { step: 0.5, signed: true }, { step: 0.5 }, { step: 0.5 }, { step: Math.PI / 512 }, { step: 0.5 } ];

// Blocks ( PER numbers each ) as a file's bytes, before gzip: how many, then the columns, then the colours, in 565.
export function packSkyline( blocks ) {

	const n = blocks.length / PER, bytes = new ArrayBuffer( 4 + n * PER * 2 ), order = Array.from( { length: n }, ( _, i ) => i );
	// (By 200 m strips, and along each: neighbours' numbers are near each other's.)
	const strip = i => Math.floor( blocks[ i * PER + 1 ] / 200 );
	order.sort( ( a, b ) => strip( a ) - strip( b ) || blocks[ a * PER ] - blocks[ b * PER ] );
	new DataView( bytes ).setUint32( 0, n, true );
	COLUMNS.forEach( ( { step, signed }, k ) => {

		const to = new ( signed ? Int16Array : Uint16Array )( bytes, 4 + k * n * 2, n );
		order.forEach( ( i, at ) => {

			// (A box is the same turned half round.)
			const v = blocks[ i * PER + k ], whole = Math.round( ( k === 4 ? ( v % Math.PI + Math.PI ) % Math.PI : v ) / step );
			to[ at ] = signed ? Math.max( - 32768, Math.min( 32767, whole ) ) : Math.max( 0, Math.min( 65535, whole ) );

		} );

	} );
	const hues = new Uint16Array( bytes, 4 + COLUMNS.length * n * 2, n );
	order.forEach( ( i, at ) => { const c = blocks[ i * PER + 6 ]; hues[ at ] = c >> 19 << 11 | ( c >> 10 & 63 ) << 5 | c >> 3 & 31; } );
	return new Uint8Array( bytes );

}

export function unpackSkyline( buffer ) {

	const n = new DataView( buffer ).getUint32( 0, true );
	if ( buffer.byteLength !== 4 + n * PER * 2 ) throw new Error( 'a skyline cut short' );
	const blocks = new Float32Array( n * PER );
	COLUMNS.forEach( ( { step, signed }, k ) => {

		const from = new ( signed ? Int16Array : Uint16Array )( buffer, 4 + k * n * 2, n );
		for ( let i = 0; i < n; i ++ ) blocks[ i * PER + k ] = from[ i ] * step;

	} );
	const hues = new Uint16Array( buffer, 4 + COLUMNS.length * n * 2, n );
	for ( let i = 0; i < n; i ++ ) { const c = hues[ i ]; blocks[ i * PER + 6 ] = ( c >> 11 ) << 19 | ( c >> 5 & 63 ) << 10 | ( c & 31 ) << 3; }
	return blocks;

}

// The blocks of a file that stand in a square ({ dx, dy, side }, m from where the drive's place has its middle);
// east, north: where the file's middle is from there.
export function blocksWithin( blocks, { dx, dy, side }, east = 0, north = 0 ) {

	const out = [];
	for ( let i = 0; i < blocks.length; i += PER ) {

		const e = blocks[ i ] + east, n = blocks[ i + 1 ] + north;
		if ( Math.abs( e - dx ) <= side / 2 && Math.abs( n - dy ) <= side / 2 ) out.push( e, n, ...blocks.subarray( i + 2, i + PER ) );

	}

	return Float32Array.from( out );

}

// A file's blocks, read: { bytes, blocks }.
export async function readBlocks( file, fetcher = fetchAgain ) {

	const res = await fetcher( `/${ file }` );
	if ( ! res.ok || /html/.test( res.headers.get( 'Content-Type' ) ?? '' ) ) throw new Error( `no skyline file (${ res.status })` );
	const packed = await res.arrayBuffer();
	// (Some servers say it's gzip, and the browser has opened it already.)
	const [ a, b ] = new Uint8Array( packed, 0, 2 ), shut = a === 0x1f && b === 0x8b;
	return { bytes: packed.byteLength, blocks: unpackSkyline( shut ? await new Response( new Blob( [ packed ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() : packed ) };

}

/**
 * Where a drive at ( lat0, lon0 ) has its far blocks from: an ask( { dx, dy, side } ) => { blocks, bytes }, as
 * createSkyline takes, or null when there's no file near it.
 */
export function readySkyline( { lat0, lon0, small }, { fetcher = fetchAgain, again = 20000 } = {} ) {

	const found = skylineSpot( lat0, lon0 );
	if ( ! found || typeof DecompressionStream === 'undefined' ) return null;
	// (Asked for once, at the first square. One that fails is asked for again, a while later.)
	let file = null, failed = - Infinity;
	const load = () => readBlocks( skylineFile( found.spot.id, small ), fetcher );

	let counted = false;
	return async square => {

		if ( Date.now() - failed > again ) { file = null; failed = Infinity; }
		file ??= load().catch( err => { failed = Date.now(); throw err; } );
		const { blocks, bytes } = await file, first = ! counted;
		counted = true;
		return { blocks: blocksWithin( blocks, square, found.east, found.north ), bytes: first ? bytes : 0 };

	};

}
