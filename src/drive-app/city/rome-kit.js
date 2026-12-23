import { Making } from './new-york-paint.js';
import { KIT, WORDED } from './new-york-kit.js';
import { presse } from './paris-kit.js';

// What stands on the sidewalks of Rome, made here in code and painted with new-york-paint.js's one material, as Paris's
// things are (paris-kit.js): the cast-iron drinking fountains that never stop running, the rows of parked scooters, the
// green newspaper kiosks, and the streets' names cut in slabs of travertine on the walls.
// Each stands on y = 0, its middle over the origin, its front to +z. Names no brand.

const IRON = 0x39433f, DARK = 0x17181a, RUBBER = 0x1b1c1d, STEEL = 0x8d9294, SEAT = 0x232021, TRAVERTINE = 0xe9e0cc;

const made = fn => { const m = new Making(); fn( m ); return m; };

// The drinking fountain: a stout iron drum with a domed lid, a bent spout like a nose, the water falling to a grating at its foot.
const nasone = ( far = false ) => made( m => {

	m.turned( 0, 0, far ? [ [ 0, 0.25 ], [ 0.12, 0.19 ], [ 0.98, 0.18 ], [ 1.2, 0.05 ] ]
		: [ [ 0, 0.27 ], [ 0.07, 0.27 ], [ 0.12, 0.205 ], [ 0.17, 0.19 ], [ 0.86, 0.18 ], [ 0.9, 0.205 ], [ 0.95, 0.205 ], [ 0.98, 0.18 ], [ 1.08, 0.15 ], [ 1.15, 0.09 ], [ 1.18, 0.035 ], [ 1.24, 0.045 ], [ 1.27, 0.01 ] ], IRON, far ? 6 : 12 );
	m.box( 0, 0.03, 0.36, 0.42, 0.06, 0.42, 0x8f8c84, 'xXYZ' );
	m.box( 0, 0.064, 0.36, 0.26, 0.012, 0.26, DARK, 'Y' );
	const nose = [ [ 0, 0.74, 0.16 ], [ 0, 0.76, 0.27 ], [ 0, 0.72, 0.34 ], [ 0, 0.64, 0.36 ] ];
	for ( let i = 0; i < 3; i ++ ) if ( ! far || i < 2 ) m.pipe( nose[ i ], nose[ i + 1 ], 0.024, 0x5c625c, far ? 3 : 6 );
	m.pipe( [ 0, 0.64, 0.36 ], [ 0, 0.07, 0.37 ], 0.012, 0xdcecf2, 4, 0.02 );
	if ( ! far ) m.box( 0, 0.5, 0.183, 0.15, 0.11, 0.02, 0x4c5752, 'xXyYZ' );

} );

