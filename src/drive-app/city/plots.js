// Fences, garden walls and hedges along the map's lines, community gardens, dog parks and car chargers, drawn (plots-plan.js says what and
// where). Each line's a small piece 3 m long over and over, its rails along the slope and its posts upright; all of it can be driven through
// (smash.js).
import { BoxGeometry, ConeGeometry, CylinderGeometry, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BED, BIN, CHARGER, GATE, HUT, LINES, ROADSIDE, SEAT, STRIP, TAP, WIRE } from './plots-plan.js';
import { hedge, paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, bush, drum, part } from './rooftops.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = { lines: 260, things: 220, plants: 150 };
const STEEL = 0x9aa2a4, IRON = 0x33383b, SOIL = 0x43311f, TIMBER = 0x9c7f5a, OLD = 0x857866, LEAF = 0x5f8f3c;
// How high each kind of line is as it's made here (m): the map's own height stretches it.
const MADE = [ 1.25, 1.25, 1.2, 1.5, 1.7, 1.1, 1.5, 0.82, 0.76 ];
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
let models = null;

// Each line's piece runs along z, 3 m, its foot a little under the ground.
function pieces() {

	const span = n => Array.from( { length: n }, ( _, i ) => ( ( i + 0.5 ) / n - 0.5 ) * 3 );
	const course = ( w, y, h, hexes, n, shift = 0 ) => span( n ).map( ( z, i ) => box( w, h, 3 / n - 0.012, hexes[ ( i + shift ) % hexes.length ], 0, y, z ) );
	return {
		// (Steel rails: thin uprights between two bars.)
		plotRails: [ box( 0.055, 1.6, 0.055, IRON, 0, - 0.3, - 1.5 ), box( 0.03, 0.045, 3, IRON, 0, 1.12, 0 ), box( 0.03, 0.045, 3, IRON, 0, 0.14, 0 ), ...span( 20 ).map( z => box( 0.018, 1.2, 0.018, IRON, 0, 0.05, z ) ) ],
		// (Stone in courses under a coping.)
		plotWall: [ ...[ 0, 1, 2, 3 ].flatMap( k => course( 0.3 + ( k % 2 ) * 0.02, k ? k * 0.3 - 0.05 : - 0.4, k ? 0.29 : 0.64, [ 0xa39c8f, 0x93897a, 0xb0a99b, 0x9b948a, 0x877f73 ], 4 + k % 2, k * 2 ) ), box( 0.4, 0.09, 3, 0xb9b3a7, 0, 1.15, 0 ) ],
		plotHedge: [ hedge( 3, 1.2, 0.75, 0x4c6e40, 0, - 0.02, 0 ) ],
		plotWire: [ drum( 0.03, 1.8, STEEL, 0, - 0.3, - 1.5, 6 ), part( new CylinderGeometry( 0.02, 0.02, 3, 5 ).rotateX( Math.PI / 2 ), STEEL, 0, 1.46, 0 ), part( new CylinderGeometry( 0.008, 0.008, 3, 3 ).rotateX( Math.PI / 2 ), STEEL, 0, 0.08, 0 ) ],
		plotWood: [ box( 0.1, 2.02, 0.1, OLD, 0, - 0.3, - 1.5 ), box( 0.04, 0.09, 3, OLD, - 0.04, 0.35, 0 ), box( 0.04, 0.09, 3, OLD, - 0.04, 1.35, 0 ), ...span( 19 ).map( ( z, i ) => box( 0.022, 1.62 + ( i * 7 % 3 ) * 0.012, 0.145, [ 0xa48a66, 0x97805f, 0xab926f, 0x8f7a5c ][ i * 5 % 4 ], 0, 0.06, z ) ) ],
		plotConcrete: [ box( 0.24, 1.44, 2.985, 0xb3b0a8, 0, - 0.4, 0 ), box( 0.27, 0.06, 3, 0xc1beb6, 0, 1.04, 0 ), box( 0.245, 1.42, 0.02, 0x8d8a83, 0, - 0.4, - 1.49 ) ],
		plotBrick: [ box( 0.22, 1.82, 3, 0x9b5a43, 0, - 0.4, 0 ), ...[ 0.2, 0.5, 0.8, 1.1 ].map( y => box( 0.226, 0.012, 3, 0xb9a392, 0, y, 0 ) ), box( 0.34, 1.9, 0.34, 0x8f503b, 0, - 0.4, - 1.5 ), box( 0.42, 0.07, 0.42, 0xb9b3a7, 0, 1.5, - 1.5 ), box( 0.3, 0.08, 3, 0xb9b3a7, 0, 1.42, 0 ) ],
		// (A road's concrete barrier: a broad foot, a slope, a narrow top.)
		plotJersey: [ [ 0.6, 0, 0.1 ], [ 0.52, 0.1, 0.1 ], [ 0.4, 0.2, 0.1 ], [ 0.28, 0.3, 0.12 ], [ 0.2, 0.42, 0.4 ] ].map( ( [ w, y, h ] ) => box( w, h, 2.96, 0xb9b6ad, 0, y, 0 ) ),
		// (A road's steel rail: two ridges and the hollow between, held off a post.)
		plotGuard: [ box( 0.1, 1.02, 0.14, 0x8f9698, - 0.12, - 0.3, - 1.5 ), box( 0.12, 0.2, 0.1, 0x7d8486, - 0.02, 0.5, - 1.5 ), ...[ [ 0.045, 0.44, 0.03 ], [ 0.085, 0.47, 0.07 ], [ 0.045, 0.54, 0.03 ], [ 0.02, 0.57, 0.06 ], [ 0.045, 0.63, 0.03 ], [ 0.085, 0.66, 0.07 ], [ 0.045, 0.73, 0.03 ] ].map( ( [ x, y, h ] ) => box( 0.03, h, 3.01, x > 0.03 ? STEEL : 0x8a9194, x, y, 0 ) ) ],
	};

}

