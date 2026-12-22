import { box, spire } from '../../new-york/shape.mjs';

// Christ Church Cathedral (1895): a low sandstone church under one great steep roof, and its new steeple of coloured glass.
const stone = { style: 'heritage_stone', wall: '#b7a88f', glass: 'smoke', floor: 6, bay: 4 }, cedar = { finish: 'ribs', wall: '#8b8f8c' };
export default {
	id: 'christ-church', at: [ 49.284507, - 123.120388 ], heading: 45, pieces: [
		...[ [ box( - 25.4, - 2.7, 25.2, 10.6 ), 7 ], [ box( - 19, - 8.6, 16.6, 13 ), 5.5 ], [ box( - 10.3, - 9.6, 0.8, 16 ), 7 ] ].flatMap( ( [ ring, to ] ) => [ { ring, y: [ 0, 1.6 ], finish: 'stone', wall: '#a99b84' }, { ring, y: [ 1.6, to ], ...stone, floor: to - 1.6 } ] ),
		{ ring: box( - 25.4, - 5, 25.2, 12.4 ), y: [ 6.5, 18.5 ], top: [ [ - 25.4, 3.9 ], [ 25.2, 3.9 ], [ 25.2, 4.1 ], [ - 25.4, 4.1 ] ], ...cedar },
		{ ring: box( - 10.3, - 9.6, 0.8, 16 ), y: [ 7, 14.5 ], top: [ [ - 4.8, - 9.6 ], [ - 4.6, - 9.6 ], [ - 4.6, 16 ], [ - 4.8, 16 ] ], ...cedar },
		{ ring: box( 17, 9.6, 21.8, 14.4 ), y: [ 0, 14 ], ...stone }, spire( box( 17.2, 9.8, 21.6, 14.2 ), 14, 30, { finish: 'glow', wall: '#7fb6c4' } ),
	],
};
