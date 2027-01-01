import { Making } from './new-york-paint.js';
import { KIT } from './new-york-kit.js';

// What stands on Chicago's, Los Angeles's and Las Vegas's sidewalks, made here in code and painted with new-york-paint.js's one
// material (new-york-kerb.js stands them there; usa-plan.js says where): Michigan Avenue's fenced beds of flowers, rows of bikes for hire,
// solar litter bins; benches at the bus stops, fruit carts under rainbow umbrellas, poles of parking signs, rented scooters; the Strip's
// steel bollards, its cactus beds and palms in pots. Each stands on y = 0, its middle over the origin, its front to +z. Names no brand.

const WHITE = 0xf4f3ee, STEEL = 0x9aa0a3, DARK = 0x24282b, IRON = 0x1d2421, TAU = Math.PI * 2;
const made = fn => { const m = new Making(); fn( m ); return m; };
const both = ( name, make ) => { KIT[ name ] = () => make( false ); KIT[ `${ name }-far` ] = () => make( true ); };
// A run of made-up numbers, the same each time.
const dice = seed => () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;

// A bed of flowers behind a low iron fence, a small tree's worth of green in its middle.
const flowerbed = ( [ one, two, leaf ], far ) => made( m => {

	const roll = dice( one % 9973 + 7 ), L = 3.4, W = 1.15;
	m.box( 0, 0.14, 0, L, 0.28, W, 0xb9b4a8, 'xXzZ' );
	m.box( 0, 0.27, 0, L - 0.16, 0.02, W - 0.16, 0x3a2f26, 'Y' );
	// Low mounds of leaves, and the flowers standing over them, each its own way up.
	const rows = far ? 5 : 9, height = ( x, z ) => 0.5 + 0.1 * Math.sin( x * 4.1 + one % 7 ) + 0.05 * Math.cos( x * 9.3 + z * 7 ) - 0.15 * ( z / ( W / 2 ) ) ** 2;
	for ( let i = 0; i < rows; i ++ ) m.lump( [ ( i / ( rows - 1 ) - 0.5 ) * ( L - 0.6 ), 0.36, 0 ], [ far ? 0.46 : 0.3, height( ( i / ( rows - 1 ) - 0.5 ) * ( L - 0.6 ), 0 ) - 0.4, W / 2 - 0.12 ], leaf, { sides: far ? 5 : 8, rows: far ? 3 : 4, rough: 0.08, seed: i + 3 } );
	const dim = ( hex, k ) => [ 16, 8, 0 ].reduce( ( all, at ) => all | Math.min( 255, Math.round( ( hex >> at & 255 ) * k ) ) << at, 0 );
	for ( let i = 0; i < ( far ? 30 : 170 ); i ++ ) {

		const x = ( roll() - 0.5 ) * ( L - 0.3 ), z = ( roll() - 0.5 ) * ( W - 0.26 ), y = height( x, z ), a = roll() * TAU, r = ( far ? 0.11 : 0.055 ) * ( 0.8 + roll() * 0.6 );
		const tip = [ ( roll() - 0.5 ) * 0.7, ( roll() - 0.5 ) * 0.5 + z * 0.7 ], spot = ( k, far_ ) => { const u = Math.cos( a - k * TAU ) * r * far_, v = Math.sin( a - k * TAU ) * r * far_; return [ x + u, y + 0.07 - u * tip[ 0 ] - v * tip[ 1 ], z + v ]; };
		// (Drifts of one colour and then the other, not a pepper of both.)
		const hex = dim( Math.sin( x * 2.3 + z * 1.4 ) + roll() * 0.8 > 0.4 ? one : two, 0.78 + roll() * 0.3 ), up = [ tip[ 0 ] * 0.5, 0.9, tip[ 1 ] * 0.5 ], ups = [ up, up, up, up ];
		if ( far ) { m.quad( spot( 0, 1 ), spot( 0.25, 1 ), spot( 0.5, 1 ), spot( 0.75, 1 ), hex, null, ups ); continue; }
		m.quad( spot( 0, 1 ), spot( 1 / 6, 0.8 ), spot( 2 / 6, 1 ), spot( 3 / 6, 0.8 ), hex, null, ups );
		m.quad( spot( 3 / 6, 0.8 ), spot( 4 / 6, 1 ), spot( 5 / 6, 0.8 ), spot( 0, 1 ), hex, null, ups );
		if ( i % 2 ) continue;
		// A leaf standing up beside it, darker at its foot than the flowers.
		const k = roll() * TAU, lx = Math.cos( k ) * 0.03, lz = Math.sin( k ) * 0.03, top = [ x + lz * 2, y + 0.05, z - lx * 2 ], green = dim( leaf, 0.8 + roll() * 0.5 );
		m.quad( [ x - lx, y - 0.12, z - lz ], [ x + lx, y - 0.12, z + lz ], top, top, green, null, ups );

	}
	if ( ! far ) for ( const z of [ - W / 2 + 0.04, W / 2 - 0.04 ] ) { m.pipe( [ - L / 2, 0.62, z ], [ L / 2, 0.62, z ], 0.014, IRON, 3 ); for ( let i = 0; i <= 11; i ++ ) m.pipe( [ ( i / 11 - 0.5 ) * L, 0.27, z ], [ ( i / 11 - 0.5 ) * L, 0.68, z ], 0.01, IRON, 3 ); }

} );
[ [ 0xe03a4a, 0xf6c83a, 0x3f7a3a ], [ 0x8a4fb0, 0xf0a6c8, 0x4a8a44 ], [ 0xf08a2c, 0xf4efe0, 0x3f7a3a ] ].forEach( ( set, k ) => both( `flowerbed${ k }`, far => flowerbed( set, far ) ) );

