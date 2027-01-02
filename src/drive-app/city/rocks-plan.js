// Rocks: boulders along a shore that's wild or a park's, half in the water; ledges, boulders and loose stones where the ground's bare
// rock, and the odd boulder in a northern wood. Plain sums off the ground's own points (place.js, or a listed city's): rocks.js draws them.

const DEFAULT = [ 'land', 'sea', 'green', 'sand', 'lake' ], WILD = new Set( [ 'green', 'forest', 'scrub', 'meadow', 'rock', 'snow', 'tundra', 'bare', 'frost' ] );
const hash = ( a, b ) => { const v = Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453; return v - Math.floor( v ); };
const within = ( lat, lon, boxes ) => boxes.some( ( [ s, n, w, e ] ) => lat > s && lat < n && lon > w && lon < e );

/** What the rock's like somewhere: [ its colour, whether it has moss on ]. */
export function rockOf( lat, lon ) {

	// (Lava: Hawaii, Iceland, the Canaries, the Azores, Madeira, Réunion and Mauritius, Etna and the islands north of it, Oregon's shore.)
	if ( within( lat, lon, [ [ 18, 23, - 161, - 154 ], [ 63, 67, - 25, - 13 ], [ 27, 30, - 19, - 13 ], [ 36, 40, - 32, - 24 ], [ 32, 34, - 18, - 16 ], [ - 22, - 19, 55, 58 ], [ 37.4, 39, 14.5, 15.3 ], [ 42, 46.2, - 124.8, - 123.6 ], [ - 1.7, 1, - 92, - 89 ] ] ) ) return [ 0x55524f, lat > 40 ];
	// (Red and tawny sandstone: the American southwest, the deserts from Morocco to Persia, the middle and west of Australia.)
	if ( within( lat, lon, [ [ 30.5, 39.5, - 116.5, - 103 ], [ 12, 33, - 13, 60 ], [ - 32, - 15, 113, 141 ] ] ) ) return [ 0xb98a63, false ];
	// (Pale limestone round the Mediterranean.)
	if ( within( lat, lon, [ [ 33, 44.6, - 1.5, 37 ], [ 36, 38.5, - 10, - 1.5 ] ] ) ) return [ 0xc6bda9, false ];
	if ( within( lat, lon, [ [ 32, 42, - 125, - 116.5 ] ] ) ) return [ 0xa4937c, false ];
	return Math.abs( lat ) > 44 ? [ 0x9a9a97, true ] : Math.abs( lat ) > 23.5 ? [ 0x9b948a, false ] : [ 0x7c766e, true ];

}

/**
 * @param ground { heights?, kinds, kinds_names, columns, rows, spacing, west, north }, sea how far inside the sea each of its points is (shore.js's seaDistance), or null
 * @param free( x, y, room ) whether nothing's there; lie( x, y ) the ground's height; wooded whether its woods have boulders in
 * @returns [ { kind: 'boulder' | 'ledge' | 'stones', at: [ x, y ], size (how far across, m), y (its middle's height), heading, pitch, seed, wet (by the water) } ]
 */
