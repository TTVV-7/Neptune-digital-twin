// A world's heights, packed small to send (docs/world-drive.md, "How fast it loads"): height.bin is
// 8 MB of raw numbers for most worlds, which nothing on the way squeezes, 40 seconds of a slow phone's
// connection. The build (vite.drive.config.js) makes a height.pack beside each, about half the size,
// which the page fetches instead (body.js) and unpacks into exactly the same numbers. The Worker reads
// height.bin itself, as does the dev server's page, and one whose browser can't unpack.
//
// Each height is kept as how far it is off what its neighbours to the west, north and north-west make
// it out to be (nearly always near nothing), folded so small ones either way are small numbers; the
// low bytes of all of them, then the high ones (nearly all 0), deflated.

// The numbers as they're deflated, from an Int16Array of whole rows of `columns`.
export function foldHeights( heights, columns ) {

	const n = heights.length;
	const out = new Uint8Array( n * 2 );
	for ( let i = 0; i < n; i ++ ) {

		const west = i % columns > 0;
		const guess = ( west ? heights[ i - 1 ] : 0 ) + ( i >= columns ? heights[ i - columns ] : 0 ) - ( west && i >= columns ? heights[ i - columns - 1 ] : 0 );
		// (Wrapped to 16 bits, as unfolding wraps back.)
		const off = ( heights[ i ] - guess ) << 16 >> 16;
		const folded = off << 1 ^ off >> 15;
		out[ i ] = folded & 255;
		out[ n + i ] = folded >> 8 & 255;

	}

	return out;

}

// Back again: rows `from` to `to` of `heights` (its rows before them done already).
function unfoldRows( bytes, heights, columns, from, to ) {

	const n = heights.length;
	for ( let row = from; row < to; row ++ ) {

		let i = row * columns;
		let west = 0;
		let corner = 0;
		for ( const end = i + columns; i < end; i ++ ) {

			const folded = bytes[ i ] | bytes[ n + i ] << 8;
			const north = row > 0 ? heights[ i - columns ] : 0;
			// (Stored as 16 bits: the wrap.)
			heights[ i ] = ( folded >>> 1 ^ - ( folded & 1 ) ) + west + north - corner;
			west = heights[ i ];
			corner = north;

		}

	}

}

// The heights from a pack's bytes unpacked (foldHeights's), a few milliseconds at a time, so the page
// goes on drawing meanwhile.
const SLICE = 6;
export async function unfoldHeights( bytes, columns, rows ) {

	if ( bytes.length !== columns * rows * 2 ) throw new Error( `${ bytes.length } bytes of heights, not ${ columns * rows * 2 }` );
	const heights = new Int16Array( columns * rows );
	let start = performance.now();
	for ( let row = 0; row < rows; row += 32 ) {

		unfoldRows( bytes, heights, columns, row, Math.min( rows, row + 32 ) );
		if ( performance.now() - start < SLICE ) continue;
		await new Promise( resolve => setTimeout( resolve ) );
		start = performance.now();

	}

	return heights;

}

// A world's heights (worlds.js's { url, columns, rows }) as an Int16Array: from its pack if there's to
// be one (`packed`) and the browser can, else as they are. Rejects with the raw file's failing.
export async function fetchHeights( { url, columns, rows }, { packed = false, get = fetch } = {} ) {

	if ( packed && typeof DecompressionStream === 'function' ) {

		try {

			const response = await get( url.replace( /\.bin$/, '.pack' ) );
			if ( response.ok ) {

				const bytes = await new Response( response.body.pipeThrough( new DecompressionStream( 'deflate' ) ) ).arrayBuffer();
				return await unfoldHeights( new Uint8Array( bytes ), columns, rows );

			}

		} catch ( err ) {

			console.warn( `${ url }'s pack`, err?.message );

		}

	}

	const response = await get( url );
	if ( ! response.ok ) throw new Error( `${ response.status }` );
	return new Int16Array( await response.arrayBuffer() );

}
