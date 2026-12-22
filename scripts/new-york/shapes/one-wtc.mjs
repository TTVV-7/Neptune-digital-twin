import { box, loft, round } from '../shape.mjs';

// One World Trade Center: a square foot of glass fins, then eight tall triangles turning it into a square
// at 45 degrees to it, the ring for the mast and the mast itself.
const s = 31, r = 31, mid = ( a, b ) => [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
const foot = box( - s, - s, s, s ), top = foot.map( ( q, i ) => mid( q, foot[ ( i + 1 ) % 4 ] ) );
const glass = { style: 'glass_fins', wall: '#c9d6de', glass: 'sky', floor: 4.2, bay: 3 };
export default {
	id: 'one-wtc', at: [ 40.713, - 74.0132 ], heading: 29, pieces: [
		{ ring: foot, y: [ 0, 57 ], ...glass, wall: '#dfe6ea', glass: 'silver' },
		{ ring: foot.flatMap( q => [ q, q ] ), y: [ 57, 417 ], top: foot.flatMap( ( q, i ) => [ top[ ( i + 3 ) % 4 ], top[ i ] ] ), ...glass },
		{ ring: round( 0, 0, 19 ), y: [ 417, 425 ], finish: 'metal', wall: '#c9ced2' },
		...loft( [ [ round( 0, 0, 3.2, 3.2, 8 ), 417 ], [ round( 0, 0, 2.2, 2.2, 8 ), 500 ], [ round( 0, 0, 0.4, 0.4, 8 ), 541 ] ], { finish: 'metal', wall: '#e4e8ea' } ),
	],
};
void r;