export function planRocks( ground, { sea = null, free = () => true, lie = () => 0, half = Infinity, wooded = false, most = 4000 } = {} ) {

	const { kinds, columns, rows, spacing, west, north } = ground, names = ground.kinds_names ?? DEFAULT, is = name => names.indexOf( name ), SEA = is( 'sea' ), LAKE = is( 'lake' ), SAND = is( 'sand' ), ROCK = is( 'rock' ), FOREST = is( 'forest' ), wild = names.map( name => WILD.has( name ) );
	const shore = [], inland = [], cells = new Map(), CELL = 3;
	const near = ( x, y, by ) => { const r = Math.ceil( by / CELL ), a = Math.floor( x / CELL ), b = Math.floor( y / CELL ); for ( let j = b - r; j <= b + r; j ++ ) for ( let i = a - r; i <= a + r; i ++ ) for ( const o of cells.get( `${ i },${ j }` ) ?? [] ) if ( Math.hypot( o.at[ 0 ] - x, o.at[ 1 ] - y ) < ( o.size + by ) * 0.5 ) return true; return false; };
	const put = ( list, one ) => { const k = `${ Math.floor( one.at[ 0 ] / CELL ) },${ Math.floor( one.at[ 1 ] / CELL ) }`; cells.has( k ) ? cells.get( k ).push( one ) : cells.set( k, [ one ] ); list.push( one ); };
	const seaAt = ( x, y ) => { const c = ( x - west ) / spacing, r = ( north - y ) / spacing, i = Math.floor( c ), j = Math.floor( r ); if ( i < 0 || j < 0 || i >= columns - 1 || j >= rows - 1 ) return - 99; const u = c - i, v = r - j, k = j * columns + i; return ( sea[ k ] * ( 1 - u ) + sea[ k + 1 ] * u ) * ( 1 - v ) + ( sea[ k + columns ] * ( 1 - u ) + sea[ k + columns + 1 ] * u ) * v; };
	for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

		const i = r * columns + c, x0 = west + c * spacing, y0 = north - r * spacing, kind = kinds[ i ];
		if ( Math.max( Math.abs( x0 ), Math.abs( y0 ) ) > half - spacing ) continue;
		if ( sea && ( kind === SEA || wild[ kind ] ) && Math.abs( sea[ i ] ) < spacing * 1.5 ) {

			let bare = 0, built = 0;
			for ( let b = - 1; b <= 1; b ++ ) for ( let a = - 1; a <= 1; a ++ ) { const k = kinds[ i + b * columns + a ]; if ( wild[ k ] ) bare ++; else if ( k !== SEA ) built ++; }
			// (Not by a beach, a quay or a marsh; and in stretches, with gaps between.)
			if ( bare && ! built ) {

				const stretch = 0.5 + 0.28 * Math.sin( x0 / 61 + 1.3 ) * Math.sin( y0 / 47 ) + 0.3 * Math.sin( ( x0 + y0 ) / 137 );
				const tries = Math.round( spacing * spacing / 9 );
				for ( let t = 0; t < tries; t ++ ) {

					const x = x0 + ( hash( i, t ) - 0.5 ) * spacing, y = y0 + ( hash( t + 0.7, i ) - 0.5 ) * spacing, d = seaAt( x, y ), luck = hash( x, y );
					if ( d < - 2.6 || d > 2.2 || luck > stretch ) continue;
					const roll = hash( y, x ), big = roll > 0.9, size = big ? 2.2 + 1.6 * luck / stretch : 0.8 + 1.1 * roll;
					if ( near( x, y, size * 0.8 ) || ! free( x, y, size / 2 ) ) continue;
					const low = lie( x, y );
					if ( low > 6 ) continue;
					put( shore, { kind: 'boulder', at: [ x, y ], size, y: d > 0 ? Math.max( low, - 0.25 - 0.12 * d ) : Math.min( low, 1.4 ) - size * 0.08, heading: luck * 77, pitch: 0, seed: roll, wet: true } );

				}

			}

		}
		if ( kind !== ROCK && ! ( wooded && kind === FOREST ) || kinds[ i + 1 ] === LAKE || kinds[ i - 1 ] === LAKE ) continue;
		const luck = hash( c * 3.1, r * 1.7 );
		if ( luck > ( kind === ROCK ? 0.75 : 0.035 ) ) continue;
		const x = x0 + ( hash( i, 3 ) - 0.5 ) * spacing * 0.8, y = y0 + ( hash( 3, i ) - 0.5 ) * spacing * 0.8, du = ( lie( x + 2, y ) - lie( x - 2, y ) ) / 4, dv = ( lie( x, y + 2 ) - lie( x, y - 2 ) ) / 4, slope = Math.hypot( du, dv ), roll = hash( r, c );
		const sort = kind !== ROCK ? 'boulder' : roll < 0.42 ? 'ledge' : roll < 0.72 ? 'boulder' : 'stones', size = sort === 'ledge' ? 3.5 + 4 * hash( i, 9 ) : sort === 'boulder' ? 1 + 2 * hash( i, 9 ) ** 2 : 2.4 + 1.6 * hash( i, 9 );
		if ( near( x, y, size ) || ! free( x, y, size / 2 + 0.6 ) ) continue;
		// (Laid to the hill: its front down it.)
		const heading = slope > 0.08 ? Math.atan2( - du, - dv ) : roll * 6.28;
		put( inland, { kind: sort, at: [ x, y ], size, y: lie( x, y ) - size * ( sort === 'boulder' ? 0.1 : 0.02 ), heading, pitch: sort === 'boulder' ? 0 : - Math.atan( slope ), seed: luck * 31 % 1, wet: false } );

	}
	// (Too many: some left out all over, not one end of it.)
	const all = [ ...shore, ...inland ];
	return all.length > most ? all.filter( ( _, k ) => Math.floor( ( k + 1 ) * most / all.length ) > Math.floor( k * most / all.length ) ) : all;

}
