// The railways that go over something: a street, a river, or a whole district on a viaduct. The map says where, not how high:
// this works that out (place.js asks it once the streets' heights are known), and rail-bridge-parts.js draws them.
// - A bridge begins and ends at the height of the track on the ground it joins, and one that's on a bank is on it in the
//   ground's own heights.
// - It leaves room over each street and river it crosses, as far as a railway can climb; where a short one can't, the
//   track crosses that street on the level (`flat`).
// - A long one is a viaduct: it stands a storey or two up all along, down to the ground only where its track does.
// Plain JS, positions in metres, tested in node (scripts/test-city-rail-bridges.mjs).

const STEP = 8;	// a point at least every so many metres
const ROOM = 6.4, OVER_WATER = 7.5;	// the rails over a street's surface, and over water
const LEAST = 4.4;	// the least of that there can be: a train's bridge 3.4 m up is a low one, but there are those
const UP = 7.6, STOREY = 4;	// a viaduct's rails over the ground, and each level more
const LONG = 170;	// and how long one is at least
const GRADE = 0.022, STEEP = 0.04;	// how it climbs by choice, and at most

// The ones whose heights are known: `high` m over the water between `at`'s two towers, `fall` m lower each metre off from
// them, `reach` m to either side. (Or `high` a list of [ m along from the first to the second, how high ].)
export const KNOWN_RAILS = [
	{ own: 'hell-gate', test: /northeast corridor|fremont industrial|new york connecting/i, at: [ [ 40.7836, - 73.92337 ], [ 40.7815, - 73.92061 ] ], high: 43.6, fall: 0.0118, reach: 2300 },
	{ own: 'second-narrows-rail', test: /north shore industrial line|^$/i, at: [ [ 49.292782, - 123.024588 ], [ 49.298727, - 123.024339 ] ], high: [ [ 0, 17 ], [ 138, 17 ], [ 290, 17 ], [ 367, 16.4 ], [ 661, 12.9 ] ], fall: 0, reach: 6 },
];

/** One of those where it lies here: project( lat, lon ) => m from the middle. `across`: from one tower to the other, where a model's its own deck. */
export function pinRails( { own, test, at, high, fall, reach }, project ) {

	const [ [ ax, ay ], [ bx, by ] ] = at.map( p => project( ...p ) ), away = ( x, y ) => Math.min( Math.hypot( x - ax, y - ay ), Math.hypot( x - bx, y - by ) );
	const mx = ( ax + bx ) / 2, my = ( ay + by ) / 2, side = Math.hypot( bx - ax, by - ay ) / 2;
	// (One whose every height is known: only on its own line, since some of its track has no name.)
	if ( Array.isArray( high ) ) {

		const pin = ( x, y ) => {

			const dx = ( bx - ax ) / side / 2, dy = ( by - ay ) / side / 2, s = ( x - ax ) * dx + ( y - ay ) * dy;
			if ( s < - reach || s > side * 2 + reach || Math.abs( ( x - ax ) * dy - ( y - ay ) * dx ) > 8 ) return null;
			const i = Math.max( 1, high.findIndex( ( [ d ] ) => d >= Math.min( s, high.at( - 1 )[ 0 ] ) ) ), [ [ d0, h0 ], [ d1, h1 ] ] = high.slice( i - 1, i + 1 );
			return h0 + ( h1 - h0 ) * Math.max( 0, Math.min( 1, ( s - d0 ) / ( d1 - d0 ) ) );

		};
		return { test, own, across: [ ax, ay, bx, by ], reaches: line => line.some( ( q, i ) => pin( ...q ) !== null || i && pin( ( q[ 0 ] + line[ i - 1 ][ 0 ] ) / 2, ( q[ 1 ] + line[ i - 1 ][ 1 ] ) / 2 ) !== null ), pin };

	}

	return { test, own, across: [ ax, ay, bx, by ], reaches: line => line.some( ( [ x, y ] ) => Math.hypot( x - mx, y - my ) < reach + side ), pin: ( x, y ) => Math.hypot( x - mx, y - my ) < side ? high : away( x, y ) < reach ? high - away( x, y ) * fall : null };

}

const between = ( a, b, t ) => a + ( b - a ) * t;

