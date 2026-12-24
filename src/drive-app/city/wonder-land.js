import { driveRoad } from './drive-roads.js';
import { BufferAttribute, DataTexture, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, NearestFilter, RedFormat, RGBAFormat, Vector2, Vector3, Vector4 } from 'three';
import { fetchAgain } from '../fetch-again.js';
import { NOISE, SHADE, setPicture, setWonder, shadeMap, WONDER, wonderLit, wonderUniforms } from './wonder-ground.js';
import { heightIn, offsetOf, openHeights, STEPS } from './wonders.js';

// A wonder's country (wonders.js), out to the horizon: in place of far.js's bare hills, and round the squares built from the
// map, which it leaves out as they come. Two grids, a fine one near its middle and a coarse one beyond, each cut into
// chunks drawn finer or coarser by how far off they are: one small flat patch, drawn many times, lifted by the graphics
// card from a picture of the heights. Which way each spot faces is a picture too, so the coarsest is still lit in full.
// The shade its cliffs cast is worked out here, a few rows a frame, whenever the sun has moved.

// How far below the squares standing over it it sinks, and how far into them it's still drawn (m).
const SINK = 14, LAP = 24, SQUARES = 48;

const file = ( id, what, small ) => `/cities/wonders/${ id }-${ what }${ small ? '-small' : '' }`;

async function readHeights( url, meta ) {

	const res = await fetchAgain( url );
	if ( ! res.ok ) throw new Error( `${ url }: ${ res.status }` );
	return { ...meta, heights: await openHeights( await res.arrayBuffer(), meta ) };

}

async function readPicture( url ) {

	const res = await fetchAgain( url );
	if ( ! res.ok ) throw new Error( `${ url }: ${ res.status }` );
	return createImageBitmap( await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );

}

/** Its files: heights and colours, small ones for a phone. */
export async function loadWonder( wonder, { small = false } = {} ) {

	const res = await fetchAgain( `/cities/wonders/${ wonder.id }.json` );
	if ( ! res.ok ) throw new Error( `${ wonder.id }: ${ res.status }` );
	const meta = await res.json(), of = part => small ? { ...meta[ part ], side: ( meta[ part ].side + 1 ) / 2 } : meta[ part ];
	const [ near, far, nearPicture, farPicture, faces ] = await Promise.all( [ readHeights( `${ file( wonder.id, 'near', small ) }.gz`, of( 'near' ) ), readHeights( `${ file( wonder.id, 'far', small ) }.gz`, of( 'far' ) ), readPicture( `${ file( wonder.id, 'near', small ) }.webp` ), readPicture( `${ file( wonder.id, 'far', small ) }.webp` ), small || ! meta.faces ? null : readPicture( `${ file( wonder.id, 'faces' ) }.webp` ) ] );
	const road = wonder.drive ? await driveRoad( wonder, path => fetchAgain( path ).then( got => { if ( ! got.ok ) throw new Error( `${ path }: ${ got.status }` ); return got.arrayBuffer(); } ) ) : null;
	return { wonder, near, far, nearPicture, farPicture, small, road, more: meta, faces: faces && { image: faces, steepest: meta.faces.steepest } };

}

// A patch of `cells` squares a side, every `stride`th of them, with a skirt hung round its edge.
function patch( cells, stride ) {

	const n = cells / stride, position = [], index = [], at = ( c, r ) => r * ( n + 1 ) + c;
	for ( let r = 0; r <= n; r ++ ) for ( let c = 0; c <= n; c ++ ) position.push( c * stride, 0, r * stride );
	for ( let r = 0; r < n; r ++ ) for ( let c = 0; c < n; c ++ ) { const a = at( c, r ), b = a + 1, d = at( c, r + 1 ), e = d + 1; index.push( a, d, b, b, d, e ); }
	const rim = [];
	for ( let c = 0; c < n; c ++ ) rim.push( [ c, 0 ] );
	for ( let r = 0; r < n; r ++ ) rim.push( [ n, r ] );
	for ( let c = n; c > 0; c -- ) rim.push( [ c, n ] );
	for ( let r = n; r > 0; r -- ) rim.push( [ 0, r ] );
	const first = position.length / 3;
	for ( const [ c, r ] of rim ) position.push( c * stride, Math.max( 1, stride ), r * stride );
	rim.forEach( ( [ c, r ], i ) => { const j = ( i + 1 ) % rim.length, a = at( c, r ), b = at( ...rim[ j ] ); index.push( a, b, first + i, b, first + j, first + i ); } );
	const geometry = new InstancedBufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setIndex( index );
	return geometry;

}

