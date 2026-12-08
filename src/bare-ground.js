// The bare ground under a grid of heights read from the top of the map (a DSM: Google's 3D tiles
// have roofs, conveyors, stacks, tanks and trees in them): what an underlay draped on the ground
// (cad-underlays.js, image-underlays.js) follows, so its lines stay on the ground beside a building
// in place of climbing it. Pure (no three.js, no DOM): scripts/test-bare-ground.mjs runs it in Node.
//
// A progressive morphological filter (Zhang et al., 2003): the surface is opened (its windowed
// minimum, then the windowed maximum of that) with a window growing a cell at a time up to the
// largest structure to take away (maxSize m across); a point the opening lowers by more than a
// slope's worth in one step (dh0 + slope × the step, at most dhMax) is off the ground. A building's
// walls drop it all at once when the window gets wider than it; a hill, an embankment's sides or a
// cut slope go down a little each step, if at all, and are kept. Points on the ground keep the
// height read (so the ground's own detail is kept, and on smooth ground nothing changes); those off
// it take the opened surface, smoothed a little towards the ground round them, never above what
// was read there.

// The largest structure taken away (m across), the steepest slope kept as ground (rise over run,
// in each step of the window), what's always ground (m: bumps this low), and the most a step may
// drop and still be ground (m).
export const BARE_GROUND = { maxSize: 60, slope: 0.6, dh0: 0.5, dhMax: 3, smooth: 12 };

// Nodes with no height (NaN) take the mean of their neighbours that have, a ring at a time; null if
// none has. h: nx × nz heights, row by row (x along a row).
export function fillGaps( heights, nx, nz ) {

	const h = Array.from( heights );
	if ( ! h.some( Number.isFinite ) ) return null;
	for ( let pass = 0; pass < nx + nz && h.some( v => ! Number.isFinite( v ) ); pass ++ ) {

		const next = h.slice();
		for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) {

			const k = j * nx + i;
			if ( Number.isFinite( h[ k ] ) ) continue;
			let sum = 0, n = 0;
			for ( const [ a, b ] of [ [ i - 1, j ], [ i + 1, j ], [ i, j - 1 ], [ i, j + 1 ] ] ) {

				if ( a < 0 || b < 0 || a >= nx || b >= nz ) continue;
				const v = h[ b * nx + a ];
				if ( Number.isFinite( v ) ) {

					sum += v;
					n ++;

				}

			}

			if ( n ) next[ k ] = sum / n;

		}

		h.splice( 0, h.length, ...next );

	}

	return h;

}

// The bare ground under heights (nx × nz, row by row, NaN where nothing was read), its nodes dx and
// dz m apart: an array of nx × nz heights, gaps filled; null if nothing was read. options: as
// BARE_GROUND. Also gives which nodes were taken off (offGround) for the tests.
export function bareGround( heights, nx, nz, dx, dz, options = {} ) {

	const { maxSize, slope, dh0, dhMax, smooth } = { ...BARE_GROUND, ...options };
	const read = fillGaps( heights, nx, nz );
	if ( ! read ) return null;
	const n = nx * nz;
	const step = Math.max( dx, dz );
	const off = new Uint8Array( n );
	// Its tilt taken off first (a plane through what's low), so a box window opens a slope exactly,
	// at its edges and round what stands on it; put back after.
	const plane = tilt( read, nx, nz );
	const level = Float64Array.from( read, ( v, k ) => v - plane[ k ] );
	let surface = Float64Array.from( level );
	let last = { x: 0, z: 0 };
	const scratch = new Float64Array( n );
	// The window grows a step at a time (its half in m), until it's maxSize across.
	for ( let k = 1; ; k ++ ) {

		const half = Math.min( k * step, maxSize / 2 );
		const r = { x: Math.min( nx - 1, Math.round( half / dx ) ), z: Math.min( nz - 1, Math.round( half / dz ) ) };
		if ( r.x !== last.x || r.z !== last.z ) {

			const grew = Math.max( ( r.x - last.x ) * dx, ( r.z - last.z ) * dz );
			const dh = Math.min( dhMax, dh0 + slope * grew );
			const opened = open( surface, nx, nz, r, scratch );
			for ( let i = 0; i < n; i ++ ) if ( surface[ i ] - opened[ i ] > dh ) off[ i ] = 1;
			surface = opened;
			last = r;

		}

		if ( half >= maxSize / 2 || ( r.x >= nx - 1 && r.z >= nz - 1 ) ) break;

	}

	// A building's foot (a wall read part way up) beside what's off the ground, if it's above the
	// opened surface: off too.
	for ( let ring = 0; ring < 2; ring ++ ) {

		const grow = [];
		for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) {

			const k = j * nx + i;
			if ( off[ k ] || level[ k ] - surface[ k ] <= dh0 ) continue;
			if ( ( i > 0 && off[ k - 1 ] ) || ( i < nx - 1 && off[ k + 1 ] ) || ( j > 0 && off[ k - nx ] ) || ( j < nz - 1 && off[ k + nx ] ) ) grow.push( k );

		}

		for ( const k of grow ) off[ k ] = 1;

	}

	// On the ground: as read. Off it: the opened surface, smoothed towards the ground round it.
	if ( ! off.some( Boolean ) ) return Object.assign( Array.from( read ), { offGround: off } );
	const out = Float64Array.from( level );
	for ( let i = 0; i < n; i ++ ) if ( off[ i ] ) out[ i ] = surface[ i ];
	for ( let pass = 0; pass < smooth; pass ++ ) {

		const next = Float64Array.from( out );
		for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) {

			const k = j * nx + i;
			if ( ! off[ k ] ) continue;
			let sum = out[ k ], m = 1;
			if ( i > 0 ) ( sum += out[ k - 1 ], m ++ );
			if ( i < nx - 1 ) ( sum += out[ k + 1 ], m ++ );
			if ( j > 0 ) ( sum += out[ k - nx ], m ++ );
			if ( j < nz - 1 ) ( sum += out[ k + nx ], m ++ );
			next[ k ] = Math.min( level[ k ], sum / m );

		}

		out.set( next );

	}

	return Object.assign( Array.from( out, ( v, k ) => off[ k ] ? v + plane[ k ] : read[ k ] ), { offGround: off } );

}

