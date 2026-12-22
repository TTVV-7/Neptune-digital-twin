import { box } from '../shape.mjs';

// Deutsche Bank Center (Time Warner Center): two slanting towers of dark glass, the same height, on a base that bends
// round Columbus Circle, with a great clear window in the middle of it. (The map has the whole block 228 m high.)
const glass = { style: 'glass_fins', wall: '#8b969e', glass: 'smoke', floor: 4.2, bay: 3 }, stone = { style: 'piers_glass', wall: '#a7aaab', glass: 'smoke', floor: 5, bay: 4.5 };
const BASE = 35, upright = ( ring, y, look = glass ) => ( { ring, y, top: ring, ...look } );
const front = [ [ 53.2, - 46.9 ], [ 52.8, 40.2 ], [ 22.8, 56.5 ], [ 8.4, 52 ], [ 8.2, 47 ], [ - 19.1, 47 ], [ - 18.8, 53 ], [ - 31.7, 57.6 ], [ - 47.4, 67.3 ], [ - 55.3, 74.7 ], [ - 59.1, 79.9 ], [ - 67.1, 93.5 ], [ - 72, 101 ], [ - 75.9, 101 ], [ - 75.8, - 47 ] ];
const crescent = [ [ - 72.5, 76 ], [ - 54, 52.5 ], [ - 28.2, 30 ], [ - 19.1, 18.6 ], [ 7.2, 17.6 ], [ 13.4, 21.6 ], [ 46.8, 37.6 ], [ 50, 39.6 ], [ 22.6, 54.4 ], [ 9.4, 50 ], [ 8.6, 45.6 ], [ - 19.4, 45.6 ], [ - 21, 51 ], [ - 33.6, 54.4 ], [ - 45.1, 60.6 ], [ - 55.7, 69.2 ], [ - 64, 79.5 ], [ - 70, 92 ], [ - 73, 92 ] ];
// The towers: footprint, and the lower shoulders beside each.
const towers = [ [ [ 7.5, - 21.2 ], [ 39.4, - 39.3 ], [ 38.9, - 12.7 ], [ 7.4, 5.7 ] ], [ [ - 49.6, 11.8 ], [ - 18.8, - 6.2 ], [ - 19.2, 21.3 ], [ - 50.2, 39 ] ] ];
const grown = ( ring, k ) => { const cx = ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / 4, cz = ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / 4; return ring.map( ( [ x, z ] ) => [ cx + ( x - cx ) * k, cz + ( z - cz ) * k ] ); };

export default {
	id: 'deutsche-bank-center', at: [ 40.768626, - 73.983081 ], heading: 28.8, pieces: [
		upright( front, [ 0, BASE ], stone ),
		upright( crescent, [ BASE, 42 ] ),
		// The great window.
		{ ring: box( - 18.6, 44, 7.8, 48.4 ), y: [ 0, 45 ], top: box( - 18.6, 44, 7.8, 48.4 ), style: 'glass_blue', wall: '#d5dce0', glass: 'sky', floor: 5, bay: 5 },
		upright( [ [ - 72.7, - 39.5 ], [ - 59.8, - 39.4 ], [ - 60, 56.7 ], [ - 72.4, 70 ] ], [ BASE, 54 ] ),
		upright( box( - 19, - 42, 7.5, 18 ), [ BASE, 55 ] ),
		upright( [ [ 42.8, - 29.8 ], [ 47.6, - 29.8 ], [ 46.8, 38 ], [ 13.4, 22.4 ], [ 13.4, 21.4 ], [ 42.8, 29 ] ], [ BASE, 80 ] ),
		upright( [ [ 7.8, - 42 ], [ 39.4, - 41.8 ], [ 39.4, - 39.3 ], [ 7.5, - 21.2 ] ], [ BASE, 105 ] ),
		upright( [ [ 14.2, 5 ], [ 43, - 11.9 ], [ 42.8, 29 ], [ 7.5, 20.1 ], [ 7.4, 5.7 ], [ 12.9, 2.7 ] ], [ BASE, 105 ] ),
		upright( [ [ - 59.8, - 39.4 ], [ - 50.5, - 39.3 ], [ - 49.6, 17.4 ], [ - 54.1, 20.5 ], [ - 54.3, 44.7 ], [ - 60, 48 ] ], [ BASE, 105 ] ),
		upright( [ [ - 50.1, - 42.4 ], [ - 19, - 42.2 ], [ - 18.8, - 6.2 ], [ - 49.6, 11.8 ] ], [ BASE, 125 ] ),
		upright( [ [ 39.1, - 33.9 ], [ 42.8, - 33.9 ], [ 43, - 11.9 ], [ 14.2, 5 ], [ 12.9, 2.7 ], [ 38.9, - 12.7 ] ], [ BASE, 191 ] ),
		upright( [ [ - 49.6, 17.4 ], [ - 50.2, 39 ], [ - 24.3, 24.1 ], [ - 24.2, 27.2 ], [ - 54.3, 44.7 ], [ - 54.1, 20.5 ] ], [ BASE, 191 ] ),
		// Bright glass round the top of each tower.
		...towers.flatMap( ring => [ upright( ring, [ BASE, 214 ] ), upright( grown( ring, 0.97 ), [ 214, 215.5 ], { finish: 'metal', wall: '#3c4348' } ), upright( ring, [ 215.5, 228 ], { ...glass, wall: '#cfd8dd', glass: 'silver', floor: 6.2 } ) ] ),
	],
};
