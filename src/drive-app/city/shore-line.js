// A river the map has only as a line, too narrow for anybody to have drawn its banks: its banks, `wide` m apart, as one ring.
export function banksOf( line, wide ) {

	const left = [], right = [], half = wide / 2;
	for ( let i = 0; i < line.length; i ++ ) {

		const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], length = Math.hypot( dx, dy );
		if ( ! length ) continue;
		const ox = - dy / length * half, oy = dx / length * half, [ x, y ] = line[ i ];
		left.push( [ x + ox, y + oy ] );
		right.push( [ x - ox, y - oy ] );

	}

	return left.length > 1 ? [ ...left, ...right.reverse() ] : null;

}

// How far each point beside a water's line is from it, by where the outlines cross the grid's own lines (place.js):
// rings of [ east, north ] in a square 2 `half` m across. Only told for points an outline passes within a square of:
// a plain list of a point's number and its distance (cm), one after the other, which a ready place's file holds as it is (ready-spots.js).
export function shoreFromRings( rings, { columns, rows, spacing, half } ) {

	// Along the rows and up the columns: where between a point and the next the line crosses (0 to 1).
	const n = columns * rows, across = new Float32Array( n ).fill( - 1 ), down = new Float32Array( n ).fill( - 1 );
	for ( const ring of rings ) for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) {

		const ax = ( ring[ j ][ 0 ] + half ) / spacing, ay = ( half - ring[ j ][ 1 ] ) / spacing, bx = ( ring[ i ][ 0 ] + half ) / spacing, by = ( half - ring[ i ][ 1 ] ) / spacing;
		for ( let r = Math.max( 0, Math.ceil( Math.min( ay, by ) ) ); r <= Math.min( rows - 1, Math.floor( Math.max( ay, by ) ) ); r ++ ) {

			if ( ay === by ) break;
			const x = ax + ( bx - ax ) * ( r - ay ) / ( by - ay ), c = Math.floor( x );
			if ( c >= 0 && c < columns - 1 ) across[ r * columns + c ] = x - c;

		}

		for ( let c = Math.max( 0, Math.ceil( Math.min( ax, bx ) ) ); c <= Math.min( columns - 1, Math.floor( Math.max( ax, bx ) ) ); c ++ ) {

			if ( ax === bx ) break;
			const y = ay + ( by - ay ) * ( c - ax ) / ( bx - ax ), r = Math.floor( y );
			if ( r >= 0 && r < rows - 1 ) down[ r * columns + c ] = y - r;

		}

	}

	const out = [];
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c;
		const dx = Math.min( across[ i ] >= 0 ? across[ i ] : 9, c > 0 && across[ i - 1 ] >= 0 ? 1 - across[ i - 1 ] : 9 );
		const dy = Math.min( down[ i ] >= 0 ? down[ i ] : 9, r > 0 && down[ i - columns ] >= 0 ? 1 - down[ i - columns ] : 9 );
		if ( dx === 9 && dy === 9 ) continue;
		// (The way straight to a line that crosses at dx one way and dy the other.)
		out.push( i, Math.round( Math.max( 0.12, dx === 9 ? dy : dy === 9 ? dx : dx * dy / Math.max( 1e-4, Math.hypot( dx, dy ) ) ) * spacing * 100 ) );

	}

	return out;

}
