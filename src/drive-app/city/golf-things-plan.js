import { FAIRWAY, GREEN, SAND, TEE } from './golf-plan.js';
import { boxOf } from './roofs-plan.js';

// What's out on a golf course besides its flags: at each tee a sign for the hole, a bench, a ball washer and the two markers to play from;
// carts waiting by the tees and the greens and in a row at the clubhouse; a rake by each bunker. Plain sums: golf-things.js draws them.

const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ i ], [ bx, by ] = ring[ j ]; if ( ay > y !== by > y && x < ( bx - ax ) * ( y - ay ) / ( by - ay ) + ax ) hit = ! hit; } return hit; };
const metres = ring => { const out = []; for ( let i = 0; i + 1 < ring.length; i += 2 ) out.push( [ ring[ i ] / 10, ring[ i + 1 ] / 10 ] ); return out; };
const luck = ( x, y, k ) => { const v = Math.sin( x * 12.9898 + y * 78.233 + k * 37.719 ) * 43758.5453; return v - Math.floor( v ); };

/**
 * @param golf planGolf()'s
 * @param buildings [ [ [ x, y ] ] ] what stands about, for the clubhouse
 * @param free( x, y ) whether there's clear ground for a cart or a bench; lie( x, y ) its height
 * @returns { tees: [ { at, heading (the way it's read), number } ], markers: [ { at, heading, wide } ], carts: [ { at, heading, seed } ], rakes: [ { at, heading } ] }
 */
