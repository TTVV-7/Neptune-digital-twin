import { box, loft, round } from '../shape.mjs';

// 4 Times Square: a black glass tower with a pale stone corner toward 42nd Street, a round screen at the
// Broadway corner, and on top four sign boxes facing the four ways, a white steel frame and a tall mast.
const dark = { style: 'glass_dark', wall: '#757d83', glass: 'black', floor: 4, bay: 3.2 }, black = { finish: 'metal', wall: '#2c3034' }, white = { finish: 'stone', wall: '#dfe3e4' };
const cx = - 2.9, cz = 6.2;
const bar = ( [ ax, az, from ], [ bx, bz, to ], t = 0.45 ) => ( { ring: box( ax - t, az - t, ax + t, az + t ), top: box( bx - t, bz - t, bx + t, bz + t ), y: [ from, to ], ...white } );
const post = [ [ - 9, - 9 ], [ 9, - 9 ], [ 9, 9 ], [ - 9, 9 ] ].map( ( [ x, z ] ) => [ cx + x, cz + z ] );
export default {
	id: '4-times-square', at: [ 40.75601, - 73.985781 ], heading: 30.7, pieces: [
		// The low part along Broadway, and the round corner screen.
		{ ring: [ [ - 30, 38.2 ], [ - 31.2, 14 ], [ - 32.3, - 4.2 ], [ - 31.9, - 19.3 ], [ - 27.8, - 26.5 ], [ - 19.8, - 30.7 ], [ 17, - 41 ], [ 24, - 36.5 ], [ 31.3, - 30 ], [ 31.3, 36.8 ] ], y: [ 0, 35 ], style: 'glass_fins', wall: '#9aa4a8', glass: 'smoke', floor: 5, bay: 3 },
		{ ring: round( 23.4, - 34.9, 7, 7, 14 ), y: [ 0, 9 ], style: 'glass_dark', wall: '#757d83', glass: 'smoke', floor: 4.5, bay: 3 },
		{ ring: round( 23.4, - 34.9, 8.4, 8.4, 14 ), y: [ 9, 40 ], finish: 'glow', wall: '#3e86c6' },
		{ ring: round( 23.4, - 34.9, 8.8, 8.8, 14 ), y: [ 39.6, 41 ], ...black },
		// The stone corner, the steps on the north, the shaft.
		{ ring: [ [ - 30.6, 38.8 ], [ - 32.7, 2.8 ], [ - 10, 2.8 ], [ - 10, 10 ], [ 7, 10 ], [ 7, 37.9 ] ], y: [ 0, 160 ], style: 'eggcrate', wall: '#d9d0bd', glass: 'smoke', floor: 4, bay: 3.6 },
		{ ring: box( - 7, - 26.8, 27, 3.3 ), y: [ 35, 80 ], ...dark },
		{ ring: box( - 14, - 24.2, 24.3, 11.2 ), y: [ 35, 120 ], ...dark },
		{ ring: [ [ - 20.9, - 21.1 ], [ 21.4, - 21.6 ], [ 22.4, 34.1 ], [ - 28.4, 35.3 ], [ - 29.7, - 13.8 ], [ - 26.8, - 19.2 ] ], y: [ 35, 200 ], ...dark },
		{ ring: [ [ - 21.2, - 21.6 ], [ 21.8, - 22.1 ], [ 22.8, 34.6 ], [ - 28.8, 35.8 ], [ - 30.2, - 13.8 ], [ - 27.2, - 19.6 ] ], y: [ 198.6, 200.4 ], finish: 'metal', wall: '#a7adb0' },
		// The four sign boxes and their blank panels, and the round plant room at the corner.
		{ ring: box( - 28.2, - 4.3, 21, 16.8 ), y: [ 200.4, 229 ], ...black },
		{ ring: box( - 13.4, - 20.8, 7.6, 34 ), y: [ 200.4, 228.6 ], ...black },
		...[ box( - 28.7, - 2.6, - 24, 15.1 ), box( 16, - 2.6, 21.5, 15.1 ), box( - 11.7, - 21.3, 5.9, - 16 ), box( - 11.7, 29, 5.9, 34.5 ) ].map( ring => ( { ring, y: [ 207, 226 ], finish: 'glow', wall: '#a92c31' } ) ),
		{ ring: round( - 20.5, 25, 6.6, 6.6, 14 ), y: [ 200.4, 219 ], finish: 'ribs', wall: '#80868b' },
		// The white steel over them, and the mast.
		...post.map( q => bar( [ ...q, 228.6 ], [ ...q, 252 ], 0.6 ) ),
		...post.flatMap( ( q, i ) => { const w = post[ ( i + 1 ) % 4 ]; return [ bar( [ ...q, 229 ], [ ...w, 251 ] ), bar( [ ...w, 229 ], [ ...q, 251 ] ) ]; } ),
		{ ring: box( cx - 9.9, cz - 9.9, cx + 9.9, cz + 9.9 ), y: [ 250.6, 252.2 ], ...white },
		{ ring: box( cx - 3.5, cz - 3.5, cx + 3.5, cz + 3.5 ), y: [ 228.8, 250.6 ], ...black },
		...loft( [ [ round( cx, cz, 1.9, 1.9, 6 ), 252.2 ], [ round( cx, cz, 1.4, 1.4, 6 ), 300 ] ], { finish: 'metal', wall: '#9b7f70' } ),
		...loft( [ [ round( cx, cz, 0.9, 0.9, 6 ), 300 ], [ round( cx, cz, 0.7, 0.7, 6 ), 324 ], [ round( cx, cz, 0.25, 0.25, 6 ), 341 ] ], white ),
	],
};
