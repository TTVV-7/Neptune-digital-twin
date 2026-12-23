// What the bridges with a file of their own are built from (golden-gate.js, new-york-bridges.js): shapes in the bridge's own
// measures, the ropes a deck hangs from, and railings.
import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

const PIECE = 330;		// how much of a bridge is in one mesh (m)
const FULL = 58000 * 3;		// numbers in a mesh's list of points, at most

// On a clear day a thing as big as this shows through the haze that ends the streets (its far tower is a mile off); in fog it's gone like the rest.
export const SEEN_FAR = /* glsl */`
#if defined( USE_FOG ) && ! defined( FOG_EXP2 )
	vec3 unhazed = gl_FragColor.rgb;
	#include <fog_fragment>
	gl_FragColor.rgb = mix( gl_FragColor.rgb, unhazed, 0.62 * smoothstep( 700.0, 1050.0, fogFar ) );
#else
	#include <fog_fragment>
#endif`;

// What's drawn, in the bridge's own measures ( along it, up, to its left ), in one mesh per PIECE along; or, given `cell`, in one per
// square of the city that many metres across (a fairground: fair.js).
export class Parts {

	constructor( place, cell = 0 ) {

		this.place = place;
		this.cell = cell;
		this.pieces = new Map();

	}

	// The same meshes, drawn into by measures of something's own: `at( spot )` where that is in these.
	within( at ) {

		return Object.assign( new Parts( spot => this.place( at( spot ) ), this.cell ), { pieces: this.pieces } );

	}

	quad( a, b, c, d, out, hex ) {

		const p = this.place( a ), q = this.place( b ), r = this.place( c ), s = this.place( d );
		const key = this.cell ? Math.floor( ( p.x + r.x ) / 2 / this.cell ) * 4096 + Math.floor( ( p.z + r.z ) / 2 / this.cell ) : Math.floor( ( a[ 0 ] + b[ 0 ] + c[ 0 ] + d[ 0 ] ) / 4 / PIECE );
		let piece = this.pieces.get( key );
		// (A full one is put by, and another begun: no mesh too big to send at once.)
		if ( piece?.size > FULL ) { this.pieces.set( `${ key } ${ this.pieces.size }`, piece ); piece = null; }
		if ( ! piece ) this.pieces.set( key, piece = { room: 0, size: 0 } );
		if ( piece.size + 18 > piece.room ) grow( piece );
		const tip = this.place( [ a[ 0 ] + out[ 0 ], a[ 1 ] + out[ 1 ], a[ 2 ] + out[ 2 ] ] );
		let ux = q.x - p.x, uy = q.y - p.y, uz = q.z - p.z, vx = s.x - p.x, vy = s.y - p.y, vz = s.z - p.z;
		let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot( nx, ny, nz );
		// (One with two corners in the same spot: by its other side.)
		if ( l < 3e-5 ) { ux = r.x - q.x; uy = r.y - q.y; uz = r.z - q.z; vx = s.x - q.x; vy = s.y - q.y; vz = s.z - q.z; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = Math.hypot( nx, ny, nz ) || 1; }
		const round = nx * ( tip.x - p.x ) + ny * ( tip.y - p.y ) + nz * ( tip.z - p.z ) < 0;
		if ( round ) l = - l;
		nx /= l; ny /= l; nz /= l;
		const { position, normal, color } = piece, [ red, green, blue ] = tint( hex ), corners = round ? [ p, r, q, p, s, r ] : [ p, q, r, p, r, s ];
		let i = piece.size;
		for ( const v of corners ) {

			position[ i ] = v.x; position[ i + 1 ] = v.y; position[ i + 2 ] = v.z;
			normal[ i ] = nx; normal[ i + 1 ] = ny; normal[ i + 2 ] = nz;
			color[ i ] = red; color[ i + 1 ] = green; color[ i + 2 ] = blue;
			i += 3;

		}

		piece.size = i;

	}

