// Triangles gathered into the arrays a mesh is made of, off the page's own thread. Points are given in
// a tile's own frame (x east, y north, z up, metres) and kept in the scene's (+X west, +Y up, +Z
// north), whose triangles face the same way round.
//
// Each corner has a colour, and `wall`, four numbers the shader (materials.js) draws a surface's
// detail from: ( u, v, floors, what ), whatever `what` says they are (see materials.js).

import { Earcut } from 'three/src/extras/Earcut.js';

export class MeshBuilder {

	constructor() {

		this.position = [];
		this.normal = [];
		this.colour = [];
		this.wall = [];
		this.index = [];

	}

	get count() {

		return this.position.length / 3;

	}

	// One corner: its place, normal, colour ([ r, g, b ] 0-255) and wall numbers.
	corner( x, y, z, nx, ny, nz, colour, a = 0, b = 0, c = 0, d = 0 ) {

		this.position.push( - x, z, y );
		this.normal.push( - nx * 127, nz * 127, ny * 127, 0 );
		this.colour.push( colour[ 0 ], colour[ 1 ], colour[ 2 ], 255 );
		this.wall.push( a, b, c, d );
		return this.count - 1;

	}

	// Four corners [ x, y, z ] anticlockwise seen from outside, each with its own ( u, v ).
	quad( a, b, c, d, colour, uv = null, floors = 0, what = 0 ) {

		const [ ux, uy, uz ] = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ];
		const [ vx, vy, vz ] = [ d[ 0 ] - a[ 0 ], d[ 1 ] - a[ 1 ], d[ 2 ] - a[ 2 ] ];
		let [ nx, ny, nz ] = [ uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ];
		const l = Math.hypot( nx, ny, nz ) || 1;
		nx /= l;
		ny /= l;
		nz /= l;
		const first = this.count;
		[ a, b, c, d ].forEach( ( p, k ) => this.corner( p[ 0 ], p[ 1 ], p[ 2 ], nx, ny, nz, colour, uv ? uv[ k * 2 ] : 0, uv ? uv[ k * 2 + 1 ] : 0, floors, what ) );
		this.index.push( first, first + 1, first + 2, first, first + 2, first + 3 );

	}

	// A flat polygon with holes ([ x, y, ... ] rings), its height z( x, y ), facing up (or down).
	polygon( rings, z, normal, colour, { down = false, uv = null, floors = 0, what = 0 } = {} ) {

		const flat = [], holes = [];
		for ( const ring of rings ) {

			if ( flat.length ) holes.push( flat.length / 2 );
			for ( const v of ring ) flat.push( v );

		}

		const triangles = Earcut.triangulate( flat, holes.length ? holes : null, 2 );
		const first = this.count;
		const s = down ? - 1 : 1;
		for ( let k = 0; k < flat.length; k += 2 ) {

			const x = flat[ k ], y = flat[ k + 1 ];
			this.corner( x, y, z( x, y ), normal[ 0 ] * s, normal[ 1 ] * s, normal[ 2 ] * s, colour, uv ? uv( x, y )[ 0 ] : x, uv ? uv( x, y )[ 1 ] : y, floors, what );

		}

		for ( let t = 0; t < triangles.length; t += 3 ) {

			const [ a, b, c ] = [ triangles[ t ], triangles[ t + 1 ], triangles[ t + 2 ] ];
			const turn = ( flat[ b * 2 ] - flat[ a * 2 ] ) * ( flat[ c * 2 + 1 ] - flat[ a * 2 + 1 ] ) - ( flat[ b * 2 + 1 ] - flat[ a * 2 + 1 ] ) * ( flat[ c * 2 ] - flat[ a * 2 ] );
			if ( ( turn > 0 ) !== down ) this.index.push( first + a, first + b, first + c );
			else this.index.push( first + a, first + c, first + b );

		}

	}

	// A box: its middle, half sizes along its own axes, turned `angle` ( cos, sin ) about up, from z0 to z1.
	box( x, y, z0, z1, hu, hv, cos, sin, colour, top = colour ) {

		const at = ( u, v, z ) => [ x + u * cos - v * sin, y + u * sin + v * cos, z ];
		const c = [ [ - hu, - hv ], [ hu, - hv ], [ hu, hv ], [ - hu, hv ] ];
		for ( let k = 0; k < 4; k ++ ) {

			const [ a, b ] = [ c[ k ], c[ ( k + 1 ) % 4 ] ];
			this.quad( at( ...a, z0 ), at( ...b, z0 ), at( ...b, z1 ), at( ...a, z1 ), colour );

		}

		this.quad( ...c.map( p => at( ...p, z1 ) ), top );

	}

	// A round post (or cone) of `sides`, r0 at the bottom to r1 at the top.
	post( x, y, z0, z1, r0, r1, sides, colour, cap = true ) {

		const first = this.count;
		for ( let k = 0; k <= sides; k ++ ) {

			const c = Math.cos( k / sides * 2 * Math.PI ), s = Math.sin( k / sides * 2 * Math.PI );
			this.corner( x + c * r0, y + s * r0, z0, c, s, 0, colour );
			this.corner( x + c * r1, y + s * r1, z1, c, s, 0, colour );

		}

		for ( let k = 0; k < sides; k ++ ) {

			const a = first + k * 2;
			this.index.push( a, a + 2, a + 3, a, a + 3, a + 1 );

		}

		if ( ! cap || r1 <= 0 ) return;
		const middle = this.corner( x, y, z1, 0, 0, 1, colour );
		for ( let k = 0; k <= sides; k ++ ) this.corner( x + Math.cos( k / sides * 2 * Math.PI ) * r1, y + Math.sin( k / sides * 2 * Math.PI ) * r1, z1, 0, 0, 1, colour );
		for ( let k = 0; k < sides; k ++ ) this.index.push( middle, middle + 1 + k, middle + 2 + k );

	}

	// A square bar from a to b ([ x, y, z ]), `w` across.
	bar( a, b, w, colour ) {

		const d = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ];
		const flat = Math.hypot( d[ 0 ], d[ 1 ] ), l = Math.hypot( flat, d[ 2 ] );
		if ( l < 1e-6 ) return;
		const s = flat > 1e-6 ? [ - d[ 1 ] / flat * w / 2, d[ 0 ] / flat * w / 2, 0 ] : [ w / 2, 0, 0 ];
		const t = [ ( d[ 1 ] * s[ 2 ] - d[ 2 ] * s[ 1 ] ) / l, ( d[ 2 ] * s[ 0 ] - d[ 0 ] * s[ 2 ] ) / l, ( d[ 0 ] * s[ 1 ] - d[ 1 ] * s[ 0 ] ) / l ];
		const at = ( p, i, j ) => [ p[ 0 ] + s[ 0 ] * i + t[ 0 ] * j, p[ 1 ] + s[ 1 ] * i + t[ 1 ] * j, p[ 2 ] + s[ 2 ] * i + t[ 2 ] * j ];
		const c = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ];
		for ( let k = 0; k < 4; k ++ ) {

			const [ i, j ] = [ c[ k ], c[ ( k + 1 ) % 4 ] ];
			this.quad( at( a, ...i ), at( a, ...j ), at( b, ...j ), at( b, ...i ), colour );

		}

	}

	// What a page's thread makes a mesh from (own-map.js), or null with nothing in it.
	done() {

		if ( ! this.index.length ) return null;
		return {
			position: new Float32Array( this.position ),
			normal: new Int8Array( this.normal ),
			colour: new Uint8Array( this.colour ),
			wall: new Float32Array( this.wall ),
			index: this.count > 65535 ? new Uint32Array( this.index ) : new Uint16Array( this.index ),
		};

	}

}

// A number from 0 to 1 that's always the same for the same two, and looks like chance.
export function chance( a, b = 0 ) {

	let h = Math.imul( Math.round( a * 10 ) ^ 0x9e3779b9, 0x85ebca6b ) ^ Math.imul( Math.round( b * 10 ) + 0x7f4a7c15, 0xc2b2ae35 );
	h = Math.imul( h ^ h >>> 15, 0x2c1b3c6d );
	h = Math.imul( h ^ h >>> 12, 0x297a2d39 );
	return ( ( h ^ h >>> 15 ) >>> 0 ) / 4294967296;

}

export const rgb = hex => [ hex >> 16 & 255, hex >> 8 & 255, hex & 255 ];
export const shade = ( c, k ) => c.map( v => Math.max( 0, Math.min( 255, Math.round( v * k ) ) ) );
