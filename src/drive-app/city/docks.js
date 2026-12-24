import { ConeGeometry, CylinderGeometry, MeshLambertMaterial, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Copies } from './district.js';
import { box, drum, part } from './rooftops.js';

// What stands on and along the piers and the marinas' floats (harbour.js has where those are):
// - a float has tall steel pilings it rides up and down on, with white cone caps (a gull on some),
//   a cleat at each side of a berth, a power post every other berth, a locker here and there and a
//   life ring;
// - a pier or wharf has timber fender piles down its face, old tyres hung on some, ladders, iron
//   mooring bollards, lamps, life rings, and on the working ones stacks of crab pots, fish crates
//   and coils of rope.
// Each kind is one small model made here, instanced a square at a time and drawn only near.
// What stands on a deck can be knocked over (smash.js); the pilings can't.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 100;
// How far off each is drawn (m): what shows from across the water, and the small things.
const TALL_TO = TOUCH ? 130 : 260, SMALL_TO = TOUCH ? 55 : 110;
const DECK = 0.78;
const WHITE = 0xffffff;
const POTS = [ 0xffffff, 0xf2d7a8, 0xbfe0c4 ];
const CRATES = [ 0x3f77a8, 0xc9512e, 0xd8d8d2, 0x3d7f58 ];

