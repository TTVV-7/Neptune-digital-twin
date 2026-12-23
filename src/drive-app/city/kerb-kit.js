import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, drum, part } from './rooftops.js';

// The bigger things of the kerb, and those a country's known by: street name signs at the corners,
// parked bikes, pay stations, recycling bins, power cabinets and maps of the neighbourhood nearly
// everywhere; a red phone box in Britain, a green poster column in France and Germany, a newsstand
// in the big cities, a steam stack in New York. Nobody's brand and no real words on any of them but the streets' names.
// Where each goes is street-things.js's (a built place) and streetlife.js's (the listed Vancouver).

const DARK = 0x2b2e31, STEEL = 0xa9aeb2, GREEN = 0x24503a, RED = 0xb3161b, PALE = 0xf0eee6;
const POSTERS = [ 0xd9483b, 0x2f6f9f, 0xe8b830, 0x7a4a9a, 0x3a8a6a, 0xe8742c ];

// A tube from a to b.
function tube( a, b, r, hex ) {

	const [ x, y, z ] = b.map( ( v, i ) => v - a[ i ] ), long = Math.hypot( x, y, z );
	const g = new CylinderGeometry( r, r, long, 5 ).rotateX( Math.acos( y / long ) ).rotateY( Math.atan2( x, z ) );
	return part( g, hex, ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2, ( a[ 2 ] + b[ 2 ] ) / 2 );

}

// A bicycle, its wheels along z, x across from the middle.
const bike = ( x, hex ) => [
	...[ - 0.5, 0.5 ].map( z => part( new TorusGeometry( 0.32, 0.022, 4, 14 ).rotateY( Math.PI / 2 ), 0x1c1d1f, x, 0.34, z ) ),
	tube( [ x, 0.34, - 0.5 ], [ x, 0.3, - 0.05 ], 0.018, hex ), tube( [ x, 0.3, - 0.05 ], [ x, 0.78, - 0.2 ], 0.02, hex ), tube( [ x, 0.34, - 0.5 ], [ x, 0.72, - 0.18 ], 0.016, hex ),
	tube( [ x, 0.3, - 0.05 ], [ x, 0.74, 0.36 ], 0.022, hex ), tube( [ x, 0.72, - 0.18 ], [ x, 0.78, 0.35 ], 0.02, hex ), tube( [ x, 0.34, 0.5 ], [ x, 0.92, 0.33 ], 0.02, hex ),
	box( 0.13, 0.05, 0.26, 0x17181a, x, 0.78, - 0.23 ), box( 0.42, 0.03, 0.03, 0x17181a, x, 0.91, 0.33 ),
];
const hoop = z => [ tube( [ 0, 0, z - 0.3 ], [ 0, 0.8, z - 0.3 ], 0.026, STEEL ), tube( [ 0, 0, z + 0.3 ], [ 0, 0.8, z + 0.3 ], 0.026, STEEL ), tube( [ 0, 0.8, z - 0.3 ], [ 0, 0.8, z + 0.3 ], 0.026, STEEL ) ];

