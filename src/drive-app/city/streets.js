import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { mirrorsWet } from './ground-materials.js';
import { LAID, laidUniforms } from './laid-streets.js';
import { NEWEST } from '../fetch-again.js';

// Painted crossings: white stripes across a street wherever OpenStreetMap maps a pedestrian crossing
// on it (scripts/make-crossings.py, <city>.crossings.json), as wide as the street, at its lift (as
// build.js's LIFT) a little over the asphalt. One mesh for the city.

const LIFT = { minor: 0.18, major: 0.24 };
const BAR = 0.5, GAP = 0.55, DEPTH = 3.2;

export async function loadCrossings( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.crossings.json' ), NEWEST );
		return res.ok ? await res.json() : [];

	} catch {

		return [];

	}

}

// Whether a point (east, north) is on the pavement: a 6 m grid of walks.bin's triangles, made once
// for a city however many builders ask for it.
const walkTests = new WeakMap();
export function walkTest( data ) {

	if ( ! data ) return null;
	// (A built place's: pavement.js's own test.)
	if ( typeof data === 'function' ) return data;
	if ( ! walkTests.has( data ) ) walkTests.set( data, makeWalkTest( data ) );
	return walkTests.get( data );

}

function makeWalkTest( data ) {

	const [ count, triangles ] = data;
	const xy = data.subarray( 2, 2 + count * 2 );
	const tris = data.subarray( 2 + count * 2, 2 + count * 2 + triangles * 3 );
	const C = 6;
	// The squares each triangle's box touches; counted first, then filled in, so each square's
	// triangles are a run of one list.
	const cells = new Map();
	const over = ( t, see ) => {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let k = 0; k < 3; k ++ ) {

			const i = tris[ t * 3 + k ], x = xy[ i * 2 ] / 10, y = xy[ i * 2 + 1 ] / 10;
			x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y );

		}

		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) see( cx * 100003 + cy );

	};
	let total = 0;
	for ( let t = 0; t < triangles; t ++ ) over( t, key => { total ++; const c = cells.get( key ); if ( c ) c[ 1 ] ++; else cells.set( key, [ 0, 1 ] ); } );
	let start = 0;
	for ( const c of cells.values() ) { const n = c[ 1 ]; c[ 0 ] = c[ 1 ] = start; start += n; }
	const list = new Uint32Array( total );
	for ( let t = 0; t < triangles; t ++ ) over( t, key => { list[ cells.get( key )[ 1 ] ++ ] = t; } );

	return ( e, n ) => {

		const cell = cells.get( Math.floor( e / C ) * 100003 + Math.floor( n / C ) );
		if ( ! cell ) return false;
		for ( let j = cell[ 0 ]; j < cell[ 1 ]; j ++ ) {

			const t = list[ j ] * 3, a = tris[ t ] * 2, b = tris[ t + 1 ] * 2, c = tris[ t + 2 ] * 2;
			const ax = xy[ a ] / 10, ay = xy[ a + 1 ] / 10, bx = xy[ b ] / 10, by = xy[ b + 1 ] / 10, cx = xy[ c ] / 10, cy = xy[ c + 1 ] / 10;
			const d1 = ( e - bx ) * ( ay - by ) - ( ax - bx ) * ( n - by );
			const d2 = ( e - cx ) * ( by - cy ) - ( bx - cx ) * ( n - cy );
			const d3 = ( e - ax ) * ( cy - ay ) - ( cx - ax ) * ( n - ay );
			if ( ! ( ( d1 < 0 || d2 < 0 || d3 < 0 ) && ( d1 > 0 || d2 > 0 || d3 > 0 ) ) ) return true;

		}

		return false;

	};

}