/**
 * @param data loadWonder()'s; city: the place's record (its middle and east-west scale)
 * @param squares() the finer ones over it just now ([ { dx, dy, half } ], m east and north) and range, how near they're drawn; toward: toward the sun
 */
export function buildWonder( data, { city, squares, range, toward, anisotropy = 4 } ) {

	const { wonder, near, far, small } = data, offset = offsetOf( wonder, city.origin, city.cos );
	setWonder( wonder, offset, near, far );
	setPicture( 'wNear', data.nearPicture, anisotropy );
	setPicture( 'wFar', data.farPicture, anisotropy );
	const group = new Group();
	group.name = 'far';
	const aside = { count: { value: 0 }, at: { value: Array.from( { length: SQUARES }, () => new Vector3() ) }, range: { value: 0 } };
	const layers = [];
	const eye = new Vector3();

	for ( const [ part, grid, cells, reaches ] of [ [ 'near', near, small ? 30 : 60, small ? [ 3500, 7500, 14000 ] : [ 1100, 4000, 9000, 17000 ] ], [ 'far', far, small ? 20 : 40, [ 24000, 40000, 90000 ] ] ] ) {

		const { side, half, heights } = grid, step = 2 * half / ( side - 1 ), inner = part === 'far' ? near.half : 0;
		const lift = new DataTexture( heights, side, side, RedFormat, FloatType );
		lift.magFilter = lift.minFilter = NearestFilter;
		lift.needsUpdate = true;
		// (Which way it faces, finer than the grid where there's a picture of that: how steep it is to the east, then beside it to the north.)
		const fine = part === 'near' ? data.faces : null, own_ = fine ? facesOf( fine ) : { bytes: facing( heights, side, step ), side };
		const faces = new DataTexture( own_.bytes, own_.side, own_.side, RGBAFormat );
		faces.magFilter = LinearFilter;
		faces.minFilter = LinearMipmapLinearFilter;
		faces.generateMipmaps = true;
		faces.anisotropy = anisotropy;
		faces.needsUpdate = true;
		const own = { wLift: { value: lift }, wFaces: { value: faces }, wGrid: { value: new Vector4( half, step, side, inner ) }, wLedges: { value: wonder.ledges ?? 0 }, wFaceAt: { value: fine ? new Vector2( 1 / ( 2 * half ), 0 ) : new Vector2( 1 / step / side, 0.5 / side ) } };
		const material = new MeshLambertMaterial( { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 } );
		material.onBeforeCompile = shader => {

			Object.assign( shader.uniforms, wonderUniforms, own, { asideCount: aside.count, asideAt: aside.at, asideRange: aside.range } );
			const ASIDE = /* glsl */`
uniform int asideCount;
uniform highp vec3 asideAt[ ${ SQUARES } ];
uniform float asideRange;
// How far (m) inside one of the squares standing over it a spot is.
float underSquare( highp vec2 at ) {
	float deep = 0.0;
	if ( distance( at, cameraPosition.xz ) < asideRange ) for ( int i = 0; i < asideCount; i ++ ) {
		vec2 from = abs( at - asideAt[ i ].xy );
		deep = max( deep, asideAt[ i ].z - max( from.x, from.y ) );
	}
	return deep;
}
`;
			shader.vertexShader = shader.vertexShader
				.replace( '#include <common>', `#include <common>
uniform highp sampler2D wLift;
uniform highp vec4 wGrid;
uniform highp vec4 wAt;
uniform sampler2D wFaces;
uniform highp vec2 wFaceAt;
uniform float wLedges;
attribute vec2 chunk;
varying float vLedge;
float landAt( ivec2 cell ) { return texelFetch( wLift, min( cell, ivec2( int( wGrid.z ) - 1 ) ), 0 ).r; }
${ STEPS }
varying highp vec3 vLand;
varying highp vec2 vSpot;
${ ASIDE }` )
				.replace( '#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );' )
				.replace( '#include <begin_vertex>', `
	highp vec2 corner = position.xz + chunk, part = fract( corner + 0.001 ) - 0.001;
	ivec2 cell = ivec2( corner + 0.001 );
	float high = landAt( cell );
	if ( part.x + part.y > 0.1 ) high = mix( mix( high, landAt( cell + ivec2( 1, 0 ) ), part.x ), mix( landAt( cell + ivec2( 0, 1 ) ), landAt( cell + 1 ), part.x ), part.y );
	vSpot = vec2( corner.x * wGrid.y - wGrid.x, wGrid.x - corner.y * wGrid.y );
	vec3 transformed = vec3( wAt.x - vSpot.x * wAt.z, high, vSpot.y - wAt.y );
	vLedge = 0.0;
	float nearBy = 1.0 - smoothstep( 1300.0, 2600.0, distance( transformed.xz, cameraPosition.xz ) );
	if ( wLedges * nearBy > 0.0 && wGrid.w == 0.0 ) {
		vec3 face = textureLod( wFaces, vec2( vSpot.x + wGrid.x, wGrid.x - vSpot.y ) * wFaceAt.x + wFaceAt.y, 0.0 ).rgb * 2.0 - 1.0;
		vLedge = wLedges * nearBy * wonderLedge( high + wAt.w, length( face.xz ) / max( face.y, 0.05 ), vSpot );
	}
${ wonder.sea ? '	transformed.y = high < - 2.0 ? high * 1.6 - 6.0 : max( high + vLedge, 0.5 );' : '	transformed.y = max( high + vLedge, 0.5 );' }
	transformed.y -= position.y * wGrid.y * 0.7;
	transformed.y -= min( ${ SINK.toFixed( 1 ) }, underSquare( transformed.xz ) * 0.25 );
	if ( wGrid.w > 0.0 ) transformed.y -= clamp( ( wGrid.w - max( abs( vSpot.x ), abs( vSpot.y ) ) ) * 0.2, 0.0, 90.0 );
	vLand = transformed;` );
			shader.fragmentShader = shader.fragmentShader
				.replace( '#include <common>', `#include <common>
uniform sampler2D wFaces;
uniform highp vec2 wFaceAt;
uniform highp vec4 wGrid;
varying highp vec3 vLand;
varying highp vec2 vSpot;
varying float vLedge;
vec3 wonderUp;
vec2 wonderSees;
float wonderRelief;
${ ASIDE }${ NOISE }${ WONDER }` )
				.replace( '#include <color_fragment>', `
	if ( underSquare( vLand.xz ) > ${ LAP.toFixed( 1 ) } ) discard;
	if ( max( abs( vSpot.x ), abs( vSpot.y ) ) < wGrid.w - 400.0 ) discard;
	{
		// (The grid's points stand in the middles of the picture's spots.)
		vec2 faceUv = vec2( vSpot.x + wGrid.x, wGrid.x - vSpot.y ) * wFaceAt.x + wFaceAt.y;
		vec3 face = texture( wFaces, faceUv ).rgb * 2.0 - 1.0;
		wonderUp = normalize( face );
		vec2 wide = fwidth( vLand.xz );
		float px = max( 0.7 * length( wide ), length( fwidth( vLand ) ) * 0.4 ), wet, wood;
		diffuseColor.rgb = wonderGround( vLand.xz, vLand.y, wonderUp, px, wet, wood, wonderRelief );
		wonderRelief += vLedge * 0.4;
		wonderSees = wonderLight( vSpot );
	}` )
				.replace( '#include <normal_fragment_begin>', `float faceDirection = 1.0;
	vec3 normal = wonderLean( normalize( ( viewMatrix * vec4( wonderUp, 0.0 ) ).xyz ), - vViewPosition, wonderRelief );
	vec3 nonPerturbedNormal = normal;` );
			wonderLit( shader );

		};
		material.customProgramCacheKey = () => wonder.sea ? 'wonder-land-5-sea' : 'wonder-land-5';

		// The chunks: where each is, its box's middle and how far it reaches.
		const across = ( side - 1 ) / cells, chunks = [];
		for ( let j = 0; j < across; j ++ ) for ( let i = 0; i < across; i ++ ) {

			const mid = ( k => - half + ( k + 0.5 ) * cells * step );
			const e = mid( i ), n = - mid( j );
			if ( inner && Math.max( Math.abs( e ), Math.abs( n ) ) + cells * step / 2 < inner - 400 ) continue;
			let low = Infinity, high = - Infinity;
			for ( let r = 0; r <= cells; r += 2 ) for ( let c = 0; c <= cells; c += 2 ) { const h = heights[ ( j * cells + r ) * side + i * cells + c ]; low = Math.min( low, h ); high = Math.max( high, h ); }
			chunks.push( { c: i * cells, r: j * cells, x: offset.east - e * offset.wide, y: ( low + high ) / 2, z: n - offset.north, reach: Math.hypot( cells * step * 0.71, ( high - low ) / 2 + 60 ) } );

		}

		const strides = small ? [ 1, 2, 5 ] : part === 'near' ? [ 0.25, 1, 2, 5 ] : [ 1, 2, 4 ];
		const lods = strides.map( ( stride, k ) => {

			const geometry = patch( cells, stride ), at = new InstancedBufferAttribute( new Float32Array( chunks.length * 2 ), 2 );
			geometry.setAttribute( 'chunk', at );
			geometry.instanceCount = 0;
			const mesh = new Mesh( geometry, material );
			mesh.name = 'far';
			mesh.frustumCulled = false;
			mesh.raycast = () => {};
			mesh.receiveShadow = mesh.castShadow = false;
			group.add( mesh );
			return { mesh, at, reach: reaches[ k ], count: 0 };

		} );
		layers.push( { chunks, lods, grid } );

	}

	const shading = shader( { near, far }, toward );
	const planes = [];
	return {
		group, wonder, offset, aside,
		get triangles() { return layers.reduce( ( sum, { lods } ) => sum + lods.reduce( ( s, l ) => s + l.count * l.mesh.geometry.index.count / 3, 0 ), 0 ); },
		// (How high it stands at a spot of the place's, m east and north.)
		heightAt( east, north ) {

			const e = ( east + offset.east ) / offset.wide, n = north + offset.north;
			return heightIn( Math.max( Math.abs( e ), Math.abs( n ) ) < near.half ? near : far, e, n );

		},
		update( camera, frustum ) {

			const now = squares();
			aside.count.value = Math.min( SQUARES, now.length );
			for ( let i = 0; i < aside.count.value; i ++ ) aside.at.value[ i ].set( - now[ i ].dx, now[ i ].dy, now[ i ].half );
			aside.range.value = range();
			eye.copy( camera.position );
			for ( const { chunks, lods } of layers ) {

				for ( const lod of lods ) lod.count = 0;
				for ( const chunk of chunks ) {

					if ( frustum.planes.some( p => p.normal.x * chunk.x + p.normal.y * chunk.y + p.normal.z * chunk.z + p.constant < - chunk.reach ) ) continue;
					const away = Math.hypot( chunk.x - eye.x, chunk.z - eye.z ) - chunk.reach * 0.6;
					const lod = lods.find( l => away < l.reach ) ?? lods[ lods.length - 1 ];
					lod.at.setXY( lod.count ++, chunk.c, chunk.r );

				}

				for ( const lod of lods ) { lod.mesh.visible = lod.count > 0; lod.mesh.geometry.instanceCount = lod.count; if ( lod.count ) lod.at.needsUpdate = true; }

			}

			shading.update();

		},
		shadeNow: () => shading.finish(),
		dispose() {

			for ( const { lods } of layers ) for ( const { mesh } of lods ) mesh.geometry.dispose();
			group.removeFromParent();

		},
	};

}

