import { CanvasTexture, Color, DataTexture, DoubleSide, FloatType, InstancedBufferGeometry, LinearFilter, Mesh, MeshLambertMaterial, NearestFilter, RedFormat, Vector2, Float32BufferAttribute } from 'three';
import { WIND } from './wind.js';

// Grass near the camera: tufts of blades over the parks, meadows, marshes and scrub, swaying in the
// wind (wind.js), thinning out and shrinking away at the edge of their ring so they don't end in a
// line. One mesh whose tufts are all placed by the graphics card: a grid of them goes round with the
// camera, each grid square's tuft at its own spot in the world (so they don't swim as you move), set
// on the ground (the ground's own heights, on the same two triangles a grid square is drawn as) and
// left out where a map of where grass grows says it doesn't: off the streets and their sidewalks, the
// water and everything that isn't green. A phone gets fewer, plainer tufts, in a smaller ring.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The tufts' spacing (m), the ring's radius (m) and how many blades a tuft has.
const STEP = TOUCH ? 0.75 : 0.5;
const RADIUS = TOUCH ? 26 : 44;
const BLADES = TOUCH ? 4 : 7;
// How thick grass grows on each kind of ground (0 none). LAWN is mown: thick and short; what's over it
// grows long, what's under it is thin and long.
const LAWN = 0.75;
const GROWS = { green: LAWN, meadow: 1, marsh: 0.95, scrub: 0.42, tundra: 0.38, crop: 0.28, forest: 0.24 };
// The map of where it grows: this many metres a pixel at most, and no more pixels a side than this.
// (A phone's is coarser: at 2 m Vancouver's is 51 MB of graphics memory.)
const MAP_M = TOUCH ? 3.5 : 2, MAP_MOST = 4096;

// One tuft: blades spread over the tuft's own patch, each a single leaning point, in the tuft's own frame
// (foot at 0, about 0.5 m tall at scale 1). up: 0 at a blade's foot to 1 at its tip; which: the blade's
// own number, for its shade.
function tuft() {

	const position = [], up = [], which = [], index = [];
	let seed = 11;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let b = 0; b < BLADES; b ++ ) {

		const turn = ( b / BLADES + random() * 0.2 ) * Math.PI * 2, out = Math.sqrt( ( b + 0.4 ) / BLADES ) * STEP * 0.55, facing = random() * Math.PI * 2;
		const tall = 0.34 + random() * 0.3, wide = 0.04 + random() * 0.02, lean = ( 0.1 + random() * 0.2 ) * ( random() < 0.5 ? - 1 : 1 );
		const x = Math.cos( turn ) * out, z = Math.sin( turn ) * out, c = Math.cos( facing ), s = Math.sin( facing ), first = position.length / 3;
		position.push( x - c * wide, 0, z - s * wide, x + c * wide, 0, z + s * wide, x - s * lean, tall, z + c * lean );
		up.push( 0, 0, 1 );
		const own = random();
		which.push( own, own, own );
		index.push( first, first + 1, first + 2 );

	}
	const geometry = new InstancedBufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'up', new Float32BufferAttribute( up, 1 ) );
	geometry.setAttribute( 'which', new Float32BufferAttribute( which, 1 ) );
	geometry.setIndex( index );
	return geometry;

}

