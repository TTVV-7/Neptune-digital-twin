import { loft } from '../shape.mjs';

// 10 Hudson Yards: a blue glass tower whose west wall leans in all the way up, its corner over the High
// Line cut away at the foot, and a pointed crown of steel lattice that slopes down to the east.
const glass = { style: 'glass_fins', wall: '#8fa6bd', glass: 'blue', floor: 4.3, bay: 3 };
// (Corners from the north-east round: north-east, two at the High Line, south-west, west, north-west.)
const foot = [ [ 27.2, 38 ], [ - 7.8, 42.4 ], [ - 26.6, 23.9 ], [ - 26.6, - 32.5 ], [ 0.8, - 42 ], [ 27.2, - 37.3 ] ];
const waist = [ [ 27.2, 38 ], [ - 26.4, 42 ], [ - 26.6, 41.8 ], [ - 26.6, - 24.5 ], [ 0.8, - 30 ], [ 27.2, - 27 ] ];
const eaves = [ [ 27.2, 38 ], [ - 26.4, 42 ], [ - 26.6, 41.8 ], [ - 26.6, - 15 ], [ 0.8, - 16.5 ], [ 27.2, - 15 ] ];
const slope = [ [ 23.4, 19 ], [ - 26.4, 40 ], [ - 26.6, 39.8 ], [ - 26.6, - 6 ], [ 0.8, - 14.5 ], [ 23.4, - 13.2 ] ];
export default {
	id: '10-hudson-yards', at: [ 40.752691, - 74.001554 ], heading: 29.3, pieces: [
		...loft( [ [ foot, 0 ], [ waist, 120.4 ], [ eaves, 236.5 ] ], glass ),
		...loft( [ [ eaves, 236.5 ], [ slope, 251 ], [ slope.map( () => [ 17.5, - 10 ] ).map( ( q, i ) => i === 3 || i === 2 ? [ 16.9, - 10.5 ] : q ), 272.8 ] ], { style: 'eggcrate', wall: '#b7bfc6', glass: 'black', floor: 4.6, bay: 4.6 } ),
	],
};
