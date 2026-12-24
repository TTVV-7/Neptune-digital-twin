import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What's at the foot of a New York street tree (new-york-plan.js says at which), made here in code and painted with
// new-york-paint.js's one material, as the rest of the street's things are: an oblong of earth cut out of the sidewalk and
// edged with granite blocks, bare or weedy, or planted by the house behind it with cabbages, cyclamen or ivy, and round some
// of them a low iron fence. Each stands on y = 0, its middle over the origin (where the trunk comes up), +z to the road.

/** How long (along the kerb) and how wide one is (m). */
export const BED = { long: 2.6, wide: 1.3 };
const L = BED.long / 2, D = BED.wide / 2;
const EARTH = [ 0x4b3a2b, 0x57442f, 0x42342a, 0x5c4a37, 0x4e3d30 ], STONE = [ 0x8d8a84, 0x9a968e, 0x807d78, 0xa19c92 ], IRON = 0x1b1d1e;
const LEAF = [ 0x4f7a3a, 0x3e6a34, 0x628a43 ];
const dice = seed => () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
const made = fn => { const m = new Making(); fn( m ); return m; };

// The earth, in uneven tones, a little higher round the trunk; stones along its edges (`edged`), or a thin steel one.
function ground( m, roll, edged ) {

	const X = 6, Z = 3, high = ( i, j ) => 0.035 + 0.05 * Math.sin( Math.PI * i / X ) * Math.sin( Math.PI * j / Z ), at = ( i, j ) => [ ( i / X * 2 - 1 ) * L, high( i, j ), ( j / Z * 2 - 1 ) * D ];
	for ( let i = 0; i < X; i ++ ) for ( let j = 0; j < Z; j ++ ) m.quad( at( i, j + 1 ), at( i + 1, j + 1 ), at( i + 1, j ), at( i, j ), EARTH[ Math.floor( roll() * EARTH.length ) ] );
	if ( ! edged ) return m.box( 0, 0.0, D, L * 2, 0.1, 0.02, 0x55524c, 'zZY' ).box( 0, 0.0, - D, L * 2, 0.1, 0.02, 0x55524c, 'zZY' ).box( L, 0, 0, 0.02, 0.1, D * 2, 0x55524c, 'xXY' ).box( - L, 0, 0, 0.02, 0.1, D * 2, 0x55524c, 'xXY' );
	const stone = ( x, z, w, d ) => m.box( x, 0.01, z, w, 0.12 + roll() * 0.03, d, STONE[ Math.floor( roll() * STONE.length ) ], 'xXzZY' );
	for ( const s of [ - 1, 1 ] ) { for ( let i = 0; i < 9; i ++ ) stone( ( ( i + 0.5 ) / 9 * 2 - 1 ) * L, s * D, L * 2 / 9 - 0.025, 0.13 ); for ( let i = 0; i < 4; i ++ ) stone( s * L, ( ( i + 0.5 ) / 4 * 2 - 1 ) * ( D - 0.07 ), 0.13, ( D * 2 - 0.14 ) / 4 - 0.025 ); }
	return m;

}

const far = hex => made( m => m.quad( [ - L, 0.05, D ], [ L, 0.05, D ], [ L, 0.05, - D ], [ - L, 0.05, - D ], hex ) );
// Spots over the bed, none where the trunk is.
const spots = ( roll, count, edge = 0.14 ) => { const out = []; for ( let i = 0; out.length < count && i < count * 6; i ++ ) { const x = ( roll() * 2 - 1 ) * ( L - edge ), z = ( roll() * 2 - 1 ) * ( D - edge ); if ( Math.hypot( x, z ) > 0.32 && out.every( p => Math.hypot( p[ 0 ] - x, p[ 1 ] - z ) > 0.17 ) ) out.push( [ x, z ] ); } return out; };
const tuft = ( m, roll, x, z, high, hex ) => { for ( let i = 0; i < 3; i ++ ) { const k = roll() * 6.28, dx = Math.cos( k ) * 0.09, dz = Math.sin( k ) * 0.09, a = [ x - dx, 0.04, z - dz ], b = [ x + dx, 0.04, z + dz ], t = [ x + ( roll() - 0.5 ) * 0.12, 0.04 + high, z + ( roll() - 0.5 ) * 0.12 ]; m.quad( a, b, t, t, hex ); m.quad( b, a, t, t, hex ); } };
// An ornamental cabbage: a ruff of leaves, and its paler heart.
const cabbage = ( m, x, z, r, ruff, heart ) => { m.lump( [ x, 0.06 + r * 0.35, z ], [ r, r * 0.55, r ], ruff, { sides: 6, rows: 3, rough: 0.5, seed: Math.round( x * 90 + z * 37 ) + 200 } ); m.lump( [ x, 0.08 + r * 0.8, z ], [ r * 0.6, r * 0.34, r * 0.6 ], heart, { sides: 5, rows: 3, rough: 0.4, seed: Math.round( x * 70 + z * 31 ) + 300 } ); };

