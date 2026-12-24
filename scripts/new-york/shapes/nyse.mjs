// The New York Stock Exchange, but for its marble temple front on Broad Street, which is a model of its own
// (new_york_wall_street.py's stock_exchange): the halls behind that, and the slim office tower on the corner of Wall Street.
// u: metres along Broad Street from the front's middle, v: out from it into the street.
const P = ( u, v ) => [ - 7.15 + u * 0.9614 + v * 0.2747, 25.5 - u * 0.2747 + v * 0.9614 ];
const wall = { style: 'civic', wall: '#ddd8ca', floor: 5, bay: 4.4 };
const tower = { style: 'granite', wall: '#d9d4c6', floor: 3.8, bay: 2.8 };
export default {
	id: 'nyse', at: [ 40.707025, - 74.01121 ], heading: 41.2, pieces: [
		// The halls behind.
		{ ring: [ P( - 20.4, - 4.2 ), P( 20.4, - 4.2 ), [ 5.6, - 12.5 ], [ 3.4, - 22.4 ], [ - 32.8, - 13.2 ], [ - 27.7, 9 ], [ - 31, 9.9 ] ], y: [ 0, 40.5 ], ...wall },
		// The tower at Wall Street.
		{ ring: [ [ 3.2, - 23.5 ], [ 28.6, - 29.5 ], [ 30.4, - 27.5 ], [ 30.3, 15.8 ], [ 12.9, 19.6 ], [ 5.4, - 12 ] ], y: [ 0, 38 ], ...tower },
		{ ring: [ [ 7.6, - 18.2 ], [ 26.8, - 23 ], [ 28.6, 12.5 ], [ 13.4, 16.3 ], [ 5.6, - 12.5 ] ], y: [ 38, 78 ], ...tower },
		{ ring: [ [ 26.1, - 16.6 ], [ 26, 9.5 ], [ 13.9, 12.8 ], [ 7.5, - 11.7 ] ], y: [ 78, 96 ], ...tower },
		{ ring: [ [ 25.4, - 15.8 ], [ 25.4, 9 ], [ 14.4, 12 ], [ 8.4, - 11.3 ] ], y: [ 96, 104 ], top: [ [ 20.2, - 9.5 ], [ 20.2, 5.5 ], [ 17.8, 6.4 ], [ 13.9, - 7.6 ] ], finish: 'ribs', wall: '#8b958f' },
	],
};
