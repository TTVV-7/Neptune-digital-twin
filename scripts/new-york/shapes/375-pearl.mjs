import { box } from '../shape.mjs';

// 375 Pearl Street: the great pale slab beside the Brooklyn Bridge, nearly without windows, only thin dark slits
// running up it; since 2018 its upper half is glass between the stone corners.
const stone = { finish: 'stone', wall: '#ddd5c4' }, slit = { style: 'glass_dark', wall: '#4b4f50', glass: 'smoke', floor: 4.8, bay: 1.5 };
const glass = { style: 'glass_fins', wall: '#b9c3c6', glass: 'grey', floor: 4.8, bay: 3 };
const out = [ [ - 41, 1.9 ], [ - 35, 1.7 ], [ - 34.8, - 16.4 ], [ - 17, - 16.2 ], [ - 17, - 24.4 ], [ 18.4, - 24.4 ], [ 18.6, - 16.3 ], [ 32.2, - 16.1 ], [ 32.2, 1.5 ], [ 26, 1.7 ], [ 25.9, 21.5 ], [ 13.9, 21.4 ], [ 13.9, 26.2 ], [ - 11, 26.1 ], [ - 11.1, 21.4 ], [ - 41.1, 21.2 ] ];
const slits = ( xs, z, dir, y ) => xs.map( x => ( { ring: box( x - 0.75, Math.min( z - dir * 0.5, z + dir * 0.3 ), x + 0.75, Math.max( z - dir * 0.5, z + dir * 0.3 ) ), y, ...slit } ) );
const across = ( zs, x, dir, y ) => zs.map( z => ( { ring: box( Math.min( x - dir * 0.5, x + dir * 0.3 ), z - 0.75, Math.max( x - dir * 0.5, x + dir * 0.3 ), z + 0.75 ), y, ...slit } ) );
const low = [ 6, 88 ], all = [ 6, 150 ];
export default {
	id: '375-pearl', at: [ 40.710924, - 74.001195 ], heading: 29.2, pieces: [
		{ ring: out, y: [ 0, 155 ], ...stone },
		{ ring: box( - 11, 20, 13.9, 26.2 ), y: [ 155, 165 ], ...stone },
		{ ring: box( - 17, - 24.4, 18.4, - 9.4 ), y: [ 155, 171.5 ], ...stone },
		// The slits: all the way up in the wings, up to the glass in the middle.
		...slits( [ - 12, - 5, 2, 9, 14 ], - 24.4, - 1, low ), ...slits( [ - 7, 1.5, 10 ], 26.15, 1, low ),
		...slits( [ - 29, - 23 ], - 16.3, - 1, all ), ...slits( [ 25.4 ], - 16.2, - 1, all ), ...slits( [ - 35, - 27, - 19 ], 21.3, 1, low ), ...slits( [ 20 ], 21.45, 1, all ),
		...across( [ - 10, - 4 ], - 34.9, - 1, all ), ...across( [ 7, 14 ], - 41.05, - 1, all ), ...across( [ - 11, - 4 ], 32.2, 1, all ), ...across( [ 8, 15 ], 26, 1, all ),
		// The new glass.
		{ ring: box( - 14.6, - 24.8, 16, - 23 ), y: [ 90, 152 ], ...glass },
		{ ring: box( - 9, 25, 11.9, 26.6 ), y: [ 90, 152 ], ...glass },
		{ ring: box( - 38.6, 20, - 13.4, 21.7 ), y: [ 90, 152 ], ...glass },
	],
};