// The same from a picture of slopes, 128 level and `steepest` (m to the metre) at either end of a square-root scale.
function facesOf( { image, steepest } ) {

	const side = image.height, canvas = new OffscreenCanvas( side * 2, side ), ctx = canvas.getContext( '2d', { willReadFrequently: true } );
	ctx.drawImage( image, 0, 0 );
	image.close();
	const from = ctx.getImageData( 0, 0, side * 2, side ).data, bytes = new Uint8Array( side * side * 4 );
	const slope = Float32Array.from( { length: 256 }, ( _, i ) => { const v = ( i - 128 ) / 127; return v * Math.abs( v ) * steepest; } );
	for ( let r = 0; r < side; r ++ ) for ( let c = 0; c < side; c ++ ) {

		const o = ( r * side + c ) * 4, x = slope[ from[ ( r * side * 2 + c ) * 4 ] ], z = - slope[ from[ ( r * side * 2 + side + c ) * 4 ] ], l = 127.5 / Math.sqrt( x * x + z * z + 1 );
		bytes[ o ] = 127.5 + x * l; bytes[ o + 1 ] = 127.5 + l; bytes[ o + 2 ] = 127.5 + z * l; bytes[ o + 3 ] = 255;

	}

	return { bytes, side };

}

// Which way each point of a grid faces, as a picture ( scene x, up, z ).
function facing( heights, side, step ) {

	const out = new Uint8Array( side * side * 4 );
	for ( let r = 0; r < side; r ++ ) for ( let c = 0; c < side; c ++ ) {

		const i = r * side + c, west = heights[ c ? i - 1 : i ], east = heights[ c < side - 1 ? i + 1 : i ], north = heights[ r ? i - side : i ], south = heights[ r < side - 1 ? i + side : i ];
		// (Up to the east is up to -x.)
		const x = ( east - west ) / ( 2 * step ), z = - ( north - south ) / ( 2 * step ), l = 127.5 / Math.sqrt( x * x + z * z + 1 );
		out[ i * 4 ] = 127.5 + x * l; out[ i * 4 + 1 ] = 127.5 + l; out[ i * 4 + 2 ] = 127.5 + z * l; out[ i * 4 + 3 ] = 255;

	}

	return out;

}

