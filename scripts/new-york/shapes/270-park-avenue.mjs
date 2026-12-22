import { box, move } from '../shape.mjs';

// 270 Park Avenue: a bronze tower that steps in toward both avenues to a thin crown, zigzags of bronze over its
// end walls, and all of it held 24 m over the street on columns that spread out like fans round a glass hall.
const bronze = { style: 'glass_fins', wall: '#a88158', glass: 'bronze', floor: 5, bay: 3 }, bar = { finish: 'stone', wall: '#a57e55' };
const lift = 24.4;
// Its five tiers: half its width across the avenue, half its length along the street, how high.
const tiers = [ [ 22.1, 54.6, 130 ], [ 23.8, 42.4, 250 ], [ 25.9, 30.5, 330 ], [ 27.5, 18.4, 382 ], [ 28.7, 6.1, 423 ] ];
const lean = ( x0, z0, x1, z1, from, to, hx, hz ) => { const ring = box( x0 - hx, z0 - hz, x0 + hx, z0 + hz ); return { ring, y: [ from, to ], top: move( ring, x1 - x0, z1 - z0 ), ...bar }; };
const fans = [ - 1, 1 ].flatMap( a => [ - 1, 1 ].flatMap( b => [ [ 1.2, 53.6 ], [ 7.8, 53.6 ], [ 14.6, 53.6 ], [ 21.2, 53.6 ], [ 21.2, 46 ], [ 21.2, 38.5 ] ].map( ( [ x, z ] ) => lean( a * 12, b * 41, a * x, b * z, 0, lift, 0.7, 0.7 ) ) ) );
const zigzags = tiers.flatMap( ( [ hx, hz, top ], i ) => {

	const from = i ? tiers[ i - 1 ][ 2 ] : lift, n = top - from > 100 ? 2 : 1, step = ( top - from ) / n;
	return Array.from( { length: n } ).flatMap( ( _, k ) => [ - 1, 1 ].flatMap( b => [ - 1, 1 ].map( a => {

		const out = a * ( hx - 0.9 ), y = from + k * step, z = b * ( hz + 0.2 );
		return k % 2 ? lean( a * 0.8, z, out, z, y, y + step, 0.8, 0.5 ) : lean( out, z, a * 0.8, z, y, y + step, 0.8, 0.5 );

	} ) ) );

} );
export default {
	id: '270-park-avenue', at: [ 40.755978, - 73.975968 ], heading: 28.6, pieces: [
		// The pavement of its two squares, and the glass hall.
		{ ring: [ [ - 22.6, - 55.4 ], [ 22.6, - 55.4 ], [ 28.9, - 12 ], [ 28.9, 12 ], [ 22.6, 55.4 ], [ - 22.6, 55.4 ], [ - 28.9, 12 ], [ - 28.9, - 12 ] ], y: [ 0, 0.2 ], finish: 'stone', wall: '#8d857b' },
		{ ring: box( - 19.5, - 36, 19.5, 36 ), y: [ 0, lift ], style: 'glass_fins', wall: '#b8976b', glass: 'clear', floor: 12.2, bay: 4 },
		...fans,
		...tiers.map( ( [ hx, hz, top ] ) => ( { ring: box( - hx, - hz, hx, hz ), y: [ lift, top ], ...bronze } ) ),
		...zigzags,
	],
};
