import { Group, MeshBasicMaterial } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';

// What truck-yards-plan.js puts out on the works' ground: box trailers and reefers on their legs, empty containers piled up,
// lumber in wrapped packs, pipe on bearers, steel beams, and concrete blocks. Each a shape with a plainer one for further off.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const NEAR = TOUCH ? 40 : 85, SEEN = TOUCH ? 220 : 560;
const WHITE = 0xffffff, DARK = 0x2a2c2e, BLACK = 0x18191b, STEEL = 0x9a9fa2, TIMBER = 0xc6a676, GREY = 0xb9bcbd;
// A lengthwise round: pipe, seen from its end as a hole.
function pipe( s, x, y, r, z0, z1, hex, n, bore ) {

	const at = ( i, z, k = 1 ) => { const a = i / n * Math.PI * 2; return [ x + Math.sin( a ) * r * k, y + Math.cos( a ) * r * k, z ]; };
	for ( let i = 0; i < n; i ++ ) { const a = ( i + 0.5 ) / n * Math.PI * 2; s.face( [ at( i, z1 ), at( i + 1, z1 ), at( i + 1, z0 ), at( i, z0 ) ], hex, 0.3, [ Math.sin( a ), Math.cos( a ), 0 ] ); }
	for ( const [ z, e ] of [ [ z0, - 1 ], [ z1, 1 ] ] ) { const own = s.own; s.own = true; s.face( Array.from( { length: n }, ( _, i ) => at( i, z + e * 0.005, bore ) ), 0x1f2022, 0, [ 0, 0, e ] ); s.own = own; if ( n > 6 ) for ( let i = 0; i < n; i ++ ) s.face( [ at( i, z ), at( i + 1, z ), at( i + 1, z, bore ), at( i, z, bore ) ], hex, 0, [ 0, 0, e ] ); }

}

