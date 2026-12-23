// Commerce Place (1986): mirror glass in steps on both sides, a rounded top.
const mirror = { style: 'glass_banded', wall: '#bccad1', glass: 'silver', floor: 3.8, bay: 2.8 };
const ring = [ [ - 12.4, - 17.6 ], [ 11, - 17.7 ], [ 11, 4 ], [ 7.5, 4 ], [ 7.5, 8 ], [ 3.5, 8 ], [ 3.5, 12 ], [ - 0.5, 12 ], [ - 0.5, 16.5 ], [ - 4.5, 16.5 ], [ - 4.5, 21 ], [ - 29.8, 21 ], [ - 29.9, 3.6 ], [ - 26.4, 3.2 ], [ - 26.4, - 0.5 ], [ - 22.9, - 0.5 ], [ - 22.7, - 4.6 ], [ - 19.5, - 4.7 ], [ - 19.6, - 9 ], [ - 15.7, - 9.2 ], [ - 15.8, - 12.7 ], [ - 12.4, - 12.9 ] ];
// (Its long steps up to a ridge along the middle, x -9.)
const toward = k => ring.map( ( [ x, z ] ) => [ - 9 + ( x + 9 ) * k, z ] );
export default {
	id: 'commerce-place', at: [ 49.286681, - 123.117006 ], heading: 46.6, pieces: [
		{ ring: [ [ - 12.4, - 17.6 ], [ 11, - 17.7 ], [ 30.2, 1.1 ], [ 30.7, 17.1 ], [ 0.1, 17.1 ], [ - 8.1, 27 ], [ - 36.5, 27.4 ], [ - 36.6, 10.7 ] ], y: [ 0, 14 ], ...mirror, floor: 4.6 },
		{ ring, y: [ 0, 70 ], ...mirror }, { ring, y: [ 70, 80 ], top: toward( 0.72 ), ...mirror }, { ring: toward( 0.72 ), y: [ 80, 88 ], top: toward( 0.25 ), ...mirror },
	],
};
