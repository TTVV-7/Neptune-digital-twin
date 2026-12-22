import { box } from '../shape.mjs';

// One Wall Street: a limestone tower whose walls are folded into shallow flutes from the pavement to the
// top, stepping in to a crown with its corners cut away; and the plainer annex on its south side. x ahead is toward Wall Street.
// A rectangle with each side folded in d metres at the middle of every bay, its corners cut c.
const flutes = ( x0, z0, x1, z1, nx, nz, d, c ) => {

	const out = [], run = ( ax, az, bx, bz, n, ix, iz ) => { for ( let i = 0; i < n; i ++ ) for ( const [ t, into ] of [ [ i / n, 0 ], [ ( i + 0.5 ) / n, d ] ] ) out.push( [ ax + ( bx - ax ) * t + ix * into, az + ( bz - az ) * t + iz * into ] ); out.push( [ bx, bz ] ); };
	run( x0 + c, z0, x1 - c, z0, nx, 0, 1 ); run( x1, z0 + c, x1, z1 - c, nz, - 1, 0 ); run( x1 - c, z1, x0 + c, z1, nx, 0, - 1 ); run( x0, z1 - c, x0, z0 + c, nz, 1, 0 );
	return out;

};
const stone = { style: 'granite', wall: '#e2dac8', floor: 3.7, bay: 2.3 };
export default {
	id: 'one-wall', at: [ 40.706956, - 74.011946 ], heading: 31.9, pieces: [
		{ ring: [ [ - 27, - 17.8 ], [ 24, - 18 ], [ 24, 15.9 ], [ - 25.9, 21.2 ] ], y: [ 0, 18 ], ...stone },
		{ ring: [ [ - 26.6, - 16.6 ], [ 24, - 16.6 ], [ 24, 10.8 ], [ - 25.9, 16 ] ], y: [ 18, 40 ], ...stone },
		{ ring: [ [ - 13.3, - 14 ], [ 27, - 13.6 ], [ 27, 7.8 ], [ - 13.1, 11.2 ] ], y: [ 40, 106 ], ...stone },
		{ ring: flutes( 23.4, - 18, 78, 13.4, 6, 4, 0.9, 2.2 ), y: [ 0, 88 ], ...stone },
		{ ring: flutes( 25, - 15, 74, 9.8, 6, 3, 0.8, 2 ), y: [ 88, 106 ], ...stone },
		{ ring: box( 27, - 12.2, 69, 7 ), y: [ 106, 124 ], ...stone },
		{ ring: flutes( 38, - 12.8, 64.7, 7.6, 4, 3, 0.9, 1.4 ), y: [ 106, 170 ], ...stone },
		{ ring: flutes( 38.4, - 12.4, 64.3, 7.2, 4, 3, 0.8, 4.2 ), y: [ 170, 184 ], ...stone },
		{ ring: flutes( 40.6, - 10.2, 62.1, 5, 3, 2, 1, 3.4 ), y: [ 184, 199 ], ...stone },
	],
};
