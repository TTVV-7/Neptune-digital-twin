// Roofs that stand on posts with nothing round them (the open map's `roof`, `canopy`, `carport` and `shelter` buildings): a gas station's, a market's, a bus stop's,
// a bus station's, the shades over a car park. Where each one's posts go; and which of them are gas stations' (their pumps, kiosk and price
// sign are features.js's).

export const OPEN_ROOF = /^(roof|canopy|carport|shelter)$/;
const area2 = ring => ring.reduce( ( sum, [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ]; return sum + ( x * v - u * y ) / 2; }, 0 );
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };

/** The box round a ring, along its longest wall: { at, ux, uy (the way it runs), halfL, halfS, full (how much of it the ring fills) }. */
export function boxOf( ring ) {

	let ux = 1, uy = 0, most = 0;
	ring.forEach( ( [ x, y ], i ) => { const [ u, v ] = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( u - x, v - y ); if ( l > most ) { most = l; ux = ( u - x ) / l; uy = ( v - y ) / l; } } );
	const a = ring.map( ( [ x, y ] ) => x * ux + y * uy ), b = ring.map( ( [ x, y ] ) => y * ux - x * uy ), a0 = Math.min( ...a ), a1 = Math.max( ...a ), b0 = Math.min( ...b ), b1 = Math.max( ...b ), am = ( a0 + a1 ) / 2, bm = ( b0 + b1 ) / 2;
	const box = { at: [ am * ux - bm * uy, am * uy + bm * ux ], ux, uy, halfL: ( a1 - a0 ) / 2, halfS: ( b1 - b0 ) / 2 };
	if ( box.halfS > box.halfL ) [ box.halfL, box.halfS, box.ux, box.uy ] = [ box.halfS, box.halfL, - uy, ux ];
	box.full = Math.abs( area2( ring ) ) / Math.max( 1e-6, 4 * box.halfL * box.halfS );
	return box;

}

// How far apart its posts stand, and how far in from its edge.
const APART = 7.5, IN = 0.7;
/**
 * One roof: { ring, up (its underside over the ground under it), thick, posts: [ [ x, y ] ], box }, or null where there's nowhere to stand it.
 * @param free whether a post can stand somewhere (off the streets and the tracks)
 */
export function planRoof( ring, { high = null, free = () => true } = {} ) {

	const area = Math.abs( area2( ring ) );
	if ( area < 9 || ring.length < 3 ) return null;
	const box = boxOf( ring ), { at: [ cx, cy ], ux, uy, halfL, halfS } = box, thick = area < 60 ? 0.18 : area < 900 ? 0.45 : 0.7;
	const up = Math.max( 2.3, Math.min( 16, ( high ?? ( area < 60 ? 2.9 : area < 900 ? 4.9 : 7 ) ) - thick ) ), posts = [];
	// (A narrow one on one row down its middle, the rest on rows along it.)
	const along = Math.max( 1, Math.round( ( halfL - IN ) * 2 / APART ) ), rows = halfS < 1.6 ? 0 : Math.max( 1, Math.round( ( halfS - IN ) * 2 / ( APART * 1.3 ) ) ), stand = ( a, b ) => {

		// (Beside a lane that runs under it, not on it.)
		for ( const d of [ 0, 1.5, - 1.5, 3, - 3 ] ) { const x = cx + ux * ( a + d ) - uy * b, y = cy + uy * ( a + d ) + ux * b; if ( inside( ring, x, y ) && free( x, y ) ) { posts.push( [ x, y ] ); return; } }

	};
	for ( let i = 0; i <= along; i ++ ) for ( let j = 0; j <= rows; j ++ ) stand( ( halfL - IN ) * ( i / along * 2 - 1 ), rows ? ( halfS - IN ) * ( j / rows * 2 - 1 ) : 0 );
	return posts.length > 1 ? { ring, up, thick, posts, box } : null;

}

/** Shelters given as their outlines (dm, flat) in a ready-made city, as place.js records a roof; at( e, n ) the ground's height. */
export function shelterRoofs( rings, at ) {

	return rings.flatMap( ( flat, i ) => {

		const ring = Array.from( { length: flat.length / 2 }, ( _, k ) => [ flat[ k * 2 ] / 10, flat[ k * 2 + 1 ] / 10 ] ), one = planRoof( ring );
		if ( ! one ) return [];
		const { full, ...box } = one.box;
		return [ { ring: flat, y: Math.max( ...[ ...ring, ...one.posts ].map( q => at( ...q ) ) ) + one.up, thick: one.thick, pick: i * 7 & 63, posts: one.posts.map( q => [ ...q, at( ...q ) ] ), box: { ...box, full } } ];

	} );

}

/** The gas stations' own grounds, out of what place.js keeps. */
export const lotsOf = roofs => ( roofs?.lots ?? [] ).map( flat => Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] ) );

// Gas stations nearer each other than this are one that several of the map's makers list.
const SAME = 55;
/**
 * The gas stations, as features.js takes them: [ east, north (dm), heading * 100, half its length, half its width (m), whether its canopy's known ].
 * @param points [ [ x, y, how sure ] ] the map's; roofs planRoof's; lots: rings the map has as a gas station's own ground
 * @returns { fuel, taken: the roofs that are theirs }
 */
export function planStations( points, roofs, { lots = [], half = Infinity } = {} ) {

	const fuel = [], taken = new Set(), spots = [], fits = ( { box: { halfL, halfS, full } } ) => halfL > 3.5 && halfL < 26 && halfS > 2.4 && halfS < 12 && full > 0.8;
	const pump = roof => { const { at, ux, uy, halfL, halfS } = roof.box; taken.add( roof ); fuel.push( [ Math.round( at[ 0 ] * 10 ), Math.round( at[ 1 ] * 10 ), Math.round( Math.atan2( ux, uy ) * 100 ), Math.round( halfL * 10 ) / 10, Math.round( halfS * 10 ) / 10, 1 ] ); spots.push( at ); };
	const known = ( x, y, near = SAME ) => spots.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < near );
	for ( const lot of lots ) for ( const roof of roofs ) if ( ! taken.has( roof ) && fits( roof ) && inside( lot, ...roof.box.at ) ) pump( roof );
	for ( const [ x, y ] of [ ...points ].sort( ( a, b ) => b[ 2 ] - a[ 2 ] ) ) {

		if ( Math.abs( x ) > half || Math.abs( y ) > half || known( x, y ) ) continue;
		const own = roofs.filter( roof => ! taken.has( roof ) && fits( roof ) ).map( roof => [ Math.hypot( roof.box.at[ 0 ] - x, roof.box.at[ 1 ] - y ), roof ] ).filter( ( [ d ] ) => d < 45 ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] )[ 0 ]?.[ 1 ];
		if ( own ) { pump( own ); spots.push( [ x, y ] ); continue; }
		fuel.push( [ Math.round( x * 10 ), Math.round( y * 10 ), 0, 0, 0, 0 ] );
		spots.push( [ x, y ] );

	}
	return { fuel, taken };

}
