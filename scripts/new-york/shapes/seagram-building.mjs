import { box } from '../shape.mjs';

// The Seagram Building (375 Park Avenue): a plain bronze slab with bronze ribs from top to bottom, standing on open
// columns round a glass hall, far back from the avenue; its spine behind it and the low wings to Lexington's side.
const bronze = { style: 'mies', wall: '#402f24', glass: 'bronze', floor: 3.9, bay: 2.9 }, plain = { finish: 'metal', wall: '#3b2d22' };
const W = - 20.9, E = 22.5, front = - 44.9, back = - 19, hall = 7.6, top = 161.7, crown = 148.2;
// (Its columns, five bays by three.)
const bays = [ 0, 1, 2, 3, 4, 5 ].map( i => W + 0.6 + i * ( E - W - 1.2 ) / 5 );
const column = ( x, z ) => ( { ring: box( x - 0.5, z - 0.5, x + 0.5, z + 0.5 ), y: [ 0, hall ], ...plain } );
const slab = [ [ W, front ], [ E, front ], [ E, back ], [ 13.6, back ], [ 13.6, - 10.2 ], [ - 12.4, - 10.2 ], [ - 12.4, back ], [ W, back ] ];
export default {
	id: 'seagram-building', at: [ 40.758311, - 73.97186 ], heading: 29.8, pieces: [
		{ ring: box( - 12.4, - 35.8, 13.6, - 10.2 ), y: [ 0, hall ], style: 'mies', wall: '#6b5c4a', glass: 'bronze', floor: hall, bay: 2.9 },
		...bays.map( x => column( x, front + 0.6 ) ),
		...[ - 36, - 27.4, - 19.6 ].flatMap( z => [ column( bays[ 0 ], z ), column( bays[ 5 ], z ) ] ),
		{ ring: slab, y: [ hall, crown ], ...bronze },
		// (The machine floors' louvres.)
		{ ring: slab, y: [ crown, top ], finish: 'ribs', wall: '#3f2f24' },
		{ ring: box( - 12.4, - 10.2, 13.7, 15.9 ), y: [ 0, 39 ], ...bronze },
		{ ring: box( - 28.6, - 10.2, - 12.4, 15.9 ), y: [ 0, 19.5 ], ...bronze },
		{ ring: box( 13.7, - 10.2, 31.2, 15.9 ), y: [ 0, 19.5 ], ...bronze },
	],
};
