import { BufferAttribute, BufferGeometry, Color, Matrix4, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking } from 'three';
import { Copies } from './district.js';
import { smashing } from './smash.js';

// What the things on old street fronts are made with (stoops.js, fire-escapes.js, cornices.js, canopies.js): a
// way to put a small shape together out of slabs and bars, the one material they all share, and copies of
// them that are plainer further off.

const c = new Color();

/**
 * Puts a shape together, a flat face at a time: x across, y up, z out from the wall toward the street.
 * Colours are laid on the points; `stone` (0 to 1) is how much a face is weathered as stone is.
 * Several sorts of a thing can be one shape, so they're drawn in one go: what's added after only( 0, 2 ) is seen only on
 * copies of sorts 0 and 2 (FrontCopies.add's `sort`, up to 6), after only() on all. A copy's colour goes over it all, but
 * for what's added with `own` set: that keeps its own.
 */
export class Shape {

	constructor() { this.position = []; this.normal = []; this.colour = []; this.stone = []; this.mask = 0; this.own = false; }

	only( ...sorts ) { this.mask = sorts.reduce( ( sum, k ) => sum + 2 ** k, 0 ); return this; }

	// A face from its corners in order round it; hex one colour, or [ the first two corners', the others' ]; `lit` the way it's
	// lit from, where that isn't square to it (a leaf's, out from its bush).
	face( corners, hex, stone = 0, lit = null ) {

		const [ p, q, r ] = corners, ux = q[ 0 ] - p[ 0 ], uy = q[ 1 ] - p[ 1 ], uz = q[ 2 ] - p[ 2 ], vx = r[ 0 ] - p[ 0 ], vy = r[ 1 ] - p[ 1 ], vz = r[ 2 ] - p[ 2 ];
		const [ nx, ny, nz ] = lit ?? [ uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ], l = Math.hypot( nx, ny, nz ) || 1;
		const shades = ( Array.isArray( hex ) ? hex : [ hex, hex ] ).map( h => { c.set( h ); return [ c.r, c.g, c.b ]; } );
		for ( let i = 1; i + 1 < corners.length; i ++ ) for ( const k of [ 0, i, i + 1 ] ) {

			this.position.push( ...corners[ k ] );
			this.normal.push( nx / l, ny / l, nz / l );
			this.colour.push( ...shades[ k < 2 ? 0 : 1 ] );
			this.stone.push( stone, ( this.mask + ( this.own ? 128 : 0 ) ) / 255 );

		}

		return this;

	}

	// A block between two corners. sides: which of its faces to make (l r left and right, b t bottom and top, n f near the wall and far from it).
	block( x0, x1, y0, y1, z0, z1, hex, { sides = 'lrtf', stone = 0, foot = hex, top = hex } = {} ) {

		const up = [ foot, hex ];
		if ( sides.includes( 'f' ) ) this.face( [ [ x0, y0, z1 ], [ x1, y0, z1 ], [ x1, y1, z1 ], [ x0, y1, z1 ] ], up, stone );
		if ( sides.includes( 'n' ) ) this.face( [ [ x1, y0, z0 ], [ x0, y0, z0 ], [ x0, y1, z0 ], [ x1, y1, z0 ] ], up, stone );
		if ( sides.includes( 'r' ) ) this.face( [ [ x1, y0, z1 ], [ x1, y0, z0 ], [ x1, y1, z0 ], [ x1, y1, z1 ] ], up, stone );
		if ( sides.includes( 'l' ) ) this.face( [ [ x0, y0, z0 ], [ x0, y0, z1 ], [ x0, y1, z1 ], [ x0, y1, z0 ] ], up, stone );
		if ( sides.includes( 't' ) ) this.face( [ [ x0, y1, z1 ], [ x1, y1, z1 ], [ x1, y1, z0 ], [ x0, y1, z0 ] ], top, stone );
		if ( sides.includes( 'b' ) ) this.face( [ [ x0, y0, z0 ], [ x1, y0, z0 ], [ x1, y0, z1 ], [ x0, y0, z1 ] ], foot, stone );
		return this;

	}

