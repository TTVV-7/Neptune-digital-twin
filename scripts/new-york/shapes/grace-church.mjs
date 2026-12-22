import { box, round, shrink } from '../shape.mjs';

// Grace Church: white marble Gothic where Broadway bends, a slim tower over the front door with a tall eight-sided marble
// spire, a high nave between low aisles and arms to both sides, pinnacles all along. x ahead: uptown; z right: away from
// Broadway (the front is on the left, z -27).
const marble = { finish: 'stone', wall: '#d9d5ca' }, trim = { finish: 'stone', wall: '#e8e4da' }, dark = { finish: 'stone', wall: '#3b4149' }, slate = { finish: 'ribs', wall: '#5d6469' };
const X = - 1.9;	// (The middle of the nave.)
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
// A gabled roof on a box: its ridge along z, or along x.
const gable = ( x0, z0, x1, z1, y0, y1, along ) => at( box( x0, z0, x1, z1 ), y0, y1, slate, along ? [ [ x0, ( z0 + z1 ) / 2 ], [ x1, ( z0 + z1 ) / 2 ], [ x1, ( z0 + z1 ) / 2 ], [ x0, ( z0 + z1 ) / 2 ] ] : [ [ ( x0 + x1 ) / 2, z0 ], [ ( x0 + x1 ) / 2, z0 ], [ ( x0 + x1 ) / 2, z1 ], [ ( x0 + x1 ) / 2, z1 ] ] );
// Something on a wall that faces along x (or z), from u0 to u1 along it, `out` m proud; and a pointed window there.
const on = ( along, wall, s, u0, u1, out ) => along ? box( wall - s * 1.4, u0, wall + s * out, u1 ) : box( u0, wall - s * 1.4, u1, wall + s * out );
const lancet = ( along, wall, s, u, w, y0, y1, look = dark, out = 0.12 ) => [ at( on( along, wall, s, u - w, u + w, out ), y0, y1 - w * 1.5, look ), at( on( along, wall, s, u - w, u + w, out ), y1 - w * 1.5, y1, look, on( along, wall, s, u - 0.05, u + 0.05, out ) ) ];
const pinnacle = ( x, z, r, y0, y1, y2 ) => [ at( box( x - r, z - r, x + r, z + r ), y0, y1, trim ), at( box( x - r, z - r, x + r, z + r ), y1, y2, trim, shrink( box( x - r, z - r, x + r, z + r ), 0.05 ) ) ];
const both = [ - 1, 1 ];

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'grace-church', at: [ 40.732, - 73.990872 ], heading: 11.9, pieces: [
		// The aisles, the nave and its roof, the arms, the choir.
		at( box( X - 9.2, - 23.6, X + 9.2, 14.8 ), 0, 9.5, marble ),
		at( box( X - 4.8, - 23.6, X + 4.8, 21.3 ), 0, 16, marble ),
		gable( X - 5.1, - 23.8, X + 5.1, 21.5, 16, 23.5 ),
		at( box( - 16.4, - 6.6, 12.2, 5.6 ), 0, 15, marble ),
		gable( - 16.6, - 6.8, 12.4, 5.8, 15, 22.5, true ),
		at( box( 11, - 6.9, 12.7, 5.9 ), 15, 23.2, marble, [ [ 11, - 0.5 ], [ 12.7, - 0.5 ], [ 12.7, - 0.5 ], [ 11, - 0.5 ] ] ),
		at( box( - 16.9, - 6.9, - 15.2, 5.9 ), 15, 23.2, marble, [ [ - 16.9, - 0.5 ], [ - 15.2, - 0.5 ], [ - 15.2, - 0.5 ], [ - 16.9, - 0.5 ] ] ),
		at( box( X - 5.2, 20.4, X + 5.2, 21.8 ), 16, 24.2, marble, [ [ X, 20.4 ], [ X, 20.4 ], [ X, 21.8 ], [ X, 21.8 ] ] ),
		// Their windows: the aisles' and the nave's over them, the great ones at the ends of the arms.
		...both.flatMap( s => [ - 20.2, - 15.4, - 10.6 ].flatMap( u => [ ...lancet( true, X + s * 9.2, s, u, 0.95, 2, 7.6 ), ...lancet( true, X + s * 4.8, s, u, 0.9, 10.8, 15 ) ] ) ),
		...lancet( true, 12.2, 1, - 0.5, 2.6, 3, 14 ), ...lancet( true, - 16.4, - 1, - 0.5, 2.6, 3, 14 ),
		...both.flatMap( s => lancet( true, X + s * 9.2, s, 10.2, 1.1, 2, 7.8 ) ), ...lancet( false, 21.3, 1, X, 2.6, 4, 15 ),
		// Buttresses with pinnacles between them, and at the corners.
		...both.flatMap( s => [ - 22.9, - 17.8, - 13, - 8 ].flatMap( z => pinnacle( X + s * 9.4, z, 0.55, 0, 11.3, 14.8 ) ) ),
		...[ [ 11.9, - 6.4 ], [ 11.9, 5.4 ], [ - 16.1, - 6.4 ], [ - 16.1, 5.4 ] ].flatMap( ( [ x, z ] ) => pinnacle( x, z, 0.8, 0, 18, 23 ) ),
		// The tower: the door under its gable, the rose window, the bells' tall openings.
		at( box( X - 4.3, - 27.2, X + 4.3, - 19 ), 0, 33, marble ),
		...lancet( false, - 27.2, - 1, X, 2.5, 0, 8.4, trim, 0.45 ), ...lancet( false, - 27.2, - 1, X, 1.7, 0, 6.6, dark, 0.65 ),
		at( on( false, - 27.2, - 1, X - 0.95, X + 0.95, 0.2 ), 11.3, 12.6, dark, on( false, - 27.2, - 1, X - 2.2, X + 2.2, 0.2 ) ), at( on( false, - 27.2, - 1, X - 2.2, X + 2.2, 0.2 ), 12.6, 14.4, dark ), at( on( false, - 27.2, - 1, X - 2.2, X + 2.2, 0.2 ), 14.4, 15.7, dark, on( false, - 27.2, - 1, X - 0.95, X + 0.95, 0.2 ) ),
		at( box( X - 4.6, - 27.5, X + 4.6, - 18.7 ), 18.6, 19.3, trim ),
		...both.flatMap( s => [ ...lancet( false, - 27.2, - 1, X + s * 1.5, 0.85, 21, 31 ), ...lancet( false, - 19, 1, X + s * 1.5, 0.85, 24, 31 ), ...lancet( true, X + s * 4.3, s, - 24.7, 0.85, 21, 31 ), ...lancet( true, X + s * 4.3, s, - 21.5, 0.85, 21, 31 ) ] ),
		at( box( X - 4.7, - 27.6, X + 4.7, - 18.6 ), 32.6, 34, trim ),
		...both.flatMap( s => [ - 27, - 19.2 ].flatMap( z => pinnacle( X + s * 4.1, z, 0.95, 0, 35.5, 43 ) ) ),
		// The spire, with a small gable on every other side at its foot, and its cross.
		at( round( X, - 23.1, 4.05, 4.05, 8 ), 34, 68, { ...marble, wall: '#dedacf' }, round( X, - 23.1, 0.3, 0.3, 8 ) ),
		...[ [ true, X + 3.3, 1, - 23.1 ], [ true, X - 3.3, - 1, - 23.1 ], [ false, - 19.8, 1, X ], [ false, - 26.4, - 1, X ] ].flatMap( ( [ along, wall, s, u ] ) => [ ...lancet( along, wall, s, u, 1.2, 34, 41.4, trim, 0.4 ), ...lancet( along, wall, s, u, 0.7, 34.6, 39.8, dark, 0.55 ) ] ),
		at( round( X, - 23.1, 0.55, 0.55, 6 ), 60, 61, trim ),
		at( box( X - 0.15, - 23.25, X + 0.15, - 22.95 ), 68, 70.5, trim ),
	].map( outward ),
};