// Chain link between its posts: a picture of wire that fades to a grey veil far off, where wires of their own would only glitter.
let wire = null;
function wireOf() {

	if ( wire ) return wire;
	const N = 64, data = new Uint8Array( N * N * 4 );
	for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

		// (Two diamonds a side.)
		const u = ( ( x + y ) / 32 ) % 1, v = ( ( x - y + N ) / 32 ) % 1, near = Math.min( u, 1 - u, v, 1 - v ) * 32 / Math.SQRT2;
		data.set( [ 176, 184, 186, Math.round( 235 * Math.max( 0, Math.min( 1, 1.7 - near ) ) ) ], ( y * N + x ) * 4 );

	}
	const map = new DataTexture( data, N, N );
	map.wrapS = map.wrapT = RepeatWrapping;
	map.colorSpace = SRGBColorSpace;
	map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter;
	map.generateMipmaps = true; map.anisotropy = 4;
	map.needsUpdate = true;
	const geometry = new PlaneGeometry( 3, 1.4 ), uv = geometry.attributes.uv;
	for ( let i = 0; i < uv.count; i ++ ) uv.setXY( i, uv.getX( i ) * 21, uv.getY( i ) * 10 );
	geometry.rotateY( Math.PI / 2 ).translate( 0, 0.77, 0 );
	return wire = { geometry, material: new MeshLambertMaterial( { map, transparent: true, depthWrite: false, side: DoubleSide } ) };

}

