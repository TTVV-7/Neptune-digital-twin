import { box } from '../../new-york/shape.mjs';

// The Law Courts (1979): Erickson's great slope of glass over the courts' stepped concrete floors, green along each step.
const concrete = { style: 'concrete_office', wall: '#c9c3b7', glass: 'smoke', floor: 4.5, bay: 4 }, green = { finish: 'stone', wall: '#5c7a49' }, glass = { style: 'glass_fins', wall: '#d5dfe0', glass: 'sky', floor: 3, bay: 2.6 };
export default {
	id: 'law-courts', at: [ 49.280698, - 123.123672 ], heading: 44.5, pieces: [
		{ ring: box( - 70, - 21, 70, 22 ), y: [ 0, 9 ], ...concrete }, { ring: box( - 58, - 34.4, 62.8, 34.2 ), y: [ 0, 9 ], ...concrete },
		{ ring: box( - 62, 4, 64, 34 ), y: [ 9, 31 ], ...concrete }, { ring: box( - 60, 4, 62, 28 ), y: [ 31, 35 ], ...concrete, floor: 4 },
		// The slope.
		{ ring: box( - 60, - 30, 62, 4.2 ), y: [ 9, 35 ], top: [ [ - 60, 3.4 ], [ 62, 3.4 ], [ 62, 4.2 ], [ - 60, 4.2 ] ], ...glass },
		...[ 13.5, 18, 22.5, 27 ].map( ( y, i ) => ( { ring: box( - 63 + i, 28, 65 - i, 36.4 - i * 0.4 ), y: [ y - 1, y ], ...green } ) ),
		...[ - 40, 0, 40 ].map( x => ( { ring: box( x - 9, - 34, x + 9, - 30 ), y: [ 9, 10.4 ], ...green } ) ),
	],
};
