import { box, round, spire, stack } from '../../new-york/shape.mjs';

// The Butterfly (2024): a white tower of four rounded lobes, like a cloud, over the stone church of 1911 it stands beside.
const lobe = { style: 'balcony_bands', wall: '#f6f6f3', glass: 'smoke', floor: 3.1, bay: 2.5 };
const tower = [ [ - 3.9, - 19.3 ], [ - 0.1, - 18.2 ], [ 2.9, - 15.7 ], [ 4.5, - 11.7 ], [ 4.2, - 7.6 ], [ 1.7, - 4.1 ], [ - 1.9, - 2.3 ], [ - 2.8, - 0.9 ], [ - 1.7, 1.9 ], [ 2.1, 5.3 ], [ 3.8, 10.8 ], [ 2.3, 14.9 ], [ - 0.7, 17.3 ], [ - 6.7, 18.3 ], [ - 8.7, 21.4 ], [ - 12.3, 23.2 ], [ - 16.5, 23.6 ], [ - 21.1, 21 ], [ - 23.3, 16.1 ], [ - 22.4, 10.9 ], [ - 19.9, 8.4 ], [ - 17.4, 6.5 ], [ - 16.5, 4.5 ], [ - 17.3, 1.6 ], [ - 20.9, - 1.5 ], [ - 22.8, - 4.6 ], [ - 23.3, - 8.5 ], [ - 21.4, - 13.1 ], [ - 16.6, - 16.1 ], [ - 11.1, - 15.5 ], [ - 7.8, - 18.2 ] ];
const stone = { style: 'heritage_stone', wall: '#a5a8a6', glass: 'smoke', floor: 6, bay: 4 }, slate = { finish: 'stone', wall: '#5b5f63' };
export default {
	id: 'butterfly', at: [ 49.281925, - 123.126475 ], heading: 44.5, pieces: [
		{ ring: tower, y: [ 0, 172 ], ...lobe },
		...[ [ - 4, - 10.8 ], [ - 14.8, - 7.6 ], [ - 14.7, 15.2 ], [ - 5, 9.8 ] ].map( ( [ x, z ], i ) => ( { ring: round( x, z, 7.6, 7.6, 14 ), y: [ 172, 175 + ( i % 2 ) * 3.5 ], ...lobe } ) ),
		// The community building behind it.
		{ ring: box( 4.2, - 29, 16.2, 29 ), y: [ 0, 21 ], style: 'point_tower', wall: '#ecebe6', glass: 'clear', floor: 3.5, bay: 3.4 },
		// The church: two gables and a square tower.
		{ ring: box( - 20.6, - 55, 16.3, - 29.5 ), y: [ 0, 2 ], finish: 'stone', wall: '#9a9d9b' }, { ring: box( - 20.6, - 55, 16.3, - 29.5 ), y: [ 2, 8 ], ...stone },
		{ ring: box( - 20.6, - 55, 8, - 29.5 ), y: [ 8, 16 ], top: [ [ - 20.6, - 42.3 ], [ 8, - 42.3 ], [ 8, - 42.2 ], [ - 20.6, - 42.2 ] ], ...slate },
		...stack( [ [ box( 8.4, - 54.5, 16, - 46.5 ), 23 ] ], { ...stone, floor: 7.6 } ), spire( box( 8.2, - 54.7, 16.2, - 46.3 ), 23, 27, slate ),
	],
};