// Bikes for hire, side on in a row, each nosed into its dock; a post with a panel at one end.
const dockbikes = ( hex, far ) => made( m => {

	const bike = x => {

		const wheel = z => far ? m.pipe( [ x - 0.02, 0.33, z ], [ x + 0.02, 0.33, z ], 0.33, 0x2b2d2f, 6 ) : Array.from( { length: 10 }, ( _, i ) => { const a = i / 10 * TAU, b = ( i + 1 ) / 10 * TAU; m.pipe( [ x, 0.33 + Math.cos( a ) * 0.31, z + Math.sin( a ) * 0.31 ], [ x, 0.33 + Math.cos( b ) * 0.31, z + Math.sin( b ) * 0.31 ], 0.02, 0x1c1d1f, 3 ); } );
		wheel( 0.5 ); wheel( - 0.52 );
		m.pipe( [ x, 0.42, 0.02 ], [ x, 0.9, 0.36 ], 0.045, hex, far ? 3 : 5 ); m.pipe( [ x, 0.33, - 0.5 ], [ x, 0.42, 0.02 ], 0.035, hex, far ? 3 : 5 );
		m.pipe( [ x, 0.36, 0 ], [ x, 0.96, - 0.2 ], 0.025, hex, 3 ); m.box( x, 0.98, - 0.22, 0.14, 0.06, 0.26, DARK, 'xXYzZ' );
		m.box( x, 0.69, - 0.55, 0.1, 0.03, 0.5, hex, 'xXYz' ); m.pipe( [ x, 0.33, 0.5 ], [ x, 1.05, 0.34 ], 0.024, STEEL, 3 );
		if ( far ) return;
		m.pipe( [ x - 0.27, 1.06, 0.28 ], [ x + 0.27, 1.06, 0.28 ], 0.016, DARK, 4 ); m.box( x, 0.93, 0.5, 0.3, 0.2, 0.24, DARK, 'xXyzZ' );

	};

	for ( let i = 0; i < 4; i ++ ) { const x = ( i - 1.5 ) * 0.72; bike( x ); m.box( x, 0.36, 0.86, 0.13, 0.72, 0.16, 0x6b7175, 'xXYzZ' ); }
	m.box( 0, 0.02, 0.86, 3.1, 0.04, 0.5, 0x55595c, 'xXYzZ' );
	m.box( 1.72, 0.95, 0.8, 0.42, 1.9, 0.14, 0x3b4246, 'xXYzZ' );
	m.box( 1.72, 1.35, 0.724, 0.34, 0.8, 0.01, hex, 'z' );

} );
both( 'dockbikes0', far => dockbikes( 0x79b7dc, far ) );
both( 'dockbikes1', far => dockbikes( 0x2f3a86, far ) );

// A pair of litter bins with a sun panel on top.
const sunbins = far => made( m => {

	for ( const [ x, hex ] of [ [ - 0.36, 0x33413a ], [ 0.36, 0x2f5f8a ] ] ) {

		m.box( x, 0.62, 0, 0.66, 1.24, 0.66, hex, 'xXzZ' );
		m.quad( [ x - 0.33, 1.24, 0.33 ], [ x + 0.33, 1.24, 0.33 ], [ x + 0.33, 1.4, - 0.33 ], [ x - 0.33, 1.4, - 0.33 ], 0x18222e );
		m.quad( [ x + 0.33, 1.24, - 0.33 ], [ x - 0.33, 1.24, - 0.33 ], [ x - 0.33, 1.4, - 0.33 ], [ x + 0.33, 1.4, - 0.33 ], hex );
		if ( far ) continue;
		m.box( x, 1.06, 0.336, 0.5, 0.2, 0.012, 0x15181a, 'Z' ); m.box( x, 0.52, 0.336, 0.52, 0.66, 0.012, 0xdfe3dc, 'Z' ); m.box( x, 0.6, 0.344, 0.3, 0.3, 0.01, hex, 'Z' );

	}

} );
both( 'sunbins', sunbins );

