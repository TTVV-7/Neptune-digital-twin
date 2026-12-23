import { box } from '../../new-york/shape.mjs';

// Telus Garden's offices (2015): clear glass with gardens on its roof, glass boxes hung out over the street.
const glass = { style: 'glass_fins', wall: '#c6d8d9', glass: 'aqua', floor: 3.9, bay: 2.8 }, green = { finish: 'stone', wall: '#5f7f4a' };
export default {
	id: 'telus-garden', at: [ 49.281158, - 123.116835 ], heading: 44.4, pieces: [
		{ ring: box( - 34.6, - 15, 23.8, 17.8 ), y: [ 0, 85 ], ...glass },
		{ ring: box( - 23.8, - 5.3, 7.7, 11.4 ), y: [ 85, 91 ], ...glass }, { ring: box( 10, - 12, 22, 15 ), y: [ 85, 86.6 ], ...green }, { ring: box( - 33, - 13, - 25, 15 ), y: [ 85, 86.6 ], ...green },
		{ ring: box( 7, - 18, 25.4, - 3.9 ), y: [ 62, 74 ], ...glass, glass: 'ice' }, { ring: box( 15, 2, 28.5, 15 ), y: [ 14, 33 ], ...glass, glass: 'ice' },
		{ ring: box( - 8.3, - 60.5, 7.3, - 15 ), y: [ 12, 30 ], ...glass, glass: 'sky' }, { ring: box( - 6, - 58, 5, - 15 ), y: [ 0, 12 ], ...glass, glass: 'sky' },
	],
};