	// A block: from and to along, up and across.
	box( d0, d1, y0, y1, s0, s1, hex, { under = true } = {} ) {

		this.quad( [ d0, y0, s1 ], [ d1, y0, s1 ], [ d1, y1, s1 ], [ d0, y1, s1 ], [ 0, 0, 1 ], hex );
		this.quad( [ d0, y0, s0 ], [ d1, y0, s0 ], [ d1, y1, s0 ], [ d0, y1, s0 ], [ 0, 0, - 1 ], hex );
		this.quad( [ d0, y0, s0 ], [ d0, y0, s1 ], [ d0, y1, s1 ], [ d0, y1, s0 ], [ - 1, 0, 0 ], hex );
		this.quad( [ d1, y0, s0 ], [ d1, y0, s1 ], [ d1, y1, s1 ], [ d1, y1, s0 ], [ 1, 0, 0 ], hex );
		this.quad( [ d0, y1, s0 ], [ d1, y1, s0 ], [ d1, y1, s1 ], [ d0, y1, s1 ], [ 0, 1, 0 ], hex );
		if ( under ) this.quad( [ d0, y0, s0 ], [ d1, y0, s0 ], [ d1, y0, s1 ], [ d0, y0, s1 ], [ 0, - 1, 0 ], hex );

	}

	// A beam from p to q, `w` thick one way and `t` the other, with no ends.
	beam( p, q, w, t, hex ) {

		const axis = new Vector3( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ], q[ 2 ] - p[ 2 ] ).normalize();
		const u = Math.abs( axis.z ) > 0.5 ? new Vector3( 1, 0, 0 ) : new Vector3( 0, 0, 1 );
		u.addScaledVector( axis, - u.dot( axis ) ).normalize();
		const v = u.clone().cross( axis ).normalize();
		const corner = ( o, i, j ) => [ o[ 0 ] + u.x * i * w / 2 + v.x * j * t / 2, o[ 1 ] + u.y * i * w / 2 + v.y * j * t / 2, o[ 2 ] + u.z * i * w / 2 + v.z * j * t / 2 ];
		for ( const [ i0, j0, i1, j1 ] of [ [ 1, - 1, 1, 1 ], [ - 1, - 1, - 1, 1 ], [ - 1, 1, 1, 1 ], [ - 1, - 1, 1, - 1 ] ] ) {

			const i = ( i0 + i1 ) / 2, j = ( j0 + j1 ) / 2;
			this.quad( corner( p, i0, j0 ), corner( q, i0, j0 ), corner( q, i1, j1 ), corner( p, i1, j1 ), [ u.x * i + v.x * j, u.y * i + v.y * j, u.z * i + v.z * j ], hex );

		}

	}

	// A round pipe through points, `sides` round.
	pipe( points, r, sides, hex ) {

		const ring = i => {

			const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( points.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			const up = [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ];
			return Array.from( { length: sides }, ( _, k ) => { const t = k / sides * Math.PI * 2, c = Math.cos( t ) * r, s = Math.sin( t ) * r; return [ points[ i ][ 0 ] + up[ 0 ] * c, points[ i ][ 1 ] + up[ 1 ] * c, points[ i ][ 2 ] + s, up[ 0 ] * c, up[ 1 ] * c, s ]; } );

		};
		let last = ring( 0 );
		for ( let i = 1; i < points.length; i ++ ) {

			const next = ring( i );
			for ( let k = 0; k < sides; k ++ ) {

				const m = ( k + 1 ) % sides, a = last[ k ], b = last[ m ];
				this.quad( a, next[ k ], next[ m ], b, [ a[ 3 ] + b[ 3 ], a[ 4 ] + b[ 4 ], a[ 5 ] + b[ 5 ] ], hex );

			}

			last = next;

		}

	}

	// An upright shape: its outline ([ along, across ], ... ) from y0 to y1, and its top.
	upright( outline, y0, y1, hex, top = true ) {

		const n = outline.length, mid = outline.reduce( ( m, p ) => [ m[ 0 ] + p[ 0 ] / n, m[ 1 ] + p[ 1 ] / n ], [ 0, 0 ] );
		let turn = 0;
		outline.forEach( ( p, i ) => { const q = outline[ ( i + 1 ) % n ]; turn += p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; } );
		outline.forEach( ( p, i ) => {

			const q = outline[ ( i + 1 ) % n ], out = turn > 0 ? [ q[ 1 ] - p[ 1 ], 0, p[ 0 ] - q[ 0 ] ] : [ p[ 1 ] - q[ 1 ], 0, q[ 0 ] - p[ 0 ] ];
			this.quad( [ p[ 0 ], y0, p[ 1 ] ], [ q[ 0 ], y0, q[ 1 ] ], [ q[ 0 ], y1, q[ 1 ] ], [ p[ 0 ], y1, p[ 1 ] ], out, hex );
			if ( top ) this.quad( [ p[ 0 ], y1, p[ 1 ] ], [ q[ 0 ], y1, q[ 1 ] ], [ mid[ 0 ], y1, mid[ 1 ] ], [ mid[ 0 ], y1, mid[ 1 ] ], [ 0, 1, 0 ], hex );

		} );

	}

	meshes( material, name ) {

		return [ ...this.pieces.values() ].map( ( { size, position, normal, color } ) => {

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( position.slice( 0, size ), 3 ) );
			// (The way each faces and its colour in four bytes: there can be sixty thousand points in one.)
			geometry.setAttribute( 'normal', new BufferAttribute( bytes( normal, size, Int8Array, 127 ), 4, true ) );
			geometry.setAttribute( 'color', new BufferAttribute( bytes( color, size, Uint8Array, 255 ), 4, true ) );
			return Object.assign( new Mesh( geometry, material ), { name } );

		} );

	}

}

