import { box } from '../shape.mjs';

// Macy's Herald Square: a whole block of shop, the old stone-fronted store on Broadway (its end cut at the
// avenue's slant) and behind it, toward Seventh Avenue, a taller brick one going up in steps.
const old = { style: 'loft', wall: '#cdbb98', floor: 4.6, bay: 5.6 }, tall = { style: 'rockefeller', wall: '#c9b697', floor: 4.2, bay: 4.6 }, stone = { finish: 'stone', wall: '#d8cbb0' }, brick = { finish: 'stone', wall: '#7f6350' };
const front = [ [ 29.8, 0 ], [ 30.8, 122.9 ], [ 31.3, 128.4 ], [ - 19.8, 148.1 ], [ - 24.9, 133.5 ], [ - 30.5, 133.5 ], [ - 30.4, 0 ] ];
const out = d => [ [ 29.8 + d, 0 ], [ 30.8 + d, 122.9 ], [ 31.3 + d, 128.4 + d ], [ - 19.8 - d * 0.4, 148.1 + d ], [ - 24.9 - d * 0.5, 133.5 + d ], [ - 30.5 - d, 133.5 + d ], [ - 30.4 - d, 0 ] ];
export default {
	id: 'macys-herald-square', at: [ 40.75098, - 73.98947 ], heading: 29.2, over: [], pieces: [
		{ ring: front, y: [ 0, 41.4 ], ...old },
		{ ring: out( 0.9 ), y: [ 35.6, 37 ], ...stone },
		{ ring: out( 1.2 ), y: [ 41.4, 42.8 ], ...stone },
		{ ring: out( 1.5 ), y: [ 5.2, 6 ], finish: 'metal', wall: '#3c4440' },
		// Its sloping green-edged top storey, set back.
		{ ring: box( - 26, 14, 26, 122 ), y: [ 42.8, 47 ], top: box( - 22, 16, 22, 118 ), finish: 'metal', wall: '#5f6462' },
		{ ring: box( - 24, 60, 24, 72 ), y: [ 42.8, 50.8 ], finish: 'metal', wall: '#86a596' },
		// The Seventh Avenue store.
		{ ring: [ [ 29.6, 8 ], [ - 30.4, 8 ], [ - 30.4, - 70.5 ], [ - 27.9, - 72 ], [ 22.9, - 71.8 ], [ 22.9, - 54.3 ], [ 29.6, - 54 ] ], y: [ 0, 46.2 ], ...tall },
		{ ring: box( - 25.4, - 68, 28.6, 6 ), y: [ 46.2, 58.8 ], ...tall },
		{ ring: box( - 20.4, - 63, 27.8, 4 ), y: [ 58.8, 71.4 ], ...tall },
		{ ring: box( - 15.4, - 56, 26.8, 1 ), y: [ 71.4, 79.8 ], ...tall },
		{ ring: box( - 8, - 44, 20, - 14 ), y: [ 79.8, 86 ], finish: 'metal', wall: '#6e7374' },
		...[ [ - 30.9, - 72.4, 23.3, - 60, 45.2, 46.8 ], [ - 25.8, - 68.4, 29, 6.3, 58, 59.4 ], [ - 20.8, - 63.4, 28.2, 4.4, 70.8, 72 ], [ - 15.8, - 56.4, 27.2, 1.4, 79.2, 80.8 ] ].map( ( [ a, b, c, d, y0, y1 ] ) => ( { ring: box( a, b, c, d ), y: [ y0, y1 ], ...stone } ) ),
		// Its blind brick end over the old store, with a tall plain white panel.
		{ ring: box( - 15.8, 0.5, 26.4, 8.6 ), y: [ 46.2, 78 ], ...brick },
		{ ring: box( - 1.5, 8, 7.5, 9.2 ), y: [ 48, 76 ], finish: 'stone', wall: '#e4e2dc' },
	],
};