	// A bar from one spot to another, `w` across and `h` the other way (open at its ends).
	bar( a, b, w, h, hex ) {

		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], dz = b[ 2 ] - a[ 2 ], l = Math.hypot( dx, dy, dz ) || 1, d = [ dx / l, dy / l, dz / l ];
		// (Across: level, square to it. One standing up has x across.)
		let s = Math.abs( d[ 1 ] ) > 0.99 ? [ 1, 0, 0 ] : [ d[ 2 ], 0, - d[ 0 ] ];
		const sl = Math.hypot( ...s ); s = s.map( v => v / sl * w / 2 );
		const t = [ d[ 1 ] * s[ 2 ] - d[ 2 ] * s[ 1 ], d[ 2 ] * s[ 0 ] - d[ 0 ] * s[ 2 ], d[ 0 ] * s[ 1 ] - d[ 1 ] * s[ 0 ] ].map( v => v / ( w / 2 ) * h / 2 );
		const corner = ( p, i, j ) => [ p[ 0 ] + s[ 0 ] * i + t[ 0 ] * j, p[ 1 ] + s[ 1 ] * i + t[ 1 ] * j, p[ 2 ] + s[ 2 ] * i + t[ 2 ] * j ];
		for ( const [ i, j, k, m ] of [ [ - 1, - 1, 1, - 1 ], [ 1, - 1, 1, 1 ], [ 1, 1, - 1, 1 ], [ - 1, 1, - 1, - 1 ] ] ) this.face( [ corner( a, i, j ), corner( b, i, j ), corner( b, k, m ), corner( a, k, m ) ], hex );
		return this;

	}

	// The same of angle iron: two of its sides only, the one square to `w` and the one square to `h` (half the triangles, and thin
	// things are all but the same).
	angle( a, b, w, h, hex ) {

		const at = this.position.length;
		this.bar( a, b, w, h, hex );
		// (Its first and third faces are across it, its second and fourth along: two of each, one kept.)
		for ( const [ list, size ] of [ [ this.position, 3 ], [ this.normal, 3 ], [ this.colour, 3 ], [ this.stone, 2 ] ] ) list.length = ( at / 3 + 12 ) * size;
		return this;

	}

	// A round post, or a ball on one: rings of [ radius, height ] up its middle.
	turned( x, z, rings, hex, { sides = 6, stone = 0 } = {} ) {

		for ( let k = 0; k + 1 < rings.length; k ++ ) for ( let i = 0; i < sides; i ++ ) {

			const [ r0, y0 ] = rings[ k ], [ r1, y1 ] = rings[ k + 1 ], a = ( i + 0.5 ) / sides * Math.PI * 2, b = ( i + 1.5 ) / sides * Math.PI * 2;
			const at = ( r, y, t ) => [ x + Math.sin( t ) * r, y, z + Math.cos( t ) * r ];
			this.face( r1 < 1e-3 ? [ at( r0, y0, a ), at( r0, y0, b ), at( 0, y1, a ) ] : r0 < 1e-3 ? [ at( 0, y0, a ), at( r1, y1, b ), at( r1, y1, a ) ] : [ at( r0, y0, a ), at( r0, y0, b ), at( r1, y1, b ), at( r1, y1, a ) ], hex, stone );

		}

		return this;

	}

	// Something green: leaves all round a middle ( x, y, z ), `r` across and `h` up, out from it and hanging over.
	leaves( x, y, z, r, h, size, many, hexes, seed = 1 ) {

		const luck = k => { const v = Math.sin( seed * 91.7 + k * 78.233 ) * 43758.5453; return v - Math.floor( v ); };
		for ( let i = 0; i < many; i ++ ) {

			const a = i * 2.39996 + luck( i ) * 0.7, up = 0.05 + 0.95 * ( ( i + 0.5 ) / many ), w = Math.sqrt( Math.max( 0, 1 - up * up * 0.9 ) ), sx = Math.cos( a ), sz = Math.sin( a );
			const at = [ x + sx * w * r * 0.8, y + up * h, z + sz * w * r * 0.8 ], long = size * ( 0.8 + 0.5 * luck( i + 50 ) ), wide = long * 0.42, tip = [ at[ 0 ] + sx * long, at[ 1 ] + long * ( up - 0.35 ), at[ 2 ] + sz * long ];
			const root = [ at[ 0 ] - sx * long * 0.5, at[ 1 ] - long * 0.25, at[ 2 ] - sz * long * 0.5 ], hex = hexes[ Math.floor( luck( i + 90 ) * hexes.length ) ];
			this.face( [ root, [ at[ 0 ] + sz * wide, at[ 1 ] + long * 0.08, at[ 2 ] - sx * wide ], tip, [ at[ 0 ] - sz * wide, at[ 1 ] + long * 0.08, at[ 2 ] + sx * wide ] ], hex, 0, [ sx * w, up + 0.35, sz * w ] );

		}
		return this;

	}

	get triangles() { return this.position.length / 9; }

	geometry() {

		const g = new BufferGeometry(), n = this.position.length / 3, normal = new Int8Array( n * 4 ), colour = new Uint8Array( n * 3 ), stone = new Uint8Array( n * 2 );
		for ( let i = 0; i < n; i ++ ) {

			for ( let k = 0; k < 3; k ++ ) { normal[ i * 4 + k ] = Math.round( this.normal[ i * 3 + k ] * 127 ); colour[ i * 3 + k ] = Math.round( Math.min( 1, this.colour[ i * 3 + k ] ) * 255 ); }
			for ( let k = 0; k < 2; k ++ ) stone[ i * 2 + k ] = Math.round( this.stone[ i * 2 + k ] * 255 );

		}
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( normal, 4, true ) );
		g.setAttribute( 'color', new BufferAttribute( colour, 3, true ) );
		g.setAttribute( 'stone', new BufferAttribute( stone, 2, true ) );
		return g;

	}

}