// The map of where grass grows, and its colour there: red and green its green's, blue how thick it
// grows. city: the city record (its ground grid and streets); look: looks.js's (its own greens).
function growthMap( city, look ) {

	const { columns, rows, spacing, west, north, kinds } = city.ground;
	const names = city.ground.kinds_names ?? [ 'land', 'sea', 'green', 'sand', 'lake' ];
	const wide = ( columns - 1 ) * spacing, high = ( rows - 1 ) * spacing;
	const per = Math.max( MAP_M, wide / MAP_MOST, high / MAP_MOST );
	const width = Math.ceil( wide / per ), height = Math.ceil( high / per );
	const canvas = document.createElement( 'canvas' );
	canvas.width = width;
	canvas.height = height;
	const g = canvas.getContext( '2d' );
	g.fillStyle = '#000';
	g.fillRect( 0, 0, width, height );
	const colour = new Color();
	const styles = names.map( name => {

		const grows = GROWS[ name ] ?? 0;
		if ( ! grows ) return null;
		colour.set( look?.ground?.[ name ] ?? ( name === 'green' ? 0x7fa86a : name === 'meadow' ? 0x95b466 : name === 'marsh' ? 0x6c8c62 : name === 'forest' ? 0x4d6b40 : name === 'crop' ? 0xbfb56c : 0x8e9a62 ) );
		return `rgb(${ Math.round( colour.r * 255 ) },${ Math.round( colour.g * 255 ) },${ Math.round( grows * 255 ) })`;

	} );
	// Each ground point's square (centred on it, as the ground's colours blend).
	const cell = spacing / per;
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const style = styles[ kinds[ r * columns + c ] ];
		if ( ! style ) continue;
		g.fillStyle = style;
		g.fillRect( ( c - 0.5 ) * cell, ( r - 0.5 ) * cell, cell + 0.5, cell + 0.5 );

	}
	// The streets and their sidewalks (2.5 m a side under the streets) and paths: none.
	g.strokeStyle = '#000';
	g.lineCap = g.lineJoin = 'round';
	for ( const [ line, width, kind ] of city.roads ?? [] ) {

		g.lineWidth = ( width + ( kind === 'path' ? 0.8 : 6 ) ) / per;
		g.beginPath();
		for ( let i = 0; i < line.length; i += 2 ) {

			const x = ( line[ i ] / 10 - west ) / per, y = ( north - line[ i + 1 ] / 10 ) / per;
			if ( i ) g.lineTo( x, y );
			else g.moveTo( x, y );

		}
		g.stroke();

	}
	const texture = new CanvasTexture( canvas );
	texture.flipY = false;
	texture.minFilter = texture.magFilter = LinearFilter;
	texture.generateMipmaps = false;
	return { texture, canvas, per, size: new Vector2( width * per, height * per ) };

}

