import { round, spire } from '../../new-york/shape.mjs';

// The white lighthouse in the Village at Park Royal: boards tapering up to a brown gallery on brackets, and a small
// lantern room lit under its black cap. (Stands on the shop it's part of, which stays as it's mapped.)
const boards = { finish: 'ribs', wall: '#f1efe8', hang: true }, brown = { finish: 'stone', wall: '#6d4a39', hang: true }, black = { finish: 'metal', wall: '#2f3335', hang: true }, lit = { finish: 'glow', wall: '#ffe9b8', hang: true };
const x = 26, z = 0, ring = r => round( x, z, r, r, 8 );
export default {
	id: 'park-royal-lighthouse', at: [ 49.325254, - 123.142978 ], heading: 90.6, own: true, pieces: [
		{ ring: ring( 5.1 ), y: [ 0, 15.6 ], top: ring( 3 ), ...boards }, { ring: ring( 3 ), y: [ 15.4, 16.6 ], top: ring( 4.1 ), ...brown }, { ring: ring( 4.3 ), y: [ 16.6, 17 ], ...brown },
		{ ring: ring( 2.1 ), y: [ 17, 18.1 ], ...boards }, { ring: ring( 1.9 ), y: [ 18.1, 20.3 ], ...lit }, ...round( x, z, 2, 2, 8 ).map( ( [ a, b ] ) => ( { ring: round( a, b, 0.12, 0.12, 4 ), y: [ 18, 20.4 ], ...black } ) ),
		...round( x, z, 4.15, 4.15, 16 ).map( ( [ a, b ] ) => ( { ring: round( a, b, 0.05, 0.05, 4 ), y: [ 17, 18.1 ], ...black } ) ),
		// (Its rail, a side at a time.)
		...ring( 4.2 ).map( ( q, i, all ) => { const p = all[ ( i + 1 ) % 8 ], k = 0.985, inn = ( [ a, b ] ) => [ x + ( a - x ) * k, z + ( b - z ) * k ]; return { ring: [ q, p, inn( p ), inn( q ) ], y: [ 18.05, 18.15 ], ...black }; } ),
		spire( ring( 2.7 ), 20.3, 22.2, black ), { ring: round( x, z, 0.07, 0.07, 4 ), y: [ 22, 24 ], ...black }, { ring: [ [ x - 0.7, z - 0.04 ], [ x + 0.7, z - 0.04 ], [ x + 0.7, z + 0.04 ], [ x - 0.7, z + 0.04 ] ], y: [ 23.5, 24 ], ...black },
	],
};