// The one material: each point's colour times its copy's, lit from whichever side it's seen (a slat is one
// face; and a copy may be the other way round), and stone mottled and stained as it is after a hundred years.
// (A copy's sort is carried in its colour, two to the red for each: what isn't that sort's is folded away to nothing.)
const SORT = /* glsl */`
#ifdef USE_INSTANCING_COLOR
	float sort = floor( instanceColor.r * 0.5 ), mask = mod( floor( stone.y * 255.0 + 0.5 ), 128.0 );
	if ( mask > 0.5 && mod( floor( mask / exp2( sort ) + 0.001 ), 2.0 ) < 0.5 ) transformed = vec3( 0.0 );
#endif`;
const patch = shader => {

	shader.vertexShader = shader.vertexShader
		.replace( '#include <common>', '#include <common>\nattribute vec2 stone;\nvarying float vStone;\nvarying vec3 vSpot;\nvarying vec3 vFacing;' )
		.replace( '#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n\tvColor.r = color.r * ( instanceColor.r - 2.0 * floor( instanceColor.r * 0.5 ) );\n\tif ( stone.y > 0.5 ) vColor.rgb = color;\n#endif' )
		.replace( '#include <begin_vertex>', `#include <begin_vertex>
${ SORT }
{
	vec4 spot = vec4( transformed, 1.0 );
	vec3 facing = objectNormal;
	#ifdef USE_INSTANCING
		spot = instanceMatrix * spot;
		facing = mat3( instanceMatrix ) * facing;
	#endif
	vSpot = ( modelMatrix * spot ).xyz; vFacing = facing; vStone = stone.x;
}` );
	shader.fragmentShader = shader.fragmentShader
		.replace( '#include <common>', `#include <common>
varying float vStone;
varying highp vec3 vSpot;
varying vec3 vFacing;
float frontHash( highp vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float frontNoise( highp vec2 p ) {
	highp vec2 i = floor( p ); vec2 f = p - i; f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( frontHash( i ), frontHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( frontHash( i + vec2( 0.0, 1.0 ) ), frontHash( i + 1.0 ), f.x ), f.y );
}` )
		.replace( '#include <map_fragment>', `#include <map_fragment>
{
	vec3 way = abs( vFacing );
	highp vec2 at = way.y > max( way.x, way.z ) ? vSpot.xz : vec2( way.x > way.z ? vSpot.z : vSpot.x, vSpot.y );
	highp vec2 px = fwidth( at );
	float fine = 1.0 - smoothstep( 0.008, 0.03, max( px.x, px.y ) );
	if ( vStone > 0.01 ) {
		float worn = frontNoise( at * 1.7 ) * 0.5 + frontNoise( at * vec2( 9.0, 4.0 ) ) * 0.3 + mix( 0.5, frontNoise( at * 60.0 ), fine ) * 0.2;
		diffuseColor.rgb *= mix( 1.0, 0.72 + 0.52 * worn, vStone );
	}
}` )
		.replace( '#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nif ( dot( normal, vViewPosition ) < 0.0 ) normal = - normal;\nvec3 nonPerturbedNormal = normal;' );

};

