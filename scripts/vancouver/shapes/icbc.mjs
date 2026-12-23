import { box } from '../../new-york/shape.mjs';

// ICBC's head office over Lonsdale Quay (1983): white terraces stepping up, white blocks for the lifts on every
// level, and the crossed white steelwork left showing. (Added to the building as it's measured.)
const white = { finish: 'stone', wall: '#f1f0ea' }, steel = { finish: 'metal', wall: '#eceae4', hang: true };
const cube = ( x, z, from, to, s = 3 ) => ( { ring: box( x - s, z - s, x + s, z + s ), y: [ from, to ], ...white } );
const beam = ( x0, a, x1, b, z, t = 0.5 ) => ( { ring: box( x0 - t / 2, z - t / 2, x0 + t / 2, z + t / 2 ), y: [ a, b ], top: box( x1 - t / 2, z - t / 2, x1 + t / 2, z + t / 2 ), ...steel } );
const bays = Array.from( { length: 9 }, ( _, i ) => - 38 + i * 8 );
export default {
	id: 'icbc', at: [ 49.311277, - 123.082063 ], heading: 34.2, own: true, pieces: [
		cube( - 52, 16, 11.8, 21 ), cube( - 34, 22, 15.8, 25.5 ), cube( - 12, 0, 15.8, 26 ), cube( 2, 22, 19.8, 30 ), cube( 28, 4, 24.2, 34 ), cube( 24, - 12, 24.2, 30.5, 2.6 ),
		...bays.flatMap( x => [ beam( x, 0.2, x + 8, 7.6, - 20 ), beam( x + 8, 0.2, x, 7.6, - 20 ), beam( x, 0, x, 15.2, - 20, 0.6 ) ] ), beam( 34, 0, 34, 15.2, - 20, 0.6 ),
		{ ring: box( - 38.4, - 20.4, 34.4, - 19.6 ), y: [ 7.4, 8.2 ], ...steel }, { ring: box( - 38.4, - 20.4, 34.4, - 19.6 ), y: [ 14.6, 15.4 ], ...steel },
	],
};
