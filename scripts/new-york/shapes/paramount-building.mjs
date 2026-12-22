import { box, loft, round } from '../shape.mjs';

// The Paramount Building, 1501 Broadway: a tan brick ziggurat stepping in from both side streets to a
// square turret with a clock on each side, a copper cap and a glass globe on top; the old theatre's
// blind block behind it, and its arch and marquee on Broadway.
const brick = { style: 'deco', wall: '#d4ba95', floor: 3.55, bay: 4.4 }, trim = { finish: 'stone', wall: '#cdb794' };
const steps = [ // south, north, front, back, top
	[ - 29, 28.8, 30, 10.4, 65 ], [ - 26.8, 26.6, 28.2, 10.8, 73 ], [ - 24.6, 24.2, 26.6, 11.2, 80 ], [ - 21.8, 21, 25.8, 11.8, 87 ],
	[ - 18.4, 16.8, 25.4, 12.6, 94 ], [ - 15.6, 13.4, 25, 13.8, 100 ], [ - 12.4, 10, 24.6, 14.8, 105 ],
];
// A round clock r m across its half, standing against a wall: at( along, out ) places it.
const clock = ( at, y, r ) => {

	const lean = { finish: 'glow', wall: '#ece2c4' }, hand = { finish: 'metal', wall: '#3a2f24' }, a = [ - 90, - 54, - 18, 18, 54, 90 ].map( v => v * Math.PI / 180 );
	const slab = ( w, out, dx = 0 ) => [ at( dx - w, - 1 ), at( dx + w, - 1 ), at( dx + w, out ), at( dx - w, out ) ];
	return [ ...loft( a.map( v => [ slab( Math.max( 0.6, Math.cos( v ) * r ), 0.35 ), y + Math.sin( v ) * r ] ), lean ),
		{ ring: slab( 0.22, 0.5 ), y: [ y, y + r * 0.8 ], ...hand }, { ring: slab( 0.24, 0.55 ), y: [ y - 0.2, y + r * 0.3 ], top: slab( 0.24, 0.55, r * 0.5 ), ...hand } ];

};
const x0 = - 7.9, x1 = 5.5, z0 = 15.4, z1 = 24.2, xm = ( x0 + x1 ) / 2, zm = ( z0 + z1 ) / 2;
export default {
	id: 'paramount-building', at: [ 40.757227, - 73.986713 ], heading: 29, pieces: [
		{ ring: box( - 30.4, - 31.3, 30.4, 9.8 ), y: [ 0, 40 ], style: 'theatre', wall: '#a98f70', floor: 4.6, bay: 6 },
		{ ring: box( - 30.8, 9.4, 30.8, 31.6 ), y: [ 0, 19.5 ], style: 'rockefeller', wall: '#cfc3ab', floor: 4.8, bay: 5 },
		{ ring: box( - 30, 9.8, 30, 30.8 ), y: [ 19.5, 59 ], ...brick },
		...steps.map( ( [ a, b, f, k, to ], i ) => ( { ring: box( a, k, b, f ), y: [ i ? steps[ i - 1 ][ 4 ] : 59, to ], ...brick } ) ),
		// Little piers at the corners of each step.
		...[ [ - 30, 30, 30.8, 0, 59 ], ...steps ].flatMap( ( [ a, b, f, , to ] ) => [ a, b ].map( ( x, i ) => ( { ring: box( x - ( i ? 1.5 : 0.35 ), f - 1.5, x + ( i ? 0.35 : 1.5 ), f + 0.35 ), y: [ to - 5, to + 1.9 ], ...trim } ) ) ),
		// The clock turret.
		{ ring: box( x0, z0, x1, z1 ), y: [ 105, 115.5 ], ...trim },
		...[ [ x0, z0 ], [ x1, z0 ], [ x1, z1 ], [ x0, z1 ] ].map( ( [ x, z ] ) => ( { ring: box( x - 0.8, z - 0.8, x + 0.8, z + 0.8 ), y: [ 105, 117.4 ], ...trim } ) ),
		...clock( ( u, v ) => [ xm + u, z1 + v ], 110.4, 3.5 ), ...clock( ( u, v ) => [ xm - u, z0 - v ], 110.4, 3.5 ),
		...clock( ( u, v ) => [ x0 - v, zm + u ], 110.4, 3.3 ), ...clock( ( u, v ) => [ x1 + v, zm - u ], 110.4, 3.3 ),
		{ ring: box( xm - 3.6, zm - 3, xm + 3.6, zm + 3 ), y: [ 115.5, 122 ], style: 'deco', wall: '#cdb794', floor: 6, bay: 3.4 },
		{ ring: box( xm - 4.1, zm - 3.5, xm + 4.1, zm + 3.5 ), y: [ 121.4, 122.6 ], ...trim },
		...loft( [ [ round( xm, zm, 3.2, 3.2, 8 ), 122.6 ], [ round( xm, zm, 1.6, 1.6, 8 ), 124.6 ] ], { finish: 'ribs', wall: '#7fa595' } ),
		...loft( [ [ round( xm, zm, 1.4, 1.4, 12 ), 124.4 ], [ round( xm, zm, 2.6, 2.6, 12 ), 125.8 ], [ round( xm, zm, 2.9, 2.9, 12 ), 127.3 ], [ round( xm, zm, 2.6, 2.6, 12 ), 128.8 ], [ round( xm, zm, 1.4, 1.4, 12 ), 130.1 ], [ round( xm, zm, 0.1, 0.1, 12 ), 130.5 ] ], { finish: 'glow', wall: '#cfe0ea' } ),
		// The arch over the old theatre's doors, and the marquee.
		{ ring: box( - 21, 30, - 8, 32.4 ), y: [ 0, 18 ], ...trim },
		...loft( [ [ box( - 19.4, 30, - 9.6, 32.8 ), 0 ], [ box( - 19.4, 30, - 9.6, 32.8 ), 11 ], [ box( - 18.6, 30, - 10.4, 32.8 ), 13.8 ], [ box( - 16.7, 30, - 12.3, 32.8 ), 15.7 ], [ box( - 14.8, 30, - 14.2, 32.8 ), 16.1 ] ], { style: 'glass_dark', wall: '#8a6f3a', glass: 'bronze', floor: 3, bay: 2.4 } ),
		{ ring: box( - 21.5, 27, - 7.5, 35 ), y: [ 4.6, 6.6 ], finish: 'glow', wall: '#e3b04b' },
	],
};
