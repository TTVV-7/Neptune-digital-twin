// 4 World Trade Center: a quiet tower of pale mirror glass, a leaning rectangle up to the 54th floor and a
// wedge above it, its long side cut back on a slant, over a glass block along Church Street.
const glass = { style: 'glass_fins', wall: '#e3eaee', glass: 'silver', floor: 4.1, bay: 3 };
export default {
	id: '4-wtc', at: [ 40.7103, - 74.011964 ], heading: 29.4, pieces: [
		{ ring: [ [ 31.4, - 35.3 ], [ 31.4, 33.7 ], [ - 30.9, 37.2 ], [ - 30.5, 0 ], [ 20, - 10 ] ], y: [ 0, 25 ], ...glass, glass: 'clear', floor: 5 },
		{ ring: [ [ 25, - 47.8 ], [ 24.8, 12.3 ], [ - 30.8, 26.3 ], [ - 30.8, - 34.1 ] ], y: [ 0, 215 ], ...glass },
		{ ring: [ [ 25, - 18.2 ], [ 24.8, 12.3 ], [ - 30.8, 26.3 ], [ - 30.8, - 34.1 ] ].map( ( [ x, z ] ) => [ x * 0.998, z * 0.998 ] ), y: [ 215, 294 ], ...glass },
		{ ring: [ [ 22, - 15 ], [ 22, 9.5 ], [ - 28, 22.5 ], [ - 28, - 29 ] ], y: [ 294, 298 ], finish: 'metal', wall: '#c5ced3' },
	],
};
