import { BufferAttribute, BufferGeometry, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { Solid } from './district.js';
import { FrontCopies, Shape, showCells } from './front-kit.js';
import { BAY, DEEP } from './driving-range-plan.js';

// A golf driving range (driving-range-plan.js says where each part is): its row of bays, each a mat, a basket of balls and a screen
// to the next, under a roof of its own or two floors of them; nets on tall poles; boards of how far it is; the balls out on the
// grass and the caged cart that picks them up. A car stops at a pole, a net, the back of the bays and the cart.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const WHITE = 0xffffff, CONCRETE = 0xb3b1aa, MAT = 0x3c7a4a, WOOD = 0xa99a84, STEEL = 0x8d979c, ROOF = 0x5d6b66, GREEN = 0x3f7f67, PALE = 0xdfe3de, DARK = 0x33383a, RED = 0xc43a2e;

// The figures on a board, each of its strokes: [ x0, x1, y0, y1 ] in a cell one wide and two high.
const STROKES = { a: [ 0, 1, 1.76, 2 ], b: [ 0.76, 1, 1, 2 ], c: [ 0.76, 1, 0, 1 ], d: [ 0, 1, 0, 0.24 ], e: [ 0, 0.24, 0, 1 ], f: [ 0, 0.24, 1, 2 ], g: [ 0, 1, 0.88, 1.12 ] };
const FIGURES = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 5: 'afgcd' };

// A bay, played toward +z: how high its floor is, and whether it's the upper one.
function bay( s, fine, y, tower ) {

	const w = BAY / 2;
	s.block( - w, w, y + 0.01, y + 0.07, 0.1, 1.7, MAT, { sides: 'lrtnf' } );
	// (A lower screen each side, a basket of balls, a bag on its stand, a seat at the back.)
	s.block( w - 0.04, w + 0.04, y + 0.05, y + 1.15, - 0.4, 1.2, tower ? PALE : WOOD, { sides: 'lrtnf' } );
	s.block( - 0.95, - 0.6, y, y + 0.34, 1, 1.35, DARK, { sides: 'lrnf' } ); s.face( [ [ - 0.93, y + 0.33, 1.02 ], [ - 0.62, y + 0.33, 1.02 ], [ - 0.62, y + 0.33, 1.33 ], [ - 0.93, y + 0.33, 1.33 ] ], 0xf4f4ee );
	if ( ! fine ) return;
	s.block( - 1.1, 0.5, y + 0.38, y + 0.46, - 1.9, - 1.45, WOOD, { sides: 'lrtbnf' } ); for ( const x of [ - 1, 0.35 ] ) s.block( x, x + 0.08, y, y + 0.38, - 1.85, - 1.5, STEEL, { sides: 'lrnf' } );
	s.only( ...tower ? [ 1 ] : [ 0 ] ); s.bar( [ 0.9, y, - 0.5 ], [ 0.98, y + 0.95, - 0.8 ], 0.3, 0.3, y > 1 ? 0x2b4f86 : 0x8c2f2a );
	for ( const k of [ 0, 1, 2 ] ) s.bar( [ 0.9 + k * 0.06, y + 0.9, - 0.8 ], [ 0.9 + k * 0.09, y + 1.2 + k * 0.05, - 0.9 ], 0.03, 0.03, 0xc8ced1 );
	s.bar( [ 0, y + 0.07, 1.4 ], [ 0, y + 0.13, 1.4 ], 0.03, 0.03, 0xe08a2c );


}

