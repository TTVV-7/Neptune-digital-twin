import { box } from '../shape.mjs';

// Carnegie Hall Tower: a thin slab of the hall's own brown brick, with a band of darker brick every few floors and a wide
// open cornice of dark green steel at the top. These are added to the mapped tower.
const steel = { finish: 'metal', wall: '#2f3f3a' }, band = { finish: 'stone', wall: '#80644d' };
export default {
	id: 'carnegie-hall-tower', at: [ 40.764791, - 73.979692 ], heading: 28.9, own: true, pieces: [
		...[ 44, 62.5, 81, 99.5, 118, 136.5, 155, 173.5, 192, 210.5 ].map( y => ( { ring: box( - 11, - 4.6, 35.1, 12.7 ), y: [ y, y + 1.1 ], ...band } ) ),
		{ ring: box( - 11.2, - 4.8, 35.3, 12.9 ), y: [ 222, 227.5 ], ...band },
		{ ring: box( - 12.4, - 6, 36.5, 14.1 ), y: [ 227.5, 228.6 ], ...steel }, { ring: box( - 13.6, - 7.2, 37.7, 15.3 ), y: [ 230.4, 231.6 ], ...steel },
		{ ring: box( - 10.4, - 4, 34.5, 12.1 ), y: [ 228.6, 230.4 ], ...steel },
	],
};
