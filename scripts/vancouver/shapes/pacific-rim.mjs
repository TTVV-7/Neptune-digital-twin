// The Fairmont Pacific Rim (2010): white bands and blue glass, its harbour end cut on the slant.
const tower = [ [ - 21.6, 8 ], [ - 14, 6.5 ], [ 10, 15 ], [ 22.4, 22.6 ], [ 22.4, 50 ], [ - 21.4, 50 ] ];
export default {
	id: 'pacific-rim', at: [ 49.288166, - 123.116852 ], heading: 21.2, pieces: [
		{ ring: [ [ 21.8, 22.7 ], [ 22.8, 68.6 ], [ - 21.2, 50.7 ], [ - 21, 19.3 ], [ - 22.1, - 26.7 ], [ 21.8, - 25.6 ] ], y: [ 0, 26 ], style: 'glass_banded', wall: '#dbe2e3', glass: 'sky', floor: 4.6, bay: 3 },
		{ ring: tower, y: [ 26, 133 ], style: 'tower_rails', wall: '#eef2f2', glass: 'blue', floor: 3.1, bay: 3 },
		{ ring: tower.map( ( [ x, z ] ) => [ x * 0.94, 30 + ( z - 30 ) * 0.88 ] ), y: [ 133, 141 ], style: 'tower_rails', wall: '#f2f5f5', glass: 'sky', floor: 4, bay: 3 },
	],
};
