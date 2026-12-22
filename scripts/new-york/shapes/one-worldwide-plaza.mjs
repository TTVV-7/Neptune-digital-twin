import { box, cut, round, shrink } from '../shape.mjs';

// One Worldwide Plaza: a brick tower that steps up from a wide foot, loses its corners near the top, and ends in a dark row of
// columns, a tall eight-sided copper roof and a little pyramid of glass.
const brick = { style: 'civic', wall: '#d2ae94', glass: 'smoke', floor: 3.9, bay: 3.35 }, white = { finish: 'stone', wall: '#e6dccb' }, copper = { finish: 'stone', wall: '#739a8c' };
const upright = ( ring, y, look = brick ) => ( { ring, y, top: ring, ...look } );
const foot = [ [ 30.4, 43.7 ], [ 12, 44.2 ], [ 12.1, 41.6 ], [ 6.9, 43.5 ], [ 1.7, 44.3 ], [ - 4.8, 43.9 ], [ - 10.8, 41.5 ], [ - 10.9, 44.2 ], [ - 30.1, 44.1 ], [ - 30.2, 13.5 ], [ - 28.5, 13.6 ], [ - 30.4, 5.8 ], [ - 30.9, - 0.5 ], [ - 30.1, - 6.7 ], [ - 28.4, - 12.8 ], [ - 30.4, - 12.7 ], [ - 30.4, - 43.9 ], [ - 11.2, - 43.9 ], [ - 11.1, - 41.8 ], [ - 4.9, - 43.8 ], [ 1.5, - 44.3 ], [ 6.7, - 43.5 ], [ 11.8, - 41.7 ], [ 11.5, - 44.1 ], [ 30.1, - 44.3 ], [ 30.2, - 13.7 ], [ 28.2, - 13.6 ], [ 30.4, - 6 ], [ 30.7, 1 ], [ 30.2, 7.5 ], [ 28.1, 13.9 ], [ 30.1, 13.8 ] ];
const inner = [ [ - 11.1, - 41.6 ], [ - 4.9, - 43.6 ], [ 4.2, - 44 ], [ 11.8, - 41.5 ], [ 17, - 38 ], [ 26.2, - 17.2 ], [ 30.5, 1 ], [ 26.6, 16.8 ], [ 16.7, 37.9 ], [ 9.5, 42.4 ], [ - 1, 44 ], [ - 8.5, 42.6 ], [ - 15.8, 38 ], [ - 26.8, 16.8 ], [ - 30.7, 3 ], [ - 26.8, - 17.4 ], [ - 15.7, - 38 ] ];
const crown = cut( - 26.4, - 26.3, 26.2, 26.2, 9.6 ), eave = cut( - 25.6, - 25.5, 25.4, 25.4, 9.3 ), small = shrink( eave, 0.21 );

export default {
	id: 'one-worldwide-plaza', at: [ 40.762235, - 73.986951 ], heading: 29.4, pieces: [
		upright( foot, [ 0, 19.5 ] ), { ring: shrink( foot, 1.008 ), y: [ 19, 20.4 ], ...white }, upright( inner, [ 19.5, 31.2 ] ),
		upright( box( - 19.4, - 37.8, 20.5, 38 ), [ 0, 54.6 ] ), { ring: box( - 19.8, - 38.2, 20.9, 38.4 ), y: [ 54, 55.4 ], ...white },
		upright( box( - 17.3, - 35.9, 18, 36.1 ), [ 0, 66.3 ] ), upright( box( - 15, - 33.7, 15.5, 33.5 ), [ 0, 78 ] ),
		upright( cut( - 26.9, - 26.6, 26.7, 26.4, 2.8 ), [ 0, 163.8 ] ), { ring: cut( - 27.3, - 27, 27.1, 26.8, 2.8 ), y: [ 162.8, 164.8 ], ...white },
		upright( crown, [ 163.8, 179.4 ], { ...brick, wall: '#e6d8c4' } ), { ring: shrink( crown, 1.014 ), y: [ 178.8, 180.6 ], ...white },
		// The row of columns under the roof.
		upright( shrink( crown, 0.975 ), [ 180.6, 188.4 ], { style: 'piers_glass', wall: '#e6dccb', glass: 'black', floor: 60, bay: 3.35 } ),
		{ ring: shrink( crown, 1.014 ), y: [ 188.4, 190 ], ...white },
		{ ring: eave, y: [ 190, 226 ], top: small, ...copper },
		// Its dormers, and the lantern.
		...[ [ 1, 0 ], [ 0, 1 ], [ - 1, 0 ], [ 0, - 1 ] ].flatMap( ( [ a, b ] ) => [ [ 194, 23.2, [ - 12, - 4, 4, 12 ] ], [ 206, 16.6, [ - 5.5, 0, 5.5 ] ] ].flatMap( ( [ y, r, list ] ) => list.map( t => {

			const x = a * r + b * t, z = b * r + a * t;
			return { ring: box( x - 1.2, z - 1.2, x + 1.2, z + 1.2 ), y: [ y, y + 3 ], top: box( x - 1, z - 1, x + 1, z + 1 ), finish: 'stone', wall: '#465750' };

		} ) ) ),
		{ ring: round( 0, 0, 5.4, 5.4, 8 ), y: [ 226, 228.6 ], finish: 'stone', wall: '#4a5550' }, { ring: round( 0, 0, 5.9, 5.9, 8 ), y: [ 228.6, 229.2 ], ...copper },
		{ ring: round( 0, 0, 5.4, 5.4, 8 ), y: [ 229.2, 238 ], top: round( 0, 0, 0.1, 0.1, 8 ), finish: 'metal', wall: '#b9cfc4' },
	],
};