function bytes( list, size, Kind, most ) {

	const out = new Kind( size / 3 * 4 );
	for ( let i = 0, j = 0; i < size; i += 3, j += 4 ) { out[ j ] = Math.round( list[ i ] * most ); out[ j + 1 ] = Math.round( list[ i + 1 ] * most ); out[ j + 2 ] = Math.round( list[ i + 2 ] * most ); out[ j + 3 ] = most; }
	return out;

}

function grow( piece ) {

	piece.room = Math.max( 9000, piece.room * 2 );
	for ( const list of [ 'position', 'normal', 'color' ] ) { const more = new Float32Array( piece.room ); if ( piece[ list ] ) more.set( piece[ list ] ); piece[ list ] = more; }

}

// A plain strip's corners as something to draw.
export function flat( { position, normal, uv } ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	return geometry;

}

// The paint on all of them, its colours in the corners.
let paint = null;
export function steelPaint() {

	if ( paint ) return paint;
	paint = new MeshStandardMaterial( { vertexColors: true, roughness: 0.62, metalness: 0 } );
	paint.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace( '#include <fog_fragment>', SEEN_FAR ); };
	paint.customProgramCacheKey = () => 'bridge-paint';
	return paint;

}

const tints = new Map();
const tint = hex => { if ( ! tints.has( hex ) ) tints.set( hex, new Color( hex ).toArray() ); return tints.get( hex ); };

