import { box, dome, round } from '../shape.mjs';

// The United Nations General Assembly and the conference building beside it: a long low hall of pale stone whose sides
// curve in and whose roof sweeps down in the middle and up at both ends, with a shallow dome on it. (The Secretariat
// has its own file. `over`: a mapped block that isn't there, in front of the north door.)
const stone = { finish: 'stone', wall: '#dcd8cb' };
// Along the hall: how far along, its west wall, its east wall, its roof.
const along = [ [ - 20.6, - 96, - 46.2, 23 ], [ - 4, - 94.4, - 48, 20.2 ], [ 14, - 93.6, - 48.6, 18.2 ], [ 34, - 94.2, - 47.6, 17.4 ], [ 54, - 96.6, - 45, 18.6 ], [ 72, - 99.8, - 41.6, 21.2 ], [ 86, - 102.8, - 38.4, 24.2 ], [ 95.9, - 105.1, - 36.1, 27 ] ];
const hall = along.slice( 1 ).flatMap( ( b, i ) => {

	const a = along[ i ], ring = [ [ a[ 0 ], a[ 1 ] ], [ b[ 0 ], b[ 1 ] ], [ b[ 0 ], b[ 2 ] ], [ a[ 0 ], a[ 2 ] ] ], low = Math.min( a[ 3 ], b[ 3 ] ), high = Math.max( a[ 3 ], b[ 3 ] );
	// (The slope: the lower end's corners are drawn over to the higher end.)
	return [ { ring, y: [ 0, low ], ...stone }, { ring, y: [ low, high ], top: b[ 3 ] > a[ 3 ] ? [ ring[ 1 ], ring[ 1 ], ring[ 2 ], ring[ 2 ] ] : [ ring[ 0 ], ring[ 0 ], ring[ 3 ], ring[ 3 ] ], ...stone } ];

} );
export default {
	id: 'un-assembly', at: [ 40.749466, - 73.96721 ], heading: 28.8, over: [ [ 97.3, - 70.8 ] ], pieces: [
		...hall,
		// The north front, glass between marble piers under the roof's edge; the great window at the south end.
		{ ring: [ [ 95, - 102.6 ], [ 96.5, - 102.6 ], [ 96.5, - 38.6 ], [ 95, - 38.6 ] ], y: [ 0, 23.4 ], style: 'piers_glass', wall: '#e3dfd3', glass: 'green', floor: 5.8, bay: 3.2 },
		{ ring: box( - 21.2, - 92, - 19, - 50 ), y: [ 0, 19.2 ], style: 'glass_fins', wall: '#cfd3c9', glass: 'green', floor: 4.8, bay: 3 },
		...dome( round( 39, - 70.5, 16.8, 16.8, 20 ), 16, 11.5, { finish: 'ribs', wall: '#93a89c' }, 4 ),
		{ ring: round( 39, - 70.5, 1.6, 1.6, 8 ), y: [ 27.2, 28.6 ], finish: 'metal', wall: '#a9b5ae' },
		// The conference building, over the river drive, and the lobby joining the two.
		{ ring: box( - 10.4, - 47.4, 15.3, - 28 ), y: [ 0, 13.8 ], style: 'glass_fins', wall: '#cfd3c9', glass: 'green', floor: 4.6, bay: 2.4 },
		{ ring: [ [ - 94, - 28.5 ], [ 26.3, - 28.6 ], [ 26.3, 26.9 ], [ - 92.9, 20.9 ] ], y: [ 0, 18.4 ], style: 'ribbon', wall: '#d9d5c9', glass: 'green', floor: 4.6, bay: 5 },
		{ ring: box( - 86.8, - 26, 11.5, 11.4 ), y: [ 18.4, 21.6 ], ...stone },
	],
};
