import { box, loft } from '../shape.mjs';

// Radio City Music Hall's street front, added to the mapped buildings: the long marquee round the corner of Sixth Avenue
// and 50th Street with its lit bands, an upright sign at each end of it (left blank), and three round plaques on 50th Street.
const dark = { finish: 'metal', wall: '#3b3330' }, red = { finish: 'glow', wall: '#c8392b' }, gold = { finish: 'glow', wall: '#e8c777' }, white = { finish: 'glow', wall: '#efe6cf' };
// (Everything reaches well into the building, so that it stands on that.)
const IN = - 10, AVE = - 18.8, SIDE = - 30.4, END = 26;
const sheets = ( out, y, look ) => [ { ring: box( SIDE - out, AVE - out, 30.3 + Math.min( 0.3, out ), IN ), y, ...look }, { ring: box( SIDE - out, AVE - out + 0.02, SIDE + 6, END + out * 0.1 ), y, ...look } ];
const plaque = ( z, r, y ) => loft( Array.from( { length: 9 }, ( _, i ) => { const a = ( i / 8 - 0.5 ) * Math.PI, w = Math.max( 0.2, r * Math.cos( a ) ); return [ box( SIDE - 0.5, z - w, SIDE + 0.8, z + w ), y + r * Math.sin( a ) ]; } ), { finish: 'metal', wall: '#a8813f' } );
const fin = x => [
	{ ring: box( x - 0.6, AVE - 4, x + 0.6, AVE + 6 ), y: [ 8.6, 27 ], ...dark },
	{ ring: box( x - 0.35, AVE - 4.4, x + 0.35, AVE + 6 ), y: [ 9.2, 26.4 ], ...red },
	{ ring: box( x - 0.8, AVE - 3.4, x + 0.8, AVE + 5 ), y: [ 10.4, 25.4 ], ...white },
];

export default {
	id: 'radio-city', at: [ 40.760054, - 73.979836 ], heading: 28.9, own: true, pieces: [
		...sheets( 3.6, [ 5.1, 5.5 ], gold ), ...sheets( 4, [ 5.5, 6.2 ], dark ), ...sheets( 3.8, [ 6.2, 7.7 ], white ), ...sheets( 4, [ 7.7, 8.1 ], red ), ...sheets( 3.8, [ 8.1, 8.6 ], dark ),
		// The doors under it: bronze and black glass.
		{ ring: box( SIDE - 0.35, AVE - 0.35, 30, IN ), y: [ 0, 5.1 ], top: box( SIDE - 0.35, AVE - 0.35, 30, IN ), style: 'mies', wall: '#8a6b3c', glass: 'smoke', floor: 5.1, bay: 2.6 },
		...fin( - 29.4 ), ...fin( 29 ),
		...[ 34, 50, 66 ].flatMap( z => plaque( z, 2.7, 17 ) ),
	],
};