// A bench at a bus stop, its back a board with a picture on it, toward the street.
const adbench = ( picture, far ) => made( m => {

	for ( const s of [ - 1, 1 ] ) m.box( s * 0.92, 0.23, 0, 0.12, 0.46, 0.5, 0xb9b5ab, 'xXYzZ' );
	m.box( 0, 0.46, 0.06, 2.2, 0.06, 0.5, 0x8a6a4a, 'xXYyzZ' );
	m.quad( [ - 1.1, 0.5, - 0.2 ], [ 1.1, 0.5, - 0.2 ], [ 1.1, 1.08, - 0.3 ], [ - 1.1, 1.08, - 0.3 ], WHITE, far ? null : 'white' );
	m.quad( [ 1.1, 0.5, - 0.24 ], [ - 1.1, 0.5, - 0.24 ], [ - 1.1, 1.08, - 0.34 ], [ 1.1, 1.08, - 0.34 ], picture.back );
	m.quad( [ - 1.06, 0.53, - 0.2 ], [ 1.06, 0.53, - 0.2 ], [ 1.06, 1.05, - 0.29 ], [ - 1.06, 1.05, - 0.29 ], picture.back );
	if ( ! far ) { m.words( picture.say, [ 0, 0.86, - 0.255 ], [ 1, 0, 0 ], 0.26, picture.back, { ink: picture.ink } ); m.words( picture.less, [ 0, 0.64, - 0.215 ], [ 1, 0, 0 ], 0.14, picture.back, { ink: picture.ink } ); }

} );
[ { say: 'HURT? CALL ED', less: 'NO WIN NO FEE', back: 0xf2c52e, ink: 0.6 }, { say: 'SUNNY SMILES', less: 'DENTISTS 7 DAYS', back: 0x2f8fc0, ink: 1 }, { say: 'WE BUY HOUSES', less: 'ANY SHAPE. CASH', back: 0xd9432f, ink: 1 } ].forEach( ( one, k ) => both( `adbench${ k }`, far => adbench( one, far ) ) );

// A fruit seller's cart: a steel box of ice with a glass front, fruit in rows, a big umbrella in every colour.
const fruitcart = far => made( m => {

	const RAINBOW = [ 0xe03a3a, 0xf28a2a, 0xf6d23a, 0x3fa652, 0x2f7fd0, 0x8a4fb0 ], sides = far ? 6 : 12, y = 2.05, r = 1.25;
	m.pipe( [ 0, 0.9, - 0.1 ], [ 0, y + 0.55, - 0.1 ], 0.025, WHITE, 4 );
	for ( let i = 0; i < sides; i ++ ) { const on = k => { const a = k / sides * TAU; return [ Math.sin( a ) * r, y, Math.cos( a ) * r - 0.1 ]; }, top = [ 0, y + 0.52, - 0.1 ], hex = RAINBOW[ i % 6 ]; m.quad( on( i ), on( i + 1 ), top, top, hex ); m.quad( on( i + 1 ), on( i ), top, top, hex ); }
	m.box( 0, 0.62, 0, 1.5, 0.62, 0.72, 0xc9cfd1, 'xXYyzZ' );
	m.box( 0, 1.06, - 0.06, 1.4, 0.26, 0.54, 0xdcecef, 'xXzZ' );
	for ( const s of [ - 1, 1 ] ) m.pipe( [ s * 0.6 - 0.04, 0.2, 0 ], [ s * 0.6 + 0.04, 0.2, 0 ], 0.2, 0x1c1d1f, far ? 6 : 9 );
	const FRUIT = [ 0xf28a2a, 0xe0343e, 0xf6d23a, 0x6fb04a, 0xf6a05a, 0xd83a5a ];
	for ( let i = 0; i < 6; i ++ ) if ( far ) m.box( ( i - 2.5 ) * 0.22, 1.21, - 0.06, 0.2, 0.05, 0.46, FRUIT[ i ], 'YZ' ); else for ( const z of [ - 0.2, 0.08 ] ) m.lump( [ ( i - 2.5 ) * 0.22, 1.2, z ], [ 0.1, 0.09, 0.13 ], FRUIT[ i ], { sides: 6, rows: 4 } );
	if ( ! far ) { m.words( 'FRUTA FRESCA', [ 0, 0.66, 0.366 ], [ 1, 0, 0 ], 0.24, 0xe03a3a, { wide: 1.36 } ); m.box( 0.95, 0.3, 0.05, 0.36, 0.6, 0.4, 0x2f6fc0, 'xXYzZ' ); m.box( 0.95, 0.63, 0.05, 0.38, 0.06, 0.42, WHITE, 'xXYzZ' ); }

} );
both( 'fruitcart', fruitcart );

