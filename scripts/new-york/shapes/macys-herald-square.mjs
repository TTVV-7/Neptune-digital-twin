import { box } from '../shape.mjs';

// Macy's Herald Square: a whole block of shop, the old stone-fronted store on Broadway (its walls are a model's: scripts/blender/new_york_herald.py; here
// only what stands behind them) and behind it, toward Seventh Avenue, a taller one going up in steps of brown brick.
const tall = { style: 'rockefeller', wall: '#c0b098', floor: 4.2, bay: 4.6 }, steps = { ...tall, wall: '#7d6555' }, stone = { finish: 'stone', wall: '#cec3ae' }, brick = { finish: 'stone', wall: '#6b574a' };
export default {
	id: 'macys-herald-square', at: [ 40.75098, - 73.98947 ], heading: 29.2, over: [], pieces: [
		{ ring: [ [ 28.5, 0 ], [ 29.5, 122.9 ], [ 29.9, 127.5 ], [ - 19, 146.4 ], [ - 24, 132.2 ], [ - 29.2, 132.2 ], [ - 29.1, 0 ] ], y: [ 0, 41.6 ], finish: 'stone', wall: '#6d6a63' },
		// Its sloping green-edged top storey, set back.
		{ ring: box( - 26, 14, 26, 122 ), y: [ 41.6, 47 ], top: box( - 22, 16, 22, 118 ), finish: 'stone', wall: '#5a5d5f' },
		{ ring: box( - 24, 60, 24, 72 ), y: [ 41.6, 50.8 ], finish: 'stone', wall: '#7f9a8d' },
		// The Seventh Avenue store.
		{ ring: [ [ 29.6, 8 ], [ - 30.4, 8 ], [ - 30.4, - 70.5 ], [ - 27.9, - 72 ], [ 22.9, - 71.8 ], [ 22.9, - 54.3 ], [ 29.6, - 54 ] ], y: [ 0, 46.2 ], ...tall },
		{ ring: box( - 25.4, - 68, 28.6, 6 ), y: [ 46.2, 58.8 ], ...steps },
		{ ring: box( - 20.4, - 63, 27.8, 4 ), y: [ 58.8, 71.4 ], ...steps },
		{ ring: box( - 15.4, - 56, 26.8, 1 ), y: [ 71.4, 79.8 ], ...steps },
		{ ring: box( - 8, - 44, 20, - 14 ), y: [ 79.8, 86 ], finish: 'metal', wall: '#6e7374' },
		...[ [ - 30.9, - 72.4, 23.3, - 60, 45.2, 46.8 ], [ - 25.8, - 68.4, 29, 6.3, 58, 59.4 ], [ - 20.8, - 63.4, 28.2, 4.4, 70.8, 72 ], [ - 15.8, - 56.4, 27.2, 1.4, 79.2, 80.8 ] ].map( ( [ a, b, c, d, y0, y1 ] ) => ( { ring: box( a, b, c, d ), y: [ y0, y1 ], ...stone } ) ),
		// Its blind brick end over the old store, with a tall plain white panel.
		{ ring: box( - 15.8, 0.5, 26.4, 8.6 ), y: [ 46.2, 78 ], ...brick },
		{ ring: box( - 1.5, 8, 7.5, 9.2 ), y: [ 48, 76 ], finish: 'stone', wall: '#e4e2dc' },
	],
};