export function planGolfThings( golf, { buildings = [], free = () => true, lie = () => 0, half = Infinity, most = 400 } = {} ) {

	const out = { tees: [], markers: [], carts: [], rakes: [] };
	if ( ! golf?.laid ) return out;
	const all = golf.laid.map( ( [ made, turn, ring ] ) => { const p = metres( ring ), box = boxOf( p ), r = Math.hypot( box.halfL, box.halfS ); return { made, p, box, r, at: box.at }; } );
	const greens = all.filter( one => one.made === GREEN && ! ( golf.ranges ?? [] ).some( ring => inside( metres( ring ), ...one.at ) ) ), tees = all.filter( one => one.made === TEE ), keep = all.filter( one => one.made !== FAIRWAY );
	// (Never on what's mown short, nor in the sand.)
	const clear = ( x, y, room = 1 ) => Math.max( Math.abs( x ), Math.abs( y ) ) < half - 6 && [ [ 0, 0 ], [ room, 0 ], [ - room, 0 ], [ 0, room ], [ 0, - room ] ].every( ( [ a, b ] ) => free( x + a, y + b ) && ! keep.some( one => Math.hypot( one.at[ 0 ] - x, one.at[ 1 ] - y ) < one.r + 1 && inside( one.p, x + a, y + b ) ) ) && Math.abs( lie( x + 1, y ) - lie( x - 1, y ) ) < 0.5 && Math.abs( lie( x, y + 1 ) - lie( x, y - 1 ) ) < 0.5;
	const cart = ( x, y, heading ) => { if ( out.carts.length >= most || ! clear( x, y, 1.3 ) || out.carts.some( c => Math.hypot( c.at[ 0 ] - x, c.at[ 1 ] - y ) < 1.5 ) ) return false; out.carts.push( { at: [ x, y ], heading, seed: luck( x, y, 3 ) } ); return true; };

	const signed = [];
	let number = 0;
	for ( const { at: [ x, y ], box } of tees ) {

		if ( box.halfL < 1.6 || box.halfS < 1.2 ) continue;
		// The way it's played: along the tee to a green, or straight at the nearest there is.
		let best = null, least = Infinity;
		for ( const g of greens ) {

			const dx = g.at[ 0 ] - x, dy = g.at[ 1 ] - y, d = Math.hypot( dx, dy );
			if ( d < 60 || d > 620 ) continue;
			const along = Math.abs( dx * box.ux + dy * box.uy ) / d, cost = d * ( box.halfL > box.halfS * 1.4 ? 3.2 - 2.2 * along : 1 );
			if ( cost < least ) { least = cost; best = [ dx / d, dy / d ]; }

		}
		if ( ! best ) continue;
		const long = Math.abs( best[ 0 ] * box.ux + best[ 1 ] * box.uy ), s = best[ 0 ] * box.ux + best[ 1 ] * box.uy < 0 ? - 1 : 1, [ ux, uy ] = long > 0.8 ? [ box.ux * s, box.uy * s ] : best, heading = Math.atan2( ux, uy );
		const deep = Math.abs( ux * box.ux + uy * box.uy ) * box.halfL + Math.abs( ux * box.uy - uy * box.ux ) * box.halfS, wide = Math.abs( ux * box.uy - uy * box.ux ) * box.halfL + Math.abs( ux * box.ux + uy * box.uy ) * box.halfS;
		out.markers.push( { at: [ x + ux * deep * 0.25, y + uy * deep * 0.25 ], heading, wide: Math.min( 2.6, wide * 0.6 ) } );
		// (A hole has a few tees, for the strong and the weak: one sign between them.)
		if ( signed.some( t => Math.hypot( t[ 0 ] - x, t[ 1 ] - y ) < 45 && t[ 2 ] * ux + t[ 3 ] * uy > 0.5 ) ) continue;
		for ( const side of luck( x, y, 1 ) < 0.5 ? [ 1, - 1 ] : [ - 1, 1 ] ) {

			const a = x + uy * side * ( wide + 2 ) - ux * deep * 0.3, b = y - ux * side * ( wide + 2 ) - uy * deep * 0.3;
			if ( ! clear( a, b, 1.2 ) ) continue;
			out.tees.push( { at: [ a, b ], heading: Math.atan2( - uy * side, ux * side ), number: number ++ % 18 + 1 } );
			signed.push( [ x, y, ux, uy ] );
			if ( luck( x, y, 2 ) < 0.5 ) for ( const back of [ 4.2, 6.5 ] ) if ( cart( a + uy * side * 1.4 - ux * back, b - ux * side * 1.4 - uy * back, heading ) && luck( x, y, 4 ) < 0.6 ) break;
			break;

		}

	}
	for ( const { at: [ x, y ], r } of greens ) {

		if ( luck( x, y, 5 ) > 0.55 ) continue;
		const from = luck( x, y, 6 ) * 6.283;
		for ( let k = 0; k < 8; k ++ ) {

			const t = from + k * 0.785, a = x + Math.sin( t ) * ( r + 4.5 ), b = y + Math.cos( t ) * ( r + 4.5 );
			if ( cart( a, b, t + 1.57 ) ) { if ( luck( x, y, 7 ) < 0.35 ) cart( a + Math.cos( t ) * 3, b - Math.sin( t ) * 3, t + 1.57 ); break; }

		}

	}
	// A rake at the edge of the sand, lying away from it.
	for ( const { made, p, at: [ x, y ] } of all ) {

		if ( made !== SAND || out.rakes.length > most ) continue;
		const [ a, b ] = p[ Math.floor( luck( x, y, 8 ) * p.length ) ], d = Math.hypot( a - x, b - y ) || 1, e = a + ( a - x ) / d * 0.9, n = b + ( b - y ) / d * 0.9;
		if ( free( e, n ) && Math.max( Math.abs( e ), Math.abs( n ) ) < half ) out.rakes.push( { at: [ e, n ], heading: Math.atan2( a - x, b - y ) + 1.57 } );

	}
	// The clubhouse: the biggest building on the grounds, its carts in a row along a side of it.
	for ( const ring of ( golf.rings ?? [] ).map( metres ) ) {

		const houses = buildings.filter( p => p.length > 2 && inside( ring, p[ 0 ][ 0 ], p[ 0 ][ 1 ] ) ).map( p => { const box = boxOf( p ); return { p, box, size: box.halfL * box.halfS * 4 }; } ).filter( one => one.size > 220 && one.size < 6000 ).sort( ( a, b ) => b.size - a.size );
		if ( ! houses.length ) continue;
		const { box } = houses[ 0 ];
		let row = [];
		for ( const [ ux, uy, long, out_ ] of [ [ box.ux, box.uy, box.halfL, box.halfS ], [ box.uy, - box.ux, box.halfS, box.halfL ] ] ) for ( const side of [ 1, - 1 ] ) for ( const off of [ 4, 7 ] ) {

			const these = [], ox = uy * side, oy = - ux * side;
			for ( let s = - long + 1; s < long && these.length < 14; s += 1.55 ) { const x = box.at[ 0 ] + ux * s + ox * ( out_ + off ), y = box.at[ 1 ] + uy * s + oy * ( out_ + off ); if ( clear( x, y, 1.2 ) ) these.push( [ x, y, Math.atan2( ox, oy ) ] ); }
			if ( these.length > row.length ) row = these;

		}
		if ( row.length > 3 ) for ( const spot of row ) cart( ...spot );

	}
	return out;

}
