import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Shape, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';

// Gravestones in their rows, and electricity substations (grounds-plan.js says what stands where). A piece of row is one small model, three
// graves long, tilted as its ground is; a substation's portals, switches, transformers and fence are one model each, stretched to size.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const W = 0xffffff, PALE = 0xdedede, GREY = 0xb0b0b0, DARK = 0x5a5a5e, BLACK = 0x37373b, STEEL = 0x9aa2a6, CLAY = 0x6b4a3a;
const FAR = { graves: 230, kit: 700, fence: 320 };

// A slab standing up, its head round, pointed or straight: w wide, h high, t thick. It faces +x, as all in a row that runs along z do.
function slab( w, h, t, hex, x, z, head = 'round' ) {

	const s = new Shape(), r = w / 2, k = head === 'round' ? r * 0.8 : head === 'point' ? r * 0.7 : head === 'low' ? r * 0.35 : 0;
	s.moveTo( - r, - 0.3 ); s.lineTo( r, - 0.3 ); s.lineTo( r, h - k );
	if ( head === 'point' ) s.lineTo( 0, h ); else if ( k ) for ( let i = 1; i < 5; i ++ ) { const a = i / 5 * Math.PI; s.lineTo( Math.cos( a ) * r, h - k + Math.sin( a ) * k ); }
	s.lineTo( - r, h - k );
	return part( new ExtrudeGeometry( s, { depth: t, bevelEnabled: false } ).translate( 0, 0, - t / 2 ).rotateY( Math.PI / 2 ), hex, x, 0, z );

}

const cross = ( h, hex, x, z ) => [ box( 0.12, h, 0.15, hex, x, 0, z ), box( 0.12, 0.15, h * 0.55, hex, x, h * 0.62, z ), box( 0.34, 0.24, 0.46, hex, x, - 0.02, z ) ];
const block = ( wx, h, wz, hex, x, z, y = - 0.3 ) => box( wx, h, wz, hex, x, y, z );
// A stone laid over a whole grave, and what stands at its head.
const tomb = ( z, hex, head ) => [ block( 2.15, 0.62, 1.02, hex, 0.1, z ), block( 1.95, 0.4, 0.84, hex === W ? PALE : hex, 0.1, z, 0 ), ...head( - 0.95, z ) ];
// A family's little house of stone: a door, a pitched roof, a cross.
const vault = z => [ block( 2, 2.7, 1.9, W, - 0.1, z ), part( new CylinderGeometry( 0.05, 1.55, 0.7, 4 ).rotateY( Math.PI / 4 ), PALE, - 0.1, 2.72, z ), block( 0.1, 1.75, 0.8, 0x3b4a44, 0.92, z, 0.05 ), block( 0.14, 0.16, 1.1, PALE, 0.94, z, 1.85 ), ...cross( 0.7, W, - 0.1, z ).map( g => g.translate( 0, 3, 0 ) ) ];
// Steps of stone and a tall one on top.
const pillar = ( z, hex, h ) => [ block( 1.15, 0.52, 1.15, PALE, 0, z ), block( 0.78, 0.3, 0.78, hex, 0, z, 0.2 ), block( 0.54, 0.24, 0.54, hex, 0, z, 0.48 ), block( 0.32, h, 0.32, hex, 0, z, 0.7 ), block( 0.18, 0.24, 0.5, GREY, 0.42, z, 0.2 ) ];
const low = ( z, hex, h ) => [ block( 2, 0.52, 0.85, hex, 0, z ), block( 1.7, 0.06, 0.58, 0x8a7d68, 0, z, 0.2 ), slab( 0.42, h, 0.1, hex, - 0.86, z, 'point' ), slab( 0.36, h * 0.7, 0.1, hex, 0.86, z, 'point' ) ];