// The plane (a + b x + c z, x and z in nodes) fitted to h by least squares, then again to what's
// not well above the first (so the buildings don't tilt it): its height at each node.
function tilt( h, nx, nz ) {

	let fit = null;
	for ( let round = 0; round < 2; round ++ ) {

		let n = 0, sx = 0, sz = 0, sh = 0, sxx = 0, szz = 0, sxz = 0, sxh = 0, szh = 0;
		for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) {

			const v = h[ j * nx + i ];
			if ( fit && v - ( fit[ 0 ] + fit[ 1 ] * i + fit[ 2 ] * j ) > 1 ) continue;
			n ++;
			sx += i; sz += j; sh += v;
			sxx += i * i; szz += j * j; sxz += i * j;
			sxh += i * v; szh += j * v;

		}

		const next = solve3( [ [ n, sx, sz ], [ sx, sxx, sxz ], [ sz, sxz, szz ] ], [ sh, sxh, szh ] );
		if ( ! next ) break;
		fit = next;

	}

	fit ??= [ 0, 0, 0 ];
	const plane = new Float64Array( nx * nz );
	for ( let j = 0; j < nz; j ++ ) for ( let i = 0; i < nx; i ++ ) plane[ j * nx + i ] = fit[ 0 ] + fit[ 1 ] * i + fit[ 2 ] * j;
	return plane;

}

// A x = b for a 3 × 3 A (Cramer's rule); null if it has no one answer (a grid a node wide).
function solve3( A, b ) {

	const det = m => m[ 0 ][ 0 ] * ( m[ 1 ][ 1 ] * m[ 2 ][ 2 ] - m[ 1 ][ 2 ] * m[ 2 ][ 1 ] ) - m[ 0 ][ 1 ] * ( m[ 1 ][ 0 ] * m[ 2 ][ 2 ] - m[ 1 ][ 2 ] * m[ 2 ][ 0 ] ) + m[ 0 ][ 2 ] * ( m[ 1 ][ 0 ] * m[ 2 ][ 1 ] - m[ 1 ][ 1 ] * m[ 2 ][ 0 ] );
	const d = det( A );
	if ( Math.abs( d ) < 1e-9 ) return null;
	return [ 0, 1, 2 ].map( c => det( A.map( ( row, r ) => row.map( ( v, k ) => k === c ? b[ r ] : v ) ) ) / d );

}

// The grey opening of h (nx × nz) by a box r.x × r.z cells each side of a node (cut at the edges):
// the windowed minimum, then the windowed maximum of that.
function open( h, nx, nz, r, scratch ) {

	const eroded = new Float64Array( h.length );
	slide( h, scratch, nx, nz, r.x, true, 1 );
	slide( scratch, eroded, nx, nz, r.z, false, 1 );
	const opened = new Float64Array( h.length );
	slide( eroded, scratch, nx, nz, r.x, true, - 1 );
	slide( scratch, opened, nx, nz, r.z, false, - 1 );
	return opened;

}

// The windowed minimum (sign 1) or maximum (sign -1: the minimum of the negated) of every row
// (along x) or column of src, r nodes each side, into dst: van Herk / Gil-Werman, a few comparisons
// a node whatever r is.
function slide( src, dst, nx, nz, r, alongX, sign ) {

	if ( r <= 0 ) {

		dst.set( src );
		return;

	}

	const length = alongX ? nx : nz;
	const lines = alongX ? nz : nx;
	const along = alongX ? 1 : nx;
	const w = 2 * r + 1;
	const padded = Math.ceil( ( length + 2 * r ) / w ) * w;
	const a = new Float64Array( padded ), g = new Float64Array( padded ), h = new Float64Array( padded );
	for ( let line = 0; line < lines; line ++ ) {

		const first = alongX ? line * nx : line;
		a.fill( Infinity );
		for ( let i = 0, k = first; i < length; i ++, k += along ) a[ i + r ] = sign * src[ k ];
		for ( let b = 0; b < padded; b += w ) {

			g[ b ] = a[ b ];
			for ( let i = b + 1; i < b + w; i ++ ) g[ i ] = a[ i ] < g[ i - 1 ] ? a[ i ] : g[ i - 1 ];
			h[ b + w - 1 ] = a[ b + w - 1 ];
			for ( let i = b + w - 2; i >= b; i -- ) h[ i ] = a[ i ] < h[ i + 1 ] ? a[ i ] : h[ i + 1 ];

		}

		// The window round node i is a[ i .. i + 2r ] (padded).
		for ( let i = 0, k = first; i < length; i ++, k += along ) dst[ k ] = sign * ( h[ i ] < g[ i + 2 * r ] ? h[ i ] : g[ i + 2 * r ] );

	}

}