function kit() {

	if ( models ) return models;
	const board = ( w, h, d, x, y, z, i = 0 ) => box( w, h, d, [ TIMBER, 0x8f7450, 0xa88c66 ][ i % 3 ], x, y, z );
	// (A bed 1.2 m by 3, two boards deep, with dark soil a little under the brim.)
	const bed = [ ...[ - 0.58, 0.58 ].flatMap( x => [ board( 0.05, 0.2, 3, x, - 0.02, 0 ), board( 0.05, 0.19, 3, x, 0.19, 0, 1 ) ] ), ...[ - 1.48, 1.48 ].flatMap( z => [ board( 1.12, 0.2, 0.05, 0, - 0.02, z, 1 ), board( 1.12, 0.19, 0.05, 0, 0.19, z, 2 ) ] ), box( 1.12, 0.31, 2.92, SOIL, 0, 0, 0 ) ];
	const rows = ( n, m, fn ) => Array.from( { length: n * m }, ( _, i ) => fn( ( ( i % n + 0.5 ) / n - 0.5 ) * 0.98, ( ( Math.floor( i / n ) + 0.5 ) / m - 0.5 ) * 2.75, i ) ).flat();
	// (Canes tied at the top, beans up them.)
	const canes = z => [ 0, 1, 2, 3 ].map( i => { const a = i * Math.PI / 2 + 0.4; return part( new CylinderGeometry( 0.012, 0.014, 1.9, 4 ).rotateX( - Math.sin( a ) * 0.2 ).rotateZ( Math.cos( a ) * 0.2 ), 0xb99a63, Math.cos( a ) * 0.19, 1.22, z + Math.sin( a ) * 0.19 ); } ).concat( bush( 0.3, 0x55863a, 0, 0.62, z ), bush( 0.25, 0x639744, 0.03, 1.05, z ), bush( 0.17, 0x55863a, 0, 1.45, z ) );
	const heads = ( hex, r ) => rows( 3, 8, ( x, z, i ) => bush( r * ( 0.85 + i * 7 % 5 * 0.07 ), hex, x, 0.31 + r * 0.55, z ) );
	const hut = [ box( 2.4, 0.16, 2.9, 0x8d8a83, 0, - 0.12, 0 ), ...Array.from( { length: 11 }, ( _, i ) => box( 2.3 + ( i % 2 ) * 0.02, 0.185, 2.8 + ( i % 2 ) * 0.02, i % 2 ? 0xffffff : 0xf0efea, 0, 0.04 + i * 0.185, 0 ) ),
		...[ 1, - 1 ].map( s => part( new BoxGeometry( 1.42, 0.06, 3.15 ).rotateZ( - s * 0.42 ), 0x6b6660, s * 0.61, 2.34, 0 ) ), ...[ 1, - 1 ].map( s => part( new CylinderGeometry( 0.02, 1.27, 0.56, 4, 1, false, Math.PI / 4 ).scale( 0.92, 1, 0.02 ), 0xf0efea, 0, 2.34, s * 1.39 ) ),
		box( 0.8, 1.85, 0.05, 0x4d5a50, - 0.4, 0.05, 1.42 ), box( 0.55, 0.5, 0.05, 0x3b4a55, 0.6, 1.15, 1.42 ), box( 0.64, 0.06, 0.07, 0xf4f2ea, 0.6, 1.1, 1.43 ), box( 0.64, 0.06, 0.07, 0xf4f2ea, 0.6, 1.64, 1.43 ), box( 0.05, 0.05, 0.05, 0xc8c8c0, - 0.1, 0.95, 1.46 ) ];
	const slab = ( w, d, x, z ) => box( w, 0.05, d, TIMBER, x, 0.42, z );
	return models = Object.fromEntries( Object.entries( {
		...pieces(),
		bedLeaves: [ ...bed, ...heads( LEAF, 0.15 ) ],
		bedMixed: [ ...bed, ...rows( 3, 3, ( x, z ) => z > 0.4 ? bush( 0.16, 0x7d3f52, x, 0.4, z ) : bush( 0.17, 0x86ad4a, x, 0.4, z ) ), ...canes( - 0.05 ), ...canes( 1.1 ) ],
		bedTall: [ ...bed, ...rows( 2, 5, ( x, z, i ) => [ part( new CylinderGeometry( 0.012, 0.012, 1.15, 4 ), 0xb99a63, x, 0.85, z ), bush( 0.24, i % 2 ? 0x4f7d37 : 0x5c8c3f, x, 0.62, z ), bush( 0.19, 0x5c8c3f, x, 0.95, z ), bush( 0.05, i % 3 ? 0xd0392b : 0xe6b13a, x + 0.18, 0.75, z ) ] ) ],
		bedFlowers: [ ...bed, ...rows( 3, 7, ( x, z, i ) => [ bush( 0.15, 0x567f3c, x, 0.42, z ), bush( 0.085, [ 0xe8742c, 0xf0d040, 0xd9486a, 0xf4f0ea, 0x8a5fc0 ][ i * 3 % 5 ], x, 0.6 + i % 3 * 0.05, z ) ] ) ],
		bedBare: [ ...bed, ...rows( 3, 1, x => box( 0.12, 0.03, 2.7, 0x57412b, x, 0.3, 0 ) ), ...rows( 3, 9, ( x, z ) => part( new ConeGeometry( 0.045, 0.09, 4 ), 0x86b552, x, 0.36, z ) ) ],
		// (A strip of a plot, a metre long to stretch and 1.24 wide: ridges, and what grows on them.)
		stripSoil: [ box( 1.24, 0.09, 1, SOIL, 0, - 0.03, 0 ), ...[ - 0.4, 0, 0.4 ].map( x => box( 0.2, 0.06, 1, 0x523c26, x, 0.05, 0 ) ) ],
		stripLeaves: [ - 0.4, 0, 0.4 ].flatMap( x => [ - 0.33, 0, 0.33 ].map( z => bush( 0.16, LEAF, x, 0.18, z ) ) ),
		stripTall: [ ...[ - 0.3, 0.3 ].flatMap( x => [ - 0.25, 0.25 ].flatMap( z => [ part( new CylinderGeometry( 0.012, 0.012, 1.7, 4 ), 0xb99a63, x, 0.85, z ), bush( 0.23, 0x55863a, x, 0.55, z ), bush( 0.19, 0x639744, x, 1.0, z ), bush( 0.13, 0x55863a, x, 1.4, z ) ] ) ) ],
		stripBerries: [ - 0.3, 0.3 ].flatMap( z => [ bush( 0.36, 0x4d7639, 0.05, 0.36, z ), bush( 0.05, 0xc62f3a, 0.3, 0.5, z ), bush( 0.05, 0xc62f3a, - 0.2, 0.56, z + 0.1 ) ] ),
		stripFlowers: [ - 0.4, 0, 0.4 ].flatMap( ( x, k ) => [ - 0.33, 0, 0.33 ].flatMap( ( z, i ) => [ bush( 0.15, 0x567f3c, x, 0.2, z ), bush( 0.09, [ 0xe8742c, 0xf0d040, 0xd9486a, 0xf4f0ea ][ ( k + i * 3 ) % 4 ], x, 0.42, z ) ] ) ),
		gardenHut: hut,
		// (Slatted sides, and what's rotting in it.)
		compost: [ ...[ 0, 1, 2, 3, 4 ].flatMap( i => [ ...[ - 0.5, 0.5 ].map( x => board( 0.03, 0.13, 1.03, x, 0.02 + i * 0.18, 0, i ) ), ...[ - 0.5, 0.5 ].map( z => board( 1, 0.13, 0.03, 0, 0.02 + i * 0.18, z, i + 1 ) ) ] ), ...[ - 0.47, 0.47 ].flatMap( x => [ - 0.47, 0.47 ].map( z => board( 0.06, 0.95, 0.06, x, 0, z ) ) ), box( 0.94, 0.62, 0.94, 0x4b3a26, 0, 0, 0 ), bush( 0.3, 0x6d7a3a, 0.05, 0.62, 0 ) ],
		gardenTap: [ box( 0.1, 0.95, 0.1, 0x6f7f6a, 0, - 0.02, 0 ), box( 0.04, 0.04, 0.16, 0xb08d3c, 0, 0.78, 0.1 ), box( 0.03, 0.06, 0.03, 0xb08d3c, 0, 0.72, 0.17 ), drum( 0.24, 0.3, STEEL, 0, 0, 0.3, 12 ), drum( 0.21, 0.02, 0x5b7f8c, 0, 0.28, 0.3, 12 ) ],
		plotSeat: [ slab( 0.12, 1.6, - 0.14, 0 ), slab( 0.12, 1.6, 0, 0 ), slab( 0.12, 1.6, 0.14, 0 ), box( 0.04, 0.12, 1.6, TIMBER, - 0.24, 0.6, 0 ), box( 0.04, 0.12, 1.6, TIMBER, - 0.26, 0.77, 0 ), ...[ - 0.62, 0.62 ].flatMap( z => [ box( 0.4, 0.42, 0.05, IRON, 0, 0, z ), box( 0.04, 0.5, 0.05, IRON, - 0.22, 0.4, z ) ] ) ],
		// (Its two posts and the way in, a leaf of wire half open.)
		plotGate: [ ...[ - 1.45, 1.45 ].flatMap( z => [ drum( 0.045, 2, STEEL, 0, - 0.3, z, 8 ), drum( 0.055, 0.05, IRON, 0, 1.7, z, 8 ) ] ), box( 0.03, 0.4, 0.55, 0x2f6f4b, 0, 1.15, - 1.1 ), box( 0.034, 0.05, 0.4, 0xf4f0ea, 0, 1.4, - 1.1 ), box( 0.034, 0.04, 0.3, 0xf4f0ea, 0, 1.28, - 1.12 ), ...[ 0, 0.6, 1.2 ].map( y => part( new BoxGeometry( 0.03, 0.035, 1.3 ).translate( 0, 0, 0.65 ).rotateY( 2.1 ), STEEL, 0, 0.12 + y, 1.4 ) ), ...[ 0.02, 0.32, 0.65, 0.97, 1.28 ].map( d => box( 0.02, 1.22, 0.02, STEEL, Math.sin( 2.1 ) * d, 0.12, 1.4 + Math.cos( 2.1 ) * d ) ) ],
		// (A slim post, pale below and black above with a lit screen and its cables hung either side; two green bollards before it, and its sign.)
		charger: [ box( 0.6, 0.14, 0.44, 0xb5b2aa, 0, - 0.04, 0 ), box( 0.32, 0.86, 0.22, 0xdfe2e3, 0, 0.1, 0 ), box( 0.34, 0.72, 0.24, 0x1e2225, 0, 0.94, 0 ), box( 0.24, 0.3, 0.2, 0x1e2225, 0, 1.66, 0 ), box( 0.22, 0.16, 0.02, 0x8fc7de, 0, 1.4, 0.122 ), box( 0.16, 0.12, 0.02, 0xe08a4a, 0, 1.76, 0.102 ),
			...[ - 0.62, 0.62 ].flatMap( x => [ part( new CylinderGeometry( 0.075, 0.075, 1.05, 10 ), 0x6cbf3f, x, 0.5, 0.42 ), part( new CylinderGeometry( 0.05, 0.075, 0.05, 10 ), 0x6cbf3f, x, 1.05, 0.42 ) ] ),
			box( 0.05, 2.2, 0.05, 0x3a3f42, 1.15, 0, - 0.1 ), box( 0.31, 0.46, 0.02, 0xf2f4f2, 1.15, 1.72, - 0.06 ), box( 0.31, 0.15, 0.012, 0x2f8a4e, 1.15, 1.72, - 0.045 ), box( 0.15, 0.15, 0.012, 0x2f8a4e, 1.15, 1.96, - 0.045 ),
			...[ - 1, 1 ].flatMap( s => [ box( 0.07, 0.2, 0.1, 0x1d2124, s * 0.2, 1.12, 0.05 ), ...Array.from( { length: 8 }, ( _, i ) => { const a = i / 7 * Math.PI, at = t => [ s * 0.23, 1.08 - Math.sin( t ) * 0.72, 0.06 + Math.cos( t ) * 0.11 ], p = at( a ), q = at( Math.min( Math.PI, a + Math.PI / 7 ) ); const l = Math.hypot( q[ 1 ] - p[ 1 ], q[ 2 ] - p[ 2 ] ); return l > 0.01 ? part( new CylinderGeometry( 0.018, 0.018, l * 1.1, 5 ).rotateX( Math.atan2( q[ 2 ] - p[ 2 ], q[ 1 ] - p[ 1 ] ) ), 0x1d2124, p[ 0 ], ( p[ 1 ] + q[ 1 ] ) / 2, ( p[ 2 ] + q[ 2 ] ) / 2 ) : null; } ).filter( Boolean ) ] ) ],
	} ).map( ( [ name, list ] ) => [ name, mergeGeometries( list ) ] ) );

}

