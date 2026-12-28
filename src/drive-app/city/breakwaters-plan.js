// Breakwaters and groynes (the open map's `breakwater` and `groyne`): which there are, what each is made of, and how high its heap of rock
// or its wall stands at a spot. The ground's own grid is a point every 10 m, too coarse for a bank 12 m wide out in the sea, so a mound is
// kept as its outline (city.ground.mounds) and added to the ground wherever its height's asked for (build.js's groundHeight).

export const ROCK = 0, WALL = 1, GROYNE = 2;
// How high the top of each is over the sea; how steep a heap's sides are; wider than this it's land with a port on it, not a heap.
const TOP = [ 2.7, 2.4, 1.5 ], STEEP = 0.75, WIDE = 46, SKIRT = 5, EMPTY = - 9;
const area2 = ring => ring.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; return sum + ( x * v - u * y ) / 2; }, 0 );
const round = ring => ring.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; return sum + Math.hypot( u - x, v - y ); }, 0 );
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };
const offLine = ( ax, ay, bx, by, x, y ) => { const dx = bx - ax, dy = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); return Math.hypot( ax + dx * t - x, ay + dy * t - y ); };
const dm = line => line.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] );
const pairs = flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] );
const boxed = list => list.reduce( ( b, [ x, y ] ) => [ Math.min( b[ 0 ], x ), Math.min( b[ 1 ], y ), Math.max( b[ 2 ], x ), Math.max( b[ 3 ], y ) ], [ Infinity, Infinity, - Infinity, - Infinity ] );
const meet = ( a, b ) => a[ 0 ] < b[ 2 ] && b[ 0 ] < a[ 2 ] && a[ 1 ] < b[ 3 ] && b[ 1 ] < a[ 3 ];

/**
 * @param features the map's infrastructure: [ type (2 a line, 3 a ring), points (m), properties ]
 * @param sea whether the sea's at a spot; free: whether nothing else (a landmark's model) has it; half: how far the place goes from its middle
 * @returns { mounds: [ { made, rings, line, wide, top } ], fences: [ line ] (of timber), floats: [ ring ] }, everything flat in dm
 */
export function planBreakwaters( features, { sea, free = () => true, half = Infinity } ) {

	const found = [], fences = [], floats = [], seen = new Set();
	const near = ( [ x, y ], by = 12 ) => [ [ by, 0 ], [ - by, 0 ], [ 0, by ], [ 0, - by ] ].some( ( [ u, v ] ) => sea( x + u, y + v ) );
	for ( const [ type, points, p ] of features ) {

		if ( ! /^(breakwater|groyne)$/.test( p.class ) || type !== 2 && type !== 3 || points.length < 2 ) continue;
		const tags = p.source_tags ?? '', of = name => new RegExp( `"${ name }\\\\?":\\s*\\\\?"([^"\\\\]*)` ).exec( tags )?.[ 1 ] ?? '';
		const stuff = `${ of( 'material' ) } ${ of( 'surface' ) }`, ring = type === 3 ? points.slice( 0, points.length > 3 && Math.hypot( points[ 0 ][ 0 ] - points.at( - 1 )[ 0 ], points[ 0 ][ 1 ] - points.at( - 1 )[ 1 ] ) < 0.01 ? - 1 : undefined ) : null;
		const box = boxed( points ), key = dm( points ).join();
		if ( ! meet( box, [ - half, - half, half, half ] ) || seen.has( key ) || ring && ring.length < 3 ) continue;
		seen.add( key );
		// (One out in the water or running down to it: not one the map has on dry land, nor along a lake.)
		const spots = points.filter( ( q, i ) => i % Math.ceil( points.length / 24 ) === 0 );
		if ( spots.filter( q => near( q ) ).length < Math.max( 1, spots.length * ( ring ? 0.3 : 0.1 ) ) || ! spots.some( q => free( ...q ) ) ) continue;
		if ( of( 'floating' ) === 'yes' ) { if ( ring ) floats.push( dm( ring ) ); continue; }
		if ( p.class === 'groyne' && /wood|timber/.test( stuff ) && ! ring ) { fences.push( dm( points ) ); continue; }
		const across = ring ? 2 * Math.abs( area2( ring ) ) / round( ring ) : p.class === 'groyne' ? 5 : 9;
		if ( across > WIDE || across < 1 ) continue;
		const made = /concrete|metal|steel/.test( stuff ) ? WALL : p.class === 'groyne' ? GROYNE : ROCK;
		found.push( { made, box, across, ...ring ? { ring } : { line: points } } );

	}

	// (The map comes in tiles, and one across their edge in pieces that lie over each other a little: one heap.)
	const groups = [];
	for ( const one of found ) {

		const same = one.ring ? groups.filter( g => g.made === one.made && g.rings && g.rings.some( ring => meet( boxed( ring ), one.box ) && ( ring.some( q => inside( one.ring, ...q ) ) || one.ring.some( q => inside( ring, ...q ) ) ) ) ) : [];
		const group = one.ring ? { made: one.made, rings: [ one.ring ], across: one.across } : { made: one.made, line: one.line, across: one.across };
		for ( const g of same ) { group.rings.push( ...g.rings ); group.across = Math.max( group.across, g.across ); groups.splice( groups.indexOf( g ), 1 ); }
		groups.push( group );

	}

	return { fences, floats, mounds: groups.map( ( { made, rings, line, across } ) => ( { made, ...rings ? { rings: rings.map( dm ) } : { line: dm( line ), wide: across }, top: Math.round( Math.min( TOP[ made ], made === WALL ? 9 : 0.9 + across * 0.25 ) * 100 ) / 100 } ) ) };

}