const rand = ( i, k ) => ( Math.sin( i * 12.9898 + k * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const ring = ( r, tube, hex, x, y, z, turn = 0 ) => part( new TorusGeometry( r, tube, 6, 14 ).rotateY( turn ), hex, x, y, z );

// The models: y = 0 is the deck's top (the water's level for a piling), +z out over the water
// (a life ring's faces the deck).
function kit() {

	const IRON = 0x2c2f33, STEEL = 0x8b9196, TIMBER = 0x6b543c, WEED = 0x2f3d2a, ROPE = 0xc2a878, RUBBER = 0x1b1c1e;
	const RED = 0xd8361f;
	const pot = ( x, y, z ) => [
		box( 0.86, 0.04, 0.86, IRON, x, y, z ), box( 0.86, 0.04, 0.86, IRON, x, y + 0.3, z ),
		drum( 0.4, 0.26, 0xb08a4a, x, y + 0.04, z, 8 ),
		drum( 0.09, 0.2, 0xe8662a, x + 0.12, y + 0.34, z, 6 ),
	];
	return {
		piling: mergeGeometries( [
			drum( 0.19, 6.4, 0x5d5148, 0, - 3, 0, 10 ), drum( 0.2, 1.1, WEED, 0, - 0.8, 0, 10 ),
			part( new ConeGeometry( 0.24, 0.3, 10 ), 0xf0f0ec, 0, 3.55, 0 ),
		] ),
		gull: mergeGeometries( [
			part( new SphereGeometry( 0.12, 7, 5 ).scale( 0.9, 0.85, 1.7 ), 0xf6f6f2, 0, 0.17, 0 ),
			part( new SphereGeometry( 0.1, 7, 4 ).scale( 1.15, 0.6, 1.9 ), 0x9aa1a8, 0, 0.215, - 0.04 ),
			part( new SphereGeometry( 0.07, 6, 5 ), 0xf6f6f2, 0, 0.29, 0.14 ),
			box( 0.03, 0.03, 0.09, 0xe9b32c, 0, 0.26, 0.23 ), box( 0.05, 0.03, 0.14, RUBBER, 0, 0.19, - 0.24 ),
		] ),
		cleat: mergeGeometries( [ box( 0.1, 0.09, 0.05, STEEL, 0, 0, - 0.07 ), box( 0.1, 0.09, 0.05, STEEL, 0, 0, 0.07 ), box( 0.06, 0.05, 0.42, STEEL, 0, 0.09, 0 ) ] ),
		dockpost: mergeGeometries( [
			box( 0.24, 0.9, 0.22, 0xe9ebe8, 0, 0, 0 ), box( 0.27, 0.1, 0.25, 0xffe6a8, 0, 0.9, 0 ), box( 0.29, 0.05, 0.27, 0x2f5d86, 0, 1, 0 ),
			box( 0.16, 0.16, 0.03, 0x2f5d86, 0, 0.55, 0.115 ), ring( 0.13, 0.03, 0xe3c12f, 0.14, 0.42, 0, Math.PI / 2 ),
		] ),
		dockbox: mergeGeometries( [ box( 0.6, 0.5, 1.15, 0xeceeec, 0, 0, 0 ), box( 0.66, 0.1, 1.21, 0xffffff, 0, 0.5, 0 ), box( 0.02, 0.08, 0.14, STEEL, 0.32, 0.4, 0 ) ] ),
		lifering: mergeGeometries( [
			box( 0.09, 1.5, 0.09, 0xf0f0ec, 0, 0, 0 ), box( 0.62, 0.62, 0.04, RED, 0, 0.86, 0.05 ),
			ring( 0.23, 0.06, 0xf6f6f2, 0, 1.17, 0.11 ), ring( 0.231, 0.05, RED, 0, 1.17, 0.095 ),
		] ),
		fender: mergeGeometries( [ drum( 0.17, 4.05, TIMBER, 0, - 3, 0, 8 ), drum( 0.18, 0.9, WEED, 0, - 0.7, 0, 8 ), drum( 0.175, 0.05, 0x3c342c, 0, 1.03, 0, 8 ) ] ),
		// (Its middle hangs 0.4 m under the deck, on two chains.)
		tyre: mergeGeometries( [ ring( 0.33, 0.14, RUBBER, 0, - 0.42, 0.14 ), box( 0.03, 0.42, 0.03, STEEL, - 0.16, - 0.36, 0.05 ), box( 0.03, 0.42, 0.03, STEEL, 0.16, - 0.36, 0.05 ) ] ),
		ladder: mergeGeometries( [
			box( 0.05, 3.1, 0.05, 0xd9a520, - 0.22, - 2.2, 0.1 ), box( 0.05, 3.1, 0.05, 0xd9a520, 0.22, - 2.2, 0.1 ),
			...[ - 1.9, - 1.6, - 1.3, - 1, - 0.7, - 0.4, - 0.1 ].map( y => box( 0.42, 0.04, 0.04, STEEL, 0, y, 0.1 ) ),
			box( 0.05, 0.05, 0.4, 0xd9a520, - 0.22, 0.87, - 0.08 ), box( 0.05, 0.05, 0.4, 0xd9a520, 0.22, 0.87, - 0.08 ),
		] ),
		bollard: mergeGeometries( [ drum( 0.26, 0.05, IRON, 0, 0, 0, 12 ), drum( 0.15, 0.42, IRON, 0, 0.05, 0, 12 ), drum( 0.24, 0.13, 0xd9a520, 0, 0.45, 0, 12 ), part( new TorusGeometry( 0.18, 0.035, 6, 14 ).rotateX( Math.PI / 2 ), ROPE, 0, 0.14, 0 ) ] ),
		lamp: mergeGeometries( [
			drum( 0.13, 0.3, IRON, 0, 0, 0, 10 ), drum( 0.055, 3.6, IRON, 0, 0.3, 0, 8 ), drum( 0.17, 0.06, IRON, 0, 3.88, 0, 10 ),
			part( new SphereGeometry( 0.19, 10, 8 ), 0xfff3d2, 0, 4.1, 0 ), drum( 0.13, 0.06, IRON, 0, 4.26, 0, 10 ),
		] ),
		crabpots: mergeGeometries( [ ...pot( - 0.47, 0, 0 ), ...pot( 0.47, 0, 0.05 ), ...pot( - 0.42, 0.36, 0.04 ), ...pot( 0.5, 0.36, - 0.02 ), ...pot( 0.02, 0.72, 0 ) ] ),
		crates: mergeGeometries( [ box( 0.8, 0.3, 0.55, 0xffffff, 0, 0, 0 ), box( 0.7, 0.02, 0.45, 0x55585a, 0, 0.3, 0 ), box( 0.8, 0.3, 0.55, 0xf0f0f0, 0.03, 0.32, 0.03 ), box( 0.7, 0.02, 0.45, 0x55585a, 0.03, 0.62, 0.03 ), box( 0.8, 0.3, 0.55, 0xe2e2e2, 0.9, 0, 0.05 ), box( 0.7, 0.03, 0.45, 0xdfe9ee, 0.9, 0.29, 0.05 ) ] ),
		rope: mergeGeometries( [ 0, 1, 2 ].map( k => part( new TorusGeometry( 0.3 - k * 0.035, 0.05, 5, 14 ).rotateX( Math.PI / 2 ), k % 2 ? 0xa98f60 : ROPE, 0, 0.05 + k * 0.08, 0 ) ).concat( part( new CylinderGeometry( 0.2, 0.2, 0.02, 10 ), 0x8b7550, 0, 0.02, 0 ) ) ),
	};

}

/**
 * @param group, cells harbour.js's: what's drawn, and the squares it shows by distance
 * @param floats the narrow piers: { p: [ Vector2 ], width }
 * @param edges the wider piers' sides over the water, a piece every 2.4 m or so, in order:
 *   { pier, x, y (just in from the edge), nx, ny (outwards), heading (along),
 *   deep (whether the deck goes on a car's width in from there) }
 * @param clear ( x, y, float ) => false where something else is (another pier, a building, land)
 * @param open ( x, y ) => false on a street over the pier, or in the hand-made block
 */
export function buildDocks( group, cells, { floats, edges, clear, open } ) {

	const material = new MeshLambertMaterial( { vertexColors: true } );
	const copies = {}, spots = {}, count = {}, posts = [];
	for ( const [ kind, geometry ] of Object.entries( kit() ) ) {

		copies[ kind ] = new Copies( geometry, material, CELL );
		count[ kind ] = 0;

	}

	for ( const kind of [ 'dockpost', 'dockbox', 'lifering', 'crabpots', 'crates' ] ) copies[ kind ].smash = kind;
	const put = ( kind, x, y, height, heading, hex = WHITE, size = 1 ) => {

		copies[ kind ].add( x, height, y, heading, 0, size, size, size, hex );
		count[ kind ] ++;
		// (One here and there, for a look.)
		if ( count[ kind ] % 40 === 1 ) ( spots[ kind ] ??= [] ).push( [ Math.round( x ), Math.round( y ), + heading.toFixed( 2 ) ] );

	};

	// --- the floats ----------------------------------------------------------------------
	for ( const [ index, float ] of floats.entries() ) {

		if ( float.width > 4.5 ) continue;
		let run = 0;
		for ( let i = 0; i < float.p.length - 1; i ++ ) {

			const a = float.p[ i ], b = float.p[ i + 1 ], length = a.distanceTo( b );
			if ( length < 5 ) continue;
			const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
			// (Half way between harbour.js's berths, which are 4.6 m apart from 3 m along.)
			for ( let d = 5.3; d < length - 0.5; d += 4.6, run ++ ) for ( const side of [ - 1, 1 ] ) {

				const n = index * 97 + run * 5 + side, nx = uy * side, ny = - ux * side, out = Math.atan2( nx, ny );
				const at = off => [ a.x + ux * d + nx * off, a.y + uy * d + ny * off ];
				const outside = at( float.width / 2 + 0.24 );
				if ( ! clear( ...outside, float ) || ! open( ...outside ) ) continue;
				put( 'cleat', ...at( float.width / 2 - 0.14 ), DECK, Math.atan2( ux, uy ) );
				if ( ( run + ( side > 0 ? 1 : 0 ) ) % 3 === 0 ) {

					const height = rand( n, 1 ) * 0.5;
					put( 'piling', ...outside, - height, 0 );
					if ( rand( n, 2 ) < 0.22 ) put( 'gull', ...outside, 3.6 - height, rand( n, 3 ) * 6.283 );

				}

				// (Nothing in the way of the ramp off a float's end: stunts.js.)
				if ( d < 14 && i === 0 || d > length - 14 && i === float.p.length - 2 ) continue;
				if ( ( run + ( side > 0 ? 0 : 1 ) ) % 2 === 0 ) { const post = at( float.width / 2 - 0.32 ); put( 'dockpost', ...post, DECK, out ); posts.push( post ); }
				else if ( rand( n, 4 ) < 0.28 ) put( 'dockbox', ...at( float.width / 2 - 0.5 ), DECK, Math.atan2( ux, uy ) );
				else if ( rand( n, 5 ) < 0.12 ) put( 'lifering', ...at( float.width / 2 - 0.3 ), DECK, out + Math.PI );

			}

		}

	}

	// --- the piers and wharves ------------------------------------------------------------
	let k = 0, pier = null;
	for ( const [ i, edge ] of edges.entries() ) {

		if ( edge.pier !== pier ) {

			pier = edge.pier;
			k = 0;

		}

		k ++;
		const { x, y, nx, ny } = edge, out = Math.atan2( nx, ny );
		const at = off => [ x + nx * off, y + ny * off ];
		// (Some are working wharves, some are for walking along.)
		const working = rand( pier, 11 ) < 0.5, tyres = working || rand( pier, 12 ) < 0.3;
		if ( k % 2 ) put( 'fender', ...at( 0.3 ), - rand( i, 1 ) * 0.12, 0 );
		else if ( k % 16 === 8 ) put( 'ladder', ...at( 0.14 ), DECK, out );
		else if ( tyres ) put( 'tyre', ...at( 0.13 ), DECK, out );
		// On the deck, in from the handrail, where the deck goes on that far.
		if ( ! edge.deep || ! open( ...at( - 1.2 ) ) ) continue;
		if ( k % 6 === 3 ) put( 'bollard', ...at( - 0.4 ), DECK, out );
		if ( k % 10 === 5 ) put( 'lamp', ...at( - 0.55 ), DECK, 0 );
		if ( k % 24 === 12 ) put( 'lifering', ...at( - 0.3 ), DECK, out + Math.PI );
		if ( ! working ) continue;
		const roll = rand( i, 2 );
		if ( k % 5 === 1 && roll < 0.35 ) put( 'crabpots', ...at( - 1.15 ), DECK, out + ( rand( i, 3 ) - 0.5 ) * 0.3, POTS[ i % POTS.length ] );
		else if ( k % 5 === 1 && roll < 0.6 ) put( 'crates', ...at( - 1.05 ), DECK, out + ( rand( i, 3 ) - 0.5 ) * 0.4, CRATES[ i % CRATES.length ] );
		else if ( k % 5 === 2 && roll < 0.4 ) put( 'rope', ...at( - 0.8 ), DECK, roll * 9 );

	}

	const tall = new Set( [ 'piling', 'fender', 'lamp', 'tyre' ] );
	for ( const [ kind, list ] of Object.entries( copies ) ) list.build( group, cells, tall.has( kind ), tall.has( kind ) ? TALL_TO : SMALL_TO );
	// (posts: where the power posts are, for the boats' leads.)
	return { count, spots, posts };

}
