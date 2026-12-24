import { Shape, between, both, mix, ring, ringNames } from './fleet-british.js';

// India's own two on the road, drawn here as London's are (fleet-british.js): the auto-rickshaw on its three wheels, under
// its yellow hood, and Bombay's old black taxi with its yellow roof. Below the hood each is the copy's own colour: green in
// Delhi, black in Mumbai.

// --- the auto-rickshaw -----------------------------------------------------------------------------
// A round nose with one lamp over one wheel, a raked windscreen, open at the sides, the hood down over its back.
function auto( fine ) {

	const s = new Shape(), bend = fine ? 4 : 2, stops = 4, names = both( ringNames( bend, Array( stops ).fill( 0 ) ) );
	// [ up, half its width, its front, its back, their corners ]
	const LEVELS = [
		[ 0.3, 0.42, 0.9, - 1.16, 0.34, 0.12 ], [ 0.4, 0.56, 1.04, - 1.24, 0.42, 0.14 ], [ 0.62, 0.64, 1.1, - 1.27, 0.46, 0.14 ], [ 0.98, 0.65, 0.98, - 1.29, 0.4, 0.14 ],
		[ 1.42, 0.61, 0.68, - 1.24, 0.24, 0.14 ], [ 1.55, 0.6, 0.62, - 1.18, 0.22, 0.16 ], [ 1.67, 0.5, 0.42, - 1.02, 0.2, 0.18 ], [ 1.72, 0.004, - 0.3, - 0.31, 0.001, 0.001 ],
	];
	const rings = LEVELS.map( ( [ y, w, f, b, rf, rb ] ) => { const from = f - rf, to = b + rb; return ring( y, w, f, b, rf, rb, bend, [ 0.12, 0.46, 0.5, 0.84 ].map( t => mix( from, to, t ) ) ); } );
	// (Which of a side's own squares: before the driver's opening, that, the post, the back seat's, behind it.)
	const at = j => { const half = names.length / 2, k = j < half ? j : names.length - 1 - j; return k - bend - 1; };
	s.grid( rings, ( i, j ) => {

		const on = names[ j ], front = on === 'front' || on === 'corner', side = on === 'side', gap = side && ( at( j ) === 1 || at( j ) === 3 );
		if ( i >= 4 ) return 'yellow';
		if ( i < 2 ) return 'paint';
		if ( gap ) return 'black';
		if ( i === 2 ) return side && at( j ) === 2 ? 'yellow' : 'paint';
		return front ? 'glass' : side && at( j ) === 0 ? 'black' : 'yellow';

	}, p => [ 0, 0.9, Math.max( - 0.8, Math.min( 0.6, p[ 2 ] ) ) ] );
	s.box( - 0.4, 0.4, 0.17, 0.34, - 1.1, 0.72, 'black' );

	// The mudguard over its front wheel, and the one lamp on its nose.
	const guard = [];
	for ( let i = 0; i <= ( fine ? 6 : 3 ); i ++ ) { const a = ( - 0.25 + i / ( fine ? 6 : 3 ) * 1.3 ) * Math.PI / 2 + 0.35; guard.push( [ [ - 0.11, 0.2 + Math.sin( a ) * 0.24, 0.9 + Math.cos( a ) * 0.26 ], [ - 0.06, 0.2 + Math.sin( a ) * 0.28, 0.9 + Math.cos( a ) * 0.3 ], [ 0.06, 0.2 + Math.sin( a ) * 0.28, 0.9 + Math.cos( a ) * 0.3 ], [ 0.11, 0.2 + Math.sin( a ) * 0.24, 0.9 + Math.cos( a ) * 0.26 ] ] ); }
	s.grid( guard, () => 'paint', () => [ 0, 0.2, 0.9 ] );
	s.disc( 0, 0.76, 1.085, 0.13, 'round', 1, fine ? 14 : 8 );
	s.ahead( 0, 0.55, 1.108, 0.36, 0.1, 'white' );
	s.ahead( 0, 0.55, 1.112, 0.28, 0.08, 'plate' );
	// The windscreen's frame, its bottom edge, and the band over it.
	s.box( - 0.5, 0.5, 0.95, 1.0, 0.86, 0.95, 'black' );
	for ( const side of [ 1, - 1 ] ) {

		s.ahead( side * 0.33, 0.8, 1.05, 0.1, 0.07, 'amber' );
		s.ahead( side * 0.5, 0.72, - 1.285, 0.1, 0.16, 'red', - 1 );
		s.ahead( side * 0.5, 0.58, - 1.28, 0.1, 0.08, 'amber', - 1 );
		s.box( Math.min( side * 0.64, side * 0.78 ), Math.max( side * 0.64, side * 0.78 ), 1.12, 1.26, 0.72, 0.76, 'black' );
		// (A step under its door, and a flap behind each wheel.)
		s.box( Math.min( side * 0.5, side * 0.67 ), Math.max( side * 0.5, side * 0.67 ), 0.3, 0.36, - 0.46, 0.4, 'black' );
		if ( fine ) {

			// The rail across the back seat's opening, and the seat behind it.
			s.box( Math.min( side * 0.645, side * 0.665 ), Math.max( side * 0.645, side * 0.665 ), 0.84, 0.87, - 0.78, - 0.2, 'silver' );
			s.beside( side * 0.652, 0.74, - 0.55, 0.4, 0.16, 'paint', side );

		}

	}

	s.ahead( 0, 1.2, - 1.27, 0.5, 0.2, 'glass', - 1 );
	s.ahead( 0, 0.62, - 1.29, 0.42, 0.11, 'orange', - 1 );
	s.ahead( 0, 0.62, - 1.294, 0.3, 0.09, 'plate', - 1 );
	s.box( - 0.56, 0.56, 0.3, 0.4, - 1.33, - 1.25, 'black' );
	s.pair( 'cab', 0.9, 0.2, 0.056, 0.11, true, fine ? 14 : 8 );
	s.pair( 'cab', - 0.86, 0.2, 0.63, 0.12, false, fine ? 14 : 8 );
	return s.geometry();

}

