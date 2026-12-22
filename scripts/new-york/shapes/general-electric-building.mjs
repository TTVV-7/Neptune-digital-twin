import { cut, round, spire, stack } from '../shape.mjs';

// The General Electric Building (570 Lexington Avenue): salmon brick with gothic ribs, a rounded corner at the
// street, a slim eight-sided tower, and on its top a crown of stone lace and spikes like radio waves, lit from inside.
const brick = { style: 'gothic', wall: '#b8957b', glass: 'bronze', floor: 3.7, bay: 3.7 }, lace = { finish: 'stone', wall: '#d6bd94' };
const back = - 11.9, mid = [ - 0.3, - 8.9 ];
const step = ( n, e, w, c ) => [ [ n, w ], [ n, e - c ], [ n - c * 0.3, e - c * 0.3 ], [ n - c, e ], [ - 17.6, e ], [ - 17.6, back ], [ - 11.6, back ], [ - 11.6, w ] ];
const tower = cut( - 11.5, - 19.9, 10.9, 2.1, 5.4 ), ring8 = ( r, off = 0 ) => Array.from( { length: 8 }, ( _, i ) => { const a = ( i + 0.5 + off ) / 8 * 2 * Math.PI; return [ mid[ 0 ] + Math.cos( a ) * r, mid[ 1 ] + Math.sin( a ) * r ]; } );
export default {
	id: 'general-electric-building', at: [ 40.757052, - 73.972368 ], heading: 29.3, pieces: [
		{ ring: [ [ 16.3, - 35 ], [ 16.3, 14.6 ], [ 15.2, 17.4 ], [ 12.4, 18.6 ], [ - 17.6, 18.6 ], [ - 17.6, back ], [ - 15, back ], [ - 15, - 34.8 ] ], y: [ 0, 40.7 ], ...brick },
		...stack( [ [ step( 15.4, 16.3, - 30.2, 3 ), 51.8 ], [ step( 12.8, 13.7, - 30, 2.5 ), 62.9 ], [ step( 10.8, 11.6, - 29.8, 2 ), 74 ], [ step( 7, 8, - 29.6, 1.5 ), 85.1 ] ], brick, 40.7 ),
		{ ring: tower, y: [ 85.1, 170.2 ], ...brick },
		// The crown: a collar, a lantern lit from inside, and spikes at its corners and between them.
		{ ring: ring8( 11.4 ), y: [ 170.2, 173.4 ], ...lace },
		{ ring: ring8( 7.4 ), y: [ 173.4, 186.4 ], top: ring8( 6 ), finish: 'glow', wall: '#e2b878' },
		{ ring: ring8( 8.6 ), y: [ 179.4, 180.4 ], ...lace },
		{ ring: ring8( 7.6 ), y: [ 186.4, 188 ], top: ring8( 6.6 ), ...lace },
		...ring8( 9.6 ).map( ( [ x, z ] ) => spire( round( x, z, 1.35, 1.35, 4 ), 173.4, 195, lace ) ),
		...ring8( 8.4, 0.5 ).map( ( [ x, z ] ) => spire( round( x, z, 0.95, 0.95, 4 ), 173.4, 190, lace ) ),
		spire( ring8( 4 ), 188, 193.5, lace ),
	],
};

