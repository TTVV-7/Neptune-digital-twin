// The old post office on Eighth Avenue: a square of stone ten storeys' worth high round a court, and the block built on behind
// it to Ninth Avenue. Its columns and corner pavilions are a model of their own (new_york_squares.py's post_office), and so's
// the train hall under the glass in its court (new_york_trainhall.py): this stands round that, open where one drives in from
// 33rd Street and out to 31st (z 6.2), which are both under its upper floors.
const stone = { style: 'civic', wall: '#cfc7b6', floor: 6.7, bay: 5.4, roof: '#77756e' };
const west = - 38.2, east = 39.2, far = - 21.7, near = 34.2, low = - 0.2, high = 12.6, side = 57.7;
export default {
	id: 'post-office', at: [ 40.751292, - 73.99532 ], heading: 28.9, pieces: [
		// Toward Eighth Avenue, round the court's near half; and toward Ninth, round its far one.
		{ ring: [ [ - side, high ], [ west, high ], [ west, near ], [ east, near ], [ east, high ], [ side, high ], [ side, 57.6 ], [ - side, 57.6 ] ], y: [ 0, 30 ], ...stone },
		{ ring: [ [ - side, low ], [ - side, - 43 ], [ side, - 43 ], [ side, low ], [ east, low ], [ east, far ], [ west, far ], [ west, low ] ], y: [ 0, 30 ], ...stone },
		// Over the ways in.
		{ ring: [ [ - side, low ], [ west, low ], [ west, high ], [ - side, high ] ], y: [ 5.7, 30 ], hang: true, ...stone },
		{ ring: [ [ east, low ], [ side, low ], [ side, high ], [ east, high ] ], y: [ 5.7, 30 ], hang: true, ...stone },
		// The glass over its court, and the block behind.
		{ ring: [ [ west, far ], [ east, far ], [ east, near ], [ west, near ] ], y: [ 23.4, 24 ], hang: true, style: 'glass_fins', wall: '#c9cdd0', glass: 'silver', floor: 4, bay: 2 },
		{ ring: [ [ - side, - 168.6 ], [ side + 0.8, - 168.6 ], [ side + 0.4, - 43 ], [ - side, - 43 ] ], y: [ 0, 31 ], ...stone },
	],
};
