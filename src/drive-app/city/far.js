import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial } from 'three';

// The country round a city: the real mountains, hills and shores (scripts/make-far.py, the
// Copernicus DEM every 150 m) out to 30 km, so the skyline past the streets is the real one (for
// Vancouver, the North Shore mountains, snow on top in winter). Coloured by height and steepness,
// and hazed by its own distance rather than the scene's fog, which would hide it entirely. Not
// solid: nothing reaches it.

export async function loadFar( cityFile ) {

	try {

		const base = cityFile.replace( /\.json$/, '' );
		const [ meta, bin ] = await Promise.all( [ fetch( `${ base }.far.json` ), fetch( `${ base }.far.bin` ) ] );
		if ( ! meta.ok || ! bin.ok ) return null;
		return { ...( await meta.json() ), heights: new Int16Array( await bin.arrayBuffer() ) };

	} catch {

		return null;

	}

}

const FOREST = new Color( 0x2c3d30 ), ROCK = new Color( 0x6b6a66 ), SNOW = new Color( 0xf2f4f7 ), SHORE = new Color( 0x56664f );

export function buildFar( far, { haze = new Color( 0xdde8ef ), snowLine = 1050 } = {} ) {

	const { columns, rows, spacing, west, north, heights } = far;
	const position = new Float32Array( columns * rows * 3 );
	const colour = new Float32Array( columns * rows * 3 );
	const c = new Color();
	const h = ( col, row ) => heights[ Math.min( rows - 1, Math.max( 0, row ) ) * columns + Math.min( columns - 1, Math.max( 0, col ) ) ];
	for ( let row = 0; row < rows; row ++ ) {

		for ( let col = 0; col < columns; col ++ ) {

			const i = row * columns + col;
			const y = heights[ i ];
			position.set( [ - ( west + col * spacing ), y, north - row * spacing ], i * 3 );
			const slope = Math.hypot( h( col + 1, row ) - h( col - 1, row ), h( col, row + 1 ) - h( col, row - 1 ) ) / ( 2 * spacing );
			c.copy( y < 40 ? SHORE : FOREST ).lerp( ROCK, Math.min( 1, Math.max( 0, ( slope - 0.6 ) * 1.5 ) ) );
			// Snow above the snow line, thinner on cliffs.
			c.lerp( SNOW, Math.min( 1, Math.max( 0, ( y - snowLine ) / 220 ) ) * ( 1 - Math.min( 0.6, Math.max( 0, slope - 0.9 ) ) ) );
			colour.set( [ c.r, c.g, c.b ], i * 3 );

		}

	}

	const index = [];
	for ( let row = 0; row < rows - 1; row ++ ) {

		for ( let col = 0; col < columns - 1; col ++ ) {

			const a = row * columns + col, b = a + 1, d = a + columns, e = d + 1;
			// Skip cells wholly sunk under the city or the sea.
			if ( Math.max( heights[ a ], heights[ b ], heights[ d ], heights[ e ] ) < 0 ) continue;
			index.push( a, d, b, b, d, e );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( colour, 3 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	geometry.computeBoundingSphere();
	const material = new MeshStandardMaterial( { vertexColors: true, roughness: 0.95, metalness: 0, fog: false } );
	material.onBeforeCompile = shader => {

		shader.uniforms.hazeColour = { value: haze };
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
varying vec3 vFarPos;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vFarPos = transformed;` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform vec3 hazeColour;
varying vec3 vFarPos;
float farHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float farNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( farHash( i ), farHash( i + vec2( 1, 0 ) ), f.x ), mix( farHash( i + vec2( 0, 1 ) ), farHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	// Forest: where it's green, a canopy of crowns and clearings rather than a smooth colour.
	float forest = smoothstep( 0.0, 0.02, diffuseColor.g - diffuseColor.r );
	float crowns = farNoise( vFarPos.xz / 14.0 ) * 0.55 + farNoise( vFarPos.xz / 90.0 ) * 0.45;
	diffuseColor.rgb *= mix( 1.0, 0.62 + 0.7 * crowns, forest );
}` )
			.replace( '#include <fog_fragment>', `
{
	// Aerial haze: thin close by, the far ranges a pale blue-grey silhouette.
	float dist = length( vViewPosition );
	float haze = 1.0 - exp( - dist / 16000.0 );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, hazeColour, clamp( haze * 0.9 + 0.08, 0.0, 0.92 ) );
}` );

	};

	material.customProgramCacheKey = () => 'cityfar';
	const mesh = new Mesh( geometry, material );
	mesh.name = 'far';
	mesh.raycast = () => {};
	return mesh;

}