const MAKE = {
	// Sort 0 under a roof of its own, 1 on two floors, 2 the mat alone (the map has the building).
	bays( s, fine ) {

		const w = BAY / 2, b = - DEEP / 2, f = DEEP / 2;
		s.own = true;
		s.only( 0, 1, 2 ); s.block( - w, w, - 1.4, 0.02, b, f - 0.6, CONCRETE, { sides: 'lrtnf' } );
		s.only( 0, 2 ); bay( s, fine, 0.02, false ); s.only( 1 ); bay( s, fine, 0.02, true ); s.only( 1 ); bay( s, fine, 3.12, true );
		// (A shed's roof, higher in front, on posts, boarded behind.)
		s.only( 0 ); s.block( - w, w, 0, 2.5, b, b + 0.1, WOOD, { sides: 'lrnf' } );
		s.face( [ [ - w, 2.5, b - 0.3 ], [ w, 2.5, b - 0.3 ], [ w, 3.25, f - 0.5 ], [ - w, 3.25, f - 0.5 ] ], ROOF ); s.face( [ [ - w, 2.42, b - 0.3 ], [ w, 2.42, b - 0.3 ], [ w, 3.15, f - 0.5 ], [ - w, 3.15, f - 0.5 ] ], 0xcfc8ba ); s.block( - w, w, 3.0, 3.28, f - 0.56, f - 0.48, WOOD, { sides: 'lrtbnf' } );
		s.block( w - 0.08, w + 0.08, 0, 3.05, 1.2, 1.36, WOOD, { sides: 'lrnf' } );
		s.only( 1 ); s.block( - w, w, 0, 6.3, b, b + 0.14, PALE, { sides: 'lrnf' } ); s.block( - w, w, 2.86, 3.12, b, f - 0.6, CONCRETE, { sides: 'lrtbnf' } ); s.block( - w, w, 6.2, 6.5, b - 0.3, f - 0.1, GREEN, { sides: 'lrtbnf' } );
		s.block( w - 0.1, w + 0.1, 0, 6.2, 1.25, 1.45, GREEN, { sides: 'lrnf' } ); s.block( - w, w, 2.8, 3.3, f - 0.66, f - 0.56, GREEN, { sides: 'lrtbnf' } );
		if ( fine ) { s.block( - w, w, 2.74, 2.8, - 0.2, 0, 0xfff3d6, { sides: 'bnflr' } ); s.block( - w, w, 6.12, 6.2, - 0.2, 0, 0xfff3d6, { sides: 'bnflr' } ); }
		s.only(); s.own = false;

	},
	// A pole one metre high, stretched to its own.
	pole( s, fine ) { s.turned( 0, 0, [ [ 0.24, 0 ], [ 0.15, 1 ] ], WHITE, { sides: fine ? 8 : 5 } ); },
	// Its wires, one metre along, at their shares of its height.
	wire( s, fine ) { for ( const y of fine ? [ 0.998, 0.66, 0.33, 0.01 ] : [ 0.998 ] ) s.bar( [ 0, y, - 0.5 ], [ 0, y, 0.5 ], 0.045, fine ? 0.004 : 0.006, DARK ); },
	board( s ) {

		s.own = true;
		for ( const x of [ - 0.95, 0.95 ] ) s.block( x - 0.05, x + 0.05, - 0.3, 1.1, - 0.04, 0.06, STEEL, { sides: 'lrnf' } );
		s.block( - 1.3, 1.3, 0.75, 2.05, 0, 0.07, WHITE, { sides: 'lrtbnf' } );
		for ( let k = 1; k <= 6; k ++ ) {

			// (Read from the bays, looking along +z, where +x is to the left.)
			s.only( k - 1 );
			const text = String( k * 50 ), wide = 0.46, gap = 0.2, whole = text.length * wide + ( text.length - 1 ) * gap;
			[ ...text ].forEach( ( figure, i ) => { for ( const stroke of FIGURES[ figure ] ) { const [ x0, x1, y0, y1 ] = STROKES[ stroke ], left = whole / 2 - i * ( wide + gap ), at = x => left - x * wide, up = y => 0.94 + y * 0.46; s.face( [ [ at( x0 ), up( y0 ), - 0.012 ], [ at( x1 ), up( y0 ), - 0.012 ], [ at( x1 ), up( y1 ), - 0.012 ], [ at( x0 ), up( y1 ), - 0.012 ] ], k % 2 ? 0x1f5c3c : RED, 0, [ 0, 0.3, - 1 ] ); } } );

		}
		s.only(); s.own = false;

	},
	// A dozen balls as they came down.
	balls( s ) { for ( let k = 0; k < 12; k ++ ) { const a = k * 2.4, r = 0.3 + ( k * 0.618 % 1 ) * 2.1, x = Math.cos( a ) * r, z = Math.sin( a ) * r, b = 0.034; s.block( x - b, x + b, 0, b * 2, z - b, z + b, WHITE, { sides: 'lrtnf' } ); } },
	cart( s, fine ) {

		s.own = true;
		for ( const [ x, z, r ] of [ [ - 0.75, - 0.95, 0.42 ], [ 0.75, - 0.95, 0.42 ], [ - 0.7, 0.85, 0.3 ], [ 0.7, 0.85, 0.3 ] ] ) for ( let k = 0, n = fine ? 10 : 6; k < n; k ++ ) { const p = ( t, w ) => [ x + w, r + Math.sin( t ) * r, z + Math.cos( t ) * r ], a = k / n * 6.2832, c = ( k + 1 ) / n * 6.2832; s.face( [ p( a, - 0.13 ), p( c, - 0.13 ), p( c, 0.13 ), p( a, 0.13 ) ], DARK ); for ( const w of [ - 0.13, 0.13 ] ) s.face( [ [ x + w, r, z ], p( a, w ), p( c, w ) ], 0x55595b ); }
		s.block( - 0.55, 0.55, 0.45, 1.05, - 0.1, 1.35, 0x2f7d3a, { sides: 'lrtnf' } ); s.block( - 0.6, 0.6, 0.45, 0.65, - 1.3, 0, DARK, { sides: 'lrtnf' } ); s.block( - 0.3, 0.3, 0.65, 0.95, - 1, - 0.5, DARK, { sides: 'lrtnf' } ); s.block( - 0.3, 0.3, 0.95, 1.4, - 1.1, - 0.98, DARK, { sides: 'lrtnf' } );
		// (A cage all round whoever drives it.)
		for ( const x of [ - 0.72, 0.72 ] ) { for ( const z of fine ? [ - 1.25, - 0.85, - 0.45, - 0.05, 0.3 ] : [ - 1.25, 0.3 ] ) s.bar( [ x, 0.6, z ], [ x, 2, z ], 0.05, 0.05, STEEL ); for ( const y of fine ? [ 1, 1.4, 1.75 ] : [ 1.4 ] ) s.bar( [ x, y, - 1.25 ], [ x, y, 0.3 ], 0.03, 0.03, STEEL ); }
		s.block( - 0.76, 0.76, 2, 2.06, - 1.3, 0.36, PALE, { sides: 'lrtbnf' } );
		// (The gang of discs it pushes, and its baskets, white with what it's picked up.)
		for ( const x of fine ? [ - 1.7, - 1.3, - 0.9, - 0.5, - 0.1, 0.3, 0.7, 1.1, 1.5 ] : [ - 1.5, 0, 1.4 ] ) s.block( x, x + 0.08, 0.03, 0.5, 1.75, 2.25, RED, { sides: 'lrtnf' } );
		s.block( - 1.8, 1.7, 0.24, 0.3, 1.95, 2.03, STEEL, { sides: 'lrtnf' } ); for ( const x of [ - 1.2, - 0.05, 1.1 ] ) { s.block( x - 0.45, x + 0.45, 0.35, 0.72, 1.42, 1.78, STEEL, { sides: 'lrnf' } ); s.face( [ [ x - 0.43, 0.68, 1.44 ], [ x + 0.43, 0.68, 1.44 ], [ x + 0.43, 0.68, 1.76 ], [ x - 0.43, 0.68, 1.76 ] ], WHITE ); }
		s.own = false;

	},
};