const MAKE = {
	// A 53-foot trailer, its doors at -z: sorts 0 a dry van, 1 a reefer with its cooler on the nose, 2 a flat deck with nothing on it.
	trailer( s, fine ) {

		const w = 1.3, z = 7.3, y0 = 1.15, y1 = 4.1;
		for ( const sort of [ 0, 1 ] ) {

			s.only( sort );
			s.block( - w, w, y0, y1, - z, z, WHITE, { sides: 'lrtbnf', stone: 0.25 } );
			if ( ! fine ) continue;
			s.own = true;
			for ( const x of [ - 1, 1 ] ) { s.block( x > 0 ? w : - w - 0.03, x > 0 ? w + 0.03 : - w, y0 - 0.06, y0 + 0.12, - z, z, GREY, { sides: 'lrtb' } ); s.block( x > 0 ? w : - w - 0.03, x > 0 ? w + 0.03 : - w, y1 - 0.1, y1 + 0.02, - z, z, GREY, { sides: 'lrtb' } ); for ( let k = 0; k < 7; k ++ ) s.block( x > 0 ? w + 0.03 : - w - 0.035, x > 0 ? w + 0.035 : - w - 0.03, y0, y0 + 0.07, - z + 0.5 + k * 2.1, - z + 1 + k * 2.1, k % 2 ? 0xf0f0ee : 0xb3221d, { sides: 'lr' } ); }
			for ( const x of [ - 1.27, 0, 1.24 ] ) s.block( x, x + 0.03, y0, y1, - z - 0.02, - z, DARK, { sides: 'lrnf' } );
			for ( const x of [ - 0.95, - 0.35, 0.35, 0.95 ] ) s.block( x - 0.02, x + 0.02, y0 + 0.05, y1 - 0.1, - z - 0.06, - z - 0.02, STEEL, { sides: 'lrnf' } );
			s.block( - w, w, y0 - 0.05, y0 + 0.05, - z - 0.03, - z, 0xb3221d, { sides: 'nf' } );
			if ( sort ) { s.block( - 0.95, 0.95, y1 - 1.9, y1 - 0.15, z, z + 0.5, 0xe9eae8 ); s.block( - 0.75, 0.75, y1 - 1, y1 - 0.35, z + 0.5, z + 0.52, DARK, { sides: 'nf' } ); s.block( - 0.9, 0.9, y1 - 1.8, y1 - 1.15, z + 0.5, z + 0.515, 0x6d7275, { sides: 'nf' } ); }
			else for ( let k = 0; k < 9; k ++ ) for ( const x of [ - 1, 1 ] ) s.block( x > 0 ? w : - w - 0.012, x > 0 ? w + 0.012 : - w, y0 + 0.12, y1 - 0.1, - z + 0.9 + k * 1.6, - z + 0.94 + k * 1.6, 0xc9cccc, { sides: 'lr' } );
			s.own = false;

		}
		s.own = true;
		s.only( 2 );
		s.block( - w, w, y0 + 0.05, y0 + 0.2, - z, z, 0x7c6750, { sides: 'lrtbnf', stone: 0.5 } ); s.block( - w - 0.02, w + 0.02, y0 + 0.02, y0 + 0.16, - z - 0.02, z + 0.02, 0x8e9497, { sides: 'lrnf' } ); s.block( - 1.25, 1.25, y0 + 0.2, y0 + 1.35, z - 0.08, z, 0xb9bdbf );
		s.only();
		// (Sill, legs, wheels in two pairs, mudguard and the bar behind.)
		for ( const x of [ - 0.45, 0.45 ] ) s.block( x - 0.07, x + 0.07, 0.85, y0, - z + 0.3, fine ? z - 1 : - z + 4.4, BLACK, { sides: 'lrbnf' } );
		for ( const x of [ - 0.95, 0.95 ] ) { s.block( x - 0.07, x + 0.07, 0.06, y0, z - 3, z - 2.85, STEEL, { sides: 'lrnf' } ); if ( fine ) { s.block( x - 0.17, x + 0.17, 0, 0.07, z - 3.1, z - 2.75, STEEL ); s.angle( [ x, 0.5, z - 2.9 ], [ x, y0, z - 1.9 ], 0.05, 0.05, STEEL ); } }
		for ( const c of [ - z + 1.9, - z + 3.2 ] ) for ( const x of [ - 1, 1 ] ) {

			const n = fine ? 12 : 6, a = x * 1.27, b = x * 0.72, at = ( i, q, r = 0.51 ) => { const t = i / n * Math.PI * 2; return [ q, 0.52 + Math.cos( t ) * r, c + Math.sin( t ) * r ]; };
			for ( let i = 0; i < n; i ++ ) { const t = ( i + 0.5 ) / n * Math.PI * 2; s.face( [ at( i, a ), at( i + 1, a ), at( i + 1, b ), at( i, b ) ], BLACK, 0, [ 0, Math.cos( t ), Math.sin( t ) ] ); }
			s.face( Array.from( { length: n }, ( _, i ) => at( i, a ) ), BLACK, 0, [ x, 0, 0 ] );
			if ( fine ) s.face( Array.from( { length: n }, ( _, i ) => at( i, a + x * 0.008, 0.29 ) ), 0xc4c7c8, 0, [ x, 0, 0 ] );

		}
		if ( fine ) { s.block( - 1.15, 1.15, 0.5, 0.62, - z + 0.1, - z + 0.2, GREY ); for ( const x of [ - 0.6, 0.6 ] ) s.block( x - 0.05, x + 0.05, 0.6, y0, - z + 0.1, - z + 0.2, GREY, { sides: 'lrnf' } ); for ( const x of [ - 1, 1 ] ) s.block( x * 0.98 - 0.28, x * 0.98 + 0.28, 0.2, 0.95, - z + 1.2, - z + 1.22, BLACK ); }
		s.own = false;

	},
	// A forty-foot container, its doors at +z.
	box( s, fine ) {

		const w = 1.22, z = 6.1, y = 2.6;
		s.block( - w, w, 0.03, y, - z, z, WHITE, { sides: 'lrtnf', stone: 0.5 } );
		if ( ! fine ) return;
		for ( const x of [ - 1, 1 ] ) for ( let k = 0; k <= 20; k ++ ) { const at = - z + 0.3 + ( 2 * z - 0.6 ) * k / 20; s.block( x > 0 ? w : - w - 0.03, x > 0 ? w + 0.03 : - w, 0.2, y - 0.12, at - 0.1, at + 0.1, 0xdedede, { sides: 'lrnf' } ); }
		for ( const x of [ - 1, 1 ] ) for ( const e of [ - 1, 1 ] ) s.block( x > 0 ? w - 0.08 : - w - 0.04, x > 0 ? w + 0.04 : - w + 0.08, 0, y + 0.02, e > 0 ? z - 0.12 : - z - 0.03, e > 0 ? z + 0.03 : - z + 0.12, 0xc8c8c8 );
		s.own = true;
		for ( const x of [ - 0.85, - 0.4, 0.4, 0.85 ] ) s.block( x - 0.02, x + 0.02, 0.1, y - 0.1, z, z + 0.05, GREY, { sides: 'lrnf' } );
		s.block( - 0.015, 0.015, 0.1, y - 0.1, z, z + 0.02, BLACK, { sides: 'lrnf' } );
		for ( const x of [ - 1, 1 ] ) s.face( [ [ x * ( w + 0.036 ), y - 0.8, - 4.9 ], [ x * ( w + 0.036 ), y - 0.8, - 2.2 ], [ x * ( w + 0.036 ), y - 0.4, - 2.2 ], [ x * ( w + 0.036 ), y - 0.4, - 4.9 ] ], 0xd9dad6, 0.4, [ x, 0, 0 ] );
		s.own = false;

	},
	// Two packs of lumber side by side on bearers: sorts 0 and 1 wrapped in paper with the mill's print, 2 bare.
	lumber( s, fine ) {

		const z = 2.45;
		for ( const sort of [ 0, 1, 2 ] ) for ( const x of [ - 0.72, 0.72 ] ) {

			s.only( sort ); s.own = true;
			s.block( x - 0.64, x + 0.64, 0.1, 0.96, - z, z, sort === 2 ? 0xd2b07c : sort ? 0xe3e2dc : 0xf0efe9, { sides: 'lrtnf', stone: 0.35 } );
			// (Their ends: the boards' own, painted or plain, in courses; and the print along the side.)
			if ( fine ) { for ( const e of [ - 1, 1 ] ) { s.face( [ [ x - 0.62, 0.12, e * ( z + 0.01 ) ], [ x + 0.62, 0.12, e * ( z + 0.01 ) ], [ x + 0.62, 0.94, e * ( z + 0.01 ) ], [ x - 0.62, 0.94, e * ( z + 0.01 ) ] ], sort === 1 ? 0x2f6b56 : 0xcaa671, 0.3, [ 0, 0, e ] ); for ( let k = 1; k < 10; k ++ ) s.face( [ [ x - 0.62, 0.11 + k * 0.085, e * ( z + 0.014 ) ], [ x + 0.62, 0.11 + k * 0.085, e * ( z + 0.014 ) ], [ x + 0.62, 0.125 + k * 0.085, e * ( z + 0.014 ) ], [ x - 0.62, 0.125 + k * 0.085, e * ( z + 0.014 ) ] ], sort === 1 ? 0x1e4739 : 0x8a6c40, 0, [ 0, 0, e ] ); }
				if ( sort < 2 ) for ( const a of [ - 1.5, 0.4 ] ) s.face( [ [ x + Math.sign( x ) * 0.645, 0.4, a ], [ x + Math.sign( x ) * 0.645, 0.4, a + 1.1 ], [ x + Math.sign( x ) * 0.645, 0.66, a + 1.1 ], [ x + Math.sign( x ) * 0.645, 0.66, a ] ], sort ? 0x2f6b56 : 0x2f5f95, 0, [ Math.sign( x ), 0, 0 ] );
				else for ( let k = 1; k < 10; k ++ ) s.block( x - 0.645, x + 0.645, 0.1 + k * 0.086, 0.113 + k * 0.086, - z, z, 0x9c7c4c, { sides: 'lr' } ); }

		}
		s.only();
		for ( const a of fine ? [ - 1.7, 0, 1.7 ] : [] ) s.block( - 1.36, 1.36, 0, 0.1, a - 0.05, a + 0.05, TIMBER, { sides: 'lrnf' } );
		s.own = false;

	},
	// Pipe in a pile on bearers, chocked: seven on four on … by threes.
	pipe( s, fine ) {

		const r = 0.36, n = fine ? 10 : 6;
		for ( let row = 0; row < 3; row ++ ) for ( let i = 0; i < 5 - row; i ++ ) pipe( s, ( i - ( 4 - row ) / 2 ) * r * 2.02, 0.15 + r + row * r * 1.74, r, - 4.2, 4.2, WHITE, n, 0.84 );
		s.own = true; for ( const a of [ - 2.9, 0, 2.9 ] ) { s.block( - 2, 2, 0, 0.15, a - 0.08, a + 0.08, TIMBER ); if ( fine ) for ( const x of [ - 1.9, 1.9 ] ) s.block( x - 0.09, x + 0.09, 0.15, 0.42, a - 0.1, a + 0.1, TIMBER ); } s.own = false;

	},
	// Steel beams on bearers, two rows high.
	steel( s, fine ) {

		for ( let row = 0; row < 2; row ++ ) {

			const y = 0.15 + row * 0.58;
			for ( let i = 0; i < 6 - row; i ++ ) { const x = ( i - ( 5 - row ) / 2 ) * 0.52, z = 4.4 - ( i * 7 % 3 ) * 0.35; if ( fine ) { s.block( x - 0.16, x + 0.16, y, y + 0.03, - 4.4, z, WHITE, { stone: 0.5 } ); s.block( x - 0.16, x + 0.16, y + 0.4, y + 0.43, - 4.4, z, WHITE, { stone: 0.5 } ); s.block( x - 0.02, x + 0.02, y + 0.03, y + 0.4, - 4.4, z, 0xdcdcdc, { sides: 'lrnf' } ); } else s.block( x - 0.16, x + 0.16, y, y + 0.43, - 4.4, z, 0xe4e4e4, { sides: 'lrtnf', stone: 0.5 } ); }
			s.own = true; for ( const a of [ - 3, 0, 3 ] ) s.block( - 1.6, 1.6, y - 0.15, y, a - 0.07, a + 0.07, TIMBER ); s.own = false;

		}

	},
	// Concrete blocks with a key along the top, three end to end.
	block( s, fine ) {

		for ( const k of [ - 1, 0, 1 ] ) { const a = k * 1.27; s.block( - 0.38, 0.38, 0, 0.76, a - 0.61, a + 0.61, WHITE, { sides: 'lrtnf', stone: 0.8 } ); s.block( 0.42, 1.18, 0, 0.76, a - 0.59, a + 0.63, 0xf0f0f0, { sides: 'lrtnf', stone: 0.8 } ); if ( fine ) for ( const x of [ 0, 0.8 ] ) s.block( x - 0.12, x + 0.12, 0.76, 0.84, a - 0.45, a + 0.45, 0xe6e6e6, { stone: 0.6 } ); }

	},
};
const PAINT = {
	trailer: [ 0xf2f2ef, 0xf2f2ef, 0xe9eae7, 0xf4f3ee, 0xdcdedd, 0xe6e4da, 0x2e5d94, 0xb04a2c, 0x3c6e52, 0xd8a63a ],
	box: [ 0x8a3b2a, 0x8a3b2a, 0x2c5a86, 0x35694c, 0xb8b6ae, 0xc9702c, 0x6d7478, 0x7b2f33, 0x2b7a86, 0x9d9a90 ],
	lumber: [ WHITE ], pipe: [ 0x5b5f61, 0x5d8a6a, 0x3f5f86, 0xa9aaa4, 0x6e4a38 ], steel: [ 0x7a4636, 0x8c5340, 0x6c6e70, 0x9a5a40 ], block: [ 0xb5b2a8, 0xa5a39b, 0xc0bcb0 ],
};
// How high a layer is, and how wide and long to run into (m).
const BULK = { trailer: [ 4.1, 1.3, 7.3 ], box: [ 2.61, 1.24, 6.1 ], lumber: [ 0.97, 1.36, 2.45 ], pipe: [ 2.1, 1.75, 4.2 ], steel: [ 1.2, 1.5, 4.4 ], block: [ 0.78, 0.8, 1.9 ] };

