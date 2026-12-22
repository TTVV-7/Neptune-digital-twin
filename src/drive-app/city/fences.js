import { BoxGeometry, BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three';
import { LEAVES } from './foliage.js';
import { hedge as leafyHedge } from './bushes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The yards' fences, walls and hedges as real shapes (district.js placed them as plain boxes):
// a fence panel's pickets, boards, bars or slats with its posts, a wall with its coping, a hedge
// that's clipped square or grown lumpy. Each is one panel in a unit space: across (x) in metres,
// up (y) 0..1 of its height, along (z) -0.5..0.5 of its length, so district.js's Copies scale it
// to the piece as they did the box. Vertex colours shade board from board and top from bottom;
// the copy's own colour paints the whole.

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// A box from x0..x1, y0..y1, z0..z1 in one shade, without its bottom (nothing sees it).
function part( x0, x1, y0, y1, z0, z1, shade = 1 ) {

	const g = new BoxGeometry( x1 - x0, y1 - y0, z1 - z0 ).translate( ( x0 + x1 ) / 2, ( y0 + y1 ) / 2, ( z0 + z1 ) / 2 );
	// Drop the bottom face (BoxGeometry's faces: +x, -x, +y, -y, +z, -z, 6 indices each).
	const index = Array.from( g.index.array );
	index.splice( 18, 6 );
	g.setIndex( index );
	const flat = g.toNonIndexed();
	flat.deleteAttribute( 'uv' );
	const n = flat.attributes.position.count;
	flat.setAttribute( 'color', new Float32BufferAttribute( new Array( n * 3 ).fill( shade ), 3 ) );
	return flat;

}

// A picket with a pointed top, its front and back pentagons and its sides and two roof slopes.
function picket( x, w, z0, z1, top, point, shade ) {

	const g = new BufferGeometry();
	const zm = ( z0 + z1 ) / 2, x0 = x - w / 2, x1 = x + w / 2;
	const v = [];
	const quad = ( a, b, c, d ) => v.push( ...a, ...b, ...c, ...a, ...c, ...d );
	const tri = ( a, b, c ) => v.push( ...a, ...b, ...c );
	for ( const [ xs, flip ] of [ [ x1, false ], [ x0, true ] ] ) {

		const a = [ xs, 0, z0 ], b = [ xs, 0, z1 ], c = [ xs, top, z1 ], d = [ xs, top, z0 ], p = [ xs, top + point, zm ];
		if ( flip ) {

			quad( b, a, d, c ); tri( c, d, p );

		} else {

			quad( a, b, c, d ); tri( d, c, p );

		}

	}

	// Its two sides and two slopes.
	quad( [ x0, 0, z0 ], [ x1, 0, z0 ], [ x1, top, z0 ], [ x0, top, z0 ] );
	quad( [ x1, 0, z1 ], [ x0, 0, z1 ], [ x0, top, z1 ], [ x1, top, z1 ] );
	quad( [ x0, top, z0 ], [ x1, top, z0 ], [ x1, top + point, zm ], [ x0, top + point, zm ] );
	quad( [ x1, top, z1 ], [ x0, top, z1 ], [ x0, top + point, zm ], [ x1, top + point, zm ] );
	g.setAttribute( 'position', new Float32BufferAttribute( v, 3 ) );
	g.setAttribute( 'color', new Float32BufferAttribute( new Array( v.length ).fill( shade ), 3 ) );
	g.computeVertexNormals();
	return g;

}

const finish = parts => {

	const g = mergeGeometries( parts );
	g.computeBoundingSphere();
	return g;

};

// A white picket fence: posts at the ends, two rails behind, pointed pickets with gaps.
function picketFence() {

	const parts = [ part( - 0.05, 0.05, 0, 1.06, - 0.5, - 0.46, 0.95 ), part( - 0.05, 0.05, 0, 1.06, 0.46, 0.5, 0.95 ) ];
	for ( const y of [ 0.22, 0.72 ] ) parts.push( part( - 0.04, 0.01, y, y + 0.07, - 0.46, 0.46, 0.8 ) );
	const n = 15;
	for ( let i = 0; i < n; i ++ ) {

		const z = - 0.44 + 0.88 * ( i + 0.5 ) / n, w = 0.36 / n;
		parts.push( picket( 0.025, 0.022, z - w, z + w, 0.88, 0.1, 0.9 + hash( i, 1 ) * 0.1 ) );

	}

	return finish( parts );

}

// A close-boarded fence: upright boards side by side, a capping rail, posts.
function boardFence() {

	const parts = [ part( - 0.06, 0.06, 0, 1.04, - 0.5, - 0.46, 0.7 ), part( - 0.06, 0.06, 0, 1.04, 0.46, 0.5, 0.7 ) ];
	const n = 16;
	for ( let i = 0; i < n; i ++ ) {

		const z0 = - 0.46 + 0.92 * i / n, z1 = - 0.46 + 0.92 * ( i + 1 ) / n - 0.004;
		parts.push( part( - 0.012, 0.012, 0.02, 0.97 - hash( i, 2 ) * 0.02, z0, z1, 0.88 + hash( i, 3 ) * 0.2 ) );

	}

	parts.push( part( - 0.035, 0.035, 0.97, 1.01, - 0.5, 0.5, 0.75 ) );
	return finish( parts );

}

// Horizontal slats with gaps between (the modern cedar or charcoal fence).
function slatFence() {

	const parts = [ part( - 0.05, 0.05, 0, 1, - 0.5, - 0.47, 0.6 ), part( - 0.05, 0.05, 0, 1, 0.47, 0.5, 0.6 ) ];
	const n = 9;
	for ( let i = 0; i < n; i ++ ) {

		const y0 = 0.04 + 0.95 * i / n, y1 = y0 + 0.95 / n * 0.78;
		parts.push( part( - 0.012, 0.012, y0, y1, - 0.47, 0.47, 0.82 + hash( i, 4 ) * 0.18 ) );

	}

	return finish( parts );

}

// Iron railings: thin bars between a bottom and a top rail, a spike on each, stout end posts.
function ironFence() {

	const parts = [ part( - 0.05, 0.05, 0, 1.08, - 0.5, - 0.46, 1 ), part( - 0.05, 0.05, 0, 1.08, 0.46, 0.5, 1 ),
		part( - 0.07, 0.07, 1.08, 1.12, - 0.5, - 0.44, 1 ), part( - 0.07, 0.07, 1.08, 1.12, 0.44, 0.5, 1 ) ];
	for ( const y of [ 0.1, 0.84 ] ) parts.push( part( - 0.015, 0.015, y, y + 0.035, - 0.46, 0.46, 1 ) );
	const n = 18;
	for ( let i = 0; i < n; i ++ ) {

		const z = - 0.44 + 0.88 * ( i + 0.5 ) / n;
		parts.push( picket( 0, 0.016, z - 0.004, z + 0.004, 0.94, 0.07, 1 ) );

	}

	return finish( parts );

}

// A low garden wall: its body and a coping a little wider, a pier at each end.
function lowWall() {

	return finish( [
		part( - 0.5, 0.5, 0, 0.88, - 0.5, 0.5, 0.86 ),
		part( - 0.62, 0.62, 0.88, 1, - 0.5, 0.5, 1.08 ),
		part( - 0.66, 0.66, 0, 1.22, - 0.5, - 0.42, 0.95 ),
		part( - 0.66, 0.66, 0, 1.22, 0.42, 0.5, 0.95 ),
	] );

}

// A hedge: a box in slices, its top edges rounded and (grown) its sides lumpy, darker inside and
// lower down, lighter where the sun gets at the new growth.
function hedge( lumpy ) {

	// (With leaves, bushes.js's: a unit across, up and along, so its fringe is let for how it's stretched.)
	if ( LEAVES ) return leafyHedge( 1, 0.96, lumpy ? 0.92 : 1, 0xffffff, 0, 0, 0, 'z', { fringe: lumpy ? 0.26 : 0.15, across: lumpy ? 0.8 : 0.6, up: lumpy ? 1.6 : 1, cards: 4 } );

	const g = new BoxGeometry( 1, 1, 1, 2, 3, 7 ).translate( 0, 0.5, 0 ).toNonIndexed();
	g.deleteAttribute( 'uv' );
	const p = g.attributes.position;
	const colour = [];
	for ( let i = 0; i < p.count; i ++ ) {

		let x = p.getX( i ), y = p.getY( i ), z = p.getZ( i );
		// The noise is keyed to the vertex's place, so the faces' shared corners stay joined.
		const k = Math.round( x * 40 ) * 7.1 + Math.round( y * 40 ) * 3.3 + Math.round( z * 40 ) * 1.7;
		const bump = lumpy ? ( hash( k, 5 ) - 0.5 ) * 0.22 + Math.sin( z * 19 + y * 5 ) * 0.07 : ( hash( k, 5 ) - 0.5 ) * 0.05;
		// Round over the top: the sides come in as they near it.
		const round = Math.max( 0, y - ( lumpy ? 0.55 : 0.8 ) ) / ( lumpy ? 0.45 : 0.2 );
		x *= 1 - round * round * ( lumpy ? 0.45 : 0.18 ) + bump * Math.sign( x ) * 0.6;
		if ( y > 0.99 ) y += bump * ( lumpy ? 0.5 : 0.15 ) - ( lumpy ? Math.abs( x ) * 0.15 : 0 );
		// Its ends tuck in a little.
		if ( Math.abs( z ) > 0.49 ) x *= 0.9;
		p.setXYZ( i, x, y, z );
		const shade = 0.74 + Math.min( 1, y ) * 0.3 + ( hash( k, 6 ) - 0.5 ) * 0.14;
		colour.push( shade, shade * ( 1.02 + hash( k, 7 ) * 0.05 ), shade );

	}

	g.setAttribute( 'color', new Float32BufferAttribute( colour, 3 ) );
	g.computeVertexNormals();
	g.computeBoundingSphere();
	return g;

}

// The styles, by name, with the colours that suit each.
export const FENCE_STYLES = {
	picket: { make: picketFence, colours: [ 0xf2efe6, 0xe9e6dc, 0xdcd8cb, 0xc9d1c2, 0xd9cbb2 ], smash: 'picket' },
	board: { make: boardFence, colours: [ 0x8a6b4a, 0x7a5c3e, 0x9b7b55, 0x6e5a44 ], smash: 'boards' },
	slat: { make: slatFence, colours: [ 0x9a6b45, 0x4a4d50, 0x3b3d40, 0xa98260 ], smash: 'slats' },
	iron: { make: ironFence, colours: [ 0x232527, 0x26302a, 0x2b2b2e ], smash: 'railing' },
	wall: { make: lowWall, colours: [ 0xa9a59b, 0x8f6a58, 0xc4bfb2, 0x9c5a44, 0xb7ad98 ], smash: null },
	hedge: { make: () => hedge( false ), colours: [ 0x43603a, 0x4c6b40, 0x47663c ], smash: 'hedge' },
	bush: { make: () => hedge( true ), colours: [ 0x4f7042, 0x446539, 0x5a7a4c ], smash: 'hedge' },
};

// An attribute check for the tests: every style builds, with colours and normals.
export function fenceGeometry( style ) {

	const g = FENCE_STYLES[ style ].make();
	if ( ! ( g.attributes.color instanceof BufferAttribute ) ) throw new Error( `${ style } has no colours` );
	return g;

}
