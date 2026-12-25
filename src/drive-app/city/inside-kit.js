import { BufferAttribute, BufferGeometry } from 'three';
import { Making } from './new-york-paint.js';

// What stands inside the buildings that are broken into (inside-plan.js says where): furniture, shelves and the
// walls' own panels, all of it there to be sent flying. Each stands on y = 0 with its back to -z and looks to +z.
// White parts take the colour each copy is given. The light's painted in: a room's lamps are over it.

const OAK = 0xb98a5a, PINE = 0xd2ac78, DARK = 0x2b2d31, STEEL = 0xa9b0b6, PALE = 0xece9e2, WHITE = 0xffffff, LEAF = 0x4f7f3f, CARD = 0xc69a66;
const legs = ( m, x, z, h, hex, r = 0.03 ) => { for ( const i of [ - 1, 1 ] ) for ( const j of [ - 1, 1 ] ) m.box( i * x, h / 2, j * z, r * 2, h, r * 2, hex, 'xXzZ' ); };
// Things in a row on a shelf, of made-up sizes and colours.
const goods = ( m, y, z, wide, deep, tall, hexes, seed, step = 0.22 ) => {

	let at = - wide / 2, i = seed;
	while ( at < wide / 2 - 0.05 ) {

		const w = Math.min( wide / 2 - at, step * ( 0.7 + ( i * 37 % 10 ) / 14 ) ), h = tall * ( 0.55 + ( i * 53 % 10 ) / 22 );
		if ( i % 9 ) m.box( at + w / 2, y + h / 2, z, w * 0.9, h, deep, hexes[ i * 5 % hexes.length ], 'xXYzZ' );
		at += w;
		i ++;

	}

};
const BOOKS = [ 0x8c2f2b, 0x2f4f7a, 0x3f6b46, 0xc9a24a, 0x5b3f63, 0xd8d0bf, 0x343a42 ], BOXES = [ 0xd9483b, 0xf0b429, 0x2f7fc1, 0x4fa35a, 0xf3efe6, 0x8a4fa0, 0xe8804a ];

