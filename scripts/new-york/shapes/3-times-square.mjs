import { loft, round } from '../shape.mjs';

// 3 Times Square: a curved silver glass front bulging toward Seventh Avenue with a high curved screen wall
// on top, a stone wing on the 43rd Street side, a round screen at the 42nd Street corner, a steel blade and a thin mast.
const glass = { style: 'glass_fins', wall: '#b4bcc0', glass: 'silver', floor: 4.1, bay: 3 }, metal = { finish: 'metal', wall: '#c3c8cb' };
const front = [ [ 13.7, 19.5 ], [ - 11.9, 18.9 ], [ - 26.5, 16.6 ], [ - 39.4, 11.7 ] ];
export default {
	id: '3-times-square', at: [ 40.75662, - 73.987004 ], heading: 28.5, pieces: [
		{ ring: [ ...front, [ - 36, 5.8 ], [ - 35.5, - 15.1 ], [ - 31.9, - 17 ], [ - 15.8, - 19.6 ], [ 19.6, - 19.4 ], [ 19.5, 12.5 ], [ 13.7, 12.5 ] ], y: [ 0, 134 ], ...glass },
		{ ring: [ [ - 8.9, - 29.5 ], [ 19.8, - 29.7 ], [ 19.9, - 18 ], [ - 8.9, - 18 ] ], y: [ 0, 88 ], ...glass, glass: 'smoke' },
		{ ring: [ [ 21.5, - 24.4 ], [ 21.6, 17.2 ], [ 18.3, 20.5 ], [ 3.8, 20.2 ], [ 3.8, 11 ], [ 15, 11 ], [ 15, - 24.4 ] ], y: [ 0, 95 ], style: 'granite', wall: '#b9a994', floor: 4.1, bay: 3.2 },
		{ ring: [ ...front.map( ( [ x, z ] ) => [ x, z - 0.9 ] ), [ - 36.1, 6.3 ], [ - 25.5, 10.9 ], [ - 18.1, 12 ], [ 13.7, 13 ] ], y: [ 134, 150 ], ...glass },
		{ ring: [ [ 12.8, 13.2 ], [ - 18.1, 12.6 ], [ - 33, 6.3 ], [ - 22.2, - 15.6 ], [ 12.9, - 13.1 ] ], y: [ 134, 142.3 ], ...metal, wall: '#9297a0' },
		{ ring: round( - 31, 9.2, 8.8, 10.8, 16 ), y: [ 0, 8 ], style: 'glass_dark', wall: '#8b9499', glass: 'smoke', floor: 4, bay: 3 },
		{ ring: round( - 31, 9.2, 9.6, 11.6, 16 ), y: [ 8, 37.5 ], finish: 'glow', wall: '#cf5a3a' },
		{ ring: [ [ - 25.4, 2 ], [ - 22.4, 2 ], [ - 22.6, 23.7 ], [ - 25.3, 23.7 ] ], y: [ 96, 169 ], ...metal },
		...loft( [ [ round( - 21.6, 4.8, 0.9, 0.9, 6 ), 142 ], [ round( - 21.6, 4.8, 0.3, 0.3, 6 ), 200.9 ] ], metal ),
	],
};
