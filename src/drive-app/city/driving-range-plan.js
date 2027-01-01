// A golf driving range, off the ground the map has for one (golf-plan.js's `ranges`): which end it's played from, the bays along
// that end (a roof over each, two floors of them in Japan and Korea), the nets on tall poles round the rest wherever there's a road
// or a building a ball could reach, the boards with how far it is, the balls lying about and the cart that picks them up.
// Plain sums: driving-range.js draws them.
import { boxOf } from './roofs-plan.js';

const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };
const hash = ( a, b = 0 ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/** How a country's ranges are: 'tower' (two floors of bays, nets all round and high: Japan, Korea), or 'open'. */
export const rangeSort = ( lat, lon ) => lat > 24 && lat < 46 && lon > 124 && lon < 146 ? 'tower' : 'open';

// A bay's width and depth, how far apart the nets' poles are, and a yard, in metres.
export const BAY = 3, DEEP = 5.4, APART = 10, YARD = 0.9144;

/**
 * @param ranges golf.ranges: [ flat ring, dm ]
 * @param built( x, y ) whether there's a building; road( x, y, by ) whether a road is within `by`; open( x, y ) whether a thing may stand there
 * @returns [ { heading (the way it's played), bays: [ { at } ], huts (whether they've roofs of their own), nets: [ { a, b, high } ], poles: [ { at, high } ], boards: [ { at, n (1: fifty yards) } ], balls: [ { at, turn } ], cart: { at, heading } } ], metres
 */
export function planRanges( ranges, { sort = 'open', built = () => false, road = () => false, open = () => true } = {} ) {

	const list = [];
	for ( const flat of ranges ?? [] ) {

		const ring = Array.from( { length: flat.length / 2 }, ( _, i ) => [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ] ), box = boxOf( ring ), { at: [ cx, cy ], ux, uy, halfL, halfS } = box;
		// Its four sides: the way out over each, how far that is from the middle, and half the side's own length.
		const sides = [ [ ux, uy, halfL, halfS, 1 ], [ - ux, - uy, halfL, halfS, 1 ], [ - uy, ux, halfS, halfL, 0 ], [ uy, - ux, halfS, halfL, 0 ] ].map( ( [ ox, oy, out, wide, end ] ) => {

			// (Where its clubhouse and bays are; failing those, where the road is. The far end's seldom a long side.)
			let near = 0, by = 0;
			for ( let k = - 4; k <= 4; k ++ ) {

				const along = k / 4.5 * wide, x = cx - oy * along, y = cy + ox * along;
				if ( [ - 6, 0, 6, 12, 20 ].some( d => built( x + ox * ( out + d ), y + oy * ( out + d ) ) ) ) near ++;
				if ( road( x + ox * ( out + 12 ), y + oy * ( out + 12 ), 22 ) ) by ++;

			}
			return { ox, oy, out, wide, near, score: near * 1.2 + by * 0.35 + ( end ? 2.4 : 0 ) * Math.min( 1, halfL / halfS - 1 ) };

		} );
		const tee = sides.reduce( ( a, b ) => b.score > a.score ? b : a ), { ox, oy, out, wide } = tee, dx = - ox, dy = - oy, heading = Math.atan2( dx, dy );
		// How far in from the box's edge the grass begins, along that side.
		// (Past the clubhouse, where that stands on the range's own ground.)
		const at = ( along, d ) => [ cx - oy * along + ox * ( out - d ), cy + ox * along + oy * ( out - d ) ];
		const edge = along => { for ( let d = 0; d < out * 0.9; d += 1 ) if ( inside( ring, ...at( along, d ) ) && ! [ 0, 2.5, DEEP + 0.5 ].some( more => built( ...at( along, d + more ) ) ) ) return d; return null; };
		const spots = [], most = Math.min( 30, Math.floor( wide * 1.8 / BAY ) );
		for ( let i = 0; i < most; i ++ ) { const along = ( i - ( most - 1 ) / 2 ) * BAY, d = edge( along ); if ( d !== null ) spots.push( [ along, d ] ); }
		if ( spots.length < 5 ) continue;
		// (All in one straight row: as far in as the deepest of those that are nearly in line.)
		const middle = spots.map( s => s[ 1 ] ).sort( ( a, b ) => a - b )[ Math.floor( spots.length / 2 ) ], row = spots.filter( s => Math.abs( s[ 1 ] - middle ) < 7 ), line = Math.max( ...row.map( s => s[ 1 ] ) ) + DEEP / 2 + 0.3;
		const on = at;
		const free = ( x, y ) => open( x, y ) && ! built( x, y ) && ! road( x, y, 1.5 );
		const bays = row.map( ( [ along ] ) => ( { at: on( along, line ), along } ) ).filter( ( { at } ) => free( ...at ) && free( at[ 0 ] + ox * 2, at[ 1 ] + oy * 2 ) );
		if ( bays.length < 5 ) continue;
		// (Where the map has the building the bays are in, only the mats lie before it.)
		const housed = bays.filter( ( { at } ) => [ 3, 6, 9 ].some( d => built( at[ 0 ] + ox * ( DEEP / 2 + d ), at[ 1 ] + oy * ( DEEP / 2 + d ) ) ) ).length > bays.length * 0.5;

		// The nets: round the ring from pole to pole, but for the end it's played from.
		const poles = [], nets = [], tower = sort === 'tower', high = tower ? 26 : Math.max( 12, Math.min( 24, halfL * 0.2 ) );
		const behind = ( x, y ) => ( x - cx ) * ox + ( y - cy ) * oy > out - line - DEEP / 2 - ( tower ? 0 : 1 );
		const round = [];
		for ( let i = 0; i < ring.length; i ++ ) {

			const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			for ( let k = 0, n = Math.max( 1, Math.round( long / APART ) ); k < n; k ++ ) { const at = [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * k / n, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * k / n ]; if ( ! round.length || Math.hypot( at[ 0 ] - round.at( - 1 )[ 0 ], at[ 1 ] - round.at( - 1 )[ 1 ] ) > APART * 0.55 ) round.push( at ); }

		}
		const wants = round.map( ( a, i ) => {

			const b = round[ ( i + 1 ) % round.length ], x = ( a[ 0 ] + b[ 0 ] ) / 2, y = ( a[ 1 ] + b[ 1 ] ) / 2, long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			if ( behind( ...a ) || behind( ...b ) || long > APART * 2.2 || ! [ a, b, [ x, y ] ].every( q => free( ...q ) ) ) return - 1;
			if ( tower ) return 1;
			let nx = ( b[ 1 ] - a[ 1 ] ) / long, ny = - ( b[ 0 ] - a[ 0 ] ) / long;
			if ( inside( ring, x + nx * 2, y + ny * 2 ) ) { nx = - nx; ny = - ny; }
			return [ 8, 18, 30, 42 ].some( d => built( x + nx * d, y + ny * d ) || road( x + nx * d, y + ny * d, 8 ) ) ? 1 : 0;

		} );
		// (No gap of a pole or three in one, and no net a pole or two long.)
		const n = wants.length, runs = ( value, least, to ) => { for ( let i = 0; i < n; i ++ ) if ( wants[ i ] === value && wants[ ( i + n - 1 ) % n ] !== value ) { let k = 1; while ( k < n && wants[ ( i + k ) % n ] === value ) k ++; if ( k < least ) for ( let j = 0; j < k; j ++ ) wants[ ( i + j ) % n ] = to; } };
		runs( 0, 4, 1 ); runs( 1, 3, 0 );
		const stood = new Set();
		wants.forEach( ( want, i ) => {

			if ( want !== 1 ) return;
			const k = ( i + 1 ) % n;
			nets.push( { a: round[ i ], b: round[ k ], high } );
			for ( const j of [ i, k ] ) if ( ! stood.has( j ) ) { stood.add( j ); poles.push( { at: round[ j ], high: high + 0.6 } ); }

		} );

		// The boards, each fifty yards, a little to one side and the other by turns.
		const boards = [], balls = [], far = out * 2 - line;
		for ( let k = 1; k <= 6 && k * 50 * YARD < far - 8; k ++ ) for ( const side of [ 1, - 1 ] ) { const at = on( ( k % 2 ? 0.3 : 0.42 ) * side * wide, line + k * 50 * YARD ); if ( inside( ring, ...at ) && free( ...at ) ) { boards.push( { at, n: k } ); break; } }
		// (Most balls come down short.)
		for ( let i = 0, count = Math.min( 90, Math.round( halfL * halfS / 60 ) ); i < count; i ++ ) { const at = on( ( hash( i, 3 ) * 1.7 - 0.85 ) * wide, line + 12 + hash( i, 7 ) ** 1.4 * ( far - 22 ) ); if ( inside( ring, ...at ) && free( ...at ) ) balls.push( { at, turn: hash( i, 9 ) * 6.28 } ); }
		const cart = [ 0.34, 0.5, 0.22, 0.62 ].map( t => on( wide * ( 0.55 - t ), line + far * t ) ).find( at => inside( ring, ...at ) && free( ...at ) && boards.every( b => Math.hypot( b.at[ 0 ] - at[ 0 ], b.at[ 1 ] - at[ 1 ] ) > 6 ) );
		list.push( { heading, high, bays, huts: ! housed, nets, poles, boards, balls, cart: cart ? { at: cart, heading: heading + 1.2 } : null } );

	}
	return list;

}
