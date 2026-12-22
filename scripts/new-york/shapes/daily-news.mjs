import { box } from '../shape.mjs';

// The Daily News Building's way in on 42nd Street: a tall flat panel of carved pale granite with a deep doorway in it.
// (The building itself is as it's mapped, looks/famous-b.json: white brick stripes from the street to a flat top.)
export default {
	id: 'daily-news-door', at: [ 40.749801, - 73.973281 ], heading: 29, own: true, pieces: [
		{ ring: box( 28.6, - 31, 30.6, - 15 ), y: [ 0, 15.5 ], finish: 'stone', wall: '#bdb4a2' },
		{ ring: box( 28.6, - 32.2, 31, - 13.8 ), y: [ 15.5, 16.6 ], finish: 'stone', wall: '#cdc5b4' },
		{ ring: box( 28.6, - 26, 30.9, - 20 ), y: [ 0, 6.4 ], style: 'glass_fins', wall: '#3a2f26', glass: 'gold', floor: 3.2, bay: 1.5 },
	],
};
