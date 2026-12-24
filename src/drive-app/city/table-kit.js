import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';
import { umbrella } from './miami-kit.js';

// The long tables of Stone Street (season-plan.js's TERRACES says where), the oldest paved street in New York, which are out for the
// taverns there all year round: orange boards on folding legs with a bench along each side, and an umbrella up over some. Painted with
// new-york-paint.js's one material, in the same draw as the rest of the street's things. Each stands on y = 0, long along x.

const TAU = Math.PI * 2, BOARD = 0xc07a34, EDGE = 0x8d5423, STEEL = 0x3c4a3f, PLATE = 0xf0eee6;
export const CLOTHS = [ 0x1f6f6a, 0xd2562c, 0x24457a ];

const table = ( cloth, far ) => {

	const m = new Making();
	for ( const [ z, y, wide ] of [ [ 0, 0.76, 0.66 ], [ - 0.62, 0.46, 0.27 ], [ 0.62, 0.46, 0.27 ] ] ) {

		m.box( 0, y, z, 2.2, 0.04, wide, BOARD, far ? 'Y' : 'Y', {} );
		m.box( 0, y, z, 2.2, 0.04, wide, EDGE, far ? 'zZ' : 'xXyzZ' );
		if ( far ) continue;
		// (Its legs: a bent steel tube at each end.)
		for ( const x of [ - 0.82, 0.82 ] ) {

			for ( const s of [ - 1, 1 ] ) m.pipe( [ x, 0, z + s * wide * 0.4 ], [ x, y - 0.02, z + s * wide * 0.4 ], 0.018, STEEL, 3 );
			m.pipe( [ x, y * 0.3, z - wide * 0.4 ], [ x, y * 0.3, z + wide * 0.4 ], 0.014, STEEL, 3 );

		}

	}

	if ( ! far ) for ( const [ x, z ] of [ [ - 0.7, 0.16 ], [ 0.1, - 0.17 ], [ 0.72, 0.12 ] ] ) {

		// (Somebody's plate, and a glass.)
		m.turned( x, z, [ [ 0.782, 0.12 ], [ 0.8, 0.13 ] ], PLATE, 7 );
		m.turned( x + 0.24, z + 0.04, [ [ 0.78, 0.035 ], [ 0.92, 0.042 ] ], 0xd9a23c, 5 );

	}

	if ( cloth ) {

		umbrella( m, 0, 0, 1.42, 2.3, cloth, cloth, far );
		if ( ! far ) for ( let i = 0; i < 6; i ++ ) m.lit( 1, () => m.box( Math.sin( i / 6 * TAU ) * 0.8, 2.5, Math.cos( i / 6 * TAU ) * 0.8, 0.05, 0.06, 0.05, 0xffe0a0, 'xXyzZ' ) );

	}

	return m;

};

KIT.taverntable = () => table( null, false );
KIT[ 'taverntable-far' ] = () => table( null, true );
for ( const [ i, cloth ] of CLOTHS.entries() ) {

	KIT[ `tavernbrolly${ i }` ] = () => table( cloth, false );
	KIT[ `tavernbrolly${ i }-far` ] = () => table( cloth, true );

}