const ROWS = {
	lawn: [
		() => [ slab( 0.75, 0.95, 0.18, PALE, 0, - 1.6 ), slab( 0.8, 0.8, 0.2, DARK, 0, 0, 'low' ), block( 0.36, 0.42, 1.05, GREY, 0, 0 ), slab( 0.62, 0.78, 0.14, W, 0, 1.6 ) ],
		() => [ ...cross( 1.35, W, 0, - 1.6 ), slab( 0.9, 0.72, 0.2, GREY, 0, 0, 'flat' ), block( 0.4, 0.42, 1.2, PALE, 0, 0 ), slab( 0.7, 1.05, 0.16, PALE, 0, 1.6, 'point' ) ],
		() => [ slab( 1.35, 0.85, 0.22, DARK, 0, - 1.3, 'low' ), block( 0.44, 0.44, 1.7, GREY, 0, - 1.3 ), part( new CylinderGeometry( 0.13, 0.22, 1.75, 4 ).rotateY( Math.PI / 4 ), W, 0, 1.2, 1.3 ), block( 0.7, 0.7, 0.7, PALE, 0, 1.3 ) ],
		() => [ slab( 0.66, 0.7, 0.16, W, 0, - 1.6 ), block( 0.5, 0.42, 0.8, PALE, 0, 0 ), slab( 0.72, 0.9, 0.18, BLACK, 0, 1.6, 'low' ), block( 0.38, 0.42, 1, GREY, 0, 1.6 ) ],
	],
	war: [ () => [ - 1.6, 0, 1.6 ].map( z => slab( 0.4, 0.82, 0.09, W, 0, z, 'low' ) ) ],
	slab: [
		() => [ ...tomb( - 1.4, W, ( x, z ) => cross( 1.1, W, x, z ) ), ...tomb( 0, DARK, ( x, z ) => [ slab( 0.95, 0.95, 0.16, DARK, x, z, 'low' ) ] ), ...tomb( 1.4, PALE, ( x, z ) => [ slab( 0.9, 0.9, 0.16, PALE, x, z, 'point' ) ] ) ],
		() => [ ...tomb( - 1.4, GREY, ( x, z ) => [ slab( 0.95, 1.05, 0.16, GREY, x, z ) ] ), ...tomb( 0, W, ( x, z ) => cross( 1.3, PALE, x, z ) ), ...tomb( 1.4, BLACK, ( x, z ) => [ slab( 0.95, 0.85, 0.16, BLACK, x, z, 'flat' ) ] ) ],
		() => [ ...tomb( - 1.4, PALE, ( x, z ) => cross( 0.9, W, x, z ) ), ...vault( 0.75 ) ],
		() => [ ...tomb( - 1.4, DARK, ( x, z ) => cross( 0.95, DARK, x, z ) ), ...tomb( 0, PALE, ( x, z ) => [ slab( 0.9, 1.1, 0.16, W, x, z, 'point' ) ] ), ...tomb( 1.4, GREY, ( x, z ) => cross( 1.2, GREY, x, z ) ) ],
	],
	pillar: [
		() => [ ...pillar( - 1.4, GREY, 0.85 ), ...pillar( 0, DARK, 0.75 ), ...pillar( 1.4, PALE, 0.95 ) ],
		() => [ ...pillar( - 1.4, DARK, 0.8 ), ...pillar( 0, PALE, 0.9 ), ...pillar( 1.4, GREY, 0.7 ), box( 0.02, 1.5, 0.08, 0xc9b48e, - 0.5, 0.5, - 1.3 ), box( 0.02, 1.35, 0.08, 0xb8a27c, - 0.5, 0.5, - 1.5 ) ],
		() => [ ...pillar( - 1.4, PALE, 0.9 ), block( 0.95, 0.6, 1.1, GREY, 0, 0 ), slab( 0.95, 1.05, 0.2, BLACK, - 0.1, 0, 'flat' ), ...pillar( 1.4, DARK, 0.8 ) ],
	],
	muslim: [ () => [ ...low( - 1.4, W, 1.05 ), ...low( 0, PALE, 0.9 ), ...low( 1.4, W, 1.2 ) ], () => [ ...low( - 1.4, PALE, 1.15 ), ...low( 0, W, 1.3 ), ...low( 1.4, GREY, 0.85 ) ] ],
	jewish: [
		() => [ slab( 0.72, 1.15, 0.16, PALE, 0, - 1.4 ), slab( 0.7, 0.95, 0.16, GREY, 0, 0 ), slab( 0.74, 1.3, 0.18, W, 0, 1.4, 'point' ) ],
		() => [ slab( 0.8, 1.2, 0.18, DARK, 0, - 1.4, 'low' ), block( 0.4, 0.45, 1, GREY, 0, - 1.4 ), slab( 0.66, 1.05, 0.16, PALE, 0, 0 ), slab( 0.7, 0.85, 0.16, PALE, 0, 1.4 ) ],
		() => [ ...tomb( - 1.4, PALE, ( x, z ) => [ slab( 0.8, 1.1, 0.16, PALE, x, z ) ] ), slab( 0.72, 1.25, 0.16, GREY, 0, 0 ), slab( 0.8, 1, 0.18, BLACK, 0, 1.4, 'low' ) ],
	],
};
// (Granite, sandstone, marble, limestone gone grey: a tint over all three. The soldiers' are all one white.)
const TINTS = [ 0xffffff, 0xe6e2d8, 0xd6d8da, 0xcfc6b4, 0xf0eee8, 0xc4c6c4, 0xdccfbe, 0xb8bab8 ];

