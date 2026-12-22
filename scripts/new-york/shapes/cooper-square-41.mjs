import { box } from '../shape.mjs';

// 41 Cooper Square: a glass box behind a skin of bent steel mesh standing off its walls, lifted from the pavement on slanting
// legs and torn open down the middle of its front. x ahead: uptown; z left: Cooper Square (the front is at z -15).
const mesh = { finish: 'metal', wall: '#b9bdbf' }, glass = { style: 'glass_fins', wall: '#8d979c', glass: 'smoke', floor: 4.2, bay: 2.4 }, leg = { finish: 'stone', wall: '#b9b6ae' };
const Z = - 13.4;	// (The glass behind the skin.)
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
// The skin at a height: the edges of the tear, and how far each half stands out at its outer end, its middle and the tear.
const skin = [ [ 5.6, - 3.5, 4.5, 0.8, 1.4, 0.9 ], [ 11, - 4.5, 7, 1.2, 2.2, 1.3 ], [ 18, - 1.5, 8.5, 1.5, 1.4, 2 ], [ 26, - 1.5, 3.5, 1.1, 2.1, 1.4 ], [ 33.5, 0, 2.2, 1.6, 1.3, 1.8 ], [ 38.6, 0.6, 1.8, 1.2, 1.9, 1.2 ] ];
const left = ( [ , a, , p, q, r ] ) => [ [ - 27.4, Z + 3 ], [ - 27.4, Z - p ], [ ( a - 27.4 ) / 2, Z - q ], [ a, Z - r ], [ a, Z + 3 ] ];
const right = ( [ , , b, p, q, r ] ) => [ [ b, Z + 3 ], [ b, Z - r ], [ ( b + 27.4 ) / 2, Z - p ], [ 27.4, Z - q ], [ 27.4, Z + 3 ] ];

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'cooper-square-41', at: [ 40.728506, - 73.990254 ], heading: 28.7, pieces: [
		at( box( - 26.4, Z, 26.4, 14.6 ), 0, 37.8, glass ),
		at( box( - 18, - 6, 20, 11 ), 37.8, 41, { finish: 'metal', wall: '#8f9598' } ),
		...skin.slice( 1 ).flatMap( ( up, i ) => [ at( left( skin[ i ] ), skin[ i ][ 0 ], up[ 0 ], mesh, left( up ) ), at( right( skin[ i ] ), skin[ i ][ 0 ], up[ 0 ], mesh, right( up ) ) ] ),
		// The skin round the two ends and the back.
		...[ - 1, 1 ].map( s => at( box( s * 25.8, Z + 0.7, s * 27.4, 14.9 ), 5.6, 38.6, { ...glass, style: 'ribbon', wall: '#c6cacc', glass: 'smoke' }, null ) ),
		at( box( - 25.8, 14, 25.8, 15.1 ), 5.6, 38.6, { ...glass, style: 'ribbon', wall: '#c6cacc' } ),
		// The slanting legs.
		...[ - 23, - 14, - 5, 6, 15, 24 ].map( ( x, i ) => at( box( x - 0.5, Z - 1.2, x + 0.5, Z + 0.4 ), 0, 5.7, leg, box( x + ( i % 2 ? 1.6 : - 1.6 ) - 0.5, Z - 0.7, x + ( i % 2 ? 1.6 : - 1.6 ) + 0.5, Z + 0.4 ) ) ),
	].map( outward ),
};
