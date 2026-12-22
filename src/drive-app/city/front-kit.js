import { BufferAttribute, BufferGeometry, Color, MeshLambertMaterial } from 'three';

// What the things on old street fronts are made with (stoops.js, fire-escapes.js, cornices.js, canopies.js): a
// way to put a small shape together out of slabs and bars, and the one material they all share.

const c = new Color();

/**
 * Puts a shape together, a flat face at a time: x across, y up, z out from the wall toward the street.
 * Colours are laid on the points; `stone` (0 to 1) is how much a face is weathered as stone is.
 */
export class Shape {

	constructor() { this.position = []; this.normal = []; this.colour = []; this.stone = []; }

	// A face from its corners in order round it; hex one colour, or [ the first two corners', the others' ].
	face( corners, hex, stone = 0 ) {

		const [ p, q, r ] = corners, ux = q[ 0 ] - p[ 0 ], uy = q[ 1 ] - p[ 1 ], uz = q[ 2 ] - p[ 2 ], vx = r[ 0 ] - p[ 0 ], vy = r[ 1 ] - p[ 1 ], vz = r[ 2 ] - p[ 2 ];
		const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot( nx, ny, nz ) || 1;
		const shades = ( Array.isArray( hex ) ? hex : [ hex, hex ] ).map( h => { c.set( h ); return [ c.r, c.g, c.b ]; } );
		for ( let i = 1; i + 1 < corners.length; i ++ ) for ( const k of [ 0, i, i + 1 ] ) {

			this.position.push( ...corners[ k ] );
			this.normal.push( nx / l, ny / l, nz / l );
			this.colour.push( ...shades[ k < 2 ? 0 : 1 ] );
			this.stone.push( stone );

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

	// A round post, or a ball on one: rings of [ radius, height ] up its middle.
	turned( x, z, rings, hex, { sides = 6, stone = 0 } = {} ) {

		for ( let k = 0; k + 1 < rings.length; k ++ ) for ( let i = 0; i < sides; i ++ ) {

			const [ r0, y0 ] = rings[ k ], [ r1, y1 ] = rings[ k + 1 ], a = ( i + 0.5 ) / sides * Math.PI * 2, b = ( i + 1.5 ) / sides * Math.PI * 2;
			const at = ( r, y, t ) => [ x + Math.sin( t ) * r, y, z + Math.cos( t ) * r ];
			this.face( r1 < 1e-3 ? [ at( r0, y0, a ), at( r0, y0, b ), at( 0, y1, a ) ] : r0 < 1e-3 ? [ at( 0, y0, a ), at( r1, y1, b ), at( r1, y1, a ) ] : [ at( r0, y0, a ), at( r0, y0, b ), at( r1, y1, b ), at( r1, y1, a ) ], hex, stone );

		}

		return this;

	}

	get triangles() { return this.position.length / 9; }

	geometry() {

		const g = new BufferGeometry(), n = this.position.length / 3, normal = new Int8Array( n * 4 ), colour = new Uint8Array( n * 3 ), stone = new Uint8Array( n );
		for ( let i = 0; i < n; i ++ ) {

			for ( let k = 0; k < 3; k ++ ) { normal[ i * 4 + k ] = Math.round( this.normal[ i * 3 + k ] * 127 ); colour[ i * 3 + k ] = Math.round( Math.min( 1, this.colour[ i * 3 + k ] ) * 255 ); }
			stone[ i ] = this.stone[ i ] * 255;

		}
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( normal, 4, true ) );
		g.setAttribute( 'color', new BufferAttribute( colour, 3, true ) );
		g.setAttribute( 'stone', new BufferAttribute( stone, 1, true ) );
		return g;

	}

}

// The one material: each point's colour times its copy's, lit from whichever side it's seen (a slat is one
// face; and a copy may be the other way round), and stone mottled and stained as it is after a hundred years.
const patch = shader => {

	shader.vertexShader = shader.vertexShader
		.replace( '#include <common>', '#include <common>\nattribute float stone;\nvarying float vStone;\nvarying vec3 vSpot;\nvarying vec3 vFacing;' )
		.replace( '#include <begin_vertex>', `#include <begin_vertex>
{
	vec4 spot = vec4( transformed, 1.0 );
	vec3 facing = objectNormal;
	#ifdef USE_INSTANCING
		spot = instanceMatrix * spot;
		facing = mat3( instanceMatrix ) * facing;
	#endif
	vSpot = ( modelMatrix * spot ).xyz; vFacing = facing; vStone = stone;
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