/**
 * @param pieces [ { line: [ [ x, y ], ... ], level, met: [ whether a track on the ground joins its start, its end ], pin: ( x, y ) => its height there, where that's known } ]
 * @param ground ( x, y ) => the ground's height, 0 on water; wet ( x, y ) => whether that's water
 * @param roads [ { line, y: its heights or null where it's on the ground, half: half its width, level } ]
 * @returns { tracks: [ { piece, line, y } ], flat: [ piece's place in the list ] }
 */
export function railHeights( pieces, { ground, wet = () => false, roads = [] } ) {

	const X = [], Y = [], G = [], links = [], tie = [], cells = new Map(), chains = [];
	const node = ( [ x, y ], end ) => {

		const cx = Math.round( x ), cy = Math.round( y );
		if ( end ) for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const n of cells.get( ( cx + i ) * 1048576 + cy + j ) ?? [] ) if ( Math.hypot( X[ n ] - x, Y[ n ] - y ) < 0.8 ) return n;
		const n = X.length;
		X.push( x ); Y.push( y ); G.push( Math.max( 0, ground( x, y ) ) ); links.push( [] ); tie.push( null );
		if ( end ) { const key = cx * 1048576 + cy; if ( ! cells.has( key ) ) cells.set( key, [] ); cells.get( key ).push( n ); }
		return n;

	};

	for ( const { line, met = [] } of pieces ) {

		const nodes = [];
		line.forEach( ( p, i ) => {

			if ( i ) { const q = line[ i - 1 ], many = Math.ceil( Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ) / STEP ); for ( let k = 1; k < many; k ++ ) nodes.push( node( [ between( q[ 0 ], p[ 0 ], k / many ), between( q[ 1 ], p[ 1 ], k / many ) ] ) ); }
			const n = node( p, ! i || i === line.length - 1 );
			if ( nodes.at( - 1 ) !== n ) nodes.push( n );

		} );
		for ( let i = 1; i < nodes.length; i ++ ) { const a = nodes[ i - 1 ], b = nodes[ i ], long = Math.hypot( X[ a ] - X[ b ], Y[ a ] - Y[ b ] ) || 0.01; links[ a ].push( [ b, long ] ); links[ b ].push( [ a, long ] ); }
		if ( met[ 0 ] ) tie[ nodes[ 0 ] ] = G[ nodes[ 0 ] ];
		if ( met[ 1 ] ) tie[ nodes.at( - 1 ) ] = G[ nodes.at( - 1 ) ];
		chains.push( nodes );

	}

	const N = X.length;
	// How long each bridge is, all its tracks and lengths that join.
	const part = new Int32Array( N ).fill( - 1 ), long = [];
	for ( let n = 0; n < N; n ++ ) if ( part[ n ] < 0 ) {

		const id = long.length, todo = [ n ];
		part[ n ] = id;
		let sum = 0;
		while ( todo.length ) for ( const [ m, d ] of links[ todo.pop() ] ) { sum += d / 2; if ( part[ m ] < 0 ) { part[ m ] = id; todo.push( m ); } }
		long.push( sum );

	}

	// What each has to be over: the streets it crosses, by where they do.
	const need = new Float64Array( N ).fill( - Infinity ), crossings = [];
	const C = 60, filed = new Map(), cell = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	const spans = new Set();
	chains.forEach( ( nodes ) => { for ( let i = 1; i < nodes.length; i ++ ) for ( let u = - 1; u <= 1; u ++ ) for ( let v = - 1; v <= 1; v ++ ) spans.add( cell( X[ nodes[ i ] ] + u * C, Y[ nodes[ i ] ] + v * C ) ); } );
	for ( const road of roads ) for ( let i = 1; i < road.line.length; i ++ ) {

		const [ ax, ay ] = road.line[ i - 1 ], [ bx, by ] = road.line[ i ], many = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / C ) ), keys = new Set();
		for ( let k = 0; k <= many; k ++ ) keys.add( cell( between( ax, bx, k / many ), between( ay, by, k / many ) ) );
		for ( const key of keys ) if ( spans.has( key ) ) { if ( ! filed.has( key ) ) filed.set( key, [] ); filed.get( key ).push( [ road, i ] ); }

	}

	chains.forEach( ( nodes, id ) => {

		for ( let i = 1; i < nodes.length; i ++ ) {

			const a = nodes[ i - 1 ], b = nodes[ i ], ex = X[ b ] - X[ a ], ey = Y[ b ] - Y[ a ], seen = new Set();
			for ( let u = - 1; u <= 1; u ++ ) for ( let v = - 1; v <= 1; v ++ ) for ( const one of filed.get( cell( X[ a ] + u * C, Y[ a ] + v * C ) ) ?? [] ) {

				if ( seen.has( one ) ) continue;
				seen.add( one );
				const [ road, k ] = one, [ cx, cy ] = road.line[ k - 1 ], [ dx, dy ] = road.line[ k ], fx = dx - cx, fy = dy - cy, by = ex * fy - ey * fx;
				if ( Math.abs( by ) < 1e-6 ) continue;
				const t = ( ( cx - X[ a ] ) * fy - ( cy - Y[ a ] ) * fx ) / by, s = ( ( cx - X[ a ] ) * ey - ( cy - Y[ a ] ) * ex ) / by;
				if ( t < 0 || t > 1 || s < 0 || s > 1 ) continue;
				const x = X[ a ] + ex * t, y = Y[ a ] + ey * t, low = Math.max( 0, ground( x, y ) ), at = road.y ? between( road.y[ k - 1 ], road.y[ k ], s ) : low;
				// (A road's own bridge that's higher up than this passes over it.)
				if ( road.y && at > low + 3.5 && ( road.level ?? 1 ) > ( pieces[ id ].level ?? 1 ) ) continue;
				crossings.push( { id, a, b, t, at, foot: road.half < 2.6 } );
				for ( const n of [ a, b ] ) need[ n ] = Math.max( need[ n ], at + ( road.half < 2.6 ? ROOM - 1.5 : ROOM ) );

			}

		}

	} );

	// How high each may be by its ends (it climbs no steeper), and how far from the nearest.
	const spread = ( from, by ) => {

		// (From the highest: the usual nearest-first, over a small net.)
		const best = from.slice(), todo = [ ...from.keys() ].filter( n => Number.isFinite( from[ n ] ) ).sort( ( p, q ) => from[ q ] - from[ p ] );
		for ( let k = 0; k < todo.length; k ++ ) for ( const [ m, d ] of links[ todo[ k ] ] ) if ( best[ todo[ k ] ] - d * by > best[ m ] + 0.005 ) { best[ m ] = best[ todo[ k ] ] - d * by; todo.push( m ); }
		return best;

	};
	const ceiling = spread( Float64Array.from( tie, h => h === null ? - Infinity : - h ), STEEP ).map( h => - h );
	const gentle = spread( Float64Array.from( tie, h => h === null ? - Infinity : - h ), GRADE ).map( h => - h );
	const levels = new Float64Array( N ).fill( 1 );
	chains.forEach( ( nodes, id ) => { for ( const n of nodes ) levels[ n ] = Math.max( levels[ n ], pieces[ id ].level ?? 1 ); } );
	for ( let n = 0; n < N; n ++ ) {

		if ( wet( X[ n ], Y[ n ] ) ) need[ n ] = Math.max( need[ n ], OVER_WATER );
		// (A viaduct, or the end of one the map goes on with.)
		if ( long[ part[ n ] ] > LONG ) need[ n ] = Math.max( need[ n ], Math.min( G[ n ] + UP + ( Math.min( 4, levels[ n ] ) - 1 ) * STOREY, gentle[ n ] ) );

	}

	const floor = spread( need, GRADE ), H = new Float64Array( N );
	// (Between its ends as straight as it can.)
	const ends = straight();
	for ( let n = 0; n < N; n ++ ) H[ n ] = Math.min( Math.max( floor[ n ], ends[ n ] ?? - Infinity, G[ n ] ), ceiling[ n ] );
	const pinned = new Uint8Array( N );
	chains.forEach( ( nodes, id ) => { const { pin } = pieces[ id ]; if ( pin ) for ( const n of nodes ) { const h = pin( X[ n ], Y[ n ] ); if ( h !== null && h > G[ n ] + 1 ) { H[ n ] = h; pinned[ n ] = 1; } } } );

	// The tracks side by side as high as each other, and all of it evened out.
	const beside = abreast(), hold = Float64Array.from( need, ( h, n ) => Math.min( h, ceiling[ n ] ) );
	for ( let round = 0; round < 40; round ++ ) {

		const was = H.slice();
		for ( let n = 0; n < N; n ++ ) {

			if ( tie[ n ] !== null || pinned[ n ] ) continue;
			let sum = was[ n ] * 2, by = 2;
			for ( const [ m ] of links[ n ] ) { sum += was[ m ]; by ++; }
			for ( const m of beside[ n ] ) { sum += was[ m ] * 2; by += 2; }
			H[ n ] = Math.min( ceiling[ n ], Math.max( sum / by, round < 30 ? hold[ n ] : hold[ n ] - 0.5 ) );

		}

	}

	for ( let n = 0; n < N; n ++ ) if ( tie[ n ] !== null && ! pinned[ n ] ) H[ n ] = tie[ n ];

	// Which of the short ones can't clear a street after all.
	const flat = new Set();
	for ( const { a, b, t, at, foot } of crossings ) if ( long[ part[ a ] ] <= LONG && between( H[ a ], H[ b ], t ) - at < ( foot ? LEAST - 1.4 : LEAST ) ) flat.add( part[ a ] );
	return {
		tracks: chains.map( ( nodes, id ) => ( { piece: id, line: nodes.map( n => [ X[ n ], Y[ n ] ] ), y: nodes.map( n => H[ n ] ) } ) ).filter( ( { piece } ) => ! flat.has( part[ chains[ piece ][ 0 ] ] ) ),
		flat: chains.map( ( nodes, id ) => id ).filter( id => flat.has( part[ chains[ id ][ 0 ] ] ) ),
	};

	// Straight from one end on the ground to the other: each point's height between them, by how near it is to each.
	function straight() {

		const sum = new Float64Array( N ), by = new Float64Array( N ), found = new Array( N ).fill( null );
		for ( let n = 0; n < N; n ++ ) if ( tie[ n ] !== null ) {

			const d = new Map( [ [ n, 0 ] ] ), todo = [ n ];
			for ( let k = 0; k < todo.length; k ++ ) for ( const [ m, l ] of links[ todo[ k ] ] ) { const to = d.get( todo[ k ] ) + l; if ( to < 400 && to < ( d.get( m ) ?? Infinity ) - 0.01 ) { d.set( m, to ); todo.push( m ); } }
			for ( const [ m, l ] of d ) { const w = 1 / ( l + 0.5 ); sum[ m ] += tie[ n ] * w; by[ m ] += w; }

		}

		for ( let n = 0; n < N; n ++ ) if ( by[ n ] ) found[ n ] = sum[ n ] / by[ n ];
		return found;

	}

	// The points beside each on other tracks that run along with its own.
	function abreast() {

		const D = 12, near = new Map(), key = n => Math.floor( X[ n ] / D ) * 65536 + Math.floor( Y[ n ] / D ), way = n => { const l = links[ n ]; if ( ! l.length ) return [ 1, 0 ]; const a = l[ 0 ][ 0 ], b = l.length > 1 ? l[ 1 ][ 0 ] : n, x = X[ b ] - X[ a ], y = Y[ b ] - Y[ a ], d = Math.hypot( x, y ) || 1; return [ x / d, y / d ]; };
		for ( let n = 0; n < N; n ++ ) { if ( ! near.has( key( n ) ) ) near.set( key( n ), [] ); near.get( key( n ) ).push( n ); }
		const list = [];
		for ( let n = 0; n < N; n ++ ) {

			const [ ux, uy ] = way( n ), cx = Math.floor( X[ n ] / D ), cy = Math.floor( Y[ n ] / D ), found = [];
			for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const m of near.get( ( cx + i ) * 65536 + cy + j ) ?? [] ) {

				if ( m === n ) continue;
				const dx = X[ m ] - X[ n ], dy = Y[ m ] - Y[ n ], along = dx * ux + dy * uy, off = Math.abs( dx * uy - dy * ux ), [ vx, vy ] = way( m );
				if ( Math.abs( along ) < STEP * 0.6 && off < 7 && Math.abs( ux * vx + uy * vy ) > 0.9 && Math.abs( levels[ m ] - levels[ n ] ) < 1 ) found.push( m );

			}

			list.push( found );

		}

		return list;

	}

}