// (Made once: every square uses the same shapes. Each stands on y = 0, its front, where it has one, toward +z.)
let made = null;
export const kerbKit = () => made ??= named( makeKerbKit() );
const named = kit => { for ( const name in kit ) kit[ name ].name = name; return kit; };
function makeKerbKit() {

	// A row of a few pale marks for the words on a sign or a map: too small to read from a car anyway.
	const words = ( list, y, z, h = 0.05, hex = PALE ) => list.map( ( [ x, w ] ) => box( w, h, 0.008, hex, x, y, z ) );
	// (The streets' names are laid over these: corner-names.js.)
	const blade = ( turn, hex ) => box( 1.1, 0.24, 0.025, hex, 0, 0, 0 ).rotateY( turn );
	const signpost = hex => mergeGeometries( [ drum( 0.032, 2.86, 0x9a9fa3, 0, 0, 0, 6 ), blade( 0, hex ).translate( 0, 2.84, 0 ), blade( Math.PI / 2, hex ).translate( 0, 3.1, 0 ), drum( 0.02, 0.52, 0x9a9fa3, 0, 2.84, 0, 5 ) ] );
	const rounded = ( r, h, hex, y, sides = 14 ) => drum( r, h, hex, 0, y, 0, sides );
	return {
		// (Green in North America, blue elsewhere: a copy's own colour would tint the words and post too.)
		nameblades: signpost( 0x14603a ), nameblue: signpost( 0x23508c ),
		bikehoops: mergeGeometries( [ ...hoop( - 0.1 ), ...bike( 0.17, 0xc8322a ), ...bike( - 0.2, 0x3f7fb8 ) ] ),
		bikehoops2: mergeGeometries( [ ...hoop( - 0.1 ), ...bike( 0.17, 0xe8b02a ), ...bike( - 0.2, 0xdededa ) ] ),
		paypost: mergeGeometries( [ box( 0.34, 0.06, 0.3, DARK, 0, 0, 0 ), box( 0.28, 1.45, 0.24, 0x4b545c, 0, 0.06, 0 ), box( 0.3, 0.2, 0.26, 0x2f6f9f, 0, 1.5, 0 ), box( 0.18, 0.12, 0.01, 0xbfd6cf, 0, 1.24, 0.122 ), box( 0.16, 0.05, 0.02, 0x15171a, 0, 1.06, 0.122 ), box( 0.12, 0.16, 0.01, 0x9aa1a6, 0, 0.84, 0.122 ),
			part( new BoxGeometry( 0.34, 0.02, 0.3 ), 0x1d2f55, 0, 1.76, 0, 0 ) ] ),
		recycle: mergeGeometries( [ [ - 0.52, 0x3c4146 ], [ 0, 0x2c62a0 ], [ 0.52, 0x3a7a4a ] ].flatMap( ( [ x, hex ] ) => [ box( 0.48, 1.03, 0.5, 0x54595d, x, 0, 0 ), box( 0.5, 0.16, 0.52, hex, x, 1.03, 0 ), box( 0.28, 0.12, 0.012, 0x0e0f10, x, 0.82, 0.252 ), box( 0.3, 0.3, 0.008, hex, x, 0.36, 0.252 ) ] ) ),
		cabinet: mergeGeometries( [ box( 1.16, 0.1, 0.5, 0x85837d, 0, 0, 0 ), box( 1.08, 1.2, 0.42, 0xffffff, 0, 0.1, 0 ), box( 1.14, 0.05, 0.48, 0xe6e6e6, 0, 1.3, 0 ), box( 0.012, 1.1, 0.01, 0x4a4d4a, 0, 0.15, 0.212 ), box( 0.03, 0.14, 0.02, 0x2b2e31, 0.07, 0.68, 0.215 ),
			...[ - 0.28, 0.28 ].flatMap( x => [ 0.24, 0.3, 0.36 ].map( y => box( 0.32, 0.02, 0.01, 0x5a5e5a, x, y, 0.212 ) ) ) ] ),
		mapboard: mergeGeometries( [ box( 0.78, 2.15, 0.16, 0x23364a, 0, 0, 0 ), box( 0.8, 0.09, 0.18, 0xe0b030, 0, 2.15, 0 ), ...[ 1, - 1 ].flatMap( s => [
			box( 0.64, 0.86, 0.008, 0xe9e4d2, 0, 0.86, s * 0.083 ), box( 0.2, 0.2, 0.01, 0x8fbf8a, - 0.17, 1.44, s * 0.086 ), box( 0.64, 0.14, 0.01, 0x9cc4dc, 0, 0.92, s * 0.086 ), box( 0.03, 0.86, 0.012, 0xffffff, 0.08, 0.86, s * 0.086 ), box( 0.64, 0.03, 0.012, 0xffffff, 0, 1.24, s * 0.086 ), box( 0.05, 0.05, 0.014, 0xd0342c, 0.08, 1.22, s * 0.087 ),
			...words( [ [ - 0.14, 0.32 ], [ 0.16, 0.2 ] ], 1.92, s * 0.084, 0.07 ), ...words( [ [ - 0.1, 0.4 ] ], 0.6, s * 0.084, 0.035 ), ...words( [ [ - 0.06, 0.48 ] ], 0.5, s * 0.084, 0.035 ) ] ) ] ),
		// Red, a crown of a roof, a door and two sides of small panes.
		phonebox: mergeGeometries( [ box( 0.94, 0.12, 0.94, 0x4a4a48, 0, 0, 0 ), box( 0.76, 2.06, 0.76, 0xb9cdd0, 0, 0.12, 0 ), box( 0.92, 0.3, 0.92, RED, 0, 2.12, 0 ), box( 0.98, 0.05, 0.98, RED, 0, 2.4, 0 ), part( new SphereGeometry( 0.62, 12, 4, 0, Math.PI * 2, 0, 0.8 ).scale( 1, 0.62, 1 ), RED, 0, 2.2, 0 ),
			...[ [ - 0.41, - 0.41 ], [ 0.41, - 0.41 ], [ 0.41, 0.41 ], [ - 0.41, 0.41 ] ].map( ( [ x, z ] ) => box( 0.1, 2.02, 0.1, RED, x, 0.12, z ) ),
			...[ 0, 1, 2, 3 ].flatMap( side => mergeGeometries( [ box( 0.74, 0.42, 0.03, RED, 0, 0.12, 0.4 ), box( 0.62, 0.14, 0.012, 0xf6f2e2, 0, 2.2, 0.462 ), ...[ 0.82, 1.1, 1.38, 1.66, 1.94 ].map( y => box( 0.74, 0.03, 0.03, RED, 0, y, 0.395 ) ), ...[ - 0.2, 0.2 ].map( x => box( 0.035, 1.6, 0.03, RED, x, 0.52, 0.395 ) ) ] ).rotateY( side * Math.PI / 2 ) ) ] ),
		// A poster column: a drum of posters under a little green dome.
		adcolumn: mergeGeometries( [ rounded( 0.72, 0.4, GREEN, 0, 18 ), rounded( 0.62, 2.35, 0xd9d4c4, 0.4, 18 ),
			...POSTERS.map( ( hex, i ) => part( new CylinderGeometry( 0.632, 0.632, 1.5 + i % 2 * 0.25, 4, 1, true, i * Math.PI / 3 + 0.08, 0.88 ), hex, 0, 1.55, 0 ) ),
			...POSTERS.map( ( hex, i ) => part( new CylinderGeometry( 0.64, 0.64, i % 2 ? 0.3 : 0.55, 3, 1, true, i * Math.PI / 3 + 0.2, 0.62 ), i % 3 ? PALE : 0x22262a, 0, i % 2 ? 2.0 : 1.3, 0 ) ),
			rounded( 0.76, 0.26, GREEN, 2.75, 18 ), rounded( 0.82, 0.06, 0x1b3d2c, 3.01, 18 ), part( new SphereGeometry( 0.7, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, 0.75, 1 ), GREEN, 0, 3.05, 0 ), part( new ConeGeometry( 0.07, 0.42, 8 ), 0x1b3d2c, 0, 3.75, 0 ) ] ),
		// A newsstand: open to the sidewalk (+z), its papers and magazines in rows under its awning.
		newsstand: mergeGeometries( [ box( 2.5, 0.08, 1.4, 0x5b5d5e, 0, 0, 0 ), box( 2.4, 2.3, 0.06, 0x2c4038, 0, 0.08, - 0.64 ), box( 0.06, 2.3, 1.28, 0x2c4038, - 1.17, 0.08, 0 ), box( 0.06, 2.3, 1.28, 0x2c4038, 1.17, 0.08, 0 ), box( 2.6, 0.12, 1.5, 0x22312b, 0, 2.38, 0 ), box( 2.4, 0.86, 0.4, 0x2c4038, 0, 0.08, 0.3 ),
			part( new BoxGeometry( 2.6, 0.03, 0.8 ), 0xa8322a, 0, 2.24, 1.02, 0.42 ), box( 2.6, 0.16, 0.02, PALE, 0, 1.92, 1.385 ),
			...[ 0, 1 ].flatMap( row => Array.from( { length: 8 }, ( _, i ) => box( 0.22, 0.29, 0.02, [ ...POSTERS, PALE, 0x9fc4d8 ][ ( i * 3 + row * 2 ) % 8 ], - 0.98 + i * 0.28, 1.22 + row * 0.42, - 0.58 ) ) ),
			...Array.from( { length: 6 }, ( _, i ) => box( 0.3, 0.06 + i % 3 * 0.04, 0.32, i % 2 ? 0xe6e4dc : 0xd2d0c8, - 0.92 + i * 0.37, 0.94, 0.3 ) ),
			...Array.from( { length: 6 }, ( _, i ) => box( 0.26, 0.34, 0.012, [ ...POSTERS ][ ( i * 5 + 2 ) % 6 ], - 0.92 + i * 0.37, 0.46, 0.505 ) ) ] ),
	};

}

