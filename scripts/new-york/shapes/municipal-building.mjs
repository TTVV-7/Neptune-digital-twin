// The Manhattan Municipal Building: a great pale stone block folded round a court, with a row of giant columns and
// an arch across the court's foot, another row of columns under its roof, and a tower going up in round tiers
// between four turrets to a gilded figure.
const pale = '#d8d2c5', stone = { finish: 'stone', wall: '#e0dacd' }, wall = { style: 'civic', wall: pale, glass: 'smoke', floor: 4, bay: 3.6 };
const rows = { style: 'piers_glass', wall: '#e0dacd', glass: 'smoke' };
const main = d => [ [ 23.3 - d, - 26.4 - d ], [ 50.5 + d, - 26.5 - d ], [ 50.4 + d, 0.4 + d ], [ 20.9 + d, 25.5 + d ], [ 8, 27.3 + d ], [ - 21, 27.9 + d ], [ - 33.3 - d, 25 + d ], [ - 68.9 - d, 1.1 + d ], [ - 69 - d, - 19 - d ], [ - 58.6 - d, - 26.4 - d ], [ - 41.4 + d, - 26.5 - d ], [ - 41.5 + d, - 15.8 - d ], [ - 32.8, - 9.9 - d ], [ 15.1, - 9.9 - d ], [ 23.3 - d, - 16.3 - d ] ];
export default {
	id: 'municipal-building', at: [ 40.713033, - 74.003589 ], heading: 35.8, pieces: [
		{ ring: main( 0 ), y: [ 0, 86 ], ...wall },
		{ ring: main( 0.6 ), y: [ 86, 88 ], ...stone },
		{ ring: main( 0.05 ), y: [ 88, 102 ], ...rows, floor: 14, bay: 3.6 },
		{ ring: main( 1 ), y: [ 102, 105 ], ...stone },
		{ ring: main( - 1.5 ), y: [ 105, 107.5 ], ...stone },
		// (Its colonnade, the columns against its wings and its tower: a model, scripts/blender/new_york_civic.py.)
	],
};
