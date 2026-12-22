// 99 Hudson, Jersey City: the tallest in New Jersey, a slim tower of pale stone piers and glass set cornerwise on a low block,
// its north corner stopping a few storeys short of the top.
const look = { style: 'piers_glass', wall: '#dbd5c9', glass: 'blue', floor: 3.4, bay: 3.2 };
const south = [ [ 26.6, 45.3 ], [ 10, 62 ], [ 10.3, 63.4 ], [ - 13.1, 63.2 ], [ - 13, 61.3 ], [ - 29.1, 45.6 ], [ - 26, 42.3 ], [ - 29.1, 39.6 ], [ - 25.1, 35.8 ], [ - 29.4, 31.9 ], [ - 20.7, 23.2 ], [ - 4.5, 39 ], [ 1.9, 38.9 ] ];
export default {
	id: '99-hudson', at: [ 40.715411, - 74.035314 ], heading: 8.7, pieces: [
		{ ring: [ [ 30.5, - 37.2 ], [ 30.5, 37.4 ], [ 24.4, 42.9 ], [ 23, 48 ], [ 9, 62 ], [ - 12, 62 ], [ - 28, 45.6 ], [ - 28.4, 31.9 ], [ - 29.5, - 22.6 ], [ - 24, - 22.9 ], [ - 24.4, - 28.4 ], [ - 11.6, - 28.4 ], [ - 11.6, - 37.1 ] ], y: [ 0, 27.2 ], ...look, style: 'granite', floor: 3.9, bay: 3.6 },
		{ ring: [ [ 17.3, 22.9 ], [ 25.9, 31.2 ], [ 21.9, 35 ], [ 26.2, 39.4 ], [ 23.4, 42.1 ], ...south ], y: [ 27.2, 244.8 ], ...look },
		{ ring: [ [ 10.9, 29.6 ], ...south ], y: [ 244.8, 268.6 ], ...look },
		{ ring: [ [ 10.9, 29.6 ], ...south ], y: [ 268.6, 274 ], ...look, style: 'glass_fins', glass: 'silver', floor: 5.4 },
	],
};