const kits = new Map();
export function rangeShapes( kind ) {

	if ( ! kits.has( kind ) ) { const [ near, far ] = [ ! TOUCH, false ].map( fine => { const s = new Shape(); MAKE[ kind ]( s, fine ); return s; } ); kits.set( kind, { near: near.geometry(), far: far.geometry(), triangles: near.triangles } ); }
	return kits.get( kind );

}

// A net's mesh: one knot of it, over and over; far off it's the haze of them all.
let net = null;
function netMaterial( hex ) {

	if ( ! net ) {

		const size = 16, data = new Uint8Array( size * size * 4 ).fill( 255 );
		for ( let y = 0; y < size; y ++ ) for ( let x = 0; x < size; x ++ ) data[ ( y * size + x ) * 4 + 3 ] = x < 2 || y < 2 ? 190 : 0;
		net = new DataTexture( data, size, size );
		Object.assign( net, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, colorSpace: SRGBColorSpace, needsUpdate: true } );

	}
	return new MeshLambertMaterial( { color: hex, map: net, transparent: true, depthWrite: false, side: 2 } );

}

/** @param list planRanges()'s, at( e, n ) the ground's height, sort rangeSort()'s. @returns (a part at a time) { group, solid, count, update( camera ) }, or null */
export function* drivingRangeParts( list, at, sort = 'open' ) {

	if ( ! list.length ) return null;
	const group = new Group(), cells = [], solid = new Solid(), tower = sort === 'tower', of = ( kind, near ) => new FrontCopies( rangeShapes( kind ).near, { plain: rangeShapes( kind ).far, near } );
	group.name = 'driving ranges';
	const bays = of( 'bays', 60 ), poles = of( 'pole', 60 ), wires = of( 'wire', 120 ), boards = of( 'board', 60 ), balls = of( 'balls', 30 ), carts = of( 'cart', 60 );
	const spots = [], normals = [], uv = [];
	for ( const one of list ) {

		const { heading } = one, dir = { x: Math.sin( heading ), y: Math.cos( heading ) }, across = { x: - dir.y, y: dir.x };
		// (The bays all on one level, the highest ground under them.)
		const floor = Math.max( ...one.bays.map( b => at( ...b.at ) ) ) + 0.06;
		for ( const { at: [ x, y ] } of one.bays ) {

			bays.add( x, floor, y, heading, 0, 1, 1, 1, WHITE, one.huts ? tower ? 1 : 0 : 2 );
			if ( one.huts ) solid.box( x - dir.x * ( DEEP / 2 - 0.1 ), y - dir.y * ( DEEP / 2 - 0.1 ), floor - 1, floor + ( tower ? 6.4 : 2.6 ), across, BAY / 2, 0.12, WHITE );

		}
		for ( const { at: [ x, y ], high } of one.poles ) { const low = at( x, y ) - 0.3; poles.add( x, low, y, 0, 0, 1, high + 0.3, 1, tower ? GREEN : 0x7d6a55 ); solid.box( x, y, low, low + high, { x: 1, y: 0 }, 0.2, 0.2, WHITE ); }
		for ( const { a, b, high } of one.nets ) {

			const ya = at( ...a ), yb = at( ...b ), long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), x = ( a[ 0 ] + b[ 0 ] ) / 2, y = ( a[ 1 ] + b[ 1 ] ) / 2, ux = ( b[ 0 ] - a[ 0 ] ) / long, uy = ( b[ 1 ] - a[ 1 ] ) / long, run = Math.hypot( long, yb - ya );
			wires.add( x, ( ya + yb ) / 2, y, Math.atan2( ux, uy ), Math.atan2( yb - ya, long ), 1, high, run, WHITE );
			solid.box( x, y, Math.min( ya, yb ), Math.max( ya, yb ) + high, { x: ux, y: uy }, long / 2, 0.05, WHITE );
			const q = [ [ - a[ 0 ], ya, a[ 1 ], 0, 0 ], [ - b[ 0 ], yb, b[ 1 ], long, 0 ], [ - b[ 0 ], yb + high, b[ 1 ], long, high ], [ - a[ 0 ], ya + high, a[ 1 ], 0, high ] ];
			for ( const k of [ 0, 1, 2, 0, 2, 3 ] ) { spots.push( q[ k ][ 0 ], q[ k ][ 1 ], q[ k ][ 2 ] ); normals.push( uy * 0.6, 0.8, ux * 0.6 ); uv.push( q[ k ][ 3 ] / 0.32, q[ k ][ 4 ] / 0.32 ); }

		}
		for ( const { at: [ x, y ], n } of one.boards ) { boards.add( x, at( x, y ), y, heading, 0, 1, 1, 1, WHITE, n - 1 ); solid.box( x, y, at( x, y ), at( x, y ) + 2, across, 1.3, 0.06, WHITE ); }
		for ( const { at: [ x, y ], turn } of one.balls ) balls.add( x, at( x, y ) + 0.03, y, turn, 0, 1, 1, 1, WHITE );
		if ( one.cart ) { const { at: [ x, y ], heading: way } = one.cart; carts.add( x, at( x, y ), y, way, 0, 1, 1, 1, WHITE ); solid.box( x, y, at( x, y ), at( x, y ) + 2, { x: Math.sin( way ), y: Math.cos( way ) }, 1.6, 0.8, WHITE ); }
		yield;

	}
	for ( const [ copies, shadow, range ] of [ [ bays, true, 420 ], [ poles, 'near', 900 ], [ wires, false, 420 ], [ boards, 'near', 320 ], [ balls, false, 90 ], [ carts, 'near', 320 ] ] ) yield* copies.building( group, cells, shadow, TOUCH ? range * 0.6 : range );
	for ( const mesh of group.children ) Object.assign( mesh.userData, { square: true, flat: ! mesh.castShadow, clear: true } );
	if ( spots.length ) {

		const sheet = new BufferGeometry();
		sheet.setAttribute( 'position', new BufferAttribute( new Float32Array( spots ), 3 ) ); sheet.setAttribute( 'normal', new BufferAttribute( new Float32Array( normals ), 3 ) ); sheet.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
		const mesh = new Mesh( sheet, netMaterial( tower ? 0x4f8f74 : 0x3b403f ) );
		mesh.name = 'range nets'; mesh.renderOrder = 2; Object.assign( mesh.userData, { square: true, flat: true, clear: true } );
		group.add( mesh );

	}
	const hard = new Group(), mesh = solid.mesh( new MeshBasicMaterial(), 'driving ranges' );
	hard.name = 'driving ranges'; mesh.visible = false; hard.add( mesh );
	return { group, solid: hard, count: { ranges: list.length, bays: bays.count, nets: wires.count, boards: boards.count }, update( camera ) { showCells( cells, camera ); } };

}
