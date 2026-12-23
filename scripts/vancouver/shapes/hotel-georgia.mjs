import { box } from '../../new-york/shape.mjs';

// The Hotel Georgia (1927): twelve floors of brown brick on a stone base, stone again along the top.
const brick = { style: 'brick_brown', wall: '#a9785a', glass: 'smoke', floor: 3.3, bay: 3.2 }, stone = { style: 'heritage_stone', wall: '#d8cab0', glass: 'smoke', floor: 4.4, bay: 3.2 };
const el = [ [ - 28, - 18 ], [ - 10, - 18 ], [ - 10, 0 ], [ 17, 0 ], [ 17, 18 ], [ - 28, 18 ] ];
export default {
	id: 'hotel-georgia', at: [ 49.283583, - 123.118997 ], heading: 44, pieces: [
		{ ring: box( - 28, - 18, 17.5, 18 ), y: [ 0, 13 ], ...stone }, { ring: el, y: [ 13, 38 ], ...brick }, { ring: el, y: [ 38, 44.5 ], ...stone, floor: 3.2 },
		{ ring: box( - 20, 4, - 11, 11 ), y: [ 44.5, 53 ], ...brick },
	],
};
