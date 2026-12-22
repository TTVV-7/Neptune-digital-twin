// The MNP Tower (2014): a leaf of blue glass bending round the Marine Building's back.
const leaf = [ [ - 2.8, 12.6 ], [ - 11.5, 15.9 ], [ - 13.1, 15.4 ], [ - 15.9, 9 ], [ - 17.5, 1.2 ], [ - 17.6, - 4.8 ], [ - 16.1, - 10.9 ], [ - 13.9, - 12.7 ], [ - 6.5, - 14.2 ], [ 0.4, - 13.9 ], [ 6.4, - 11.9 ], [ 10.9, - 8.3 ], [ 14.8, - 4.5 ], [ 21.8, 4.7 ], [ 21.5, 8.8 ], [ 15.8, 9.5 ] ];
const glass = { style: 'glass_fins', wall: '#cadbe3', glass: 'blue', floor: 3.9, bay: 2.6 };
export default {
	id: 'mnp-tower', at: [ 49.287622, - 123.117646 ], heading: 23.7, pieces: [
		{ ring: [ [ - 2.8, 12 ], [ 15.8, 9.5 ], [ 24.8, 20.4 ], [ - 3.2, 20.4 ] ], y: [ 0, 11 ], ...glass, glass: 'sky' },
		{ ring: leaf, y: [ 0, 134 ], ...glass },
		{ ring: leaf.map( ( [ x, z ] ) => [ x * 0.93, z * 0.93 ] ), y: [ 134, 142 ], ...glass, glass: 'sky', floor: 8 },
	],
};
