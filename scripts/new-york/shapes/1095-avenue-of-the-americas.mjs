import { box } from '../shape.mjs';

// 1095 Avenue of the Americas: a square-shouldered tower all in strong sea-green glass, dark windows in
// lines, two corners cut in on the west side, and a plain green top set back from the edge.
const glass = { style: 'ribbon', wall: '#1f7365', glass: 'teal', floor: 4.2, bay: 4.4 }, plain = { finish: 'metal', wall: '#226b5e' };
const plan = [ [ 30.4, 22.7 ], [ - 30.3, 22.9 ], [ - 30.3, - 10.2 ], [ - 22, - 10.2 ], [ - 22, - 22.6 ], [ 21.4, - 22.6 ], [ 21.4, - 10.1 ], [ 30.4, - 10 ] ];
export default {
	id: '1095-avenue-of-the-americas', at: [ 40.754663, - 73.984801 ], heading: 29.2, pieces: [
		{ ring: box( - 30.4, - 22.6, 30.6, 0 ), y: [ 0, 12 ], style: 'glass_fins', wall: '#8fbfb2', glass: 'green', floor: 6, bay: 3 },
		{ ring: plan.map( ( [ x, z ] ) => [ x * 0.985, z * 0.985 ] ), y: [ 0, 11 ], style: 'glass_fins', wall: '#8fbfb2', glass: 'green', floor: 11, bay: 3 },
		{ ring: plan, y: [ 11, 176.5 ], ...glass }, { ring: plan, y: [ 176.5, 181 ], ...plain },
		{ ring: box( - 21.7, - 22.3, 21.1, 12.2 ), y: [ 181, 192 ], ...plain },
		{ ring: box( - 14, - 14, 15, 6 ), y: [ 192, 195 ], finish: 'metal', wall: '#5a6b66' },
	],
};