// The shade map: for each spot how much of the sky it sees (once), and whether the sun's behind the land there.
function shader( grids, toward ) {

	const N = SHADE, bytes = shadeMap.image.data, drawn = new Vector3( 0, - 1, 0 ), sun = new Vector3();
	const parts = [ grids.near, grids.far ].map( grid => ( { grid, cell: 2 * grid.half / N, top: grid.heights.reduce( ( a, b ) => Math.max( a, b ), - Infinity ), at: new Float32Array( N * N ) } ) );
	for ( const { grid, cell, at } of parts ) for ( let r = 0; r < N; r ++ ) for ( let c = 0; c < N; c ++ ) at[ r * N + c ] = heightIn( grid, - grid.half + ( c + 0.5 ) * cell, grid.half - ( r + 0.5 ) * cell );
	let row = 0, working = 'sky', done = false;
	const DIRECTIONS = Array.from( { length: 8 }, ( _, k ) => [ Math.cos( k * Math.PI / 4 + 0.2 ), Math.sin( k * Math.PI / 4 + 0.2 ) ] );
	const spot = ( at, c, r ) => at[ Math.min( N - 1, Math.max( 0, Math.round( r ) ) ) * N + Math.min( N - 1, Math.max( 0, Math.round( c ) ) ) ];
	const lines = ( part, r ) => {

		const { cell, at, top } = parts[ part ], out = ( part * N * N + r * N ) * 2;
		for ( let c = 0; c < N; c ++ ) {

			const h = at[ r * N + c ];
			if ( working === 'sky' ) {

				let open = 0;
				for ( const [ dx, dy ] of DIRECTIONS ) {

					let rise = 0;
					for ( let d = 1.5; d < 40; d *= 1.6 ) rise = Math.max( rise, ( spot( at, c + dx * d, r + dy * d ) - h ) / ( d * cell ) );
					open += 1 - rise / Math.sqrt( 1 + rise * rise );

				}
				bytes[ out + c * 2 + 1 ] = Math.round( 255 * Math.min( 1, open / 8 * 1.08 ) );

			} else {

				// (East is -x, and north is up the rows.)
				const flat = Math.hypot( sun.x, sun.z ) || 1e-6, dx = - sun.x / flat, dy = - sun.z / flat, climb = sun.y / flat * cell;
				let clear = 1;
				for ( let d = 1.2; d < N; d += Math.max( 0.8, d * 0.035 ) ) {

					const ray = h + climb * d;
					if ( ray > top ) break;
					const x = c + dx * d, y = r + dy * d;
					if ( x < 0 || y < 0 || x > N - 1 || y > N - 1 ) break;
					const x0 = Math.floor( x ), y0 = Math.floor( y ), fx = x - x0, fy = y - y0, i = y0 * N + x0, right = x0 < N - 1 ? 1 : 0, below = y0 < N - 1 ? N : 0;
					const land = ( at[ i ] * ( 1 - fx ) + at[ i + right ] * fx ) * ( 1 - fy ) + ( at[ i + below ] * ( 1 - fx ) + at[ i + below + right ] * fx ) * fy;
					// (Softer the further off what casts it.)
					clear = Math.min( clear, 0.5 + ( ray - land ) / ( cell * 0.5 + d * cell * 0.012 ) );
					if ( clear <= 0 ) { clear = 0; break; }

				}
				bytes[ out + c * 2 ] = Math.round( 255 * clear );

			}

		}

	};
	const some = until => {

		while ( ! done && performance.now() < until ) {

			lines( Math.floor( row / N ), row % N );
			if ( ++ row < N * 2 ) continue;
			row = 0;
			if ( working === 'sky' ) { working = 'sun'; sun.copy( toward ); } else { done = true; drawn.copy( sun ); }
			shadeMap.needsUpdate = true;

		}

	};
	const moved = () => { if ( done && toward.dot( drawn ) < 0.99985 ) { done = false; sun.copy( toward ); } };
	return { update() { moved(); if ( ! done ) some( performance.now() + 2 ); }, finish() { moved(); some( Infinity ); } };

}
