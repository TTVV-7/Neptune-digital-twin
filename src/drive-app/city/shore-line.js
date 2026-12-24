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

// A canal narrower than the grid's squares falls between its points: Venice's side canals came out as a row of puddles.
// Where water's under a square across, the points along its middle: { number: how far (m) it is inside a canal a little over a square
// wide (less than 0: outside it) }. waters: [ [ ring, holes ], ... ] in m, as shoreFromRings has its rings.
// streets ([ [ line, width ], ... ], m): those that run along beside one, which it widens away from, under the houses across it.
export function narrowWaters( waters, { columns, rows, spacing, half }, { least = 2.5, streets = [] } = {} ) {

	const reach = spacing * 0.53, box = spacing * 1.2, squares = new Map(), edges = [], found = new Map();
	const put = ( a, b, side ) => {

		const k = edges.push( [ ...a, ...b, side ] ) - 1;
		if ( Math.max( Math.abs( a[ 0 ] ), Math.abs( a[ 1 ] ) ) > half + 40 && Math.max( Math.abs( b[ 0 ] ), Math.abs( b[ 1 ] ) ) > half + 40 && Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) < half ) return;
		const steps = Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / ( box / 2 ) ) );
		for ( let i = 0; i <= steps; i ++ ) {

			const x = Math.floor( ( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * i / steps ) / box ), y = Math.floor( ( a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * i / steps ) / box ), key = x * 65536 + y;
			if ( ! squares.has( key ) ) squares.set( key, new Set() );
			squares.get( key ).add( k );

		}

	};

	for ( const [ ring, holes = [] ] of waters ) for ( const [ k, line ] of [ ring, ...holes ].entries() ) {

		let area = 0;
		for ( let i = 0, j = line.length - 1; i < line.length; j = i ++ ) area += line[ j ][ 0 ] * line[ i ][ 1 ] - line[ i ][ 0 ] * line[ j ][ 1 ];
		// (The water's on the left of an edge of a ring that goes round against the clock, and on the right of a hole's.)
		const side = ( area > 0 ? 1 : - 1 ) * ( k ? - 1 : 1 );
		for ( let i = 0, j = line.length - 1; i < line.length; j = i ++ ) put( line[ j ], line[ i ], side );

	}

	const quays = new Map();
	for ( const [ line, width ] of streets ) for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], steps = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 2 ) );
		for ( let j = i > 1 ? 1 : 0; j <= steps; j ++ ) {

			const x = ax + ( bx - ax ) * j / steps, y = ay + ( by - ay ) * j / steps, key = Math.floor( x / box ) * 65536 + Math.floor( y / box );
			if ( ! quays.has( key ) ) quays.set( key, [] );
			quays.get( key ).push( [ x, y, width / 2 ] );

		}

	}

	for ( const [ k, [ ax, ay, bx, by, side ] ] of edges.entries() ) {

		const long = Math.hypot( bx - ax, by - ay );
		if ( long < 0.2 ) continue;
		const nx = - ( by - ay ) / long * side, ny = ( bx - ax ) / long * side, count = Math.max( 1, Math.round( long / 3 ) );
		for ( let i = 0; i < count; i ++ ) {

			const t = ( i + 0.5 ) / count, x = ax + ( bx - ax ) * t, y = ay + ( by - ay ) * t;
			if ( Math.abs( x ) > half + 10 || Math.abs( y ) > half + 10 ) continue;
			// Straight across, to the first bank that faces this one.
			let across = Infinity;
			for ( let gx = - 1; gx <= 1; gx ++ ) for ( let gy = - 1; gy <= 1; gy ++ ) for ( const q of squares.get( ( Math.floor( x / box ) + gx ) * 65536 + Math.floor( y / box ) + gy ) ?? [] ) {

				if ( q === k ) continue;
				const [ cx, cy, dx, dy ] = edges[ q ], ex = dx - cx, ey = dy - cy, cross = nx * ey - ny * ex;
				if ( Math.abs( cross ) < 0.3 * Math.hypot( ex, ey ) ) continue;
				const far = ( ( cx - x ) * ey - ( cy - y ) * ex ) / cross, on = ( ( cx - x ) * ny - ( cy - y ) * nx ) / cross;
				if ( far > 0.05 && far < across && on >= 0 && on <= 1 ) across = far;

			}

			if ( across < least || across > reach * 2 ) continue;
			let mx = x + nx * across / 2, my = y + ny * across / 2;
			// (How far a street comes into it from either side: it makes room, by no more than keeps it over its own water.)
			let left = 0, right = 0;
			for ( let gx = - 1; gx <= 1; gx ++ ) for ( let gy = - 1; gy <= 1; gy ++ ) for ( const [ sx, sy, wide ] of quays.get( ( Math.floor( mx / box ) + gx ) * 65536 + Math.floor( my / box ) + gy ) ?? [] ) {

				const over = ( sx - mx ) * nx + ( sy - my ) * ny, along = ( sx - mx ) * ny - ( sy - my ) * nx;
				if ( Math.abs( along ) > 4 || Math.abs( over ) < across / 2 - 0.5 ) continue;
				const into = reach + wide + 0.2 - Math.abs( over );
				if ( into > 0 ) { if ( over < 0 ) left = Math.max( left, into ); else right = Math.max( right, into ); }

			}

			const off = Math.max( - 4, Math.min( 4, left && right ? ( left - right ) / 2 : left - right ) );
			mx += nx * off; my += ny * off;
			const c = ( mx + half ) / spacing, r = ( half - my ) / spacing;
			for ( let rr = Math.max( 0, Math.floor( r ) - 1 ); rr <= Math.min( rows - 1, Math.floor( r ) + 2 ); rr ++ ) for ( let cc = Math.max( 0, Math.floor( c ) - 1 ); cc <= Math.min( columns - 1, Math.floor( c ) + 2 ); cc ++ ) {

				const at = rr * columns + cc, inside = reach - Math.hypot( cc - c, rr - r ) * spacing;
				if ( ! ( found.get( at ) >= inside ) ) found.set( at, inside );

			}

		}

	}

	return found;

}

// shoreFromRings' list with those canals as wide as that. turned: the points that were land before them.
export function withNarrows( shores, narrows, wet, turned ) {

	const known = new Map();
	for ( let k = 0; k + 1 < shores.length; k += 2 ) known.set( shores[ k ], shores[ k + 1 ] / 100 );
	for ( const [ i, inside ] of narrows ) {

		const was = known.has( i ) ? ( wet( i ) && ! turned.has( i ) ? 1 : - 1 ) * known.get( i ) : wet( i ) && ! turned.has( i ) ? 1e3 : - 1e3;
		if ( inside > was ) known.set( i, Math.max( 0.12, Math.abs( inside ) ) );

	}

	return [ ...known ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).flatMap( ( [ i, d ] ) => [ i, Math.round( d * 100 ) ] );

}