function strut( a, b, t, hex ) {

	const from = new Vector3( ...a ), to = new Vector3( ...b ), long = from.distanceTo( to ), g = new BoxGeometry( t, t, long );
	g.lookAt( to.clone().sub( from ) );
	const mid = from.add( to ).multiplyScalar( 0.5 );
	return part( g, hex, mid.x, mid.y, mid.z );

}

const insulator = ( x, y, z, h ) => [ drum( 0.09, h, CLAY, x, y, z, 6 ), ...[ 0.25, 0.6 ].map( k => drum( 0.17, 0.1, CLAY, x, y + h * k, z, 6 ) ) ];
const KIT = {
	// Two lattice posts and a beam between them, three wires hung under it, and the pipes that run on to the next. (Its beam runs along z.)
	portal: () => {

		const out = [], H = 9.5;
		for ( const z of [ - 5.4, 5.4 ] ) {

			for ( const [ x, d ] of [ [ - 0.55, - 0.35 ], [ 0.55, - 0.35 ], [ 0.55, 0.35 ], [ - 0.55, 0.35 ] ] ) out.push( strut( [ x * 1.5, - 0.3, z + d ], [ x * 0.5, H, z + d * 0.7 ], 0.13, STEEL ) );
			for ( let y = 0.6; y < H - 2; y += 2.9 ) { const w = 0.55 * ( 1.5 - y / H ), u = 0.55 * ( 1.5 - ( y + 2.9 ) / H ); out.push( strut( [ - w, y, z + 0.33 ], [ u, y + 2.9, z + 0.3 ], 0.07, STEEL ), strut( [ w, y, z - 0.33 ], [ - u, y + 2.9, z - 0.3 ], 0.07, STEEL ) ); }

		}

		for ( const x of [ - 0.28, 0.28 ] ) for ( const y of [ H - 0.55, H ] ) out.push( strut( [ x, y, - 5.6 ], [ x, y, 5.6 ], 0.1, STEEL ) );
		for ( let k = 0; k < 6; k ++ ) { const z = - 5.4 + k * 1.8; out.push( strut( [ 0.28, H - 0.55, z ], [ - 0.28, H, z + 1.8 ], 0.07, STEEL ) ); }
		for ( const z of [ - 3.2, 0, 3.2 ] ) out.push( ...insulator( 0, H - 1.9, z, 1.35 ), strut( [ - 4.5, H - 1.95, z ], [ 4.5, H - 1.95, z ], 0.06, 0xb9bec0 ), strut( [ 0, H - 1.95, z ], [ 2.4, 4.3, z ], 0.045, 0x55595c ) );
		return out;

	},
	// Three switches on their stands: posts, brown insulators, the pipe across.
	switches: () => [ - 3.2, 0, 3.2 ].flatMap( z => [ ...[ - 2.4, 0, 2.4 ].flatMap( x => [ box( 0.22, 2.7, 0.22, STEEL, x, - 0.2, z ), box( 0.5, 0.12, 0.5, STEEL, x, 2.45, z ), ...insulator( x, 2.55, z, 1.7 ) ] ), strut( [ - 4.5, 4.3, z ], [ 2.5, 4.3, z ], 0.1, 0xc3c8ca ), strut( [ 0, 4.3, z ], [ 1.9, 5.4, z ], 0.08, 0xc3c8ca ), box( 0.7, 1, 0.5, 0xb8bcb8, 0, 0, z + 0.5 ) ] ),
	// A transformer in its bund: the tank, its radiators' fins, the oil's drum above, three bushings.
	transformer: () => [
		box( 6, 0.5, 8, 0xb5b2a8, 0, - 0.2, 0 ), box( 2.4, 2.9, 4.6, 0x8b9692, 0, 0.35, 0 ), box( 2.6, 0.16, 4.8, 0x7d8884, 0, 3.2, 0 ),
		...[ - 1, 1 ].flatMap( s => Array.from( { length: 7 }, ( _, i ) => box( 0.75, 2.1, 0.12, 0x78837f, s * 1.62, 0.7, - 1.8 + i * 0.6 ) ) ),
		part( new CylinderGeometry( 0.42, 0.42, 3, 12 ).rotateX( Math.PI / 2 ), 0x8b9692, - 0.9, 4.45, 0.4 ), box( 0.14, 0.9, 0.14, 0x7d8884, - 0.9, 3.3, 1.3 ), box( 0.14, 0.9, 0.14, 0x7d8884, - 0.9, 3.3, - 0.6 ),
		...[ - 1.5, 0, 1.5 ].flatMap( z => [ ...insulator( 0.5, 3.3, z, 1.7 ), strut( [ 0.5, 5, z ], [ 3.8, 6.4, z * 1.6 ], 0.05, 0x55595c ) ] ), box( 0.5, 1.3, 0.9, 0xc9ccc8, 1.6, 0.6, 2.7 ),
	],
	mast: () => [ drum( 0.32, 0.4, 0xb5b2a8, 0, - 0.2, 0, 8 ), part( new CylinderGeometry( 0.05, 0.2, 19, 8 ), STEEL, 0, 9.5, 0 ), part( new CylinderGeometry( 0.02, 0.03, 3, 5 ), STEEL, 0, 20.4, 0 ) ],
	// The green box on a street corner: louvred doors, a flat lid, its plinth.
	kiosk: () => [ box( 1.6, 0.35, 2.5, 0xa9a69c, 0, - 0.2, 0 ), box( 1.4, 1.7, 2.3, 0x5d7061, 0, 0.12, 0 ), box( 1.55, 0.12, 2.45, 0x4d5e52, 0, 1.8, 0 ), ...[ - 0.57, 0.57 ].flatMap( z => [ box( 0.03, 1.45, 1.05, 0x68796b, 0.71, 0.22, z ), ...[ 0.35, 0.5, 0.65 ].map( y => box( 0.03, 0.06, 0.7, 0x46554b, 0.735, y, z ) ) ] ), box( 0.02, 0.24, 0.26, 0xe8c22e, 0.74, 1.25, - 0.57 ) ],
	// Five metres of chain link: posts, a rail, three lines of barbed wire. (Its mesh is thin wires, near enough.)
	fence: () => [ box( 0.08, 2.5, 0.08, STEEL, 0, - 0.2, - 2.5 ), box( 0.05, 0.05, 5, STEEL, 0, 2.05, 0 ), box( 0.04, 0.04, 5, STEEL, 0, 0.12, 0 ), ...[ 2.2, 2.33, 2.46 ].map( y => box( 0.02, 0.02, 5, 0x7d8488, 0, y, 0 ) ), ...Array.from( { length: 9 }, ( _, i ) => box( 0.016, 0.016, 5, 0x8a9296, 0, 0.32 + i * 0.19, 0 ) ), ...Array.from( { length: 12 }, ( _, i ) => box( 0.016, 1.95, 0.016, 0x8a9296, 0, 0.12, - 2.3 + i * 0.41 ) ) ],
};