// A pole with every rule there is about parking on it, one over another.
const parkpole = far => made( m => {

	m.pipe( [ 0, 0, 0 ], [ 0, 3.3, 0 ], 0.032, STEEL, far ? 3 : 5 );
	[ [ 3.02, 0.46, 0xc8323a, 'NO STOPPING', '4PM TO 7PM' ], [ 2.5, 0.46, 0xc8323a, 'NO PARKING', '8AM TO 10AM TUES' ], [ 1.98, 0.46, 0x2f7a46, '2 HOUR PARKING', '8AM TO 6PM' ], [ 1.56, 0.26, 0x2f7a46, 'PERMIT 24 EXEMPT', '' ] ].forEach( ( [ y, tall, hex, one, two ] ) => {

		m.box( 0, y, 0.045, 0.42, tall, 0.012, hex, 'xXYyz' ); m.box( 0, y, 0.052, 0.38, tall - 0.04, 0.008, WHITE, 'Z' );
		if ( far ) { m.box( 0, y + 0.05, 0.058, 0.3, 0.09, 0.002, hex, 'Z' ); return; }
		m.words( one, [ 0, y + ( two ? 0.09 : 0 ), 0.06 ], [ 1, 0, 0 ], 0.075, hex, { squeeze: 0.62, wide: 0.36 } );
		if ( two ) m.words( two, [ 0, y - 0.05, 0.06 ], [ 1, 0, 0 ], 0.06, hex, { squeeze: 0.6, wide: 0.34 } );

	} );

} );
both( 'parkpole', parkpole );

// Stand-up scooters for rent, left in a row, not quite straight.
const kickscoots = ( hex, far ) => made( m => {

	const roll = dice( 41 );
	for ( let i = 0; i < 4; i ++ ) {

		const x = ( i - 1.5 ) * 0.48 + ( roll() - 0.5 ) * 0.14, k = ( roll() - 0.5 ) * 0.2, on = z => x + k * z;
		m.box( x, 0.17, - 0.08, 0.17, 0.05, 0.74, DARK, 'xXYzZ' ); m.box( x, 0.2, - 0.08, 0.13, 0.01, 0.6, hex, 'Y' );
		for ( const z of [ 0.42, - 0.5 ] ) m.pipe( [ on( z ) - 0.025, 0.11, z ], [ on( z ) + 0.025, 0.11, z ], 0.11, 0x17181a, far ? 5 : 8 );
		m.pipe( [ on( 0.42 ), 0.14, 0.42 ], [ on( 0.24 ), 1.12, 0.24 ], 0.032, hex, far ? 3 : 5 );
		m.pipe( [ on( 0.24 ) - 0.24, 1.13, 0.24 ], [ on( 0.24 ) + 0.24, 1.13, 0.24 ], 0.02, DARK, far ? 3 : 4 );

	}

} );
both( 'kickscoots0', far => kickscoots( 0x6fd04a, far ) );
both( 'kickscoots1', far => kickscoots( 0xf2f2f0, far ) );

// Steel posts in a row along the kerb.
const steelposts = far => made( m => { for ( let i = 0; i < 5; i ++ ) m.turned( ( i - 2 ) * 1.4, 0, far ? [ [ 0, 0.1 ], [ 1.02, 0.1 ] ] : [ [ 0, 0.15 ], [ 0.05, 0.15 ], [ 0.06, 0.105 ], [ 0.96, 0.105 ], [ 1.02, 0.07 ] ], 0xb7bcbe, far ? 5 : 10 ); } );
both( 'steelposts', steelposts );