const kept = new WeakMap();
/** A mound worked out on its own fine grid: { x0, y0, step, across, down, high: Float32Array, in: how far in from its edge }. */
export function shapeOf( mound ) {

	let shape = kept.get( mound );
	if ( shape ) return shape;
	const rings = mound.rings?.map( pairs ), line = mound.line ? pairs( mound.line ) : null, box = boxed( rings ? rings.flat() : line ), out = SKIRT + ( line ? mound.wide / 2 : 0 );
	const x0 = box[ 0 ] - out, y0 = box[ 1 ] - out, w = box[ 2 ] + out - x0, h = box[ 3 ] + out - y0, step = Math.max( 2, Math.sqrt( w * h / 90000 ) ), across = Math.ceil( w / step ) + 1, down = Math.ceil( h / step ) + 1;
	const high = new Float32Array( across * down ).fill( EMPTY ), far = new Float32Array( across * down ).fill( - SKIRT ), edges = [];
	if ( line ) line.forEach( ( b, i ) => { if ( i ) edges.push( [ ...line[ i - 1 ], ...b ] ); } );
	// (An edge inside another of its pieces is only where a tile ended.)
	else rings.forEach( ( ring, k ) => ring.forEach( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], x = ( a[ 0 ] + b[ 0 ] ) / 2, y = ( a[ 1 ] + b[ 1 ] ) / 2; if ( ! rings.some( ( other, o ) => o !== k && inside( other, x, y ) && Math.min( ...other.map( ( p, j ) => offLine( ...p, ...other[ ( j + 1 ) % other.length ], x, y ) ) ) > 0.3 ) ) edges.push( [ ...a, ...b ] ); } ) );
	const reach = line ? mound.wide / 2 : 0;
	let deep = 0;
	// (Each edge tells the points near it.)
	const nearest = new Float32Array( across * down ).fill( Infinity ), ROUND = 8, within = new Uint8Array( across * down );
	for ( const [ ax, ay, bx, by ] of edges ) {

		const c0 = Math.max( 0, Math.floor( ( Math.min( ax, bx ) - ROUND - x0 ) / step ) ), c1 = Math.min( across - 1, Math.ceil( ( Math.max( ax, bx ) + ROUND - x0 ) / step ) ), r0 = Math.max( 0, Math.floor( ( Math.min( ay, by ) - ROUND - y0 ) / step ) ), r1 = Math.min( down - 1, Math.ceil( ( Math.max( ay, by ) + ROUND - y0 ) / step ) );
		for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) { const i = r * across + c, d = offLine( ax, ay, bx, by, x0 + c * step, y0 + r * step ); if ( d < nearest[ i ] ) nearest[ i ] = d; }

	}

	// (What's in its rings, a row at a time.)
	for ( const ring of rings ?? [] ) for ( let r = 0; r < down; r ++ ) {

		const y = y0 + r * step, xs = [];
		for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y ) xs.push( ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ); }
		xs.sort( ( a, b ) => a - b );
		for ( let k = 0; k + 1 < xs.length; k += 2 ) for ( let c = Math.ceil( ( xs[ k ] - x0 ) / step ); c <= ( xs[ k + 1 ] - x0 ) / step; c ++ ) within[ r * across + c ] = 1;

	}

	for ( let i = 0; i < far.length; i ++ ) {

		const d = Math.min( ROUND, nearest[ i ] );
		far[ i ] = Math.max( - SKIRT, line ? reach - nearest[ i ] : within[ i ] ? d : - d );
		deep = Math.max( deep, far[ i ] );

	}

	// (Its sides, and a flat top at least a couple of metres wide however narrow it is.)
	const run = Math.max( 1, Math.min( ( mound.top + 0.4 ) / STEEP, deep - 1.2 ) ), slope = ( mound.top + 0.4 ) / run;
	for ( let i = 0; i < far.length; i ++ ) if ( far[ i ] > - SKIRT ) high[ i ] = mound.made === WALL ? far[ i ] >= 0 ? mound.top : - 3 : far[ i ] > 0 ? Math.min( mound.top, - 0.4 + slope * far[ i ] ) : - 0.4 + STEEP * far[ i ];
	kept.set( mound, shape = { x0, y0, step, across, down, high, far, run } );
	return shape;

}

