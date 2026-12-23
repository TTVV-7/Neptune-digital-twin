// What the bridges with a file of their own are built from (golden-gate.js, new-york-bridges.js): shapes in the bridge's own
// measures, the ropes a deck hangs from, and railings.
import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';

const PIECE = 330;		// how much of a bridge is in one mesh (m)

// On a clear day a thing as big as this shows through the haze that ends the streets (its far tower is a mile off); in fog it's gone like the rest.
export const SEEN_FAR = /* glsl */`
#if defined( USE_FOG ) && ! defined( FOG_EXP2 )
	vec3 unhazed = gl_FragColor.rgb;
	#include <fog_fragment>
	gl_FragColor.rgb = mix( gl_FragColor.rgb, unhazed, 0.62 * smoothstep( 700.0, 1050.0, fogFar ) );
#else
	#include <fog_fragment>
#endif`;

// What's drawn, in the bridge's own measures ( along it, up, to its left ), in one mesh per PIECE along.
export class Parts {

	constructor( place ) {

		this.place = place;
		this.pieces = new Map();

	}

	quad( a, b, c, d, out, hex ) {

		const key = Math.floor( ( a[ 0 ] + b[ 0 ] + c[ 0 ] + d[ 0 ] ) / 4 / PIECE );
		let piece = this.pieces.get( key );
		if ( ! piece ) this.pieces.set( key, piece = { position: [], normal: [], color: [] } );
		const [ p, q, r, s ] = [ a, b, c, d ].map( this.place );
		const n = q.clone().sub( p ).cross( s.clone().sub( p ) );
		if ( n.lengthSq() < 1e-9 ) n.copy( r ).sub( q ).cross( s.clone().sub( q ) );
		n.normalize();
		const [ zero, tip ] = [ this.place( a ), this.place( [ a[ 0 ] + out[ 0 ], a[ 1 ] + out[ 1 ], a[ 2 ] + out[ 2 ] ] ) ];
		const round = n.dot( tip.sub( zero ) ) < 0;
		if ( round ) n.negate();
		const colour = tint( hex );
		for ( const v of round ? [ p, r, q, p, s, r ] : [ p, q, r, p, r, s ] ) {

			piece.position.push( v.x, v.y, v.z );
			piece.normal.push( n.x, n.y, n.z );
			piece.color.push( ...colour );

		}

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

		return [ ...this.pieces.values() ].map( ( { position, normal, color } ) => {

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
			geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
			geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( color ), 3 ) );
			return Object.assign( new Mesh( geometry, material ), { name } );

		} );

	}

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
