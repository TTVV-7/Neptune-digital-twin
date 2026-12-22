// Park Place (1984): a square grid of pink stone with bronze windows, its corner toward the cathedral cut away, a lower step north.
const grid = { style: 'eggcrate', wall: '#e4cfc6', glass: 'bronze', floor: 3.75, bay: 2.9 };
const tower = [ [ - 22, 1 ], [ - 7, - 14 ], [ 19.5, - 14 ], [ 20, 24 ], [ 13, 30.5 ], [ - 22, 30.5 ] ];
export default {
	id: 'park-place', at: [ 49.284996, - 123.119123 ], heading: 44.8, pieces: [
		{ ring: [ [ - 22, - 19 ], [ - 8, - 34 ], [ - 8, - 38.5 ], [ 13, - 39 ], [ 22, - 30 ], [ 22, 24 ], [ 13, 33 ], [ - 22, 30.5 ] ], y: [ 0, 12 ], ...grid, floor: 6 },
		{ ring: tower, y: [ 12, 138 ], ...grid }, { ring: [ [ 0, - 18.5 ], [ 19.5, - 18.5 ], [ 19.5, - 14 ], [ - 5, - 14 ] ], y: [ 12, 105 ], ...grid },
		{ ring: [ [ - 14, 4 ], [ - 2, - 8 ], [ 12, - 8 ], [ 12, 22 ], [ - 14, 22 ] ], y: [ 138, 143 ], finish: 'stone', wall: '#d9c5bc' },
	],
};
