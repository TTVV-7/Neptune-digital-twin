import { box, loft, round } from '../shape.mjs';

// 56 Leonard Street, the "Jenga" tower: glass boxes a floor or two high, stacked not quite in line, pushed
// furthest out at the foot and in the penthouses at the top, with thin pale floors between. A squashed mirror
// bean lies under its corner.
const F = 4.25, look = { style: 'mies', wall: '#dadbd8', glass: 'sky', floor: F, bay: 4 }, edge = { finish: 'stone', wall: '#d6d6d1' };
// [ floors, x0, z0, x1, z1 ]: how far each box's four sides stand from the tower's middle.
const boxes = [
	[ 2, - 17.5, - 23, 11, 12.5 ], [ 1, - 12, - 20, 17.5, 16 ], [ 2, - 18, - 18, 13, 14 ], [ 1, - 13, - 23.5, 17.5, 11 ], [ 2, - 18, - 20, 11.5, 16.5 ], [ 2, - 13.5, - 22, 16.5, 12.5 ],
	[ 5, - 14.2, - 20.4, 13.2, 13.4 ], [ 4, - 15.9, - 19.2, 12.4, 12 ], [ 5, - 13.6, - 21, 14.8, 13.4 ], [ 4, - 15.4, - 19.4, 12.6, 14 ], [ 5, - 13.6, - 20.8, 14.4, 12.2 ], [ 4, - 15.9, - 19.6, 12.8, 13.8 ], [ 4, - 14, - 21.2, 14.6, 12.4 ], [ 3, - 16, - 19, 12.8, 13.6 ],
	[ 1, - 11, - 22.5, 16, 9.5 ], [ 2, - 17.5, - 16.5, 11.5, 15.5 ], [ 1, - 11, - 22, 17.5, 11 ], [ 1, - 18, - 15.5, 9, 13 ], [ 2, - 10.5, - 21.5, 16, 8 ], [ 1, - 17, - 14, 8, 15.4 ], [ 2, - 8.5, - 20, 16, 7 ], [ 1, - 15.5, - 12.5, 8, 13 ], [ 2, - 9, - 17, 12.5, 6 ],
];
let y = 6;
const stacked = boxes.flatMap( ( [ n, x0, z0, x1, z1 ], i ) => { const from = y; y += n * F; return [ { ring: box( x0, z0, x1, z1 ), y: [ from, y ], ...look }, ...i < 6 || i > 13 ? [ { ring: box( x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5 ), y: [ y - 0.45, y ], ...edge } ] : [] ]; } );
const bean = r => round( 12.6, 12.2, r * 5, r * 4, 12 );
export default {
	id: '56-leonard', at: [ 40.71763, - 74.006223 ], heading: 31.4, pieces: [
		{ ring: [ [ - 17.4, - 22 ], [ 16.2, - 22 ], [ 16.2, 7 ], [ 7, 7 ], [ 7, 15 ], [ - 13.6, 15 ], [ - 13.6, 10.4 ], [ - 17.4, 10.4 ] ], y: [ 0, 6 ], style: 'glass_dark', wall: '#3a3c3e', glass: 'black', floor: 6, bay: 3 },
		...stacked,
		{ ring: box( - 5, - 9, 6, 3 ), y: [ y, 250 ], ...edge },
		...loft( [ [ bean( 0.7 ), 0 ], [ bean( 1 ), 1.6 ], [ bean( 0.95 ), 3.6 ], [ bean( 0.5 ), 5.4 ] ], { finish: 'metal', wall: '#dfe3e6' } ),
	],
};