// A bed of gravel and boulders with cactuses and agaves in it.
const cactusbed = ( k, far ) => made( m => {

	const roll = dice( 91 + k * 17 ), GREEN = 0x5f7f52, L = 3.2, W = 1.3;
	m.box( 0, 0.2, 0, L, 0.4, W, 0xc9a884, 'xXzZ' ); m.box( 0, 0.4, 0, L, 0.02, W, 0xa88a68, 'Y' );
	// (An agave: blades of blue-green all round.)
	const agave = ( x, z, s ) => { const many = far ? 6 : 13; for ( let i = 0; i < many; i ++ ) { const a = i / many * TAU + s, up = 0.35 + ( i % 3 ) * 0.22, reach = s * ( 0.75 - ( i % 3 ) * 0.12 ), c = Math.cos( a ), n = Math.sin( a ), tip = [ x + c * reach, 0.42 + up * s, z + n * reach ], q = 0.07 * s; for ( const f of [ 1, - 1 ] ) m.quad( [ x - n * q * f, 0.42, z + c * q * f ], [ x + n * q * f, 0.42, z - c * q * f ], tip, tip, i % 2 ? 0x7f9f8c : 0x6a8f7c ); } };
	const pillar = ( x, z, h, r = 0.13 ) => m.turned( x, z, [ [ 0.4, r * 0.9 ], [ 0.4 + h * 0.5, r ], [ 0.4 + h * 0.92, r * 0.92 ], [ 0.4 + h, r * 0.35 ] ], GREEN, far ? 5 : 9 );
	if ( k === 0 ) { pillar( - 0.2, 0, 2.3, 0.17 ); m.pipe( [ - 0.2, 1.3, 0 ], [ 0.28, 1.42, 0 ], 0.1, GREEN, 6 ); m.pipe( [ 0.28, 1.4, 0 ], [ 0.3, 2.1, 0 ], 0.1, GREEN, 6, 0.07 ); m.pipe( [ - 0.2, 1.05, 0 ], [ - 0.62, 1.15, 0.05 ], 0.09, GREEN, 6 ); m.pipe( [ - 0.62, 1.13, 0.05 ], [ - 0.63, 1.7, 0.05 ], 0.09, GREEN, 6, 0.06 ); } else for ( let i = 0; i < 5; i ++ ) pillar( - 0.5 + i * 0.22, ( i % 2 - 0.5 ) * 0.3, 0.7 + ( i * 7 % 5 ) * 0.24 );
	agave( 1.05, 0.1, 0.72 ); agave( - 1.15, - 0.05, 0.6 );
	for ( const [ x, z, s ] of [ [ 0.62, 0.32, 0.2 ], [ - 0.75, 0.38, 0.16 ], [ 0.5, - 0.35, 0.25 ] ] ) m.lump( [ x, 0.44, z ], [ s * 1.3, s * 0.8, s ], 0xb58f6c, { sides: far ? 5 : 7, rows: far ? 3 : 4, rough: 0.35, seed: Math.floor( roll() * 50 ) + 1 } );

} );
both( 'cactusbed0', far => cactusbed( 0, far ) );
both( 'cactusbed1', far => cactusbed( 1, far ) );

// A small palm in a big pot, red and pink flowers round its foot.
const palmpot = far => made( m => {

	m.turned( 0, 0, [ [ 0, 0.36 ], [ 0.12, 0.42 ], [ 0.62, 0.62 ], [ 0.72, 0.66 ], [ 0.8, 0.6 ] ], 0xd9c49c, far ? 7 : 14 );
	for ( let i = 0; i < ( far ? 4 : 8 ); i ++ ) { const a = i / ( far ? 4 : 8 ) * TAU; m.lump( [ Math.sin( a ) * 0.4, 0.86, Math.cos( a ) * 0.4 ], [ 0.2, 0.13, 0.2 ], y => y > 0.2 ? i % 2 ? 0xe03a5a : 0xf08ab0 : 0x3f7a3a, { sides: 6, rows: 4, seed: i + 1 } ); }
	m.pipe( [ 0, 0.8, 0 ], [ 0.05, 2.3, 0 ], 0.1, 0x8a7358, far ? 4 : 7, 0.07 );
	const many = far ? 7 : 13;
	for ( let i = 0; i < many; i ++ ) {

		const a = i / many * TAU, c = Math.cos( a ), s = Math.sin( a ), lift = 0.5 + ( i % 3 ) * 0.25, p = ( t, w ) => [ 0.05 + c * t * 1.25 - s * w, 2.3 + lift * t * 1.3 - t * t * 1.35, s * t * 1.25 + c * w ];
		for ( const f of [ 1, - 1 ] ) for ( const [ t0, t1, w0, w1 ] of [ [ 0, 0.5, 0.04, 0.17 ], [ 0.5, 1, 0.17, 0.02 ] ] ) m.quad( p( t0, - w0 * f ), p( t0, w0 * f ), p( t1, w1 * f ), p( t1, - w1 * f ), i % 2 ? 0x4f8a42 : 0x5f9a4c );

	}

} );
both( 'palmpot', palmpot );
