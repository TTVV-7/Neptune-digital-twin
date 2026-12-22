import { box } from '../shape.mjs';

// The Solow Building, 9 West 57th Street: black glass that sweeps out at the foot like a slide on both of its wide
// sides, in a frame of white travertine.
const Z0 = - 25.7, Z1 = 53.2, SWEEP = 82, TOP = 210;
const black = { style: 'glass_dark', wall: '#4b5054', glass: 'black', floor: 4, bay: 1.9 }, white = { finish: 'stone', wall: '#ece7da' };
// How far out the two sides are at a height: 57th Street's (- x) and 58th's.
const flare = y => y >= SWEEP ? 0 : 10 * ( 1 - y / SWEEP ) ** 2.1;
const steps = [ 0, 8, 18, 30, 44, 60, SWEEP, 202 ];
const slices = ( z0, z1, out, look, top = 202 ) => steps.slice( 1 ).map( ( y, i ) => {

	const at = h => box( - 16.2 - flare( h ) - out, z0, 15.5 + flare( h ) + out, z1 );
	return { ring: at( steps[ i ] ), y: [ steps[ i ], Math.min( y, top ) ], top: at( y ), ...look };

} );
// The white edge of a side, 1.6 m wide on the wide face and 8 m on the narrow one.
const edge = ( s, z0, z1 ) => steps.slice( 1 ).map( ( y, i ) => {

	const at = h => { const x = ( s < 0 ? - 16.2 : 15.5 ) + s * ( flare( h ) + 0.45 ), inner = s < 0 ? - 7.4 : 7; return s < 0 ? box( x, z0, inner, z1 ) : box( inner, z0, x, z1 ); };
	return { ring: at( steps[ i ] ), y: [ steps[ i ], y ], top: at( y ), ...white };

} );
// The steel cross-bracing between the white walls of the narrow ends.
const brace = ( x0, x1, y0, y1, z ) => ( { ring: box( x0 - 0.5, z - 0.7, x0 + 0.5, z + 0.7 ), y: [ y0, y1 ], top: box( x1 - 0.5, z - 0.7, x1 + 0.5, z + 0.7 ), finish: 'metal', wall: '#2c2f31' } );

export default {
	id: 'solow-building', at: [ 40.763898, - 73.975094 ], heading: 29.4, pieces: [
		...slices( Z0 + 1, Z1 - 1, 0, black ),
		...edge( - 1, Z0, Z0 + 1.7 ), ...edge( 1, Z0, Z0 + 1.7 ), ...edge( - 1, Z1 - 1.7, Z1 ), ...edge( 1, Z1 - 1.7, Z1 ),
		{ ring: box( - 16.65, Z0, 15.95, Z1 ), y: [ 202, TOP ], ...white },
		{ ring: box( - 11, - 10, 10, 38 ), y: [ TOP, TOP + 3.5 ], ...white },
		...[ Z0 + 1.2, Z1 - 1.2 ].flatMap( z => [ 0, 1, 2, 3, 4 ].flatMap( i => [ brace( - 6.6, 6.2, 2 + i * 40, 42 + i * 40, z ), brace( 6.2, - 6.6, 2 + i * 40, 42 + i * 40, z ) ] ) ),
	],
};