// The name signs a part of the world has at its corners (Europe's and the far east's are on the walls).
export const NAME_SIGNS = { us: 'nameblades', any: 'nameblue' };
// Whether there's room for one's blades: no wall, nor what hangs on it, within reach of their ends.
const ENDS = [ [ 0, 0 ], [ 0.95, 0 ], [ - 0.95, 0 ], [ 0, 0.95 ], [ 0, - 0.95 ], [ 0.67, 0.67 ], [ - 0.67, 0.67 ], [ 0.67, - 0.67 ], [ - 0.67, - 0.67 ] ];
export const bladesFit = ( built, e, n ) => ! ENDS.some( ( [ x, y ] ) => built( e + x, n + y ) );
export const CABINETS = [ 0x77806f, 0x8f9491, 0x5f6f62, 0xa8a69a ];

/**
 * The corner each junction's name sign stands at: { at: [ east, north, heading ], approach (the way in it stands by) }, or null where there's no room.
 * @param clear( e, n ) whether a sign could stand there
 */
export function nameSpot( junction, clear, hand = 1 ) {

	// (Its ways in alone may be two: one-way streets.)
	const { approaches } = junction;
	if ( ! approaches.some( a => a.edge.width >= 7 ) ) return null;
	for ( const approach of approaches ) {

		const { edge, node, way, heading } = approach;
		// On an approach's far side, back from the corner (the side they drive on is the stop sign's or the light's).
		const ux = Math.sin( heading ), uy = Math.cos( heading ), out = - ( edge.width / 2 + 0.6 ) * hand;
		for ( const back of [ 2, 3.4, 0.8 ] ) {

			const far = edge.trim[ way ? 0 : 1 ] + back;
			const e = node.e - ux * far + uy * out, n = node.n - uy * far - ux * out;
			if ( far < edge.length && clear( e, n ) ) return { at: [ e, n, heading ], approach };

		}

	}

	return null;

}
