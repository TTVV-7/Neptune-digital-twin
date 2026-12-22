import { box } from '../shape.mjs';

// The United Nations Secretariat: a thin slab, green glass on the two broad sides with three grey belts of louvres
// across it, blank white marble on the narrow ends.
const glass = { style: 'glass_dark', wall: '#4a6063', glass: 'teal', floor: 3.7, bay: 2.8 }, marble = { finish: 'stone', wall: '#e6e3d9' }, belt = { style: 'industrial', wall: '#93a09a', floor: 3.8, bay: 5 };
export default {
	id: 'un-secretariat', at: [ 40.748675, - 73.96828 ], heading: 28.8, pieces: [
		{ ring: box( - 12, - 10.2, 75.6, 10.2 ), y: [ 0, 5.6 ], style: 'glass_fins', wall: '#8d9a94', glass: 'clear', floor: 5.6, bay: 2.8 },
		{ ring: box( - 12, - 10.4, 75.6, 10.4 ), y: [ 5.6, 151 ], ...glass },
		...[ 22.2, 59.2, 103.6 ].map( y => ( { ring: box( - 11.9, - 10.7, 75.5, 10.7 ), y: [ y, y + 3.7 ], finish: 'ribs', wall: '#8a9791' } ) ),
		{ ring: box( - 12, - 10.4, 75.6, 10.4 ), y: [ 151, 154.6 ], ...belt },
		{ ring: box( - 13.1, - 11, - 11.8, 11 ), y: [ 0, 156.3 ], ...marble },
		{ ring: box( 75.4, - 11, 76.7, 11 ), y: [ 0, 156.3 ], ...marble },
	],
};
