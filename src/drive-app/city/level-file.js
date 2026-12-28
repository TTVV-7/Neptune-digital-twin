// A ready-made city's ground as the game loads it: its heights in centimetres with the streets evened out, what kind of
// ground each point is, and the streets with heights of their own (road-profiles.js). Gzipped, a third of the plain
// file (<id>.ground.bin, decimetres, as the city was made: what the scripts work from). scripts/patch-level.mjs writes it.

const SIZE = 9;	// numbers a stretch in `beds`: road-profiles.js's bedsOf

/** The bytes of { heights (m), kinds, beds }, to be gzipped. */
export function packLevel( { heights, kinds, columns, rows, beds } ) {

	const n = columns * rows, stream = [];
	for ( let i = 0; i < beds.length; ) {

		// (A street at a time: its start, then how far on each point is.)
		let many = 1;
		while ( i + many * SIZE < beds.length && beds[ i + many * SIZE ] === beds[ i ] && beds[ i + many * SIZE + 1 ] === beds[ i + many * SIZE - 5 ] && beds[ i + many * SIZE + 2 ] === beds[ i + many * SIZE - 4 ] ) many ++;
		stream.push( beds[ i ], beds[ i + 7 ], beds[ i + 8 ], many, Math.floor( beds[ i + 1 ] / 1000 ), beds[ i + 1 ] - Math.floor( beds[ i + 1 ] / 1000 ) * 1000, Math.floor( beds[ i + 2 ] / 1000 ), beds[ i + 2 ] - Math.floor( beds[ i + 2 ] / 1000 ) * 1000, beds[ i + 3 ] );
		for ( let k = 0; k < many; k ++, i += SIZE ) stream.push( beds[ i + 4 ] - beds[ i + 1 ], beds[ i + 5 ] - beds[ i + 2 ], beds[ i + 6 ] - beds[ i + 3 ] );

	}

	if ( stream.some( v => v < - 32768 || v > 32767 ) ) throw new Error( 'a stretch too long to pack' );
	// (Each height as how much it's over the one before it, which packs smaller.)
	const all = new Int16Array( n + stream.length );
	for ( let i = 0, last = 0; i < n; i ++ ) { const h = Math.round( heights[ i ] * 100 ); if ( Math.abs( h ) > 32767 ) throw new Error( 'too high for centimetres' ); all[ i ] = h - last; last = h; }
	all.set( stream, n );
	const out = new Uint8Array( all.byteLength + n );
	out.set( new Uint8Array( all.buffer ) );
	out.set( kinds.subarray( 0, n ), all.byteLength );
	return out;

}

/** Those bytes opened again: { heights, kinds, beds }. */
export function openLevel( buffer, { columns, rows } ) {

	const n = columns * rows, all = new Int16Array( buffer, 0, ( buffer.byteLength - n ) / 2 ), heights = new Float32Array( n ), beds = [];
	for ( let i = 0, h = 0; i < n; i ++ ) { h = ( h + all[ i ] ) << 16 >> 16; heights[ i ] = h / 100; }
	for ( let i = n; i < all.length; ) {

		const street = all[ i ], wide = all[ i + 1 ], shelf = all[ i + 2 ], many = all[ i + 3 ];
		let x = all[ i + 4 ] * 1000 + all[ i + 5 ], y = all[ i + 6 ] * 1000 + all[ i + 7 ], h = all[ i + 8 ];
		i += 9;
		for ( let k = 0; k < many; k ++, i += 3 ) beds.push( street, x, y, h, x += all[ i ], y += all[ i + 1 ], h += all[ i + 2 ], wide, shelf );

	}

	return { heights, kinds: new Uint8Array( buffer, all.byteLength, n ), beds: Int32Array.from( beds ) };

}