// --- the old black taxi ----------------------------------------------------------------------------
// A small square saloon: a flat bonnet and boot, a thin-posted glasshouse, two round lamps in a bright grille, a rack on its roof.
function kaaliPeeli( fine, roof = 'yellow' ) {

	const s = new Shape(), axles = [ 1.2, - 1.14 ], R = 0.29;
	// [ along, half its width, the sill, the waist, the bonnet's (or the boot's) ]
	const BODY = [
		[ 1.93, 0.62, 0.42, 0.72, 0.76 ], [ 1.9, 0.68, 0.32, 0.8, 0.85 ], [ 1.75, 0.705, 0.27, 0.83, 0.885 ], [ 0.8, 0.73, 0.25, 0.86, 0.925 ], [ - 1.0, 0.735, 0.25, 0.87, 0.93 ],
		[ - 1.75, 0.715, 0.28, 0.84, 0.89 ], [ - 1.93, 0.69, 0.33, 0.79, 0.84 ], [ - 1.97, 0.62, 0.42, 0.7, 0.74 ],
	];
	const along = BODY.map( row => row[ 0 ] );
	for ( const z of axles ) for ( let i = - 4; i <= 4; i ++ ) if ( fine || i % 2 === 0 ) along.push( z + Math.sin( i / 4 * Math.PI / 2 ) * 0.36 );
	along.sort( ( a, b ) => b - a );
	const arch = ( z, low ) => { for ( const a of axles ) { const d = Math.abs( z - a ); if ( d < 0.36 ) return Math.max( low, R + Math.sqrt( 0.36 ** 2 - d * d ) ); } return low; };
	const rows = along.map( z => {

		const [ , w, low, waist, top ] = between( BODY, z ), sill = arch( z, low ), up = t => mix( sill, waist, t );
		const half = [ [ w * 0.96, sill ], [ w, up( 0.35 ) ], [ w, up( 0.8 ) ], [ w * 0.97, waist ], [ w * 0.86, top - 0.01 ], [ w * 0.4, top ], [ 0, top + 0.01 ] ];
		return [ ...half, ...half.slice( 0, - 1 ).reverse().map( ( [ x, y ] ) => [ - x, y ] ) ].map( ( [ x, y ] ) => [ x, y, z ] );

	} );
	s.grid( [ rows[ 0 ].map( ( [ , , z ] ) => [ 0, 0.58, z + 0.01 ] ), ...rows, rows.at( - 1 ).map( ( [ , , z ] ) => [ 0, 0.58, z - 0.01 ] ) ], () => 'paint', p => [ 0, 0.55, Math.max( - 1.6, Math.min( 1.6, p[ 2 ] ) ) ] );
	s.box( - 0.55, 0.55, 0.18, 0.7, - 1.7, 1.65, 'black' );

	const bend = fine ? 3 : 1, names = both( ringNames( bend, [ 0 ] ) );
	const TOP = [ [ 0.86, 0.7, 0.92, - 1.2, 0.12, 0.14 ], [ 0.93, 0.68, 0.86, - 1.16, 0.12, 0.14 ], [ 1.33, 0.6, 0.36, - 0.88, 0.12, 0.14 ], [ 1.4, 0.55, 0.26, - 0.8, 0.14, 0.16 ], [ 1.44, 0.4, 0.08, - 0.62, 0.12, 0.14 ], [ 1.45, 0.004, - 0.25, - 0.26, 0.001, 0.001 ] ];
	s.grid( TOP.map( ( [ y, w, f, b, rf, rb ] ) => ring( y, w, f, b, rf, rb, bend, [ - 0.2 ] ) ), ( i, j ) => i === 0 ? 'paint' : i === 1 ? names[ j ] === 'corner' || names[ j ] === 'tail' ? 'paint' : 'glass' : roof, () => [ 0, 1.05, - 0.2 ] );
	for ( const side of [ 1, - 1 ] ) {

		const lean = 0.05;
		s.quad( [ side * 0.683, 0.93, - 0.17 ], [ side * 0.683, 0.93, - 0.25 ], [ side * 0.603, 1.33, - 0.2 - lean ], [ side * 0.603, 1.33, - 0.13 - lean ], [ side, 0.2, 0 ], 'paint' );
		s.disc( side * 0.5, 0.66, 1.945, 0.1, 'round', 1, fine ? 12 : 8 );
		s.ahead( side * 0.5, 0.49, 1.95, 0.13, 0.05, 'amber' );
		s.ahead( side * 0.54, 0.68, - 1.985, 0.1, 0.18, 'red', - 1 );
		s.ahead( side * 0.54, 0.53, - 1.985, 0.1, 0.07, 'amber', - 1 );
		s.box( Math.min( side * 0.7, side * 0.84 ), Math.max( side * 0.7, side * 0.84 ), 0.96, 1.07, 0.62, 0.68, 'black' );
		if ( fine ) {

			for ( const z of [ 0.62, - 0.2, - 0.92 ] ) s.beside( side * 0.741, 0.6, z, 0.012, 0.44, 'silver', side );
			for ( const z of [ - 0.06, - 0.8 ] ) s.beside( side * 0.742, 0.8, z, 0.13, 0.025, 'silver', side );
			s.beside( side * 0.742, 0.44, 0, 1.5, 0.025, 'silver', side );
			// The rack's rails.
			s.box( side * 0.44 - 0.012, side * 0.44 + 0.012, 1.52, 1.545, - 0.78, 0.16, 'silver' );
			for ( const z of [ - 0.7, 0.08 ] ) s.box( side * 0.44 - 0.01, side * 0.44 + 0.01, 1.4, 1.53, z - 0.01, z + 0.01, 'silver' );

		}

	}

	if ( fine ) for ( const z of [ - 0.76, - 0.46, - 0.16, 0.14 ] ) s.box( - 0.44, 0.44, 1.52, 1.54, z - 0.012, z + 0.012, 'silver' );
	s.ahead( 0, 0.66, 1.945, 0.74, 0.2, 'silver' );
	s.ahead( 0, 0.66, 1.95, 0.68, 0.15, 'black' );
	if ( fine ) for ( const y of [ 0.62, 0.66, 0.7 ] ) s.ahead( 0, y, 1.954, 0.68, 0.012, 'silver' );
	for ( const way of [ 1, - 1 ] ) {

		const z = way > 0 ? 1.92 : - 1.95;
		s.box( - 0.72, 0.72, 0.36, 0.44, Math.min( z, z + way * 0.08 ), Math.max( z, z + way * 0.08 ), 'silver' );
		s.ahead( 0, way > 0 ? 0.4 : 0.6, way > 0 ? 2.004 : - 1.985, 0.44, 0.1, way > 0 ? 'white' : 'orange', way );
		s.ahead( 0, way > 0 ? 0.4 : 0.6, way > 0 ? 2.008 : - 1.989, 0.3, 0.09, 'plate', way );

	}

	for ( const [ i, z ] of axles.entries() ) s.pair( 'cab', z, R, 0.725, 0.16, i === 0, fine ? 16 : 10 );
	return s.geometry();

}

const shapes = { auto: null, taxi: null, old: null };
/** { auto, kaalipeeli }: each as fleet.js's own kinds are. @param region 'delhi': green ones, 'mumbai' and the rest: black */
export function indianKinds( region ) {

	const a = shapes.auto ??= { geometry: auto( false ), close: auto( true ), width: 1.33, height: 1.72, length: 2.6, radius: 0.2, painted: true };
	const t = shapes.taxi ??= { geometry: kaaliPeeli( false ), close: kaaliPeeli( true ), width: 1.5, height: 1.5, length: 4.05, radius: 0.29, painted: true };
	const made = { auto: { ...a, hex: region === 'mumbai' ? 0x101114 : 0x157a3e }, kaalipeeli: { ...t, hex: 0x101114 } };
	// (Cairo's old taxis are the same small saloon with a white roof: fleet-east.js.)
	if ( region === 'cairo' ) made.oldtaxi = { ...( shapes.old ??= { ...t, geometry: kaaliPeeli( false, 'white' ), close: kaaliPeeli( true, 'white' ) } ) };
	return made;

}
