import { box } from '../shape.mjs';

// The Washington Square Arch: a triumphal arch of white marble, 23 m high, one way through it 9 m wide and 14 m high, with
// a band of carving, a heavy cornice and a plain upper storey. x ahead: up Fifth Avenue.
const D = 3.4, W = 9.5, R = 4.6, SPRING = 9.8, CROWN = 17;	// (Half its depth and width, the arch's half width and foot, the frieze.)
const stone = { finish: 'stone', wall: '#e4dfd3' }, trim = { finish: 'stone', wall: '#efeae0' }, carved = { finish: 'stone', wall: '#cfc8b9' };
const half = ( s, d, y0, y1, z0, look ) => ( { ring: box( - D - d, s * z0, D + d, s * ( W + d ) ), y: [ y0, y1 ], ...look } );
const steps = [ 0, 18, 36, 54, 70, 90 ].map( a => a * Math.PI / 180 );
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'washington-square-arch', at: [ 40.731235, - 73.997104 ], heading: 32.7, pieces: [ - 1, 1 ].flatMap( s => [
		// A pier: its foot, its shaft, the band the arch springs from.
		{ ring: box( - D - 0.45, s * ( R - 0.35 ), D + 0.45, s * ( W + 0.45 ) ), y: [ 0, 1.6 ], ...trim },
		half( s, 0, 1.6, SPRING, R, stone ),
		{ ring: box( - D - 0.3, s * ( R - 0.25 ), D + 0.3, s * ( W + 0.3 ) ), y: [ SPRING - 0.7, SPRING ], ...trim },
		// The arch, in five steps, and over it.
		...steps.slice( 1 ).map( ( a, i ) => {

			const z0 = Math.max( 0.02, Math.cos( steps[ i ] ) * R ), z1 = Math.max( 0.02, Math.cos( a ) * R ), y = q => SPRING + Math.sin( q ) * R;
			return { ring: box( - D, s * z0, D, s * W ), y: [ y( steps[ i ] ), y( a ) ], top: box( - D, s * z1, D, s * W ), ...stone };

		} ),
		half( s, 0, SPRING + R, CROWN, 0, stone ),
		// Pilasters at the corners, the two figures on the uptown side, wreaths over them.
		...[ - 1, 1 ].flatMap( f => [ R + 0.75, W - 0.7 ].map( z => ( { ring: box( f * ( D - 0.3 ), s * ( z - 0.6 ), f * ( D + 0.35 ), s * ( z + 0.6 ) ), y: [ 1.6, SPRING + 4.4 ], ...trim } ) ) ),
		{ ring: box( D - 0.3, s * 6.2, D + 1.3, s * 7.9 ), y: [ 0, 3.2 ], ...trim },
		{ ring: box( D - 0.9, s * 6.5, D + 1.1, s * 7.6 ), y: [ 3.2, 7.2 ], top: box( D - 0.9, s * 6.7, D + 0.8, s * 7.4 ), ...carved },
		// The frieze and the cornice, the upper storey and its own.
		half( s, 0.35, CROWN - 2.4, CROWN - 1.9, 0, trim ),
		half( s, 0.18, CROWN - 1.9, CROWN - 0.4, 0, carved ),
		{ ...half( s, 0.4, CROWN - 0.4, CROWN + 0.4, 0, trim ), top: box( - D - 1.1, 0, D + 1.1, s * ( W + 1.1 ) ) },
		half( s, 1.15, CROWN + 0.4, CROWN + 0.8, 0, trim ),
		half( s, - 0.35, CROWN + 0.8, 22.2, 0, stone ),
		...[ - 1, 1 ].map( f => ( { ring: box( f * ( D - 0.8 ), s * 1, f * ( D - 0.05 ), s * 7.6 ), y: [ CROWN + 1.5, 21.4 ], ...trim } ) ),
		half( s, 0.25, 22.2, 23, 0, trim ),
		half( s, - 0.4, 23, 23.5, 0, trim ),
	] ).map( outward ),
};