const kit = new Map(), modelOf = ( name, make ) => { if ( ! kit.has( name ) ) kit.set( name, mergeGeometries( make() ) ); return kit.get( name ); };
/** One model, for looking at: a row's by its style and number, or a piece of a substation. */
export const groundModel = ( name, k = 0 ) => modelOf( `${ name }${ k }`, ROWS[ name ] ? ROWS[ name ][ k ] : KIT[ name ] );

/**
 * @param grounds a place's own: { graves: [ { style, list: [ e, n (dm), heading (rad × 100), pick, ... ] } ], parts: [ [ kind, e, n (dm), heading (× 100), size (× 100) ] ], fences: [ e, n (dm), heading (× 100), long (dm), ... ] }
 * @param at the ground's height at (east, north)
 * @return { group, count, update( camera ) }
 */
export function buildGrounds( grounds, at ) {

	const group = new Group(), cells = [], reach = TOUCH ? 0.55 : 1, sets = new Map();
	let count = 0;
	group.name = 'grounds';
	const lay = ( name, k, size, far, shadow, one ) => { const key = `${ name }${ k }`; let set = sets.get( key ); if ( ! set ) sets.set( key, set = { copies: new Copies( groundModel( name, k ), paintedMaterial(), size, true ), far, shadow } ); set.copies.add( ...one ); count ++; };
	for ( const { style, list } of grounds?.graves ?? [] ) for ( let i = 0; i + 3 < list.length; i += 4 ) {

		// (Three stones long, laid along the slope.)
		const e = list[ i ] / 10, n = list[ i + 1 ] / 10, turn = list[ i + 2 ] / 100, pick = list[ i + 3 ], s = Math.sin( turn ) * 1.6, c = Math.cos( turn ) * 1.6, a = at( e - s, n - c ), b = at( e + s, n + c );
		lay( style, pick % 10, 90, FAR.graves, false, [ e, ( a + b ) / 2, n, turn, Math.max( - 0.4, Math.min( 0.4, Math.atan2( b - a, 3.2 ) ) ), 1, 1, 1, style === 'war' ? 0xf4f3ee : TINTS[ Math.floor( pick / 10 ) % 8 ] ] );

	}

	for ( const [ kind, x, y, turn, size ] of grounds?.parts ?? [] ) { const e = x / 10, n = y / 10, k = size / 100; lay( kind, 0, 300, FAR.kit * ( kind === 'kiosk' ? 0.4 : 1 ), true, [ e, at( e, n ), n, turn / 100, 0, k, k, k, 0xffffff ] ); }
	const list = grounds?.fences ?? [];
	for ( let i = 0; i + 3 < list.length; i += 4 ) {

		const e = list[ i ] / 10, n = list[ i + 1 ] / 10, turn = list[ i + 2 ] / 100, long = list[ i + 3 ] / 10, s = Math.sin( turn ) * long / 2, c = Math.cos( turn ) * long / 2, a = at( e - s, n - c ), b = at( e + s, n + c );
		lay( 'fence', 0, 150, FAR.fence, false, [ e, ( a + b ) / 2, n, turn, Math.atan2( b - a, long ), 1, 1, long / 5, 0xffffff ] );

	}

	for ( const { copies, far, shadow } of sets.values() ) copies.build( group, cells, shadow && ! TOUCH, far * reach );
	return { group, count, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
