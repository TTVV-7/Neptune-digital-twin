// The theatre on 125th Street behind its terracotta front (the model harlem-theater): a long low lobby in from the
// street, and the hall itself across the end of it, on 126th Street. Its sides are bare brick.
const brick = { finish: 'stone', wall: '#a58a72' };

export default {
	id: 'harlem-theater', at: [ 40.8099, - 73.95 ], heading: 209, pieces: [
		{ ring: [ [ - 28, 2.1 ], [ 6.35, 2.1 ], [ 5.65, 17.4 ], [ - 28, 17.4 ] ], y: [ 0, 13.4 ], ...brick },
		{ ring: [ [ - 54, - 17 ], [ - 28, - 17 ], [ - 28, 17.4 ], [ - 54, 17.4 ] ], y: [ 0, 20 ], ...brick },
		{ ring: [ [ - 48, - 13 ], [ - 38, - 13 ], [ - 38, - 6 ], [ - 48, - 6 ] ], y: [ 20, 23 ], finish: 'metal', wall: '#6a6c6c' },
	],
};