const PAINTS = [ 0x8a9a78, 0xa7785a, 0x7d8f98, 0xb7a37c, 0x6f7f6a, 0xa85a48, 0xd5d0c2, 0x5f7a86 ];
const BEDS = [ 'bedLeaves', 'bedMixed', 'bedTall', 'bedLeaves', 'bedFlowers', 'bedBare' ], STRIPS = [ 'stripLeaves', 'stripTall', 'stripBerries', 'stripLeaves', 'stripFlowers', null ];
// (Greens of what's grown: some darker, some yellower.)
const LEAVES = [ 0xffffff, 0xe8f0d8, 0xd8e4c8, 0xf4f0d8 ];

/** @param plots plots-plan.js's; at( e, n ) the ground's height; crossed( e, n ) whether a street or a building of the city's own is there; laid( e, n ) whether there's asphalt */
export function buildPlots( plots, at, { crossed = null, laid = null } = {} ) {

	const group = new Group(), cells = [], material = paintedMaterial(), parts = kit(), copies = {}, tall = new Set( [ ...LINES, 'plotMesh' ] );
	group.name = 'plots';
	const add = ( name, ...more ) => { const list = copies[ name ] ??= Object.assign( new Copies( name === 'plotMesh' ? wireOf().geometry : parts[ name ], name === 'plotMesh' ? wireOf().material : material, tall.has( name ) ? 90 : 60, tall.has( name ) ), { smash: name } ); list.add( ...more ); };
	let count = 0;
	const { lines, things } = plots;
	for ( let i = 0; i + 5 < lines.length; i += 6 ) {

		const [ kind, high, e10, n10, turn100, long10 ] = lines.slice( i, i + 6 ), e = e10 / 10, n = n10 / 10, turn = turn100 / 100, long = long10 / 10;
		if ( crossed?.( e, n ) ) continue;
		const de = Math.sin( turn ) * long / 2, dn = Math.cos( turn ) * long / 2;
		// (Nor out in the roadway, as round an island that's laid as road, or with an end in it.)
		if ( kind !== ROADSIDE && laid && [ - 0.9, 0, 0.9 ].some( t => laid( e + de * t, n + dn * t ) ) ) continue;
		// (A road's as high at its edge as in its middle, however the ground falls away there.)
		const foot = ( x, y ) => kind === ROADSIDE ? Math.max( at( x, y ), at( x - Math.cos( turn ) * high / 100, y + Math.sin( turn ) * high / 100 ) ) : at( x, y ), y0 = foot( e - de, n - dn ), y1 = foot( e + de, n + dn );
		// (Not up a cliff or a building's side of the ground.)
		if ( Math.abs( y1 - y0 ) > long * 1.4 ) continue;
		for ( const name of kind === WIRE ? [ LINES[ kind ], 'plotMesh' ] : [ LINES[ kind ] ] ) add( name, e, ( y0 + y1 ) / 2, n, turn, Math.atan2( y1 - y0, long ), 1, kind === ROADSIDE ? 1 : high / 100 / MADE[ kind ], long / 3, 0xffffff );
		count ++;

	}
	for ( let i = 0; i + 5 < things.length; i += 6 ) {

		const [ what, e10, n10, turn100, l10 ] = things.slice( i, i + 5 ), e = e10 / 10, n = n10 / 10, turn = turn100 / 100, y = at( e, n ), pick = Math.floor( hash( e10, n10 ) * 997 );
		if ( crossed?.( e, n ) ) continue;
		// (Lying with the ground along it.)
		const lean = Math.atan2( at( e + Math.sin( turn ) * 1.4, n + Math.cos( turn ) * 1.4 ) - at( e - Math.sin( turn ) * 1.4, n - Math.cos( turn ) * 1.4 ), 2.8 );
		if ( what === BED ) add( BEDS[ pick % BEDS.length ], e, y, n, turn, lean, 1, 1, 1, LEAVES[ pick % 4 ] );
		else if ( what === STRIP ) {

			add( 'stripSoil', e, y, n, turn, lean, 1, 1, l10 / 5, 0xffffff );
			const grown = STRIPS[ pick % STRIPS.length ], long = l10 / 5, m = Math.max( 1, Math.round( long ) );
			if ( grown ) for ( let k = 0; k < m; k ++ ) { const d = ( ( k + 0.5 ) / m - 0.5 ) * long, a = e + Math.sin( turn ) * d, b = n + Math.cos( turn ) * d; add( grown, a, at( a, b ) + 0.02, b, turn, 0, 1, 0.85 + pick % 5 * 0.07, long / m, LEAVES[ pick % 4 ] ); }

		} else if ( what === HUT ) add( 'gardenHut', e, y, n, turn, 0, 1, 1, 1, PAINTS[ pick % PAINTS.length ] );
		else add( { [ BIN ]: 'compost', [ TAP ]: 'gardenTap', [ SEAT ]: 'plotSeat', [ GATE ]: 'plotGate', [ CHARGER ]: 'charger' }[ what ], e, y, n, turn, 0, 1, 1, 1, 0xffffff );
		count ++;

	}

	for ( const [ name, list ] of Object.entries( copies ) ) list.build( group, cells, ! TOUCH && ! /^strip|Mesh/.test( name ), ( tall.has( name ) ? FAR.lines : /^(bed|strip)/.test( name ) ? FAR.plants : FAR.things ) * ( TOUCH ? 0.55 : 1 ) );
	return { group, count, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