// A strip `tall` m high along lines of [ along, across ], or [ along, across, height ], each at the deck's height if it doesn't say.
export function railing( place, deck, lines, tall, material, name ) {

	const position = [], uv = [], index = [];
	for ( const line of lines ) {

		let along = 0;
		line.forEach( ( [ d, s, y = deck( d ) ], i ) => {

			if ( i ) along += Math.hypot( d - line[ i - 1 ][ 0 ], s - line[ i - 1 ][ 1 ] );
			const k = position.length / 3;
			for ( const v of [ 0, 1 ] ) { const p = place( [ d, y + v * tall, s ] ); position.push( p.x, p.y, p.z ); uv.push( along / 2, v ); }
			if ( i ) index.push( k - 2, k, k + 1, k - 2, k + 1, k - 1 );

		} );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	return Object.assign( new Mesh( geometry, material ), { name } );

}

// The ropes a deck hangs from, `thick` m thick: each a strip turned to the camera, never drawn thinner than a dot (far off they'd
// break up into dashes) but so much the fainter.
const dot = { value: 0.001 };
export function hangers( ropes, { colour, thick = 0.11, name } ) {

	const position = [], normal = [], side = [], index = [];
	for ( const [ a, b ] of ropes ) {

		const k = position.length / 3;
		for ( const p of [ a, b ] ) for ( const s of [ - 1, 1 ] ) { position.push( p.x, p.y, p.z ); normal.push( 0.7, 0.3, 0.65 ); side.push( s ); }
		index.push( k, k + 1, k + 3, k, k + 3, k + 2 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
	geometry.setAttribute( 'side', new BufferAttribute( new Float32Array( side ), 1 ) );
	geometry.setIndex( index );
	const material = new MeshStandardMaterial( { color: colour, roughness: 0.7, metalness: 0, side: DoubleSide, transparent: true, depthWrite: false } );
	material.onBeforeCompile = shader => {

		shader.uniforms.dot_ = dot;
		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nattribute float side;\nuniform float dot_;\nvarying float vShare;' )
			.replace( '#include <project_vertex>', `#include <project_vertex>\n{ float wide = max( ${ thick.toFixed( 3 ) }, 1.2 * dot_ * - mvPosition.z ); vShare = ${ thick.toFixed( 3 ) } / wide; mvPosition.x += side * wide * 0.5; gl_Position = projectionMatrix * mvPosition; }` );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nvarying float vShare;' )
			.replace( '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vShare;' ).replace( '#include <fog_fragment>', SEEN_FAR );

	};
	material.customProgramCacheKey = () => `bridge-ropes-${ thick }`;
	const mesh = Object.assign( new Mesh( geometry, material ), { name } );
	mesh.onBeforeRender = ( renderer, scene, camera ) => { const tall = renderer.getRenderTarget()?.height ?? renderer.domElement.height; if ( camera.isPerspectiveCamera ) dot.value = 2 / camera.projectionMatrix.elements[ 5 ] / tall; };
	return mesh;

}

// Letters five by seven, for a sign you can read from the beach.
const LETTERS = { W: '10001100011000110101101011101110001', O: '01110100011000110001100011000101110', N: '10001110011010110101100111000110001', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', R: '11110100011000111110101001001010001', H: '10001100011000111111100011000110001', L: '10000100001000010000100001000011111', P: '11110100011000111110100001000010000', S: '01111100001000001110000010000111110', I: '01110001000010000100001000010001110', G: '01110100011000010111100011000101110', Q: '01110100011000110001101011001001101', U: '10001100011000110001100011000101110', A: '01110100011000111111100011000110001', ' ': '' };
export function words( p, text, x, y, z, size, hex ) {

	const wide = text.length * 6 - 1;
	[ ...text ].forEach( ( letter, i ) => {

		const dots = LETTERS[ letter ] ?? '';
		for ( let row = 0; row < 7; row ++ ) for ( let k = 0; k < 5; k ++ ) {

			if ( dots[ row * 5 + k ] !== '1' ) continue;
			let to = k;
			while ( to < 4 && dots[ row * 5 + to + 1 ] === '1' ) to ++;
			// (Read from in front of it, at +x looking back: its left is at +z.)
			const a = z + ( wide / 2 - i * 6 - k ) * size, b = z + ( wide / 2 - i * 6 - to - 1 ) * size, top = y - row * size;
			p.box( x - 0.1, x + 0.1, top - size, top, Math.min( a, b ), Math.max( a, b ), hex );
			k = to;

		}

	} );

}

// Two metres of railing as a picture: where there's steel, of 64 by 32 dots.
export const bars = ( x, y ) => y > 28 || y < 3 || x % 64 < 4 || x % 4 === 0 || y > 22 && y < 24;
export const rails = ( x, y ) => x < 5 || y > 26 || y > 16 && y < 21 || y > 6 && y < 11;
const pictures = new Map();
export function barred( steel, colour ) {

	const known = pictures.get( steel ) ?? pictures.set( steel, new Map() ).get( steel );
	if ( ! known.has( colour ) ) {

		const data = new Uint8Array( 64 * 32 * 4 ), [ r, g, b ] = [ colour >> 16, colour >> 8 & 255, colour & 255 ];
		for ( let y = 0; y < 32; y ++ ) for ( let x = 0; x < 64; x ++ ) data.set( [ r, g, b, steel( x, y ) ? 255 : 0 ], ( y * 64 + x ) * 4 );
		const map = new DataTexture( data, 64, 32 );
		Object.assign( map, { wrapS: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
		// (Cut at less than the share of it that's steel: far off, where the bars run together, it stays.)
		known.set( colour, new MeshStandardMaterial( { map, alphaTest: 0.28, side: DoubleSide, roughness: 0.62, metalness: 0 } ) );

	}

	return known.get( colour );

}