const SHAPES = {
	// A panel of plasterboard on its studs, 1 m wide and high: each copy's stretched to its place.
	panel: m => m.box( 0, 0.5, 0, 1, 1, 0.13, WHITE, 'xXYzZ' ).box( 0, 0.02, 0, 1, 0.04, 0.16, PALE, 'zZY' ),
	sofa: m => {

		m.box( 0, 0.24, 0.02, 2.0, 0.28, 0.86, WHITE ).box( 0, 0.6, - 0.34, 2.0, 0.6, 0.2, WHITE );
		for ( const s of [ - 1, 1 ] ) { m.box( s * 0.93, 0.44, 0.04, 0.2, 0.44, 0.86, WHITE ); m.box( s * 0.41, 0.45, 0.08, 0.8, 0.15, 0.7, 0xeeeeee ); m.box( s * 0.41, 0.68, - 0.19, 0.76, 0.36, 0.14, 0xe2e2e2 ); }
		legs( m, 0.9, 0.36, 0.1, DARK );

	},
	armchair: m => { m.box( 0, 0.26, 0.02, 0.86, 0.3, 0.8, WHITE ).box( 0, 0.62, - 0.32, 0.86, 0.6, 0.18, WHITE ).box( 0, 0.46, 0.06, 0.5, 0.12, 0.62, 0xe8e8e8 ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.35, 0.46, 0.04, 0.16, 0.36, 0.78, WHITE ); legs( m, 0.36, 0.32, 0.1, DARK ); },
	coffeetable: m => { m.box( 0, 0.4, 0, 1.1, 0.06, 0.6, OAK ).box( 0.2, 0.445, 0.05, 0.3, 0.03, 0.22, 0x9c3b34 ); m.turned( - 0.3, 0, [ [ 0.43, 0.05 ], [ 0.52, 0.055 ] ], 0xf4f1ea, 7 ); legs( m, 0.48, 0.24, 0.38, OAK ); },
	television: m => { m.box( 0, 0.25, 0, 1.5, 0.42, 0.4, OAK ).box( 0, 0.25, 0.205, 0.02, 0.36, 0.01, DARK, 'Z' ).box( 0, 0.9, - 0.04, 1.24, 0.72, 0.05, DARK ).box( 0, 0.9, - 0.012, 1.17, 0.65, 0.01, 0x31506e, 'Z' ).box( 0, 0.5, - 0.04, 0.4, 0.1, 0.18, DARK ); },
	bookshelf: m => { m.box( 0, 0.95, - 0.14, 1, 1.9, 0.02, 0x9a7148, 'zZ' ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.49, 0.95, 0, 0.03, 1.9, 0.3, OAK ); for ( let i = 0; i < 5; i ++ ) { m.box( 0, 0.06 + i * 0.455, 0, 0.96, 0.03, 0.3, OAK ); if ( i < 4 ) goods( m, 0.075 + i * 0.455, 0, 0.9, 0.2, 0.36, BOOKS, i * 11 + 3, 0.075 ); } },
	houseplant: m => { m.turned( 0, 0, [ [ 0, 0.13 ], [ 0.32, 0.19 ], [ 0.33, 0.16 ] ], 0xb4623d, 8 ); for ( let i = 0; i < 7; i ++ ) { const a = i * 2.4, r = 0.2 + i % 3 * 0.09; m.lump( [ Math.sin( a ) * r, 0.6 + i * 0.1, Math.cos( a ) * r ], [ 0.2, 0.15, 0.2 ], i % 2 ? LEAF : 0x68964c, { sides: 5, rows: 3, rough: 0.5, seed: i + 1 } ); } m.pipe( [ 0, 0.3, 0 ], [ 0, 1.1, 0 ], 0.02, 0x6b5136, 4 ); },
	floorlamp: m => { m.turned( 0, 0, [ [ 0, 0.15 ], [ 0.03, 0.14 ] ], DARK, 8 ); m.pipe( [ 0, 0, 0 ], [ 0, 1.4, 0 ], 0.015, DARK, 4 ); m.turned( 0, 0, [ [ 1.35, 0.2 ], [ 1.65, 0.13 ] ], 0xfff1cf, 9 ); },
	fridge: m => { m.box( 0, 0.95, 0, 0.72, 1.9, 0.68, 0xe4e7e9 ).box( 0, 1.3, 0.342, 0.7, 0.015, 0.01, 0x8b9196, 'Z' ); for ( const y of [ 1.0, 1.6 ] ) m.box( - 0.28, y, 0.37, 0.03, 0.4, 0.04, STEEL ); },
	counter: m => { m.box( 0, 0.45, 0, 1.2, 0.82, 0.6, WHITE ).box( 0, 0.89, 0.01, 1.22, 0.05, 0.66, 0x55595e ).box( 0, 1.85, - 0.13, 1.2, 0.7, 0.34, WHITE ); for ( const y of [ 0.45, 1.85 ] ) m.box( 0, y, y > 1 ? 0.045 : 0.305, 0.015, 0.66, 0.01, 0x9a968c, 'Z' ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.1, 0.7, 0.315, 0.02, 0.14, 0.03, STEEL ).box( s * 0.1, 1.6, 0.05, 0.02, 0.14, 0.03, STEEL ); m.box( 0.35, 1.02, - 0.05, 0.22, 0.22, 0.18, 0xb23a32 ); },
	stove: m => { m.box( 0, 0.45, 0, 0.9, 0.9, 0.62, 0xd9dcde ).box( 0, 0.4, 0.315, 0.66, 0.4, 0.01, 0x23262a, 'Z' ).box( 0, 0.68, 0.34, 0.7, 0.03, 0.03, STEEL ).box( 0, 1.95, - 0.08, 0.9, 0.3, 0.45, STEEL ).box( 0, 0.91, 0, 0.84, 0.02, 0.56, DARK ); m.turned( 0.2, 0.05, [ [ 0.92, 0.13 ], [ 1.08, 0.13 ] ], 0xc2482f, 8 ); },
	diningtable: m => { m.box( 0, 0.74, 0, 1.6, 0.06, 0.9, OAK ); legs( m, 0.7, 0.36, 0.72, OAK, 0.04 ); m.turned( 0, 0, [ [ 0.77, 0.08 ], [ 0.86, 0.17 ] ], 0xe9e4d8, 8, { cap: false } ); m.lump( [ 0, 0.87, 0 ], [ 0.13, 0.07, 0.13 ], 0xd87a2b, { sides: 6, rows: 3, rough: 0.4 } ); },
	chair: m => { m.box( 0, 0.45, 0, 0.42, 0.05, 0.42, PINE ).box( 0, 0.82, - 0.19, 0.42, 0.34, 0.04, PINE ); legs( m, 0.18, 0.18, 0.44, PINE, 0.02 ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.18, 0.6, - 0.19, 0.04, 0.4, 0.04, PINE ); },
	bed: m => { m.box( 0, 0.2, 0, 1.6, 0.22, 2.05, OAK ).box( 0, 0.42, 0.02, 1.52, 0.24, 1.96, PALE ).box( 0, 0.48, 0.3, 1.58, 0.2, 1.42, WHITE ).box( 0, 0.65, - 1.02, 1.66, 1.0, 0.08, OAK ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.38, 0.6, - 0.68, 0.62, 0.14, 0.4, 0xf6f4ee ); },
	nightstand: m => { m.box( 0, 0.28, 0, 0.44, 0.5, 0.4, OAK ).box( 0, 0.36, 0.205, 0.36, 0.01, 0.01, DARK, 'Z' ); m.turned( 0, 0, [ [ 0.53, 0.05 ], [ 0.68, 0.03 ], [ 0.681, 0.13 ], [ 0.88, 0.09 ] ], [ 0x7a8b94, 0x7a8b94, 0xfff1cf ], 8 ); },
	wardrobe: m => { m.box( 0, 1.0, 0, 1.3, 2.0, 0.58, OAK ).box( 0, 1.0, 0.295, 0.015, 1.86, 0.01, 0x6b4a2c, 'Z' ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.06, 1.0, 0.31, 0.02, 0.24, 0.03, STEEL ); },
	bathtub: m => { m.box( 0, 0.28, 0, 1.7, 0.56, 0.76, 0xf4f5f5, 'xXzZ' ); for ( const s of [ - 1, 1 ] ) { m.box( 0, 0.57, s * 0.34, 1.7, 0.05, 0.08, WHITE ); m.box( s * 0.81, 0.57, 0, 0.08, 0.05, 0.62, WHITE ); } m.box( 0, 0.46, 0, 1.56, 0.02, 0.62, 0xa9d3df, 'Y' ); m.pipe( [ 0.7, 0.58, 0 ], [ 0.7, 0.8, 0 ], 0.02, STEEL, 5 ); },
	toilet: m => { m.box( 0, 0.62, - 0.26, 0.42, 0.44, 0.2, 0xf4f5f5 ); m.turned( 0, 0.06, [ [ 0, 0.13 ], [ 0.2, 0.12 ], [ 0.4, 0.22 ], [ 0.44, 0.23 ] ], 0xf4f5f5, 9 ); },
	basin: m => { m.box( 0, 0.4, 0, 0.8, 0.76, 0.46, 0x8fa3a8 ).box( 0, 0.82, 0, 0.84, 0.08, 0.5, 0xf4f5f5 ).box( 0, 1.55, - 0.2, 0.7, 0.8, 0.03, 0xc7dbe3 ); m.pipe( [ 0, 0.85, - 0.14 ], [ 0, 1.02, - 0.05 ], 0.018, STEEL, 5 ); },
	desk: m => {

		m.box( 0, 0.73, - 0.1, 1.5, 0.05, 0.75, 0xe3d7c2 ).box( 0.52, 0.36, - 0.1, 0.4, 0.68, 0.6, 0xc9cdd0 ).box( - 0.7, 0.36, - 0.1, 0.04, 0.7, 0.7, STEEL ).box( 0, 0.98, - 0.47, 1.5, 0.52, 0.04, 0x7f95a6 );
		m.box( 0, 1.05, - 0.3, 0.6, 0.36, 0.03, DARK ).box( 0, 1.05, - 0.283, 0.55, 0.31, 0.01, 0x5f9fd0, 'Z' ).box( 0, 0.82, - 0.3, 0.06, 0.16, 0.05, DARK ).box( 0, 0.765, - 0.02, 0.44, 0.02, 0.15, 0x3c4046 ).box( - 0.5, 0.77, 0, 0.22, 0.03, 0.3, 0xf7f6f1 );
		m.box( 0.05, 0.47, 0.55, 0.48, 0.08, 0.46, 0x343a44 ).box( 0.05, 0.86, 0.77, 0.44, 0.56, 0.06, 0x343a44 ).box( 0.05, 0.25, 0.55, 0.06, 0.4, 0.06, DARK ).box( 0.05, 0.04, 0.55, 0.5, 0.05, 0.06, DARK ).box( 0.05, 0.04, 0.55, 0.06, 0.05, 0.5, DARK );

	},
	officechair: m => m.box( 0, 0.47, 0, 0.48, 0.08, 0.46, 0x343a44 ).box( 0, 0.86, - 0.22, 0.44, 0.56, 0.06, 0x343a44 ).box( 0, 0.25, 0, 0.06, 0.4, 0.06, DARK ).box( 0, 0.04, 0, 0.5, 0.05, 0.06, DARK ).box( 0, 0.04, 0, 0.06, 0.05, 0.5, DARK ),
	meetingtable: m => { m.box( 0, 0.74, 0, 2.7, 0.06, 1.15, 0x8a6442 ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.9, 0.36, 0, 0.1, 0.72, 0.7, DARK ).box( s * 0.7, 0.78, 0.25, 0.3, 0.02, 0.22, 0x9aa1a8 ); },
	whiteboard: m => { m.box( 0, 1.35, 0, 1.7, 1.0, 0.04, 0xf7f8f8 ).box( 0, 0.84, 0.04, 1.7, 0.03, 0.1, STEEL ); for ( const [ x, y, w, hex ] of [ [ - 0.4, 1.6, 0.6, 0x2f6fb0 ], [ - 0.45, 1.45, 0.5, 0x2f6fb0 ], [ 0.35, 1.5, 0.5, 0xc23b32 ], [ 0.3, 1.2, 0.7, 0x3a8a4d ] ] ) m.box( x, y, 0.022, w, 0.025, 0.004, hex, 'Z' ); for ( const s of [ - 1, 1 ] ) m.box( s * 0.75, 0.42, 0, 0.04, 0.84, 0.04, STEEL ).box( s * 0.75, 0.02, 0, 0.05, 0.04, 0.5, STEEL ); },
	filing: m => { m.box( 0, 0.66, 0, 0.9, 1.32, 0.5, 0x9aa5ab ); for ( const x of [ - 0.23, 0.23 ] ) for ( let i = 0; i < 4; i ++ ) m.box( x, 0.18 + i * 0.32, 0.255, 0.42, 0.29, 0.01, 0xb4bec4, 'Z' ).box( x, 0.24 + i * 0.32, 0.27, 0.12, 0.02, 0.03, DARK ); },
	copier: m => m.box( 0, 0.45, 0, 0.8, 0.9, 0.65, 0xdfe2e2 ).box( 0, 0.97, 0, 0.82, 0.14, 0.66, 0x4a5057 ).box( 0.22, 1.06, 0.2, 0.26, 0.04, 0.16, 0x5f9fd0 ).box( 0, 0.4, 0.33, 0.7, 0.02, 0.01, DARK, 'Z' ).box( - 0.5, 0.7, 0, 0.2, 0.03, 0.4, 0xc3c8ca ),
	watercooler: m => { m.box( 0, 0.5, 0, 0.34, 1.0, 0.34, 0xeef0f0 ).box( 0, 0.78, 0.175, 0.2, 0.12, 0.01, DARK, 'Z' ); m.turned( 0, 0, [ [ 1.0, 0.07 ], [ 1.08, 0.15 ], [ 1.4, 0.15 ] ], 0x86bfe0, 9 ); },
	shelves: m => { m.box( 0, 0.85, 0, 2.0, 1.7, 0.04, 0xd5d8d8 ).box( 0, 0.08, 0, 2.0, 0.16, 0.9, 0x8d9499 ); for ( const s of [ - 1, 1 ] ) { m.box( s * 1.0, 0.85, 0, 0.03, 1.7, 0.5, STEEL ); for ( let i = 0; i < 4; i ++ ) { if ( i ) m.box( 0, 0.16 + i * 0.42, s * 0.22, 1.98, 0.03, 0.4, 0xe8eaea ); goods( m, 0.18 + i * 0.42, s * 0.22, 1.9, 0.26, 0.32, BOXES, i * 13 + s * 5 + 9 ); } } },
	clothesrack: m => { for ( const s of [ - 1, 1 ] ) m.pipe( [ s * 0.85, 0, 0 ], [ s * 0.85, 1.55, 0 ], 0.02, STEEL, 4 ).box( s * 0.85, 0.03, 0, 0.05, 0.05, 0.6, STEEL ); m.pipe( [ - 0.85, 1.55, 0 ], [ 0.85, 1.55, 0 ], 0.02, STEEL, 4 ); for ( let i = 0; i < 11; i ++ ) m.box( - 0.72 + i * 0.145, 1.05 + i % 3 * 0.05, 0, 0.09, 0.84 - i % 3 * 0.1, 0.46, [ WHITE, 0xd8d8d8, 0xb8b8b8, 0xf2efe6 ][ i * 5 % 4 ] ); },
	checkout: m => { m.box( 0, 0.45, 0, 2.0, 0.9, 0.7, 0xc9b08a ).box( 0, 0.92, 0, 2.06, 0.05, 0.76, 0x4a4f55 ).box( - 0.45, 1.0, 0, 0.8, 0.02, 0.5, 0x23262a, 'Y' ).box( 0.55, 1.12, 0, 0.36, 0.3, 0.06, DARK ).box( 0.55, 1.0, 0, 0.42, 0.12, 0.4, 0x596067 ).box( - 0.5, 1.05, 0.05, 0.3, 0.22, 0.24, 0xd9483b ); },
	drinksfridge: m => { m.box( 0, 1.0, - 0.04, 1.2, 2.0, 0.64, 0xd6413a ).box( 0, 0.98, 0.285, 1.08, 1.5, 0.01, 0xcfe6ee, 'Z' ); for ( let i = 0; i < 4; i ++ ) goods( m, 0.28 + i * 0.36, 0.3, 1.0, 0.02, 0.28, BOXES, i * 17 + 2, 0.1 ); },
	rack: m => { for ( const x of [ - 1.3, 1.3 ] ) for ( const z of [ - 0.45, 0.45 ] ) m.box( x, 1.4, z, 0.08, 2.8, 0.08, 0x2c5f9e, 'xXzZ' ); for ( const y of [ 0.12, 1.3, 2.4 ] ) { for ( const z of [ - 0.45, 0.45 ] ) m.box( 0, y, z, 2.6, 0.1, 0.06, 0xe0782c ); m.box( 0, y + 0.06, 0, 2.6, 0.03, 0.9, PINE, 'yY' ); goods( m, y + 0.08, 0, 2.4, 0.8, 0.95, [ CARD, 0xb78955, 0xd3ad7c, WHITE, CARD ], Math.round( y * 10 ), 0.75 ); } },
	crates: m => { m.box( - 0.5, 0.45, 0, 0.9, 0.9, 0.9, PINE ).box( 0.55, 0.4, 0.1, 0.8, 0.8, 0.8, CARD ).box( - 0.4, 1.25, 0, 0.7, 0.7, 0.7, CARD ); for ( const y of [ 0.08, 0.82 ] ) m.box( - 0.5, y, 0, 0.94, 0.1, 0.94, OAK ); },
	barrels: m => { for ( const [ x, z, hex ] of [ [ - 0.62, 0, 0x2f6fa8 ], [ 0.02, 0.2, 0xb8452f ], [ 0.66, - 0.05, 0x2f6fa8 ] ] ) m.turned( x, z, [ [ 0, 0.29 ], [ 0.3, 0.29 ], [ 0.31, 0.305 ], [ 0.34, 0.29 ], [ 0.6, 0.29 ], [ 0.61, 0.305 ], [ 0.64, 0.29 ], [ 0.9, 0.29 ] ], hex, 10 ); },
	// (1 m high, stretched to the ceiling.)
	pillar: m => m.box( 0, 0.5, 0, 0.55, 1, 0.55, 0xc2c0ba, 'xXzZ' ),
};
export const THINGS = Object.keys( SHAPES );
// Those stretched from the floor to the ceiling.
export const STRETCHED = new Set( [ 'panel', 'pillar' ] );

