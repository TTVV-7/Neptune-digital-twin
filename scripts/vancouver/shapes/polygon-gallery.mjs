import { box, round } from '../../new-york/shape.mjs';

// The Polygon Gallery (2017), at the foot of Lonsdale Avenue: a box of ribbed bright steel held up over glass, one long
// window to the water, and a saw-toothed roof that looks north for its light.
const steel = { finish: 'ribs', wall: '#c4c8c6' }, plate = { finish: 'metal', wall: '#d2d5d2' }, glass = { style: 'glass_banded', wall: '#59626a', glass: 'steel', floor: 4.6, bay: 2.6 };
const x0 = - 17.6, x1 = 20.9, z0 = - 14, z1 = 20.2, teeth = 4, deep = ( z1 - z0 - 0.8 ) / teeth;
export default {
	id: 'polygon-gallery', at: [ 49.310343, - 123.080803 ], heading: 124.3, pieces: [
		{ ring: box( x0 + 0.4, z0 + 0.4, x1 - 8, z1 - 4 ), y: [ 0, 4.6 ], ...glass },
		{ ring: box( x0, z0, x0 + 7, z0 + 9 ), y: [ 0, 4.6 ], ...steel }, { ring: round( x1 - 1.6, z1 - 1.6, 0.35, 0.35, 10 ), y: [ 0, 4.6 ], ...plate }, { ring: round( x1 - 1.6, z0 + 1.6, 0.35, 0.35, 10 ), y: [ 0, 4.6 ], ...plate },
		{ ring: box( x0, z0, x1, z1 ), y: [ 4.6, 10.4 ], ...steel, hang: true },
		{ ring: box( - 5.5, z1, x1 - 0.2, z1 + 0.25 ), y: [ 6.1, 9.1 ], ...glass, floor: 3, hang: true }, { ring: box( x1, z1 - 9, x1 + 0.25, z1 - 0.2 ), y: [ 6.1, 9.1 ], ...glass, floor: 3, hang: true },
		...Array.from( { length: teeth }, ( _, i ) => { const a = z0 + 0.4 + i * deep, b = a + deep; return { ring: box( x0 + 0.4, a, x1 - 0.4, b ), y: [ 10.4, 13.9 ], top: [ [ x0 + 0.4, a ], [ x1 - 0.4, a ], [ x1 - 0.4, a + 0.1 ], [ x0 + 0.4, a + 0.1 ] ], ...steel, hang: true }; } ),
	],
};