export function buildGrass( city, { look = null } = {} ) {

	const ground = city?.ground;
	if ( ! ground?.heights || ! ground.kinds ) return null;
	const { columns, rows, spacing, west, north } = ground;
	const map = growthMap( city, look );
	const heights = new DataTexture( Float32Array.from( ground.heights ), columns, rows, RedFormat, FloatType );
	heights.minFilter = heights.magFilter = NearestFilter;
	heights.needsUpdate = true;

	const across = Math.ceil( RADIUS * 2 / STEP );
	const geometry = tuft();
	geometry.instanceCount = across * across;
	const origin = { value: new Vector2() };
	const material = new MeshLambertMaterial( { side: DoubleSide } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, {
			grassOrigin: origin, grassMap: { value: map.texture }, grassHeights: { value: heights },
			windTime: WIND.time, windPush: WIND.push, windSpeed: WIND.speed,
		} );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
uniform vec2 grassOrigin;
uniform sampler2D grassMap;
uniform sampler2D grassHeights;
uniform float windTime;
uniform vec2 windPush;
uniform float windSpeed;
attribute float up;
attribute float which;
varying vec3 vGrass;
// (A whole-number hash: sin() of big numbers isn't to be trusted on every graphics card.)
float grassHash( vec2 p, uint salt ) {
	uvec2 q = uvec2( ivec2( floor( p ) ) );
	uint h = q.x * 1664525u ^ ( q.y + salt ) * 1013904223u;
	h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;
	return float( h & 0xffffffu ) / 16777216.0;
}
float groundAt( vec2 en ) {
	vec2 g = clamp( vec2( ( en.x - ${ west.toFixed( 3 ) } ) / ${ spacing.toFixed( 3 ) }, ( ${ north.toFixed( 3 ) } - en.y ) / ${ spacing.toFixed( 3 ) } ), vec2( 0.0 ), vec2( ${ columns - 1.001 }, ${ rows - 1.001 } ) );
	ivec2 i = ivec2( floor( g ) );
	vec2 f = g - vec2( i );
	float a = texelFetch( grassHeights, i, 0 ).r, b = texelFetch( grassHeights, i + ivec2( 1, 0 ), 0 ).r;
	float d = texelFetch( grassHeights, i + ivec2( 0, 1 ), 0 ).r, e = texelFetch( grassHeights, i + ivec2( 1, 1 ), 0 ).r;
	return f.x + f.y <= 1.0 ? a + ( b - a ) * f.x + ( d - a ) * f.y : e + ( d - e ) * ( 1.0 - f.x ) + ( b - e ) * ( 1.0 - f.y );
}` )
			.replace( '#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );' )
			.replace( '#include <begin_vertex>', `
vec2 square = grassOrigin + vec2( float( gl_InstanceID % ${ across } ), float( gl_InstanceID / ${ across } ) );
float h1 = grassHash( square, 0u ), h2 = grassHash( square, 7919u ), h3 = grassHash( square, 15401u ), h4 = grassHash( square, 27361u );
vec2 spot = ( square + 0.1 + 0.8 * vec2( h1, h2 ) ) * ${ STEP.toFixed( 3 ) };
// (The scene's x is west: the map's east is -x.)
vec2 en = vec2( - spot.x, spot.y );
vec2 mapAt = vec2( en.x - ${ west.toFixed( 3 ) }, ${ north.toFixed( 3 ) } - en.y ) / vec2( ${ map.size.x.toFixed( 3 ) }, ${ map.size.y.toFixed( 3 ) } );
vec4 grows = texture2D( grassMap, mapAt );
float inside = step( 0.02, grows.b ) * step( 0.0, mapAt.x ) * step( mapAt.x, 1.0 ) * step( 0.0, mapAt.y ) * step( mapAt.y, 1.0 );
float far = distance( spot, cameraPosition.xz ) / ${ RADIUS.toFixed( 1 ) };
// Clumps and gaps (a slow noise), thinner toward the ring's edge, where what's left grows a touch bigger.
float clump = 0.55 + 0.45 * sin( spot.x * 0.23 + sin( spot.y * 0.17 ) * 2.0 ) * sin( spot.y * 0.19 + spot.x * 0.05 );
// (Mown or long: by how thick the map says it is.)
float longer = max( smoothstep( 0.8, 0.92, grows.b ), 1.0 - smoothstep( 0.45, 0.6, grows.b ) );
float thick = min( 1.0, grows.b * 1.34 );
float keep = step( h3, thick * mix( 0.72 + 0.28 * clump, clump, longer ) * ( 1.0 - 0.45 * smoothstep( 0.35, 1.0, far ) ) ) * inside;
float size = keep * ( 1.0 - smoothstep( 0.78, 1.0, far ) ) * ( 0.65 + 0.7 * h4 );
float tall = mix( 0.3 + 0.12 * clump, 1.0, longer ) * ( 1.0 + 0.4 * far );
float turn = h4 * 6.2832 + h1 * 3.0;
// (A tuft's blades stay spread as far apart whatever their height; further off fewer, so a little wider.)
vec3 transformed = vec3( position.x * cos( turn ) - position.z * sin( turn ), position.y * tall, position.x * sin( turn ) + position.z * cos( turn ) ) * size;
// In the wind: pushed over by how high up the blade it is, rippling across the field.
float gust = 0.6 + 0.4 * sin( windTime * 0.5 + dot( spot, vec2( 0.05, 0.04 ) ) );
float wave = sin( windTime * 2.2 - dot( spot, windPush ) * 0.35 + h1 * 1.5 ) * 0.5 + 0.5;
transformed.xz += windPush * up * up * size * tall * ( 0.04 + 0.018 * windSpeed ) * gust * ( 0.4 + 0.6 * wave );
transformed += vec3( spot.x, groundAt( en ) - 0.02, spot.y );
// Darker down in the tuft, lighter and a little yellower at the tips, no two tufts quite alike.
// (The map's colours are as written, sRGB; lit in linear.)
vec3 green = pow( vec3( grows.r, grows.g, grows.r * 0.45 + 0.02 ), vec3( 2.2 ) );
vGrass = green * mix( 0.62, 1.32, up ) * ( 0.82 + 0.36 * which ) * vec3( 1.0 + ( h2 - 0.5 ) * 0.16, 1.0 + ( h1 - 0.5 ) * 0.1, 0.9 + up * 0.12 );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vGrass;' )
			.replace( '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vGrass;' );

	};
	material.customProgramCacheKey = () => `grass:${ across }:${ BLADES }:2`;
	const mesh = new Mesh( geometry, material );
	mesh.name = 'grass';
	mesh.frustumCulled = false;
	mesh.raycast = () => {};
	mesh.receiveShadow = true;
	mesh.renderOrder = - 1;

	return {
		mesh,
		map,
		// Each frame: the ring follows the camera (in whole grid squares, so each tuft keeps its spot).
		update( camera ) {

			origin.value.set( Math.floor( camera.position.x / STEP ) - across / 2, Math.floor( camera.position.z / STEP ) - across / 2 );

		},
		dispose() {

			geometry.dispose();
			material.dispose();
			map.texture.dispose();
			heights.dispose();

		},
	};

}
