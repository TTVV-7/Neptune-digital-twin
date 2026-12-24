// The water of a made-up flood (flood.js draws it and drives in it), as sums only: how it runs over the real ground,
// round the buildings and over or behind the dikes, on squares of CELL m. The shallow-water sums flood models use
// (Bates and others' "local inertial" ones), at CLOCK times the speed of the real thing so there's something to see.
//
// The ground comes as heights every STEP m. The middle of every square is one of them, and what water has to rise over
// to get from one square to the next is the highest between their middles: so a dike one height wide still holds.
//
// A game's, not an engineer's: no drains, pumps or culverts, buildings only slow it, and the sea comes up as asked.
export const STEP = 10, CELL = 20;
// Sea seconds a second.
export const CLOCK = 10;
const G = 9.81, DRAG = 0.03, THIN = 0.03;
// The shares of a square's side that are never quite built over (a gap between two houses is narrower than what's looked at).
const GAP = 0.05;

/**
 * side: how many squares each way. All places are in squares from the window's south-west corner; the window itself
 * can be moved (`shift`), its water going with it.
 */
export function createFloodSim( side ) {

	const n = side * side, wide = side * 2 + 1;
	// The heights every STEP m (NaN: not known yet) and which of them are the sea's (or a big river's).
	let lie = new Float32Array( wide * wide ).fill( NaN ), wet = new Uint8Array( wide * wide );
	// Each square: its ground, the lowest round it, its water's depth, whether it's sea and whether it's known.
	const ground = new Float32Array( n ), low = new Float32Array( n ), sea = new Uint8Array( n ), known = new Uint8Array( n );
	let depth = new Float32Array( n );
	// Between a square and the next one east (x) and north (y): what's to be risen over, how much is open, and what's running (m2/s).
	const overX = new Float32Array( n ).fill( Infinity ), overY = new Float32Array( n ).fill( Infinity );
	let openX = new Float32Array( n ).fill( 1 ), openY = new Float32Array( n ).fill( 1 ), runX = new Float32Array( n ), runY = new Float32Array( n );
	const share = new Float32Array( n );
	const sim = { side, level: 0, base: 0, inland: false, wet: 0, deepest: 0, left: 0, ground, low, sea, known, get depth() { return depth; }, get lie() { return lie; }, wide };

	// The heights of a piece of ground put in: `heights` and `seas` by rows from the north, `columns` a row, its
	// north-west one at ( c0, r0 ) of the window's heights (r counted from the south).
	sim.lay = ( { heights, columns, rows, isSea }, c0, r0 ) => {

		for ( let r = 0; r < rows; r ++ ) {

			const row = r0 - r;
			if ( row < 0 || row >= wide ) continue;
			for ( let c = Math.max( 0, - c0 ); c < columns && c + c0 < wide; c ++ ) {

				const i = r * columns + c, k = row * wide + c + c0;
				lie[ k ] = heights[ i ];
				wet[ k ] = isSea( i ) ? 1 : 0;

			}

		}

	};

	// The squares worked out from the heights, after any have been laid.
	sim.settle = () => {

		for ( let r = 0; r < side; r ++ ) for ( let c = 0; c < side; c ++ ) {

			const i = r * side + c, k = ( r * 2 + 1 ) * wide + c * 2 + 1;
			const middle = lie[ k ];
			if ( Number.isNaN( middle ) ) { known[ i ] = 0; sea[ i ] = 0; depth[ i ] = 0; overX[ i ] = overY[ i ] = Infinity; if ( c ) overX[ i - 1 ] = Infinity; if ( r ) overY[ i - side ] = Infinity; continue; }
			let sum = 0, all = 0, least = middle;
			for ( let y = - 1; y <= 1; y ++ ) for ( let x = - 1; x <= 1; x ++ ) {

				const h = lie[ k + y * wide + x ], w = ( 2 - Math.abs( x ) ) * ( 2 - Math.abs( y ) );
				if ( Number.isNaN( h ) ) continue;
				sum += h * w; all += w;
				if ( h < least ) least = h;

			}

			known[ i ] = 1;
			ground[ i ] = sum / all;
			low[ i ] = least;
			sea[ i ] = wet[ k ];
			const between = step => k + 2 * step < lie.length ? Math.max( middle, lie[ k + step ], lie[ k + 2 * step ] ) : NaN;
			const x = c < side - 1 ? between( 1 ) : NaN, y = r < side - 1 ? between( wide ) : NaN;
			overX[ i ] = Number.isNaN( x ) ? Infinity : x;
			overY[ i ] = Number.isNaN( y ) ? Infinity : y;

		}

		// Nowhere near any water: it comes up in the lowest spots instead, from their own level.
		const lands = [];
		let seas = 0, every = 0;
		for ( let i = 0; i < n; i ++ ) if ( known[ i ] ) { every ++; if ( sea[ i ] ) seas ++; else if ( i % 7 === 0 ) lands.push( ground[ i ] ); }
		if ( ! every ) return;
		if ( seas ) { sim.inland = false; sim.base = 0; return; }
		lands.sort( ( a, b ) => a - b );
		sim.inland = true;
		sim.base = lands[ Math.floor( lands.length * 0.004 ) ] ?? 0;
		for ( let i = 0; i < n; i ++ ) if ( known[ i ] && ground[ i ] <= sim.base ) sea[ i ] = 1;

	};

	// How open a row of squares is to the east and the north: `built( c, r )` says whether a spot (in squares) is in a building.
	const LOOKS = [ - 0.375, - 0.125, 0.125, 0.375 ];
	sim.look = ( r, built ) => {

		for ( let c = 0; c < side; c ++ ) {

			const i = r * side + c;
			if ( ! known[ i ] || sea[ i ] ) { openX[ i ] = openY[ i ] = 1; continue; }
			let x = 0, y = 0;
			for ( const t of LOOKS ) { if ( ! built( c + 1, r + 0.5 + t ) ) x ++; if ( ! built( c + 0.5 + t, r + 1 ) ) y ++; }
			openX[ i ] = Math.max( GAP, x / LOOKS.length );
			openY[ i ] = Math.max( GAP, y / LOOKS.length );

		}

	};

	// The window moved by whole squares: its water and what's known goes along; the rest is laid and looked at anew.
	sim.shift = ( dc, dr ) => {

		const move = ( from, w, x, y, fill ) => {

			const to = new from.constructor( from.length ).fill( fill );
			for ( let r = 0; r < w; r ++ ) {

				const rr = r + y;
				if ( rr < 0 || rr >= w ) continue;
				const a = Math.max( 0, x ), b = Math.min( w, w + x );
				if ( b > a ) to.set( from.subarray( rr * w + a, rr * w + b ), r * w + a - x );

			}

			return to;

		};
		lie = move( lie, wide, dc * 2, dr * 2, NaN );
		wet = move( wet, wide, dc * 2, dr * 2, 0 );
		depth = move( depth, side, dc, dr, 0 );
		runX = move( runX, side, dc, dr, 0 );
		runY = move( runY, side, dc, dr, 0 );
		openX = move( openX, side, dc, dr, 1 );
		openY = move( openY, side, dc, dr, 1 );

	};

	// `dt` sea seconds on, with the sea (or the lowest spots' water) `sim.level` m over where it lies.
	sim.step = dt => {

		const top = sim.base + sim.level;
		for ( let i = 0; i < n; i ++ ) if ( sea[ i ] ) depth[ i ] = Math.max( 0, top - ground[ i ] );
		const run = ( over, open, runs, by ) => {

			for ( let i = 0; i < n - by; i ++ ) {

				const j = i + by, z = over[ i ];
				if ( depth[ i ] <= 0 && depth[ j ] <= 0 ) { runs[ i ] = 0; continue; }
				const a = ground[ i ] + depth[ i ], b = ground[ j ] + depth[ j ];
				// (A dry side's ground doesn't push: the water beside it does, once it's over what's between.)
				const h = Math.max( depth[ i ] > 0 ? a : - Infinity, depth[ j ] > 0 ? b : - Infinity ) - z;
				if ( ! ( h > 0.005 ) ) { runs[ i ] = 0; continue; }
				let q = runs[ i ];
				q = ( q - G * h * dt * ( Math.max( b, z ) - Math.max( a, z ) ) / CELL ) / ( 1 + dt * DRAG * Math.abs( q ) / ( h * h ) );
				const most = h * Math.sqrt( G * h );
				if ( q > most ) q = most; else if ( q < - most ) q = - most;
				if ( ( q > 0 ? depth[ i ] : depth[ j ] ) <= 0 ) q = 0;
				runs[ i ] = q;

			}

		};
		run( overX, openX, runX, 1 );
		run( overY, openY, runY, side );
		// (No square gives more than it has.)
		const k = dt / CELL;
		for ( let i = 0; i < n; i ++ ) {

			if ( sea[ i ] || depth[ i ] <= 0 ) { share[ i ] = 1; continue; }
			const out = Math.max( 0, runX[ i ] ) * openX[ i ] + Math.max( 0, runY[ i ] ) * openY[ i ] + ( i >= 1 ? Math.max( 0, - runX[ i - 1 ] ) * openX[ i - 1 ] : 0 ) + ( i >= side ? Math.max( 0, - runY[ i - side ] ) * openY[ i - side ] : 0 );
			share[ i ] = out * k > depth[ i ] ? depth[ i ] / ( out * k ) : 1;

		}

		for ( const [ runs, open, by ] of [ [ runX, openX, 1 ], [ runY, openY, side ] ] ) for ( let i = 0; i < n - by; i ++ ) {

			let q = runs[ i ];
			if ( q === 0 ) continue;
			const j = i + by;
			q *= share[ q > 0 ? i : j ];
			runs[ i ] = q;
			q *= open[ i ] * k;
			depth[ i ] -= q;
			depth[ j ] += q;

		}

		let some = 0, deepest = 0, left = 0;
		for ( let i = 0; i < n; i ++ ) {

			if ( sea[ i ] ) continue;
			const d = depth[ i ];
			if ( ! ( d > 0 ) ) { depth[ i ] = 0; continue; }
			if ( d > THIN ) some ++;
			if ( d > deepest ) deepest = d;
			// (Under the sea's own level the tide keeps it wet, flood or none.)
			if ( d > left && ground[ i ] + d > top + 0.25 ) left = d;

		}

		sim.wet = some;
		sim.deepest = deepest;
		sim.left = left;

	};

	// The longest step (sea seconds) that's still steady.
	sim.longest = () => 0.6 * CELL / Math.sqrt( G * Math.max( 1.5, sim.deepest + 0.5, sim.level ) );

	// Soaked away and pumped out: every puddle on land `by` m down.
	sim.soak = by => { for ( let i = 0; i < n; i ++ ) if ( ! sea[ i ] && depth[ i ] > 0 ) depth[ i ] = Math.max( 0, depth[ i ] - by ); };

	// How high to draw the water in each square: its own, carried on to the dry ground at its edge for that to rise out
	// of, and well under the ground anywhere else (behind a dike that's holding, too).
	sim.surface = i => {

		if ( depth[ i ] > THIN ) return ground[ i ] + depth[ i ];
		const r = ( i / side ) | 0, c = i - r * side;
		let up = - Infinity;
		for ( let y = r ? - 1 : 0; y <= ( r < side - 1 ? 1 : 0 ); y ++ ) for ( let x = c ? - 1 : 0; x <= ( c < side - 1 ? 1 : 0 ); x ++ ) {

			const j = i + y * side + x;
			if ( depth[ j ] > THIN && ground[ j ] + depth[ j ] > up ) up = ground[ j ] + depth[ j ];

		}

		return up > - Infinity && up < ground[ i ] + 0.5 ? up : low[ i ] - 0.8;

	};

	// How fast it's running through a square (m/s, of the sea's own seconds).
	sim.speed = i => {

		const d = depth[ i ];
		if ( d <= THIN || sea[ i ] ) return 0;
		const x = ( runX[ i ] + ( i ? runX[ i - 1 ] : 0 ) ) / 2, y = ( runY[ i ] + ( i >= side ? runY[ i - side ] : 0 ) ) / 2;
		return Math.hypot( x, y ) / Math.max( d, 0.2 );

	};

	return sim;

}