let material = null;
const make = () => {

	const own = new MeshLambertMaterial( { vertexColors: true, side: 2 } );
	own.onBeforeCompile = patch;
	own.customProgramCacheKey = () => 'street-fronts';
	// (A copy for one that's knocked loose, smash.js.)
	own.loose = hex => { const copy = make(); copy.color.set( hex ); return copy; };
	return own;

};
export const frontMaterial = () => material ??= make();

let depth = null;
function depthMaterial() {

	if ( depth ) return depth;
	depth = new MeshDepthMaterial( { depthPacking: RGBADepthPacking } );
	depth.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec2 stone;' )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>\n${ SORT }` );

	};
	depth.customProgramCacheKey = () => 'street-fronts-depth';
	return depth;

}

/** Copies of a shape (district.js's), of several sorts, and plainer past `near` m from where they're looked at. */
export class FrontCopies extends Copies {

	constructor( shape, { plain = null, near = 60, size } ) {

		super( shape, frontMaterial(), size );
		this.plain = plain;
		this.near = near;

	}

	// (As Copies' own, and which sort it is.)
	add( e, y, n, heading, pitch, sx, sy, sz, hex, sort = 0 ) { super.add( e, y, n, heading, pitch, sx, sy, sz, hex + sort * 0x1000000 ); }

	* building( group, cells, shadow, range ) {

		const from = cells.length;
		yield* super.building( group, cells, shadow, range );
		for ( let i = from; i < cells.length; i ++ ) {

			const cell = cells[ i ], colours = cell.mesh.instanceColor.array;
			for ( let k = 0; k < cell.list.length / 9; k ++ ) colours[ k * 3 ] += 2 * ( cell.list[ k * 9 + 8 ] >> 24 );
			cell.mesh.customDepthMaterial = depthMaterial();
			if ( this.plain ) Object.assign( cell, { fine: this.geometry, plain: this.plain, near: this.near } );

		}

	}

}

/**
 * One copy that can be knocked over (smash.js) by itself, though it's drawn in one shape with others.
 * @param thing { cell, i (which of its copies), name (smash.js's), geometry (its own shape, on the same spot), e, n (where it's
 *   hit, if not where it stands), hex, also( gone ) (what else goes with it) }
 */
const GONE = new Matrix4().makeScale( 0, 0, 0 );
export function knockable( { cell: { mesh, list }, i, name, geometry, e = list[ i * 9 ], n = list[ i * 9 + 2 ], hex = 0xffffff, also = null } ) {

	const matrix = new Matrix4();
	mesh.getMatrixAt( i, matrix );
	smashing()?.add( {
		e, n, y: list[ i * 9 + 1 ], name,
		hide( gone ) { mesh.setMatrixAt( i, gone ? GONE : matrix ); mesh.instanceMatrix.needsUpdate = true; also?.( gone ); },
		make: () => ( { geometry, material: frontMaterial(), hex, matrix } ),
	} );

}

// Which cells are drawn from here, and how finely.
export function showCells( cells, camera ) {

	for ( const cell of cells ) {

		const off = Math.hypot( camera.x - cell.x, camera.z - cell.z ) - cell.half;
		cell.mesh.visible = off < cell.range;
		if ( cell.plain ) cell.mesh.geometry = off < cell.near ? cell.fine : cell.plain;

	}

}
