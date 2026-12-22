import { box, loft } from '../shape.mjs';

// 30 Hudson Yards: a tall blue slab whose east wall leans back as it rises, a lower shoulder to the south
// and a sloping foot on Tenth Avenue, its roof cut off at a slant (highest to the south) and the Edge, a
// pointed deck sticking out over the city from its corner near the top.
const glass = { style: 'glass_fins', wall: '#8fa6bd', glass: 'blue', floor: 4.6, bay: 3 }, steel = { finish: 'metal', wall: '#b9c0c6' };
// (Its corners from the south-east round: south-east, north-east, north-west, south-west. e: how far east its leaning wall is y m up.)
const e = y => 24.5 - 27.5 * y / 395, s = y => - 16.5 + 3 * y / 395;
const shaft = ( y, k = null ) => [ [ s( y ), e( y ) ], [ k ?? 28, e( y ) ], [ 28, - 42 ], [ s( y ), - 42 ] ];
export default {
	id: '30-hudson-yards', at: [ 40.754006, - 74.000736 ], heading: 28.6, pieces: [
		...loft( [ [ shaft( 0 ), 0 ], [ shaft( 358 ), 358 ] ], glass ),
		// The crown: open glass, its east wall cut off lower than its west one.
		{ ring: shaft( 358 ), y: [ 358, 376 ], top: shaft( 376, 7 ), ...glass, wall: '#aebdca' },
		{ ring: shaft( 376, 7 ), y: [ 376, 395 ], top: [ [ s( 395 ), e( 395 ) ], [ s( 395 ) + 0.6, e( 395 ) ], [ s( 395 ) + 0.6, - 42 ], [ s( 395 ), - 42 ] ], ...glass, wall: '#aebdca' },
		// The shoulder.
		{ ring: [ [ - 29, 31 ], [ 20.3, 31 ], [ 20.3, - 36 ], [ - 29, - 36 ] ], y: [ 0, 310 ], top: [ [ - 28.6, 13 ], [ 20.3, 13 ], [ 20.3, - 36 ], [ - 28.6, - 36 ] ], ...glass },
		// The foot on Tenth Avenue.
		{ ring: [ [ - 29, 66 ], [ 27.2, 66 ], [ 27.2, 20 ], [ - 29, 20 ] ], y: [ 0, 130 ], top: [ [ - 29, 54 ], [ 27.2, 54 ], [ 27.2, 20 ], [ - 29, 20 ] ], ...glass },
		{ ring: box( 12, 44.3, 28.5, 72 ), y: [ 0, 10 ], ...glass, wall: '#c9ced2' },
		// The Edge: its underside slopes up and out to the point, glass round its rim.
		{ ring: [ [ 8, - 1 ], [ - 13.4, 3 ], [ - 13.4, - 26 ] ], y: [ 325, 334.5 ], top: [ [ 16.2, 1 ], [ - 19.2, 23.9 ], [ - 19.2, - 32.7 ] ], ...steel },
		{ ring: [ [ 16.2, 1 ], [ - 19.2, 23.9 ], [ - 19.2, - 32.7 ] ], y: [ 334.5, 336 ], ...steel, wall: '#dfe3e6' },
		{ ring: [ [ 15.6, 1 ], [ - 18.8, 23.2 ], [ - 18.8, - 32 ] ], y: [ 336, 338.8 ], top: [ [ 16.6, 1.4 ], [ - 19.8, 25 ], [ - 19.8, - 33.6 ] ], finish: 'metal', wall: '#9fb4c2' },
	],
};
