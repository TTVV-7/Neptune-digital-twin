// The railways' tracks on the ground: a bed of gravel with sloping shoulders, ties in it (concrete, or timber in North America) and two
// rails, rusty down the sides and bright on top. The gravel and ties are painted here once, a strip 1.2 m long that repeats along the line.
import { BufferAttribute, BufferGeometry, Color, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { laidTest } from './pavement.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The bed: half its flat top and half its foot (m), how high its top and its foot are over the ground; how long the painted strip is; the longest straight piece.
export const BED = { top: 1.6, foot: 2.1, high: 0.17, low: - 0.06 }, STRIP = 1.2, PIECE = 12;
const RAIL = { off: 0.7175, half: 0.04, foot: 0.075, high: 0.26 }, WIDE = 256, LONG = 128;
const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

/** The bed from above, as [ red, green, blue ] 0..255 at a spot of the strip: across (m, 0 the middle) and along (m). */
export function bedAt( across, along, timber = false ) {

	const i = Math.round( across * 61 ), j = Math.round( along * 106.7 ) % LONG, far = Math.abs( across );
	// (Two ties to a strip, 0.6 m apart.)
	const from = Math.abs( ( along % 0.6 + 0.6 ) % 0.6 - 0.3 ), long = timber ? 1.27 : 1.3, wide = timber ? 0.115 : 0.135;
	if ( far < long && from < wide ) {

		const grain = timber ? hash( Math.round( from * 90 ), Math.floor( along / 0.6 ) + 3 ) * 0.3 + hash( i, j ) * 0.1 : hash( i, j ) * 0.1;
		const shade = ( from > wide - 0.025 ? 0.8 : 0.94 ) + grain - ( Math.abs( far - RAIL.off ) < 0.13 ? 0.18 : 0 );
		return ( timber ? [ 94, 80, 68 ] : [ 176, 171, 160 ] ).map( v => v * shade );

	}
	// (Stones a few centimetres across, darker in the gaps by the ties, rusty by the rails.)
	const stone = 0.62 + 0.42 * hash( Math.floor( i / 2 ) + 7, Math.floor( j / 2 ) ) + 0.16 * hash( i, j ), rust = Math.max( 0, 1 - Math.abs( far - RAIL.off ) / 0.35 );
	const shade = stone * ( far < long && from < wide + 0.035 ? 0.72 : 1 );
	return [ 142 + 6 * rust, 135 - 10 * rust, 125 - 22 * rust ].map( v => Math.min( 255, v * shade ) );

}

const painted = {};
function bed( timber ) {

	const key = timber ? 'timber' : 'concrete';
	if ( painted[ key ] ) return painted[ key ];
	const data = new Uint8Array( WIDE * LONG * 4 );
	for ( let y = 0; y < LONG; y ++ ) for ( let x = 0; x < WIDE; x ++ ) data.set( [ ...bedAt( ( ( x + 0.5 ) / WIDE * 2 - 1 ) * BED.foot, ( y + 0.5 ) / LONG * STRIP, timber ).map( Math.round ), 255 ], ( y * WIDE + x ) * 4 );
	const map = new DataTexture( data, WIDE, LONG );
	map.colorSpace = SRGBColorSpace;
	map.wrapT = RepeatWrapping;
	map.magFilter = LinearFilter; map.minFilter = LinearMipmapLinearFilter;
	map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true;
	return painted[ key ] = new MeshLambertMaterial( { map } );

}
const steel = new MeshLambertMaterial( { vertexColors: true } ), [ BRIGHT, RUST ] = [ 0xa4aaad, 0x5a4334 ].map( hex => new Color( hex ).toArray().map( v => Math.round( v * 255 ) ) );

/**
 * @param lines the tracks: [ [ east, north, … ] in dm, … ]
 * @param at( e, n ) the ground's height
 * @param skip( e, n ) where none's laid: on a square, in a building; street( e, n ) where the rails lie in a road, with no gravel
 * @param walk( e, n ) where there's a sidewalk, with no gravel over it; its `lay( e, n )` is how high what's laid there is, or null (pavement.js)
 * @returns a group of two meshes, or null
 */
export function buildTracks( lines, at, { skip = () => false, street = () => false, walk = null, timber = false } = {} ) {

	const place = [], face = [], uv = [], rails = [], shine = [], tint = [];
	const quad = ( to, normals, a, b, c, d, n ) => { for ( const q of [ a, b, c, a, c, d ] ) { to.push( ...q ); normals.push( ...n ); } };
	const laid = laidTest( walk ), road = ( e, n ) => street( e, n ) || laid( e, n );
	for ( const [ which, line ] of lines.entries() ) {

		// (Two tracks run into one at a switch: one bed a little over the other, so neither flickers through.)
		const lift = which % 5 * 0.006, spots = [];
		for ( let i = 0; i + 1 < line.length; i += 2 ) { const q = [ line[ i ] / 10, line[ i + 1 ] / 10 ], p = spots.at( - 1 ); if ( ! p || Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) > 0.5 ) spots.push( q ); }
		if ( spots.length < 2 ) continue;
		const nodes = [];
		for ( let i = 1; i < spots.length; i ++ ) {

			const [ ax, ay ] = spots[ i - 1 ], [ bx, by ] = spots[ i ], long = Math.hypot( bx - ax, by - ay ), whole = Math.max( 1, Math.round( long / PIECE ) ), beside = t => road( ...t ) || !! walk?.( ...t );
			for ( let s = 0; s < whole; s ++ ) {

				const on = t => [ ax + ( bx - ax ) * ( s + t ) / whole, ay + ( by - ay ) * ( s + t ) / whole ], crosses = [ 0.1, 0.3, 0.5, 0.7, 0.9 ].some( t => beside( on( t ) ) ), parts = crosses ? Math.max( 1, Math.round( long / whole / 2 ) ) : 1;
				for ( let k = 0; k < parts; k ++ ) nodes.push( [ ...on( k / parts ), ( bx - ax ) / long, ( by - ay ) / long ] );

			}

		}
		const end = nodes.at( - 1 );
		nodes.push( [ ...spots.at( - 1 ), end[ 2 ], end[ 3 ] ] );
		let run = 0;
		const sides = nodes.map( ( [ x, y, u, v ], i ) => {

			// (Square to the line, between the pieces either side of a bend.)
			const p = nodes[ i - 1 ] ?? nodes[ i ], a = p[ 2 ] + u, b = p[ 3 ] + v, l = Math.hypot( a, b ) || 1, out = Math.min( 1.4, 2 / l );
			return { x, y, nx: b / l * out, ny: - a / l * out, z: at( x, y ) + lift, paved: !! walk?.( x, y ) };

		} );
		// (Each rail let into what's laid under it: a street's asphalt, a sidewalk, the slope beside that.)
		if ( walk?.lay ) for ( const q of sides ) q.rails = [ - RAIL.off, RAIL.off ].map( off => { const lay = walk.lay( q.x + q.nx * off, q.y + q.ny * off ); return lay === null ? 0 : road( q.x, q.y ) ? lay + 0.02 - RAIL.high - q.z : Math.max( 0, lay + 0.02 - RAIL.high - q.z ); } );
		for ( let i = 1; i < sides.length; i ++ ) {

			const a = sides[ i - 1 ], b = sides[ i ], long = Math.hypot( b.x - a.x, b.y - a.y ), mx = ( a.x + b.x ) / 2, my = ( a.y + b.y ) / 2, v0 = run / STRIP, v1 = ( run += long ) / STRIP;
			if ( Math.abs( a.z - b.z ) > 3 || skip( mx, my ) ) continue;
			const spot = ( q, off, up, rail = null ) => [ - ( q.x + q.nx * off ), q.z + up + ( rail === null ? 0 : q.rails?.[ rail ] ?? 0 ), q.y + q.ny * off ];
			// (East is -x in the scene: going round the other way faces up.)
			const strip = ( to, normals, o0, up0, o1, up1, n, rail ) => quad( to, normals, spot( a, o0, up0, rail ), spot( a, o1, up1, rail ), spot( b, o1, up1, rail ), spot( b, o0, up0, rail ), n );
			const nx = - ( a.nx + b.nx ) / 2, ny = ( a.ny + b.ny ) / 2, slope = s => [ nx * s * 0.4, 0.9, ny * s * 0.4 ];
			if ( ! road( mx, my ) && ! a.paved && ! b.paved ) for ( const [ o0, up0, o1, up1, n ] of [ [ - BED.foot, BED.low, - BED.top, BED.high, slope( - 1 ) ], [ - BED.top, BED.high, BED.top, BED.high, [ 0, 1, 0 ] ], [ BED.top, BED.high, BED.foot, BED.low, slope( 1 ) ] ] ) {

				strip( place, face, o0, up0, o1, up1, n );
				const u0 = o0 / BED.foot / 2 + 0.5, u1 = o1 / BED.foot / 2 + 0.5, w = v0 % 64, z = w + v1 - v0;
				uv.push( u0, w, u1, w, u1, z, u0, w, u1, z, u0, z );

			}
			for ( const off of [ - RAIL.off, RAIL.off ] ) {

				const parts = [ [ off - RAIL.half, RAIL.high, off + RAIL.half, RAIL.high, [ 0, 1, 0 ], BRIGHT ] ];
				if ( ! TOUCH ) parts.push( [ off - RAIL.foot, 0.14, off - RAIL.half, RAIL.high, [ - nx * 0.8, 0.6, - ny * 0.8 ], RUST ], [ off + RAIL.half, RAIL.high, off + RAIL.foot, 0.14, [ nx * 0.8, 0.6, ny * 0.8 ], RUST ] );
				for ( const [ o0, up0, o1, up1, n, hex ] of parts ) { strip( rails, shine, o0, up0, o1, up1, n, off < 0 ? 0 : 1 ); for ( let k = 0; k < 6; k ++ ) tint.push( ...hex ); }

			}

		}

	}
	if ( ! rails.length ) return null;
	const group = new Group(), mesh = ( name, material, position, normal, extra, value ) => {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
		g.setAttribute( extra, value );
		const m = new Mesh( g, material );
		m.name = name; m.receiveShadow = true; m.userData.flat = true;
		group.add( m );

	};
	group.name = 'tracks';
	if ( place.length ) mesh( 'track beds', bed( timber ), place, face, 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	mesh( 'rails', steel, rails, shine, 'color', new BufferAttribute( new Uint8Array( tint ), 3, true ) );
	return { group, count: rails.length / ( TOUCH ? 36 : 108 ) };

}
