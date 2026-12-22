import { box, round, spire } from '../shape.mjs';

// St. Paul's Chapel: a small brown stone Georgian church with a temple front on Broadway and, at its other end
// over the churchyard, a square tower going up in eight-sided steps to a point.
const brown = '#6f5a49', light = { finish: 'stone', wall: '#b8a78f' }, slate = { finish: 'stone', wall: '#6f7274' };
const x0 = - 11.4, x1 = 11.8, m = 0.2, t = [ 0.1, - 17.5 ];
const gable = ( x0, z0, x1, z1, y, look ) => ( { ring: box( x0, z0, x1, z1 ), y, top: [ [ m - 0.1, z0 ], [ m + 0.1, z0 ], [ m + 0.1, z1 ], [ m - 0.1, z1 ] ], ...look } );
const eight = r => round( ...t, r, r, 8 );
export default {
	id: 'st-pauls-chapel', at: [ 40.711315, - 74.009196 ], heading: 32.9, pieces: [
		{ ring: box( x0, - 19, x1, 16 ), y: [ 0, 10.6 ], style: 'civic', wall: brown, glass: 'smoke', floor: 5.3, bay: 5 },
		{ ring: box( x0 - 0.4, - 19.4, x1 + 0.4, 21 ), y: [ 10.6, 11.6 ], ...light },
		gable( x0 - 0.5, - 19.5, x1 + 0.5, 20.6, [ 11.6, 17.2 ], slate ),
		gable( x0 - 0.7, 19.9, x1 + 0.7, 21.2, [ 11.6, 17.6 ], light ),
		...[ - 9.4, - 3.2, 3.6, 9.8 ].map( x => ( { ring: round( x, 20.1, 0.65, 0.65, 8 ), y: [ 0.6, 10.6 ], ...light } ) ),
		{ ring: box( x0 + 0.2, 15.8, x1 - 0.2, 21.3 ), y: [ 0, 0.6 ], ...light },
		{ ring: box( - 3.6, - 25.1, 3.9, - 20 ), y: [ 0, 6 ], ...light },
		// The steeple.
		{ ring: box( - 3.7, - 21.2, 3.8, - 13.8 ), y: [ 0, 21 ], finish: 'stone', wall: brown },
		{ ring: box( - 4.1, - 21.6, 4.2, - 13.4 ), y: [ 21, 22 ], ...light },
		{ ring: box( - 3.3, - 20.8, 3.4, - 14.2 ), y: [ 22, 30.5 ], style: 'gothic', wall: '#b8a78f', glass: 'black', floor: 8, bay: 3 },
		{ ring: box( - 3.9, - 21.4, 4, - 13.6 ), y: [ 30.5, 31.5 ], ...light },
		{ ring: eight( 3.1 ), y: [ 31.5, 39.5 ], style: 'gothic', wall: '#b8a78f', glass: 'black', floor: 7.5, bay: 2.4 },
		{ ring: eight( 3.5 ), y: [ 39.5, 40.4 ], ...light },
		{ ring: eight( 2.4 ), y: [ 40.4, 48 ], ...light },
		{ ring: eight( 2.8 ), y: [ 48, 48.8 ], ...light },
		{ ring: eight( 1.9 ), y: [ 48.8, 52.5 ], top: eight( 1.6 ), ...light },
		spire( eight( 1.8 ), 52.5, 66.4, light ),
	],
};