// Which mounds each square of the place has some of: nearly everywhere asked about has none.
const SQUARE = 64, squares = new WeakMap();
function squaresOf( mounds ) {

	let map = squares.get( mounds );
	if ( map ) return map;
	squares.set( mounds, map = new Map() );
	for ( const mound of mounds ) {

		const { x0, y0, step, across, down } = shapeOf( mound );
		for ( let c = Math.floor( x0 / SQUARE ); c <= Math.floor( ( x0 + across * step ) / SQUARE ); c ++ ) for ( let r = Math.floor( y0 / SQUARE ); r <= Math.floor( ( y0 + down * step ) / SQUARE ); r ++ ) { const key = c * 65536 + r; if ( map.has( key ) ) map.get( key ).push( mound ); else map.set( key, [ mound ] ); }

	}

	return map;

}

/** How high the mounds are at a spot (m over the sea), or null where there's none. */
export function moundHeight( mounds, x, y ) {

	let most = null;
	const near = squaresOf( mounds ).get( Math.floor( x / SQUARE ) * 65536 + Math.floor( y / SQUARE ) );
	if ( ! near ) return null;
	for ( const mound of near ) {

		const { x0, y0, step, across, down, high } = shapeOf( mound ), c = ( x - x0 ) / step, r = ( y - y0 ) / step;
		if ( c < 0 || r < 0 || c >= across - 1 || r >= down - 1 ) continue;
		const c0 = Math.floor( c ), r0 = Math.floor( r ), i = r0 * across + c0, a = high[ i ], b = high[ i + 1 ], d = high[ i + across ], e = high[ i + across + 1 ];
		if ( Math.max( a, b, d, e ) <= EMPTY ) continue;
		const u = c - c0, v = r - r0, up = u + v <= 1 ? a + ( b - a ) * u + ( d - a ) * v : e + ( d - e ) * ( 1 - u ) + ( b - e ) * ( 1 - v );
		if ( most === null || up > most ) most = up;

	}

	return most;

}

/** The outlines of the heaps of a plan as rings in metres, for the ground under them to be sea bed. */
export const heapRings = plan => plan.mounds.flatMap( ( { rings } ) => ( rings ?? [] ).map( pairs ) );
