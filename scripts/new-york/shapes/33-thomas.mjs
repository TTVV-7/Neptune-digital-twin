import { box } from '../shape.mjs';

// 33 Thomas Street, the Long Lines building: a telephone exchange with no windows at all, tall slabs of rough
// pink-brown granite with six square shafts running up it and huge dark air openings near the foot and the top.
const granite = { finish: 'stone', wall: '#a38c7e' }, darker = { finish: 'stone', wall: '#957d70' }, vent = { finish: 'metal', wall: '#2a2624' };
const core = [ - 13.4, - 42, 15.6, 27.4 ], shafts = [ [ - 40.4, - 31.9 ], [ - 4, 6 ], [ 18.4, 28.4 ] ], between = [ [ - 31.2, - 4.7 ], [ 6.7, 17.7 ] ];
const side = s => s > 0 ? [ core[ 2 ], 21.4 ] : [ - 19.2, core[ 0 ] ];
const across = ( s, z0, z1, a = 0 ) => { const [ x0, x1 ] = side( s ); return s > 0 ? box( x0 - 1, z0, x1 + a, z1 ) : box( x0 - a, z0, x1 + 1, z1 ); };
export default {
	id: '33-thomas', at: [ 40.716483, - 74.005843 ], heading: 30.1, pieces: [
		{ ring: box( ...core ), y: [ 0, 168 ], ...granite },
		...[ 1, - 1 ].flatMap( s => [
			...shafts.map( ( [ a, b ] ) => ( { ring: across( s, a, b ), y: [ 0, 170 ], ...darker } ) ),
			// Lower walls between the shafts, with the lower openings under their tops.
			...between.flatMap( ( [ a, b ] ) => [
				{ ring: across( s, a, b, - 0.4 ), y: [ 0, 60 ], ...granite },
				...Array.from( { length: Math.round( ( b - a ) / 9 ) }, ( _, i, n = Math.round( ( b - a ) / 9 ), w = ( b - a ) / n ) => ( { ring: across( s, a + i * w + 1, a + ( i + 1 ) * w - 1, 0.1 ), y: [ 46, 57 ], ...vent } ) ),
				...Array.from( { length: Math.round( ( b - a ) / 9 ) }, ( _, i, n = Math.round( ( b - a ) / 9 ), w = ( b - a ) / n ) => ( { ring: s > 0 ? box( core[ 2 ] - 2, a + i * w + 1, core[ 2 ] + 0.6, a + ( i + 1 ) * w - 1 ) : box( core[ 0 ] - 0.6, a + i * w + 1, core[ 0 ] + 2, a + ( i + 1 ) * w - 1 ), y: [ 151, 163 ], ...vent } ) ),
			] ),
			...shafts.map( ( [ a, b ] ) => ( { ring: s > 0 ? box( 19, a + 1.3, 21.8, b - 1.3 ) : box( - 19.6, a + 1.3, - 17, b - 1.3 ), y: [ 153, 164 ], ...vent } ) ),
		] ),
		// The two ends: ribs of granite from the pavement up.
		...[ - 8.2, - 1.9, 4.4, 10.8 ].map( x => ( { ring: box( x - 2.2, - 45, x + 2.2, - 36 ), y: [ 0, 60 ], ...darker } ) ),
		...[ - 9.6, - 3, 3, 9.2 ].flatMap( x => [ { ring: box( x - 2, 22, x + 2, 28.8 ), y: [ 0, 168.5 ], ...darker } ] ),
		// Its doors.
		{ ring: box( - 6, 20, 8, 28.2 ), y: [ 0, 6 ], ...vent },
	],
};