const PLANTED = [
	// (White-green cabbages with red cyclamen between; purple ones; ivy all over.)
	( m, roll ) => spots( roll, 15 ).forEach( ( [ x, z ], i ) => ( i % 5 < 3 ? cabbage( m, x, z, 0.14 + roll() * 0.05, 0x5f8f52, 0xe6efc4 ) : m.lump( [ x, 0.12, z ], [ 0.08, 0.1, 0.08 ], i % 2 ? 0xc3252f : 0xf0e8ea, { sides: 5, rows: 3, rough: 0.6, seed: i + 1 } ) ) ),
	( m, roll ) => spots( roll, 15 ).forEach( ( [ x, z ], i ) => ( i % 5 < 3 ? cabbage( m, x, z, 0.14 + roll() * 0.05, i % 2 ? 0x4c6f57 : 0x5a4a66, 0xb04f97 ) : m.lump( [ x, 0.13, z ], [ 0.09, 0.11, 0.09 ], i % 2 ? 0xe58fb4 : 0x7c9a5e, { sides: 5, rows: 3, rough: 0.6, seed: i + 3 } ) ) ),
	( m, roll ) => spots( roll, 22, 0.1 ).forEach( ( [ x, z ], i ) => m.lump( [ x, 0.07, z ], [ 0.2, 0.1 + roll() * 0.05, 0.17 ], LEAF[ i % 3 ], { sides: 6, rows: 3, rough: 0.55, seed: i + 5 } ) ),
];

KIT.treebed = () => made( m => { const roll = dice( 411 ); ground( m, roll, false ); for ( const [ x, z ] of spots( roll, 4 ) ) tuft( m, roll, x, z, 0.14, LEAF[ 0 ] ); } );
KIT[ 'treebed-far' ] = () => far( 0x4e3e30 );
KIT.treeblocks = () => made( m => { const roll = dice( 977 ); ground( m, roll, true ); for ( const [ x, z ] of spots( roll, 11 ) ) tuft( m, roll, x, z, 0.12 + roll() * 0.14, LEAF[ Math.floor( roll() * 3 ) ] ); } );
KIT[ 'treeblocks-far' ] = () => far( 0x56482f );
PLANTED.forEach( ( plant, i ) => {

	KIT[ `treebloom${ i }` ] = () => made( m => { const roll = dice( 613 + i * 97 ); ground( m, roll, i !== 1 ); plant( m, roll ); } );
	KIT[ `treebloom${ i }-far` ] = () => far( [ 0x86985f, 0x75587a, 0x47703a ][ i ] );

} );

// The fences, 45 cm high, on the bed's two ends and its side to the houses, or all round: crossed bars, upright ones, or hoops.
const HIGH = 0.46, bar = ( m, a, b, r = 0.012 ) => m.pipe( a, b, r, IRON, 3 );
const sides = all => [ [ [ - L, - D ], [ L, - D ] ], [ [ - L, D ], [ - L, - D ] ], [ [ L, - D ], [ L, D ] ], ...all ? [ [ [ L, D ], [ - L, D ] ] ] : [] ];
const along = ( [ a, b ], t, y ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, y, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ];
const corners = m => { for ( const x of [ - L, L ] ) for ( const z of [ - D, D ] ) m.box( x, HIGH / 2 + 0.02, z, 0.04, HIGH + 0.04, 0.04, IRON, 'xXzZY' ); };
KIT.treefence0 = () => made( m => {

	corners( m );
	for ( const side of sides( true ) ) {

		const long = Math.hypot( side[ 1 ][ 0 ] - side[ 0 ][ 0 ], side[ 1 ][ 1 ] - side[ 0 ][ 1 ] ), bays = Math.round( long / 0.65 );
		for ( const y of [ 0.1, HIGH - 0.09, HIGH ] ) bar( m, along( side, 0, y ), along( side, 1, y ) );
		for ( let i = 0; i < bays; i ++ ) { bar( m, along( side, i / bays, 0.1 ), along( side, ( i + 1 ) / bays, HIGH - 0.09 ), 0.009 ); bar( m, along( side, ( i + 1 ) / bays, 0.1 ), along( side, i / bays, HIGH - 0.09 ), 0.009 ); if ( i ) bar( m, along( side, i / bays, 0 ), along( side, i / bays, HIGH ) ); }

	}

} );
KIT.treefence1 = () => made( m => {

	corners( m );
	for ( const side of sides( false ) ) {

		const long = Math.hypot( side[ 1 ][ 0 ] - side[ 0 ][ 0 ], side[ 1 ][ 1 ] - side[ 0 ][ 1 ] ), bars = Math.round( long / 0.14 );
		for ( const y of [ 0.07, HIGH ] ) bar( m, along( side, 0, y ), along( side, 1, y ), 0.014 );
		for ( let i = 1; i < bars; i ++ ) bar( m, along( side, i / bars, 0.07 ), along( side, i / bars, HIGH ), 0.008 );

	}

} );
KIT.treefence2 = () => made( m => {

	for ( const side of sides( false ) ) {

		const long = Math.hypot( side[ 1 ][ 0 ] - side[ 0 ][ 0 ], side[ 1 ][ 1 ] - side[ 0 ][ 1 ] ), hoops = Math.round( long / 0.32 );
		for ( let i = 0; i < hoops; i ++ ) { const at = ( k, y ) => along( side, ( i + 0.5 + k * 0.62 ) / hoops, y ), arc = [ at( - 1, 0 ), at( - 1, 0.24 ), at( - 0.7, 0.37 ), at( 0, 0.42 ), at( 0.7, 0.37 ), at( 1, 0.24 ), at( 1, 0 ) ]; for ( let k = 0; k < 6; k ++ ) bar( m, arc[ k ], arc[ k + 1 ], 0.009 ); }

	}

} );
for ( const i of [ 0, 1, 2 ] ) KIT[ `treefence${ i }-far` ] = () => made( m => { for ( const side of sides( ! i ) ) for ( const y of [ 0.08, HIGH - 0.04 ] ) bar( m, along( side, 0, y ), along( side, 1, y ), 0.016 ); } );
