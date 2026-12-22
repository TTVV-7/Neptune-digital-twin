import { box, loft } from '../shape.mjs';

// Carnegie Hall: a brown brick palace, with a row of tall round-arched windows over the doors on 57th Street, heavy bands
// and a deep cornice, and the two blocks of studios that were built up behind it.
const brown = '#a68d78', clay = { finish: 'stone', wall: '#a99280' }, trim = { finish: 'stone', wall: '#8f7b69' }, dark = { finish: 'stone', wall: '#333940' };
const wall = { style: 'granite', wall: brown, glass: 'smoke' };
const pane = ( [ x, z ], [ nx, nz ], w, from, to ) => [ [ - w / 2, from ], [ w / 2, from ], [ w / 2, to ], [ - w / 2, to ] ].map( ( [ t, o ] ) => [ x + nz * t + nx * o, z - nx * t + nz * o ] );
// A round-arched window with its surround.
const arch = ( at, n, w, y0, spring ) => [ [ w + 1.5, 0.35, trim, 0.7 ], [ w, 0.55, dark, 0 ] ].flatMap( ( [ wide, o, look, more ] ) => {

	const r = wide / 2, at_ = k => pane( at, n, wide * k, - 0.2, o );
	return [ { ring: at_( 1 ), y: [ y0 - more, spring ], ...look }, ...loft( [ 0, 0.35, 0.65, 0.88, 1 ].map( s => [ at_( Math.max( 0.06, Math.sqrt( 1 - s * s ) ) ), spring + s * r ] ), look ) ];

} );
const N = [ 1, 0 ], W = [ 0, - 1 ];
const foot = [ [ - 35.3, - 20.3 ], [ 26.6, - 20.3 ], [ 26.4, 25.3 ], [ - 3.1, 25.3 ], [ - 3.1, 20 ], [ - 25.9, 20 ], [ - 25.9, 25.6 ], [ - 35, 25.6 ] ];

export default {
	id: 'carnegie-hall', at: [ 40.765041, - 73.979914 ], heading: 29.2, pieces: [
		{ ring: foot, y: [ 0, 25.2 ], top: foot, ...wall, floor: 6.3, bay: 4.4 },
		// 57th Street: five arches over five doors; Seventh Avenue: a row of the same.
		{ ring: pane( [ 26.6, - 4.6 ], N, 27, - 0.3, 0.4 ), y: [ 0, 24 ], ...clay },
		...[ - 14.6, - 9.6, - 4.6, 0.4, 5.4 ].flatMap( z => [ ...arch( [ 27, z ], N, 3.1, 8.6, 14.6 ), { ring: pane( [ 27, z ], N, 2.6, - 0.2, 0.35 ), y: [ 0, 5 ], ...dark }, { ring: pane( [ 27, z ], N, 2.2, - 0.2, 0.35 ), y: [ 19, 22.2 ], ...dark } ] ),
		{ ring: box( 24, - 17.5, 30, 8.3 ), y: [ 5.6, 6.6 ], finish: 'metal', wall: '#4a4038' },
		{ ring: pane( [ - 4.4, - 20.3 ], W, 54, - 0.6, 0.4 ), y: [ 0, 18.6 ], ...clay },
		...[ - 27, - 19.5, - 12, - 4.5, 3, 10.5, 18 ].flatMap( x => [ ...arch( [ x, - 20.7 ], W, 3.6, 8.6, 13.6 ), { ring: pane( [ x, - 20.7 ], W, 4.2, - 0.2, 0.35 ), y: [ 0, 5 ], ...dark } ] ),
		// The bands, the cornice, the floor of studios on the roof.
		{ ring: box( - 35.9, - 20.95, 27.2, 11 ), y: [ 6.7, 7.5 ], ...trim }, { ring: box( - 35.8, - 20.85, 27.2, 11 ), y: [ 18.6, 19.3 ], ...trim },
		{ ring: box( - 36.4, - 21.5, 27.8, 12 ), y: [ 24.4, 26.2 ], ...trim },
		{ ring: box( - 34, - 19, 25.4, 11 ), y: [ 26, 33.6 ], top: box( - 34, - 19, 25.4, 11 ), ...wall, floor: 3.8, bay: 3.4 },
		{ ring: box( - 34.4, - 19.4, 25.8, 11 ), y: [ 33.6, 34.4 ], ...trim },
		// The studios: on 56th Street, and beside the hall on 57th.
		{ ring: box( - 34.9, - 6, - 21, 25.3 ), y: [ 0, 47 ], ...wall, top: box( - 34.9, - 6, - 21, 25.3 ), floor: 3.9, bay: 3.4 }, { ring: box( - 35.2, - 6.3, - 20.7, 25.6 ), y: [ 46.6, 47.8 ], ...trim },
		{ ring: box( - 1, 11, 26.45, 25.2 ), y: [ 0, 54 ], ...wall, top: box( - 1, 11, 26.45, 25.2 ), floor: 3.9, bay: 3.5 }, { ring: box( - 1.4, 10.5, 27, 25.5 ), y: [ 53.6, 55.2 ], ...trim },
	],
};