// `onWalk( east, north )` (walkTest's) stretches each crossing kerb to kerb where the pavement is
// mapped, since the street between the kerbs is often wider than its centre line's width.
export function buildCrossings( crossings, at, { onWalk = null, onStreet = null } = {} ) {

	// (Painted already, as the streets were laid: build.js.)
	if ( crossings.painted ) crossings = [];
	const position = [];
	const put = ( e, n, y ) => position.push( - e, y, n );
	for ( const [ x10, y10, h10, w10, , style = 0 ] of crossings ) {

		const e = x10 / 10, n = y10 / 10, width = w10 / 10;
		const h = h10 / 10 * Math.PI / 180;
		// Along the street (dx, dy) and across it (ax, ay), east and north.
		const dx = Math.sin( h ), dy = Math.cos( h ), ax = dy, ay = - dx;
		// Over the higher street where two meet (a junction's crossing can lie on either).
		const lift = Math.max( LIFT.major, LIFT.minor ) + 0.03;
		// How far each side reaches: to the kerb if there's one within 12 m, else the street's half width.
		const reach = sign => {

			if ( onWalk ) for ( let c = 0.5; c < 12; c += 0.25 ) {

				if ( onWalk( e + ax * c * sign, n + ay * c * sign ) ) return Math.max( c - 0.3, width / 2 - 0.4 );

			}

			return width / 2 - 0.4;

		};

		const lo = - reach( - 1 ), hi = reach( 1 );
		const corner = ( c, d ) => {

			const pe = e + ax * c + dx * d, pn = n + ay * c + dy * d;
			return [ pe, pn, at( pe, pn ) + lift ];

		};
		// A crossing's paint is on the road only: none of it on a sidewalk or past the street's edge.
		const painted = ( c0, c1 ) => [ c0, ( c0 + c1 ) / 2, c1 ].every( c => {

			const pe = e + ax * c, pn = n + ay * c;
			return ! onWalk?.( pe, pn ) && ( ! onStreet || onStreet( pe, pn, 0.15 ) );

		} );

		if ( style ) {

			// Two lines across the street, the crossing between them: unbroken, or (2) dotted.
			const step = style === 2 ? 0.9 : 2, on = style === 2 ? 0.45 : step;
			for ( const d of [ - DEPTH / 2, DEPTH / 2 - 0.2 ] ) for ( let c = lo; c < hi - 0.1; c += step ) {

				const c1 = Math.min( hi, c + on );
				if ( ! painted( c, c1 ) ) continue;
				const p = [ corner( c, d ), corner( c1, d ), corner( c1, d + 0.2 ), corner( c, d + 0.2 ) ];
				for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) put( ...p[ i ] );

			}

			continue;

		}

		const bars = Math.max( 2, Math.floor( ( hi - lo + GAP ) / ( BAR + GAP ) ) );
		const start = ( lo + hi ) / 2 - ( bars * ( BAR + GAP ) - GAP ) / 2;
		for ( let k = 0; k < bars; k ++ ) {

			const c0 = start + k * ( BAR + GAP ), c1 = c0 + BAR;
			if ( ! painted( c0, c1 ) ) continue;
			const p = [ corner( c0, - DEPTH / 2 ), corner( c1, - DEPTH / 2 ), corner( c1, DEPTH / 2 ), corner( c0, DEPTH / 2 ) ];
			for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) put( ...p[ i ] );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.computeVertexNormals();
	const mesh = new Mesh( geometry, new MeshLambertMaterial( { color: 0xeeeeea, side: 2, polygonOffset: true, polygonOffsetFactor: - 2 } ) );
	mesh.name = 'crossings';
	return mesh;

}

// Sidewalks with curbs (scripts/make-walks.py, <city>.walks.bin): the pavement each side of the
// streets, cut round every junction, a curb's height above the road, its slabs' joints drawn, and a
// curb face down to the road along every edge. Replaces build.js's flat strips when it loads.
const WALK_TOP = 0.36, CURB_FOOT = 0.12;

export async function loadWalks( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.walks.bin' ), NEWEST );
		return res.ok ? new Int32Array( await res.arrayBuffer() ) : null;

	} catch {

		return null;

	}

}

function slabTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = '#c9c5bb';
	ctx.fillRect( 0, 0, 256, 256 );
	// A little mottling, then the joints of 4 slabs.
	for ( let i = 0; i < 900; i ++ ) {

		const v = 185 + Math.floor( Math.random() * 30 );
		ctx.fillStyle = `rgba(${ v },${ v - 3 },${ v - 10 },0.35)`;
		ctx.fillRect( Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 5 );

	}

	ctx.fillStyle = 'rgba(90,88,82,0.55)';
	for ( const k of [ 0, 128 ] ) {

		ctx.fillRect( k, 0, 2, 256 );
		ctx.fillRect( 0, k, 256, 2 );

	}

	return canvas;

}

// The pavement isn't one slab pattern everywhere: each block-sized patch (about 140 m) gets its own
// slab size (big, standard or small squares), a warmer or cooler concrete, and some are red brick
// pavers laid in a running bond; a little staining over all of it.
function walkMaterial( texture ) {

	const material = new MeshLambertMaterial( { map: texture, side: 2 } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, laidUniforms );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nvarying vec2 vWalk;' )
			.replace( '#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWalk = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
${ LAID }
varying vec2 vWalk;
float walkHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float walkNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( walkHash( i ), walkHash( i + vec2( 1, 0 ) ), f.x ), mix( walkHash( i + vec2( 0, 1 ) ), walkHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}` )
			.replace( '#include <map_fragment>', `
float walkTile = walkHash( floor( vWalk / 140.0 ) + 0.5 );
float walkTile2 = walkHash( floor( vWalk / 140.0 ) + 7.3 );
vec4 slab;
if ( walkTile > 0.86 ) {
	// Red brick pavers, 20 by 10 cm, a running bond.
	vec2 b = vWalk / vec2( 0.2, 0.1 );
	b.x += 0.5 * mod( floor( b.y ), 2.0 );
	vec2 f = fract( b );
	float joint = step( 0.07, f.x ) * step( 0.1, f.y );
	vec3 brick = mix( vec3( 0.55, 0.27, 0.2 ), vec3( 0.68, 0.36, 0.27 ), walkHash( floor( b ) ) );
	slab = vec4( mix( vec3( 0.46, 0.43, 0.4 ), brick, joint ), 1.0 );
} else {
	float size = walkTile < 0.3 ? 0.55 : ( walkTile < 0.62 ? 1.0 : 1.9 );
	slab = texture2D( map, vMapUv * size );
	slab.rgb = mix( slab.rgb, slab.rgb * ( walkTile2 < 0.5 ? vec3( 1.05, 1.01, 0.94 ) : vec3( 0.93, 0.95, 0.98 ) ), 0.8 );
}
// (A street laid with its own brick or stone: laid-streets.js.)
float walkLaid = laidCount > 0 ? abs( laidAt( vWalk ) ) : 0.0;
if ( walkLaid > 0.5 ) slab.rgb = 1.7 * laidLook( walkLaid, vWalk, min( length( dFdx( vWalk ) ), length( dFdy( vWalk ) ) ) );
slab.rgb *= 0.9 + 0.12 * walkNoise( vWalk / 1.7 ) - 0.08 * smoothstep( 0.6, 0.9, walkNoise( vWalk / 6.0 + 3.1 ) );
// Cracks wandering across some stretches, the odd slab replaced (paler, newer concrete), and dark
// spots of old gum.
float walkCrack = abs( walkNoise( vWalk * 0.8 ) - 0.5 );
slab.rgb *= 1.0 - 0.42 * ( 1.0 - smoothstep( 0.0, 0.011, walkCrack ) ) * step( 0.58, walkNoise( vWalk / 11.0 + 5.0 ) );
vec2 walkSlab = floor( vWalk / 1.5 );
slab.rgb *= 1.0 + 0.1 * step( 0.93, walkHash( walkSlab + 2.2 ) ) * step( walkTile, 0.86 );
slab.rgb *= 1.0 - 0.3 * step( 0.965, walkNoise( vWalk * 9.0 ) ) * step( 0.5, walkNoise( vWalk / 4.0 + 9.0 ) );
diffuseColor *= slab;` );

		mirrorsWet( shader, 'vWalk' );

	};
	return material;

}

// `skip( east, north )` leaves out pavement where something else has its own (the Gastown block).
export function buildWalks( data, at, { skip = () => false } = {} ) {

	const [ count, triangles ] = data;
	const xy = data.subarray( 2, 2 + count * 2 );
	const tris = data.subarray( 2 + count * 2, 2 + count * 2 + triangles * 3 );
	const e = i => xy[ i * 2 ] / 10, n = i => xy[ i * 2 + 1 ] / 10;
	const ground = new Float32Array( count );
	for ( let i = 0; i < count; i ++ ) ground[ i ] = at( e( i ), n( i ) );
	const top = [], uv = [], curb = [], gutter = [];
	const edges = new Map();
	for ( let t = 0; t < triangles; t ++ ) {

		const a = tris[ t * 3 ], b = tris[ t * 3 + 1 ], c = tris[ t * 3 + 2 ];
		if ( skip( ( e( a ) + e( b ) + e( c ) ) / 3, ( n( a ) + n( b ) + n( c ) ) / 3 ) ) continue;
		for ( const i of [ a, b, c ] ) {

			top.push( - e( i ), ground[ i ] + WALK_TOP, n( i ) );
			uv.push( e( i ) / 3, n( i ) / 3 );

		}

		for ( const [ p, q, o ] of [ [ a, b, c ], [ b, c, a ], [ c, a, b ] ] ) {

			const key = p < q ? p * 4194304 + q : q * 4194304 + p;
			edges.set( key, edges.has( key ) ? null : [ p, q, o ] );

		}

	}

	// The curbs: edges only one triangle has.
	for ( const edge of edges.values() ) {

		if ( ! edge ) continue;
		const [ p, q, o ] = edge;
		const up = i => [ - e( i ), ground[ i ] + WALK_TOP, n( i ) ], down = i => [ - e( i ), ground[ i ] + CURB_FOOT, n( i ) ];
		curb.push( ...up( p ), ...down( p ), ...down( q ), ...up( p ), ...down( q ), ...up( q ) );
		// The gutter: a concrete strip along the kerb's foot, out from the sidewalk.
		const dx = e( q ) - e( p ), dy = n( q ) - n( p ), len = Math.hypot( dx, dy );
		if ( len < 0.4 ) continue;
		let nx = dy / len, ny = - dx / len;
		if ( ( e( o ) - e( p ) ) * nx + ( n( o ) - n( p ) ) * ny > 0 ) { nx = - nx; ny = - ny; }
		const out = ( i, far ) => [ - ( e( i ) + nx * far ), ground[ i ] + CURB_FOOT + 0.012, n( i ) + ny * far ];
		gutter.push( ...out( p, 0 ), ...out( p, 0.38 ), ...out( q, 0.38 ), ...out( p, 0 ), ...out( q, 0.38 ), ...out( q, 0 ) );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( top ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	geometry.computeVertexNormals();
	const texture = new CanvasTexture( slabTexture() );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	const walks = new Mesh( geometry, walkMaterial( texture ) );
	walks.name = 'sidewalks';
	const faces = new BufferGeometry();
	faces.setAttribute( 'position', new BufferAttribute( new Float32Array( curb ), 3 ) );
	faces.computeVertexNormals();
	const curbs = new Mesh( faces, new MeshLambertMaterial( { color: 0xb9b5ab, side: 2 } ) );
	curbs.name = 'curbs';
	const strips = new BufferGeometry();
	strips.setAttribute( 'position', new BufferAttribute( new Float32Array( gutter ), 3 ) );
	strips.computeVertexNormals();
	const gutters = new Mesh( strips, new MeshLambertMaterial( { color: 0xa3a19a, side: 2, polygonOffset: true, polygonOffsetFactor: - 3, polygonOffsetUnits: - 3 } ) );
	gutters.name = 'gutters';
	gutters.receiveShadow = true;
	return { walks, curbs, gutters };

}