// A parked scooter, its front to +z: small wheels, a step, a shield before the knees, a long seat; some with a box or a tall screen.
function scooter( hex, { box = false, screen = false, far = false } = {} ) {

	return made( m => {

		const P = ( x, y, z ) => [ x, y, z ];
		if ( far ) {

			m.box( 0, 0.56, - 0.48, 0.3, 0.44, 0.78, hex, 'xXzZ' ); m.box( 0, 0.82, - 0.38, 0.28, 0.1, 0.8, SEAT, 'xXYzZ' );
			m.quad( P( - 0.2, 0.3, 0.4 ), P( 0.2, 0.3, 0.4 ), P( 0.17, 0.98, 0.46 ), P( - 0.17, 0.98, 0.46 ), hex ); m.quad( P( 0.2, 0.3, 0.38 ), P( - 0.2, 0.3, 0.38 ), P( - 0.17, 0.98, 0.44 ), P( 0.17, 0.98, 0.44 ), SEAT );
			for ( const z of [ - 0.62, 0.64 ] ) m.pipe( P( - 0.05, 0.23, z ), P( 0.05, 0.23, z ), 0.23, RUBBER, 6 );
			m.pipe( P( - 0.3, 1.04, 0.42 ), P( 0.3, 1.04, 0.42 ), 0.03, DARK, 3 );
			return;

		}

		for ( const z of [ - 0.62, 0.66 ] ) {

			m.pipe( P( - 0.055, 0.23, z ), P( 0.055, 0.23, z ), 0.23, RUBBER, 10 );
			// (The tyre's side, and the hub on it.)
			for ( const s of [ - 1, 1 ] ) for ( const [ off, r, n, dye ] of [ [ 0.055, 0.228, 10, RUBBER ], [ 0.062, 0.125, 6, STEEL ] ] ) { const at = i => P( s * off, 0.23 + Math.cos( i / n * 6.2832 ) * r, z + Math.sin( i / n * 6.2832 ) * r * s ); for ( let i = 0; i < n / 2 - 1; i ++ ) m.quad( at( n - i ), at( n - i - 1 ), at( i + 1 ), at( i ), dye ); }

		}

		// The body over the back wheel, the seat along it, the lamp behind.
		m.lump( P( 0, 0.58, - 0.5 ), [ 0.19, 0.24, 0.5 ], hex, { sides: 8, rows: 5 } );
		m.lump( P( 0, 0.84, - 0.34 ), [ 0.155, 0.075, 0.5 ], SEAT, { sides: 7, rows: 3 } );
		m.box( 0, 0.66, - 0.985, 0.18, 0.09, 0.03, 0xa81c1c, 'xXyYz' );
		m.box( 0, 0.44, - 1.0, 0.17, 0.12, 0.012, 0xe8e6de, 'z' );
		m.pipe( P( 0.17, 0.3, - 0.75 ), P( 0.17, 0.34, - 0.3 ), 0.05, 0x4a4c4e, 6 );
		// The step, the shield bent round before the knees, the mudguard.
		m.box( 0, 0.3, 0.12, 0.34, 0.07, 0.62, hex, 'xXyYzZ' ); m.box( 0, 0.338, 0.12, 0.28, 0.01, 0.54, 0x3a3b3c, 'Y' );
		const shield = [ [ 0.27, 0.36, 0.22, 0.4 ], [ 0.7, 0.45, 0.21, 0.47 ], [ 0.98, 0.42, 0.13, 0.5 ] ];
		for ( let i = 0; i < 2; i ++ ) for ( const s of [ - 1, 1 ] ) {

			const [ y0, z0, w0, n0 ] = shield[ i ], [ y1, z1, w1, n1 ] = shield[ i + 1 ], a = P( 0, y0, n0 + 0.05 ), b = P( s * w0, y0, z0 ), c = P( s * w1, y1, z1 ), d = P( 0, y1, n1 + 0.05 );
			if ( s > 0 ) m.quad( a, b, c, d, hex ), m.quad( P( w0, y0, z0 - 0.02 ), P( 0, y0, n0 - 0.02 ), P( 0, y1, n1 - 0.02 ), P( w1, y1, z1 - 0.02 ), 0x2d2e30 );
			else m.quad( b, a, d, c, hex ), m.quad( P( 0, y0, n0 - 0.02 ), P( - w0, y0, z0 - 0.02 ), P( - w1, y1, z1 - 0.02 ), P( 0, y1, n1 - 0.02 ), 0x2d2e30 );

		}

		m.lump( P( 0, 0.43, 0.66 ), [ 0.085, 0.1, 0.24 ], hex, { sides: 6, rows: 3 } );
		m.pipe( P( 0, 0.25, 0.64 ), P( 0, 0.98, 0.44 ), 0.03, STEEL, 4 );
		// The bars, the lamp between them, the two mirrors.
		m.lump( P( 0, 1.03, 0.44 ), [ 0.13, 0.085, 0.11 ], hex, { sides: 7, rows: 4 } );
		m.lump( P( 0, 1.03, 0.52 ), [ 0.065, 0.055, 0.045 ], 0xeef0ea, { sides: 7, rows: 3 } );
		m.pipe( P( - 0.33, 1.05, 0.34 ), P( 0.33, 1.05, 0.34 ), 0.02, DARK, 4 );
		for ( const s of [ - 1, 1 ] ) { m.pipe( P( s * 0.2, 1.05, 0.36 ), P( s * 0.3, 1.24, 0.34 ), 0.009, DARK, 3 ); m.lump( P( s * 0.32, 1.28, 0.335 ), [ 0.055, 0.045, 0.014 ], DARK, { sides: 5, rows: 3 } ); m.pipe( P( s * 0.12, 0.28, - 0.02 ), P( s * 0.2, 0.02, - 0.06 ), 0.014, STEEL, 3 ); }
		if ( screen ) for ( const s of [ 0, 1 ] ) { const z = 0.53 + s * 0.004, q = [ P( - 0.2, 1.06, z ), P( 0.2, 1.06, z ), P( 0.17, 1.5, z - 0.12 ), P( - 0.17, 1.5, z - 0.12 ) ]; if ( s ) m.quad( ...q, 0xb9c8cc ); else m.quad( q[ 1 ], q[ 0 ], q[ 3 ], q[ 2 ], 0xaebcc0 ); }
		if ( box ) m.box( 0, 1.0, - 0.92, 0.4, 0.3, 0.38, 0x202224, 'xXyYzZ' );

	} );

}

// Three of them side by side, no two quite straight.
const COATS = [ 0xb3bfc4, 0x24272b, 0xa8221f, 0xe9e6dc, 0x2f4f6b, 0x8fb0a2, 0xd9b36a, 0x5a5f63, 0x7a1f28 ];
const motorini = ( first, far = false ) => made( m => { for ( let i = 0; i < 3; i ++ ) { const k = first * 3 + i; m.place( scooter( COATS[ k * 4 % 9 ], { box: k % 3 === 1, screen: k % 4 === 2, far } ), ( i - 1 ) * 0.86, 0, ( k * 7 % 5 - 2 ) * 0.05, ( k * 5 % 7 - 3 ) * 0.045 ); } } );

/** A street's name on the wall at its corner: black letters cut in a slab of travertine, the quarter's number over them. (Its back at z = 0.) */
export function targa( name, part = '' ) {

	return made( m => {

		const words = name.normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).replace( /’/g, '\'' ).toUpperCase().slice( 0, 34 ), tall = 0.24, squeeze = Math.min( 0.9, 2 / ( words.length * tall * 0.52 ) );
		const across = m.words( words, [ 0, - 0.045, 0.045 ], [ 1, 0, 0 ], tall, TRAVERTINE, { wide: 1.15, ink: 0.6, squeeze: Math.max( 0.46, squeeze ) } );
		m.words( part || ' ', [ 0, 0.13, 0.045 ], [ 1, 0, 0 ], 0.11, TRAVERTINE, { wide: across, ink: 0.6 } );
		m.box( 0, 0.01, 0.02, across + 0.04, 0.4, 0.045, 0xcbbfa6, 'xXyYZ' );

	} );

}

const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
both( 'nasone', nasone );
both( 'edicola', far => presse( far, 'GIORNALI', 1.4 ) );
for ( const k of [ 0, 1, 2 ] ) both( `motorini${ k }`, far => motorini( k, far ) );
WORDED.targa = targa;
