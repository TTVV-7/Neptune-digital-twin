import { box, dome, round } from '../../new-york/shape.mjs';

// The Vancouver Art Gallery, the courthouse of 1907: grey stone, white columns under a pediment on two sides, a low copper dome.
const stone = { style: 'heritage_stone', wall: '#ccd0cf', glass: 'smoke', floor: 5.4, bay: 3.8 }, plain = { finish: 'stone', wall: '#d6cfc2' }, copper = { finish: 'ribs', wall: '#86a899' };
const temple = ( x, out ) => [ ...[ - 7.5, - 4.5, - 1.5, 1.5, 4.5, 7.5 ].map( z => ( { ring: round( x + out * 2.6, z, 0.7, 0.7, 10 ), y: [ 4.5, 14 ], ...plain } ) ),
	{ ring: box( Math.min( x, x + out * 4 ), - 9, Math.max( x, x + out * 4 ), 9 ), y: [ 0, 4.5 ], ...plain }, { ring: box( Math.min( x, x + out * 4 ), - 9, Math.max( x, x + out * 4 ), 9 ), y: [ 14, 16 ], ...plain },
	{ ring: box( Math.min( x, x + out * 4 ), - 9, Math.max( x, x + out * 4 ), 9 ), y: [ 16, 19.5 ], top: [ [ Math.min( x, x + out * 4 ), - 0.1 ], [ Math.max( x, x + out * 4 ), - 0.1 ], [ Math.max( x, x + out * 4 ), 0.1 ], [ Math.min( x, x + out * 4 ), 0.1 ] ], ...plain } ];
export default {
	id: 'art-gallery', at: [ 49.282884, - 123.120486 ], heading: 44.5, pieces: [
		{ ring: box( - 10.5, - 30.6, 22.8, 30.8 ), y: [ 0, 17.5 ], ...stone }, { ring: box( - 23, - 26, - 10.5, 21 ), y: [ 0, 8 ], ...stone }, { ring: box( - 58, - 30.4, - 23, - 6.4 ), y: [ 0, 17.5 ], ...stone }, { ring: box( - 62.5, - 26, - 58, - 11 ), y: [ 0, 15 ], ...stone },
		...temple( 22.8, 1 ), ...temple( - 10.5, - 1 ),
		{ ring: round( 6, 0, 8, 8, 16 ), y: [ 17.5, 22 ], ...stone, floor: 4.5 }, ...dome( round( 6, 0, 7.8, 7.8, 16 ), 22, 7, copper ),
	],
};