const made = new Map();
/** A thing's shape: its places, and its colours with the lamplight in them. */
export function shapeOf( name ) {

	if ( made.has( name ) ) return made.get( name );
	const m = new Making();
	SHAPES[ name ]( m );
	const { at, up, dye } = m, n = at.length / 3, colour = new Uint8Array( n * 3 );
	for ( let i = 0; i < n; i ++ ) {

		// (From over it, and more on one side than another so its corners show; darker down by the floor.)
		const [ x, y, z ] = [ up[ i * 4 ], up[ i * 4 + 1 ], up[ i * 4 + 2 ] ];
		const light = ( y > 0 ? 0.76 + 0.24 * y : 0.76 + 0.36 * y ) + 0.07 * z - 0.05 * x * x, low = STRETCHED.has( name ) ? 1 : 0.84 + 0.16 * Math.min( 1, at[ i * 3 + 1 ] / 0.6 );
		for ( let k = 0; k < 3; k ++ ) colour[ i * 3 + k ] = Math.min( 255, dye[ i * 3 + k ] * light * low );

	}

	const shape = new BufferGeometry();
	shape.setAttribute( 'position', new BufferAttribute( new Float32Array( at ), 3 ) );
	shape.setAttribute( 'normal', new BufferAttribute( new Int8Array( up.map( v => Math.round( v * 127 ) ) ), 4, true ) );
	shape.setAttribute( 'color', new BufferAttribute( colour, 3, true ) );
	made.set( name, shape );
	return shape;

}