let kit = null;
/** @returns { kind: { near, far, triangles: [ near, far ] } } */
export const truckYardShapes = () => kit ??= Object.fromEntries( Object.entries( MAKE ).map( ( [ kind, make ] ) => {

	const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); make( s, fine ); return s; } );
	return [ kind, { near: near.geometry(), far: far.geometry(), triangles: [ near.triangles, far.triangles ] } ];

} ) );

/** @param list planTruckYards()'s. @returns (a part at a time) { group, solid (what's run into), count, update( camera ) }, or null */
export function* truckYardParts( list ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], shapes = truckYardShapes(), count = {}, solid = new Solid();
	group.name = 'truck yards';
	for ( const kind of Object.keys( MAKE ) ) {

		const some = list.filter( one => one.kind === kind );
		if ( ! some.length ) continue;
		count[ kind ] = some.length;
		const copies = new FrontCopies( shapes[ kind ].near, { plain: shapes[ kind ].far, near: NEAR } ), [ high, wide, long ] = BULK[ kind ], paint = PAINT[ kind ];
		for ( const { at: [ e, n ], heading, y, pile, seed } of some ) {

			const flat = kind === 'trailer' && seed > 0.86, sort = kind === 'trailer' ? flat ? 2 : seed * 97 % 1 < 0.25 ? 1 : 0 : kind === 'lumber' ? Math.floor( seed * 31 % 1 * 3 ) : 0;
			for ( let k = 0; k < pile; k ++ ) { const luck = ( seed * ( 13 + k * 7.3 ) ) % 1; copies.add( e, y + k * high, n, heading + ( luck - 0.5 ) * 0.02, 0, 1, 1, 1, paint[ Math.floor( luck * paint.length ) ], sort ); }
			solid.box( e, n, y - 0.1, y + ( flat ? 1.4 : high * pile ), { x: Math.sin( heading ), y: Math.cos( heading ) }, long, wide, kind === 'lumber' ? 0xd8c8a4 : paint[ 0 ] );

		}
		yield* copies.building( group, cells, 'near', SEEN );

	}
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	const hard = new Group(), mesh = solid.mesh( new MeshBasicMaterial(), 'yard goods' );
	hard.name = 'yard goods'; mesh.visible = false; hard.add( mesh );
	return { group, solid: hard, count, update( camera ) { showCells( cells, camera ); } };

}
