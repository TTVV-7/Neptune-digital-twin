import { CustomBlending, DataArrayTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, RepeatWrapping, RGBAFormat, SrcAlphaFactor, UnsignedByteType, ZeroFactor } from 'three';
import { fetchAgain } from '../fetch-again.js';
import { LAID, laidUniforms } from './laid-streets.js';
import { LIT_COLOUR, LIT_GLOW, LIT_PARS, litUniforms } from './lit-road.js';
import { flatGround } from './styles.js';
import { WONDER, wonderLit, wonderUniforms } from './wonder-ground.js';
import { SNOW_COLOUR, SNOW_GLSL, SNOWFALL } from './snow.js';

// What the streets, sidewalks and open ground are made of, close up: asphalt's stones and the wear in
// its wheel paths, sidewalks' slabs and kerbs, lawns, forest floors, rock and sand. All of them read one
// stack of tileable pictures (drive/public/cities/ground/, made by scripts/make-ground-textures.py):
// each says how light, how warm and which way it leans every few millimetres; the colours, the wide
// variation, the joints and the wear are worked out here from where a spot is. So it's one texture for
// all of it, and from far off (where the pictures' small detail averages out) no repeat shows.
// A phone gets smaller pictures, fewer reads a pixel and no small shadows or shine.
// ?ground=0: the plainer ground as it was.

export const GROUND = typeof location === 'undefined' || new URLSearchParams( location.search ).get( 'ground' ) !== '0';
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SIDE = TOUCH ? 512 : 1024;
const LAYERS = [ 'asphalt', 'concrete', 'lawn', 'litter', 'rock', 'grit', 'setts', 'meadow' ];
// How steep each one's small bumps are drawn.
const BUMPS = [ 0.6, 0.9, 0.55, 0.55, 1.1, 0.8, 0.7, 0.55 ];

let tiles = null, loading = null;
// The stack: red how light (0.5 as light as what's round it, 1 twice that), green and blue the lean across
// and down (what's lighter taken as higher), alpha how warm its colour is (0.5 the middle).
function groundTiles() {

	if ( tiles ) return tiles;
	const data = new Uint8Array( SIDE * SIDE * 4 * LAYERS.length ).fill( 128 );
	tiles = new DataArrayTexture( data, SIDE, SIDE, LAYERS.length );
	tiles.format = RGBAFormat;
	tiles.type = UnsignedByteType;
	tiles.wrapS = tiles.wrapT = RepeatWrapping;
	tiles.magFilter = LinearFilter;
	tiles.minFilter = LinearMipmapLinearFilter;
	tiles.generateMipmaps = true;
	tiles.anisotropy = TOUCH ? 4 : 8;
	tiles.needsUpdate = true;
	return tiles;

}

// Before the drive starts: the pictures, read and their leans worked out. (Without them the ground's
// plain, not missing.)
export function loadGround() {

	return loading ??= Promise.all( LAYERS.map( async ( name, layer ) => {

		const res = await fetchAgain( `/cities/ground/${ name }${ SIDE === 512 ? '-512' : '' }.webp` );
		if ( ! res.ok ) throw new Error( `ground ${ name }: ${ res.status }` );
		const image = await createImageBitmap( await res.blob(), { colorSpaceConversion: 'none' } );
		const canvas = document.createElement( 'canvas' );
		canvas.width = SIDE * 2;
		canvas.height = SIDE;
		const ctx = canvas.getContext( '2d', { willReadFrequently: true } );
		ctx.drawImage( image, 0, 0, SIDE * 2, SIDE );
		image.close();
		const from = ctx.getImageData( 0, 0, SIDE * 2, SIDE ).data, to = groundTiles().image.data, start = layer * SIDE * SIDE * 4, k = BUMPS[ layer ] * SIDE / 1024;
		const high = ( x, y ) => from[ ( ( y & ( SIDE - 1 ) ) * SIDE * 2 + ( x & ( SIDE - 1 ) ) ) * 4 ];
		for ( let y = 0; y < SIDE; y ++ ) for ( let x = 0; x < SIDE; x ++ ) {

			const o = start + ( y * SIDE + x ) * 4;
			to[ o ] = from[ ( y * SIDE * 2 + x ) * 4 ];
			to[ o + 1 ] = Math.max( 0, Math.min( 255, 128 + ( high( x - 1, y ) - high( x + 1, y ) ) * k ) );
			to[ o + 2 ] = Math.max( 0, Math.min( 255, 128 + ( high( x, y - 1 ) - high( x, y + 1 ) ) * k ) );
			to[ o + 3 ] = from[ ( y * SIDE * 2 + SIDE + x ) * 4 ];

		}

	} ).map( one => one.catch( err => console.warn( 'City Drive: plainer ground', err?.message ?? err ) ) ) ).then( () => {

		tiles = groundTiles();
		tiles.needsUpdate = true;
		// Once it's on the graphics card, the page's own copy (as big again) isn't needed.
		tiles.onUpdate = () => { tiles.image.data = null; };

	} );

}

const NOISE = /* glsl */`// (No sin() of big numbers: not every graphics card agrees on those.)
float gHash( vec2 p ) {
	vec3 q = fract( vec3( p.xyx ) * 0.1031 );
	q += dot( q, q.yzx + 33.33 );
	return fract( ( q.x + q.y ) * q.z );
}
float gNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( gHash( i ), gHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gHash( i + vec2( 0.0, 1.0 ) ), gHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
`;

const GLSL = /* glsl */`
${ TOUCH ? '#define GROUND_SMALL' : '' }
uniform highp sampler2DArray groundTiles;
uniform float flatGround;
uniform float groundMirrored;
// How much of a mirror it is, wet (WET sets it): 0 dry, 1 a puddle. lighting.js reads it too.
#define GROUND_MIRROR
float groundMirror = 0.0;
varying vec3 vGroundAt;
${ NOISE }// The same noise with its slope: how far a spot is from its middle value's winding line, for cracks.
float gLine( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ), u = f * f * ( 3.0 - 2.0 * f ), du = 6.0 * f * ( 1.0 - f );
	float a = gHash( i ), b = gHash( i + vec2( 1.0, 0.0 ) ), c = gHash( i + vec2( 0.0, 1.0 ) ), d = gHash( i + vec2( 1.0, 1.0 ) );
	float n = a + ( b - a ) * u.x + ( c - a ) * u.y + ( a - b - c + d ) * u.x * u.y;
	vec2 slope = du * vec2( b - a + ( a - b - c + d ) * u.y, c - a + ( a - b - c + d ) * u.x );
	return abs( n - 0.5 ) / max( length( slope ), 0.25 );
}
// One of the pictures, \`size\` m to the tile, off a spot in metres.
#define G_TILE( at, size, layer ) textureGrad( groundTiles, vec3( ( at ) / ( size ), layer ), gdx * flatGround / ( size ), gdy * flatGround / ( size ) )
// Its light and dark on a colour, \`k\` of it (1: all), and its warm and cool.
vec3 gLit( vec3 c, vec4 tile, float k, float warm ) {
	float w = ( tile.a - 0.5 ) * 0.7 * warm;
	return c * mix( 1.0, tile.r * 2.0, k ) * vec3( 1.0 + w, 1.0, 1.0 - w );
}
// A band's cover: 1 within \`half\` m of its middle, softened over a pixel, and thinner than a pixel, paler.
float gBand( float off, float halfWide, float px ) {
	return clamp( ( halfWide - abs( off ) ) / max( px, 0.004 ) + 0.5, 0.0, 1.0 ) * min( 1.0, halfWide * 2.0 / max( px, 0.0001 ) );
}
`;

// Set each frame the finishing pass mirrors the city in the wet streets (street-mirror.js); 0 without it.
export const groundMirrored = { value: 0 };

// How much of the view a wet spot throws back: by how flat it's seen, and only on what lies level.
const BOUNCE = 'groundMirror * ( 0.2 + 0.8 * pow( 1.0 - clamp( - vFogRel.y / max( length( vFogRel ), 1e-3 ), 0.0, 1.0 ), 3.0 ) ) * smoothstep( 0.7, 0.92, inverseTransformDirection( normalize( vNormal ), viewMatrix ).y * ( gl_FrontFacing ? 1.0 : - 1.0 ) )';
// A phone's ground has no picture of the sky to mirror: the air's colour at the horizon stands for it.
const SHEEN = /* glsl */`
	#if defined( GROUND_SMALL ) && defined( USE_FOG )
	if ( groundMirror > 0.0 ) {
		#ifdef TONE_MAPPING
			vec3 groundSky = sRGBTransferEOTF( vec4( fogColor, 1.0 ) ).rgb;
		#else
			vec3 groundSky = fogColor;
		#endif
		outgoingLight = mix( outgoingLight, groundSky, 0.75 * ${ BOUNCE } );
	}
	#endif`;
// For the finishing pass, the picture's alpha: 1 and the share of the pixel that's mirrored on top (the
// water's goes below 1: water.js), less what the air between hides.
const MIRRORED = /* glsl */`
	#if ! defined( GROUND_SMALL ) && defined( USE_FOG )
	gl_FragColor.a = 1.0;
	if ( groundMirrored > 0.0 && groundMirror > 0.0 ) gl_FragColor.a += groundMirrored * ( 1.0 - clamp( fogFactor, 0.0, 1.0 ) ) * ${ BOUNCE };
	#endif`;

// Paving that isn't shiny in itself (a town's yards, streets.js's sidewalks), wet: the street lamps' own number
// (lighting.js) says how much. of: how much of it is paved.
const WET_STONE = of => /* glsl */`
	#ifdef CITY_LIGHTS
	if ( cityNight.y > 0.02 ) {
		float pool = smoothstep( 0.56, 0.66, gNoise( at * 0.33 ) * 0.7 + gNoise( at * 1.3 + 7.0 ) * 0.2 + 0.05 ) * cityNight.y * ${ of };
		diffuseColor.rgb *= 1.0 - 0.45 * pool;
		groundMirror = mix( 0.5 * ${ of }, 1.0, pool ) * cityNight.y;
	}
	#endif`;

// The same for a material that isn't one of these. at: where a spot is on the ground (x, z), in its shader.
export function mirrorsWet( shader, at ) {

	shader.uniforms.groundMirrored = groundMirrored;
	shader.fragmentShader = shader.fragmentShader
		.replace( 'void main() {', `${ TOUCH ? '#define GROUND_SMALL' : '' }
uniform float groundMirrored;
#define GROUND_MIRROR
float groundMirror = 0.0;
${ NOISE }
void main() {` )
		.replace( '#include <color_fragment>', `#include <color_fragment>\n{ vec2 at = ${ at };${ WET_STONE( '1.0' ) }\n}` )
		.replace( '#include <opaque_fragment>', `${ SHEEN }\n#include <opaque_fragment>` )
		.replace( '#include <dithering_fragment>', `#include <dithering_fragment>\n${ MIRRORED }` );

}

// Puts the ground's own code into a material: colour( ... ) sets diffuseColor.rgb, bump (the lean, world x
// and z) and shine (what its roughness is multiplied by). street: one that keeps its gold once driven
// (lit-road.js).
function dressed( name, options, { attributes = '', vertex = '', pars = '', colour, uniforms = {}, street = false, after = null } ) {

	const material = TOUCH ? new MeshLambertMaterial( { side: DoubleSide, ...options } ) : new MeshStandardMaterial( { side: DoubleSide, roughness: 0.95, metalness: 0, ...options } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, uniforms, laidUniforms, street ? litUniforms : {}, { groundTiles: { value: groundTiles() }, flatGround, groundMirrored } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>\nvarying vec3 vGroundAt;\n${ attributes }` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>\nvGroundAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz;\n${ vertex }` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ GLSL }\n${ LAID }\n${ street ? LIT_PARS : '' }${ pars }` )
			.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
	vec2 bump = vec2( 0.0 );
	float shine = 1.0;
	{
		vec2 at = vGroundAt.xz;
		vec2 gdx = dFdx( at ), gdy = dFdy( at );
		// (A pixel's size on the ground, m, and its longer side at a graze.)
		float px = min( length( gdx ), length( gdy ) ) + 0.25 * max( length( gdx ), length( gdy ) );
		${ colour }${ street ? LIT_COLOUR : '' }
		// (A street out over a drop, from under it: a slab of concrete in the shade, not a black sheet.)
		if ( normalize( cross( dFdx( vGroundAt ), dFdy( vGroundAt ) ) ).y < -0.1 ) diffuseColor.rgb = vec3( 0.42, 0.41, 0.39 );
	}` )
			.replace( '#include <emissivemap_fragment>', street ? LIT_GLOW : '#include <emissivemap_fragment>' )
			.replace( '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp( roughnessFactor * shine, 0.05, 1.0 );' )
			.replace( '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	#ifndef GROUND_SMALL
	normal = normalize( normal + ( viewMatrix * vec4( bump.x, 0.0, bump.y, 0.0 ) ).xyz );
	#endif` )
			.replace( '#include <opaque_fragment>', `${ SHEEN }\n#include <opaque_fragment>` )
			.replace( '#include <dithering_fragment>', `#include <dithering_fragment>\n${ MIRRORED }` );
		after?.( shader );

	};
	material.customProgramCacheKey = () => `ground-${ name }`;
	return material;

}

// How wet it is, from the roughness the weather gives the material (weather.js: 0.95 dry, 0.32 soaked; a
// phone's material has none: the street lamps' own number, lighting.js), and the puddles that stand in it.
const WET = /* glsl */`
	#ifdef GROUND_SMALL
		#ifdef CITY_LIGHTS
		if ( cityNight.y > 0.02 ) {
			float pool = smoothstep( 0.54, 0.66, gNoise( at * 0.33 ) * 0.8 + 0.14 * tile.r ) * cityNight.y;
			diffuseColor.rgb *= 1.0 - 0.45 * pool;
			groundMirror = mix( 0.4, 1.0, pool ) * cityNight.y;
		}
		#endif
	#else
	{
		float wet = clamp( ( 0.95 - roughness ) / 0.63, 0.0, 1.0 );
		if ( wet > 0.02 ) {
			float pool = smoothstep( 0.56, 0.66, gNoise( at * 0.33 ) * 0.7 + gNoise( at * 1.3 + 7.0 ) * 0.2 + 0.05 ) * wet;
			diffuseColor.rgb *= 1.0 - 0.45 * pool;
			bump *= 1.0 - 0.94 * pool;
			shine = mix( shine, 0.18, pool );
			groundMirror = wet * mix( 0.55, 1.0, pool );
		}
	}
	#endif`;

// The streets' asphalt. uv: m across from the middle and m along, over 6; road: a lane's width / 8,
// how far the lanes reach either side of the middle / 24, the street's own number, and how near a
// junction (1: in it, where streets lie over one another and so must look alike).
export const roadMaterial = ( options = {} ) => dressed( 'road', options, {
	street: true,
	attributes: 'attribute vec4 road;\nvarying vec4 vRoad;\nvarying vec2 vRoadAt;',
	vertex: 'vRoad = road;\nvRoadAt = uv * 6.0;',
	pars: 'varying vec4 vRoad;\nvarying vec2 vRoadAt;',
	colour: /* glsl */`
		vec4 tile = G_TILE( at, 1.1, 0.0 );
		// (Its number as a whole one: carried from corner to corner it's a hair off, either way.)
		float own = floor( vRoad.z * 255.0 + 0.5 );
		float meet = vRoad.w, street = 1.0 - meet;
		// Laid at different times: a street of its own, and reaches of it; old asphalt's paler, its stones worn bare.
		float reach = gNoise( at * 0.021 );
		float age = clamp( mix( vRoad.z, 0.5, meet ) * 0.75 + reach * 0.45 - 0.1, 0.0, 1.0 );
		vec3 c = mix( vec3( 0.058, 0.060, 0.064 ), vec3( 0.142, 0.138, 0.130 ), age );
		float grain = tile.r * 2.0 - 1.0;
		#ifndef GROUND_SMALL
			vec4 wide = G_TILE( mat2( 0.8, 0.6, -0.6, 0.8 ) * at, 8.3, 0.0 );
			grain += ( wide.r * 2.0 - 1.0 ) * 0.4;
		#endif
		c *= max( 0.1, 1.0 + grain * mix( 0.6, 1.0, age ) );
		bump = tile.gb - 0.5;
		// Broad blotches: damp, dust, spills.
		c *= 0.84 + 0.32 * gNoise( at * 0.31 + 11.0 );
		float lane = max( vRoad.x * 8.0, 2.0 ), lanes = vRoad.y * 24.0;
		float across = vRoadAt.x, along = vRoadAt.y;
		float inLane = ( fract( ( across + lanes ) / lane ) - 0.5 ) * lane;
		float driven = street * ( 1.0 - smoothstep( lanes - 0.1, lanes + 0.2, abs( across ) ) );
		// Wheel paths: polished smoother and a shade paler; between them, oil dripped down the lane's middle.
		float wander = ( gNoise( vec2( along * 0.05, floor( ( across + lanes ) / lane ) + vRoad.z * 57.0 ) ) - 0.5 ) * 0.4;
		float wheel = driven * ( 1.0 - smoothstep( 0.12, 0.5, abs( abs( inLane + wander ) - 0.82 ) ) );
		float oil = driven * ( 1.0 - smoothstep( 0.05, 0.55, abs( inLane + wander ) ) ) * ( 0.35 + 0.65 * gNoise( vec2( along * 0.21, across * 0.4 ) ) );
		c *= 1.0 + 0.04 * wheel - 0.15 * oil;
		shine = 1.0 - 0.04 * wheel - 0.10 * smoothstep( 0.55, 0.8, tile.r ) - 0.12 * oil;
		bump *= 1.0 - 0.45 * wheel;
		// (Brick in the road too, where the street's laid with it: laid-streets.js.)
		float laid = laidCount > 0 ? laidAt( at ) : 0.0;
		if ( laidUnder( laid ) ) { c = laidRoad( laid, at, px ) * ( 1.0 - 0.1 * oil ); bump *= 0.5; street = 0.0; }
		// Dust and grit where no wheel goes: the kerbs' edge.
		c = mix( c, vec3( 0.17, 0.155, 0.13 ) * ( 0.8 + 0.4 * tile.r ), 0.4 * street * smoothstep( lanes, lanes + 1.0, abs( across ) ) * gNoise( at * 0.6 ) );
		if ( street > 0.02 ) {
			// Repairs cut square to the street, newer and blacker or older and paler, sealed round the edge.
			vec2 cell = floor( vec2( ( across + lanes ) / lane, along / 13.0 ) ), in_ = vec2( fract( ( across + lanes ) / lane ) * lane, fract( along / 13.0 ) * 13.0 );
			float pick = gHash( cell + own );
			if ( pick > 0.8 ) {
				float from = 1.0 + 5.0 * gHash( cell + 3.1 ), to = from + 1.6 + 5.0 * gHash( cell + 7.7 );
				float side0 = pick > 0.91 ? lane * ( 0.15 + 0.4 * gHash( cell + 5.9 ) ) : 0.08, side1 = pick > 0.91 ? side0 + 0.7 : lane - 0.08;
				float out_ = max( max( side0 - in_.x, in_.x - side1 ), max( from - in_.y, in_.y - to ) );
				float inside = clamp( 0.5 - out_ / max( px, 0.01 ), 0.0, 1.0 ) * street;
				c *= mix( 1.0, gHash( cell + 1.7 ) > 0.35 ? 0.66 : 1.18, inside );
				float seal = gBand( out_ + 0.03 * tile.r, 0.035, px ) * street;
				c *= 1.0 - 0.62 * seal;
				shine *= 1.0 - 0.15 * seal;
			}
			// The joint the paver left between lanes.
			c *= 1.0 - 0.4 * street * gBand( abs( inLane ) - lane * 0.5 + 0.02, 0.012, px ) * step( abs( across ), lanes - 0.5 );
			// Cracks across, every 7 to 20 m of an older street, sealed with tar.
			float row = floor( along / 14.0 );
			float crossing = abs( along - ( row + 0.2 + 0.6 * gHash( vec2( row, own ) ) ) * 14.0 + ( gNoise( vec2( across * 0.7, row * 7.0 ) ) - 0.5 ) * 1.6 + ( gNoise( vec2( across * 4.0, row * 3.0 ) ) - 0.5 ) * 0.22 );
			float tar = gBand( crossing, 0.024 + 0.014 * gNoise( at * 3.0 ), px ) * step( 0.42, age ) * street;
			#ifndef GROUND_SMALL
				// Ironwork: a manhole's cover now and then.
				float run = floor( along / 37.0 ), which = gHash( vec2( run, own + 19.0 ) );
				if ( which > 0.45 ) {
					vec2 off = vec2( across - ( gHash( vec2( run, 4.0 ) ) - 0.5 ) * lanes, along - ( run + 0.2 + 0.6 * gHash( vec2( run, 8.0 ) ) ) * 37.0 );
					float r = length( off );
					if ( r < 0.6 ) {
						float lid = clamp( ( 0.34 - r ) / max( px, 0.004 ) + 0.5, 0.0, 1.0 ) * street;
						vec2 studs = abs( fract( off * 11.0 ) - 0.5 );
						float stud = smoothstep( 0.2, 0.32, max( studs.x, studs.y ) ) * ( 1.0 - smoothstep( 0.02, 0.05, px ) );
						c = mix( c * ( 1.0 - 0.5 * gBand( r - 0.38, 0.06, px ) * street ), vec3( 0.085, 0.080, 0.075 ) * ( 0.75 + 0.5 * stud ) * ( 1.0 - 0.6 * gBand( r - 0.30, 0.012, px ) ), lid );
						shine = mix( shine, 0.5, lid );
						bump *= 1.0 - 0.8 * lid;
					}
				}
			#endif
			c = mix( c, vec3( 0.022, 0.022, 0.024 ), tar * 0.85 );
			shine *= 1.0 - 0.15 * tar;
			bump *= 1.0 - tar;
		}
		#ifndef GROUND_SMALL
			// Wandering cracks where it's old, some of them filled.
			float worn = smoothstep( 0.55, 0.7, gNoise( at * 0.15 + 31.0 ) ) * smoothstep( 0.35, 0.6, age );
			if ( worn > 0.01 ) {
				float crack = gLine( at * 0.55 + gNoise( at * 2.1 ) * 0.25 ) / 0.55;
				float open = gBand( crack, 0.003 + 0.009 * gNoise( at * 1.7 ), px ) * worn;
				c *= 1.0 - 0.7 * open;
				bump *= 1.0 - open;
			}
		#endif
		diffuseColor.rgb *= max( c, vec3( 0.012 ) );
		${ WET }`,
} );

// The other streets' surfaces OpenStreetMap maps (1 poured concrete, 2 setts and pavers, 3 gravel).
export const laidMaterial = surface => dressed( `laid-${ surface }`, {}, {
	street: true,
	attributes: 'attribute vec4 road;\nvarying vec4 vRoad;\nvarying vec2 vRoadAt;',
	vertex: 'vRoad = road;\nvRoadAt = uv * 6.0;',
	pars: 'varying vec4 vRoad;\nvarying vec2 vRoadAt;',
	colour: surface === 1 ? /* glsl */`
		vec4 tile = G_TILE( at, 1.5, 1.0 );
		vec2 slab = vec2( 3.6, 4.6 ), cell = floor( vRoadAt / slab ), in_ = ( fract( vRoadAt / slab ) - 0.5 ) * slab;
		vec3 c = vec3( 0.33, 0.325, 0.31 ) * ( 0.86 + 0.24 * gNoise( at * 0.07 ) ) * ( 0.94 + 0.12 * gHash( cell ) );
		c = gLit( c, tile, 1.0, 1.0 );
		bump = tile.gb - 0.5;
		float joint = max( gBand( abs( in_.x ) - slab.x * 0.5, 0.012, px ), gBand( abs( in_.y ) - slab.y * 0.5, 0.012, px ) );
		c *= 1.0 - 0.65 * joint;
		c *= 1.0 - 0.2 * ( 1.0 - smoothstep( 0.0, 0.7, abs( in_.x ) ) ) * gNoise( at * 0.4 );
		diffuseColor.rgb *= c;
		${ WET }` : /* glsl */`
		vec4 tile = G_TILE( ${ surface === 2 ? 'vRoadAt' : 'at' }, 1.1, ${ surface === 2 ? '6.0' : '5.0' } );
		vec3 c = ${ surface === 2 ? 'mix( vec3( 0.17, 0.155, 0.14 ), vec3( 0.23, 0.215, 0.20 ), gNoise( at * 0.3 ) )' : 'vec3( 0.30, 0.265, 0.21 ) * ( 0.8 + 0.4 * gNoise( at * 0.4 ) )' };
		c = gLit( c, tile, 0.9, 1.0 );
		bump = tile.gb - 0.5;
		shine = ${ surface === 2 ? '0.95 - 0.25 * smoothstep( 0.4, 0.6, tile.r )' : '1.0' };
		${ surface === 2 ? 'float laid = laidCount > 0 ? laidAt( at ) : 0.0;\n\t\tif ( laidUnder( laid ) ) { c = laidRoad( laid, at, px ); bump *= 0.5; }' : '' }
		diffuseColor.rgb *= c;
		${ WET }`,
} );

// A square made out of street (plazas.js). uv: m along it and across; laid: 0 long planks of dark stone with steel studs let into some,
// 1 pale gravel set in resin; its edge, where it faces out, a kerb of granite.
export const plazaMaterial = () => dressed( 'plaza', {}, {
	attributes: 'attribute float laid;\nvarying vec3 vPlaza;\nvarying float vUp;',
	vertex: 'vPlaza = vec3( uv, laid );\nvUp = normal.y;',
	pars: 'varying vec3 vPlaza;\nvarying float vUp;',
	colour: /* glsl */`
		vec4 tile = G_TILE( at, 1.5, 1.0 );
		float stain = gNoise( at * 0.55 ) * 0.6 + gNoise( at * 2.3 + 5.0 ) * 0.4;
		vec3 c;
		if ( vPlaza.z < 0.5 ) {
			// Planks 1.5 by 0.3 m, each row begun a third further on: three greys, in drifts.
			float row = floor( vPlaza.y / 0.3 );
			vec2 plank = vec2( vPlaza.x / 1.5 + row * 0.37, vPlaza.y / 0.3 ), cell = floor( plank ), in_ = ( fract( plank ) - 0.5 ) * vec2( 1.5, 0.3 );
			float own = gHash( cell ), drift = gNoise( cell * vec2( 0.19, 0.045 ) );
			float pale = step( 0.72, own * 0.55 + drift * 0.6 ), mid = step( 0.45, own * 0.55 + drift * 0.6 );
			c = mix( mix( vec3( 0.108, 0.110, 0.116 ), vec3( 0.150, 0.152, 0.156 ), mid ), vec3( 0.225, 0.224, 0.220 ), pale ) * ( 0.9 + 0.2 * own );
			c = gLit( c, tile, 1.0, 1.0 );
			bump = ( tile.gb - 0.5 ) * 0.6;
			float joint = max( gBand( abs( in_.x ) - 0.75, 0.004, px ), gBand( abs( in_.y ) - 0.15, 0.004, px ) );
			c *= 1.0 - 0.6 * joint;
			shine = 0.82 - 0.12 * stain;
			#ifndef GROUND_SMALL
				// (Studs the size of a coin.)
				vec2 studs = vPlaza.xy / vec2( 0.3, 0.3 ), at_ = ( fract( studs ) - 0.5 ) * 0.3;
				float lit = step( 0.86, gHash( floor( studs ) + 7.0 ) ) * ( 1.0 - smoothstep( 0.02, 0.026 + px, length( at_ ) ) ) * ( 1.0 - smoothstep( 0.015, 0.05, px ) );
				c = mix( c, vec3( 0.62, 0.60, 0.56 ), lit );
				shine = mix( shine, 0.3, lit );
			#endif
		} else {
			float grit = gNoise( at * 38.0 ) * ( 1.0 - smoothstep( 0.01, 0.05, px ) );
			c = mix( vec3( 0.43, 0.365, 0.275 ), vec3( 0.36, 0.31, 0.235 ), stain ) * ( 0.86 + 0.28 * grit );
			c = gLit( c, tile, 1.0, 1.0 );
			bump = ( tile.gb - 0.5 ) * 1.2;
		}
		float face = 1.0 - smoothstep( 0.3, 0.7, vUp );
		vec3 stone = vec3( 0.40, 0.392, 0.372 ) * ( 0.7 + 0.3 * stain ) * ( 1.0 - 0.6 * gBand( ( fract( vPlaza.x / 1.5 ) - 0.5 ) * 1.5, 0.006, px ) );
		c = mix( c, stone, face );
		c *= 0.86 + 0.24 * stain;
		diffuseColor.rgb *= c;
		${ WET }`,
} );

// Sidewalks, a kerb's height up, with the kerb and its gutter. uv: m along the street and m out from the kerb's edge
// (less than 0: in the gutter); pave: how much of a town it's in. style: what they're laid with there
// (pavement.js's regions): 0 poured concrete, 1 stone slabs with a course of setts, 2 small blocks.
export const walkMaterial = ( style = 0 ) => dressed( `walk-${ style }`, {}, {
	attributes: 'varying vec2 vWalk;\nvarying float vUp;',
	vertex: 'vWalk = uv;\nvUp = normal.y;',
	pars: 'varying vec2 vWalk;\nvarying float vUp;',
	colour: /* glsl */`
		float along = vWalk.x, out_ = vWalk.y;
		vec2 spot = vWalk;
		vec4 tile;
		vec3 c;
		float block = gHash( floor( at / 140.0 ) );
		// Each run of them its own shade, stained and washed in patches.
		float stain = gNoise( at * 0.55 ) * 0.6 + gNoise( at * 2.3 + 5.0 ) * 0.4;
		${ style === 0 ? /* glsl */`
		tile = G_TILE( at, 1.5, 1.0 );
		float size = block < 0.6 ? 1.52 : 1.17;
		vec2 slab = vec2( along, max( out_ - 0.16, 0.0 ) ) / size, cell = floor( slab ), in_ = ( fract( slab ) - 0.5 ) * size;
		c = mix( vec3( 0.36, 0.352, 0.332 ), vec3( 0.41, 0.402, 0.385 ), block );
		float own = gHash( cell + floor( block * 91.0 ) );
		c *= own > 0.93 ? 1.13 : own < 0.06 ? 0.84 : 0.95 + 0.1 * own;
		// The tooled joints: a dark line in a smooth pale margin; every fourth, open wider and filled with tar.
		vec2 edge = abs( in_ ) - size * 0.5;
		float tarred = step( abs( mod( cell.x + step( 0.0, in_.x ), 4.0 ) ), 0.1 );
		float joint = max( gBand( edge.x, 0.005 + 0.004 * tarred, px ), gBand( edge.y, 0.005, px ) );
		float margin = max( smoothstep( -0.055, -0.045, edge.x ), smoothstep( -0.055, -0.045, edge.y ) ) * ( 1.0 - smoothstep( 0.01, 0.03, px ) );
		c *= 1.0 + 0.05 * margin;
		c = gLit( c, tile, 1.0, 1.0 );
		c *= 1.0 - 0.7 * joint;
		bump = ( tile.gb - 0.5 ) * ( 1.0 - margin );
		bump *= 1.0 - joint;`
		: style === 1 ? /* glsl */`
		vec4 setts = G_TILE( spot.yx, 1.1, 6.0 );
		tile = G_TILE( at, 1.5, 1.0 );
		// Slabs 60 by 40 cm, laid half over; next the kerb, a course of setts.
		float row = floor( out_ / 0.4 );
		vec2 slab = vec2( along / 0.6 + 0.5 * mod( row, 2.0 ), out_ / 0.4 ), cell = floor( slab ), in_ = ( fract( slab ) - 0.5 ) * vec2( 0.6, 0.4 );
		c = mix( vec3( 0.275, 0.262, 0.240 ), vec3( 0.33, 0.318, 0.298 ), block );
		c *= 0.86 + 0.28 * gHash( cell + floor( block * 91.0 ) );
		c = gLit( c, tile, 1.0, 1.0 );
		float joint = max( gBand( abs( in_.x ) - 0.3, 0.004, px ), gBand( abs( in_.y ) - 0.2, 0.004, px ) );
		c *= 1.0 - 0.6 * joint;
		bump = ( tile.gb - 0.5 ) * 0.9;
		float course = clamp( ( 0.49 - out_ ) / max( px, 0.01 ) + 0.5, 0.0, 1.0 );
		c = mix( c, gLit( vec3( 0.21, 0.20, 0.19 ), setts, 0.9, 1.0 ), course );
		bump = mix( bump, vec2( setts.g, setts.b ) - 0.5, course );`
		: /* glsl */`
		tile = G_TILE( at, 1.5, 1.0 );
		// Blocks 20 by 10 cm in greys and a warm one here and there, and the raised yellow line the blind follow.
		vec2 slab = vec2( along / 0.2, out_ / 0.1 );
		slab.x += 0.5 * mod( floor( slab.y ), 2.0 );
		vec2 cell = floor( slab ), in_ = ( fract( slab ) - 0.5 ) * vec2( 0.2, 0.1 );
		float own = gHash( cell );
		float far = smoothstep( 0.03, 0.12, px );
		vec3 warm = block > 0.45 ? vec3( 0.33, 0.215, 0.165 ) : vec3( 0.31, 0.285, 0.245 );
		c = mix( vec3( 0.30, 0.292, 0.28 ) * ( 0.82 + 0.36 * own ), warm * ( 0.85 + 0.3 * own ), step( 0.66, fract( own * 7.3 ) ) );
		c = mix( c, mix( vec3( 0.30, 0.292, 0.28 ), warm, 0.34 ), far );
		c = gLit( c, tile, 1.0, 1.0 );
		float joint = max( gBand( abs( in_.x ) - 0.1, 0.0035, px ), gBand( abs( in_.y ) - 0.05, 0.0035, px ) );
		c *= 1.0 - 0.55 * joint;
		bump = ( tile.gb - 0.5 ) * 0.7;
		float guide = clamp( ( 0.15 - abs( out_ - 1.35 ) ) / max( px, 0.004 ) + 0.5, 0.0, 1.0 );
		if ( guide > 0.0 ) {
			float bar = abs( fract( ( out_ - 1.2 ) / 0.075 ) - 0.5 ), cut = abs( fract( along / 0.3 ) - 0.5 );
			float raised = ( 1.0 - smoothstep( 0.16, 0.26, bar ) ) * ( 1.0 - smoothstep( 0.44, 0.47, cut ) ) * ( 1.0 - far );
			vec3 yellow = vec3( 0.50, 0.33, 0.055 ) * ( 0.62 + 0.28 * stain + 0.35 * raised ) * ( 1.0 - 0.6 * gBand( cut - 0.5, 0.02, px ) );
			c = mix( c, yellow, guide );
		}` }
		if ( laidCount > 0 || laidCity > 0.5 ) {
			// (A street laid with its own brick or stone, or a whole city: laid-streets.js.)
			float laid = laidCount > 0 ? laidAt( at ) : 0.0;
			if ( abs( laid ) < 0.5 ) { laid = laidCity; laidFrame = vec2( along, out_ ); }
			if ( abs( laid ) > 0.5 ) { c = gLit( laidLook( abs( laid ), at, px ), tile, 1.0, 1.0 ); bump *= 0.6; }
		}
		c *= 0.80 + 0.32 * stain;
		// Old gum and drips, and cracks from slab to slab.
		#ifndef GROUND_SMALL
			vec2 gum = floor( at * 3.0 ), gumAt = at * 3.0 - gum - 0.25 - 0.5 * vec2( gHash( gum + 0.3 ), gHash( gum + 0.7 ) );
			c *= 1.0 - 0.42 * step( 0.86, gHash( gum + 0.5 ) ) * ( 1.0 - smoothstep( 0.03, 0.09, length( gumAt ) ) ) * ( 1.0 - smoothstep( 0.02, 0.08, px ) );
			${ style === 0 ? 'c *= 1.0 - 0.55 * gBand( gLine( at * 0.7 ) / 0.7, 0.005, px ) * step( 0.63, gNoise( at / 9.0 + 5.0 ) );' : '' }
		#endif
		shine = 0.97 - 0.12 * stain;
		// The kerb: long stones, their edge worn round and scuffed; the gutter at its foot, darker, silted.
		float kerb = clamp( ( 0.155 - out_ ) / max( px, 0.004 ) + 0.5, 0.0, 1.0 );
		float face = 1.0 - smoothstep( 0.3, 0.7, vUp );
		vec3 stone = ${ style === 0 ? 'vec3( 0.40, 0.392, 0.372 )' : 'vec3( 0.36, 0.355, 0.345 )' } * 2.0 * mix( tile.r, 0.5, face ) * ( 0.80 + 0.3 * stain );
		stone *= 1.0 - 0.6 * gBand( ( fract( along / ${ style === 0 ? '3.04' : '1.0' } + 0.5 ) - 0.5 ) * ${ style === 0 ? '3.04' : '1.0' }, 0.006, px );
		stone *= 1.0 - 0.6 * gBand( out_ - 0.155, 0.006, px );
		stone *= 1.0 - 0.42 * face * ( 0.5 + gNoise( vec2( along * 1.9, 3.0 ) ) * 0.8 );
		c = mix( c, stone, kerb );
		float gutter = step( out_, -0.001 ) * ( 1.0 - face );
		vec3 silt = ${ style === 0 ? 'vec3( 0.235, 0.228, 0.21 )' : 'vec3( 0.16, 0.156, 0.148 )' } * 2.0 * tile.r * ( 0.70 + 0.4 * stain );
		silt = mix( silt, vec3( 0.085, 0.076, 0.062 ), 0.75 * smoothstep( -0.16, -0.01, out_ ) * ( 0.35 + 0.65 * gNoise( vec2( along * 0.8, 9.0 ) ) ) );
		silt *= 1.0 - 0.5 * gBand( ( fract( along / 3.04 + 0.5 ) - 0.5 ) * 3.04, 0.006, px );
		c = mix( c, silt, gutter );
		diffuseColor.rgb *= max( c, vec3( 0.02 ) );
		${ WET }`,
} );

// The open ground. splat: how much is grass, a wood's floor, rock and grit (sand, bare earth, snow); the rest
// is a town's paving; lay: the way the nearest street runs (x, z), how wild the grass is, and how white with snow it is (snow.js). Where two meet, the
// higher parts of one show through the other, so the edge is ragged, not a blur.
export const landMaterial = ( dry = 0 ) => dressed( 'land', { vertexColors: true, userData: { snows: true } }, {
	uniforms: { turfDry: { value: dry }, ...SNOWFALL },
	attributes: 'attribute vec4 splat;\nattribute vec4 lay;\nvarying vec4 vSplat;\nvarying float vWild;\nvarying float vSnow;\nflat varying vec2 vLay;\nvarying vec3 vSlope;',
	vertex: 'vSplat = splat;\nvWild = lay.z;\nvSnow = lay.w;\nvLay = lay.xy;\nvSlope = normal;',
	pars: `${ SNOW_GLSL }
uniform float turfDry;
varying vec4 vSplat;
varying float vWild;
varying float vSnow;
flat varying vec2 vLay;
varying vec3 vSlope;`,
	colour: /* glsl */`
		float wild = clamp( vWild, 0.0, 1.0 );
		// (By a town's streets, less than nothing: what's too steep there is held up by concrete, not left as rock.)
		float walled = 1.0 - smoothstep( -0.4, -0.05, vWild );
		// (But for a wall's, -2, it's a bank of grass: only what's steeper than any grass is concrete.)
		float banked = 0.45 * ( 1.0 - smoothstep( 1.2, 1.8, - vWild ) );
		vec3 tint = vColor.rgb;
		float n1 = gNoise( at / 23.0 + 3.0 ), n2 = gNoise( at / 5.3 + 11.0 ), n3 = gNoise( at / 1.1 );
		vec4 w = vSplat;
		float paved = max( 0.0, 1.0 - w.x - w.y - w.z - w.w );
		// Too steep for soil: rock.
		vec3 up = normalize( vSlope );
		vec2 rise = vec2( dFdx( vGroundAt.y ), dFdy( vGroundAt.y ) );
		// (A wall's as steep as its own faces are: where a big one ran down to level ground, grass came halfway up it.)
		float level = mix( abs( up.y ), min( abs( up.y ), abs( normalize( cross( dFdx( vGroundAt ), dFdy( vGroundAt ) ) ).y ) ), walled );
		float steep = smoothstep( mix( 0.24, 0.20 - 0.10 * paved + banked, walled ), mix( 0.42, 0.23 - 0.10 * paved + banked, walled ), 1.0 - level + ( n2 - 0.5 ) * 0.16 * ( 1.0 - walled ) ) * ( 1.0 - paved * ( 1.0 - walled ) );
		w = mix( w, vec4( 0.0, 0.0, 1.0, 0.0 ), steep );
		paved *= 1.0 - steep;
		// Ragged edges between them.
		vec4 ragged = w + ( vec4( n3, 1.0 - n3, n2, 1.0 - n2 ) - 0.5 ) * 0.55 * min( w, 1.0 - w ) * 2.0;
		float ragPaved = paved + ( n2 * 0.5 + n3 * 0.5 - 0.5 ) * 0.5 * min( paved, 1.0 - paved ) * 2.0;
		w = ragged;
		vec4 tile = vec4( 0.5 );
		vec3 c = vec3( 0.0 );
		float total = 0.0, stone_ = 0.0, best = max( max( max( w.x, w.y ), max( w.z, w.w ) ), ragPaved );
		vec2 lean = vec2( 0.0 );
		if ( w.x > best - 0.35 ) {
			tile = wild > 0.5 ? G_TILE( at, 1.9, 7.0 ) : G_TILE( at, 0.6, 2.0 );
			#ifndef GROUND_SMALL
				vec4 broad = G_TILE( mat2( 0.6, 0.8, -0.8, 0.6 ) * at, 9.1, 7.0 );
				tile.r += ( broad.r - 0.5 ) * 0.35;
			#endif
			// Lawns: greener and drier reaches, clover, and the mower's stripes; wilder grass in clumps.
			vec3 turf = tint * vec3( 0.40, 0.42, 0.34 );
			turf = mix( turf, turf * vec3( 1.45, 1.12, 0.72 ), smoothstep( 0.50 - 0.4 * turfDry, 0.85 - 0.3 * turfDry, n1 ) * ( 0.45 + 0.4 * turfDry ) );
			turf = mix( turf, turf * vec3( 0.68, 0.84, 0.62 ), smoothstep( 0.5, 0.85, gNoise( at / 13.0 + 41.0 ) ) * 0.6 );
			turf *= 0.86 + 0.28 * n2;
			turf *= 1.0 + 0.07 * ( smoothstep( 0.42, 0.58, abs( fract( dot( at, vec2( - vLay.y, vLay.x ) ) / 1.9 ) * 2.0 - 1.0 ) ) - 0.5 ) * ( 1.0 - wild ) * ( 1.0 - smoothstep( 0.3, 0.9, px ) );
			turf = mix( turf, turf * ( 0.55 + 0.9 * n3 ) * vec3( 1.08, 1.0, 0.85 ), wild * 0.8 );
			turf = gLit( turf, tile, mix( 0.24, 0.5, wild ), 1.1 );
			float s = max( w.x + tile.r * 0.3 - best + 0.05, 0.0 );
			c += turf * s; lean += ( tile.gb - 0.5 ) * mix( 0.6, 1.3, wild ) * s; total += s;
		}
		if ( w.y > best - 0.35 ) {
			tile = G_TILE( at, 1.9, 3.0 );
			vec3 floor_ = mix( vec3( 0.105, 0.072, 0.043 ), vec3( 0.075, 0.078, 0.038 ), smoothstep( 0.45, 0.75, n2 ) );
			#ifndef GROUND_SMALL
				floor_ = mix( floor_, tint * 0.5, 0.25 );
			#endif
			floor_ = floor_ * ( 0.75 + 0.5 * n1 );
			floor_ = gLit( floor_, tile, 0.85, 1.0 );
			float s = max( w.y + tile.r * 0.3 - best + 0.05, 0.0 );
			c += floor_ * s; lean += ( tile.gb - 0.5 ) * 1.4 * s; total += s;
		}
		if ( w.z > best - 0.35 ) {
			// (On a cliff, laid down its face rather than stretched from above.)
			vec2 face = abs( up.y ) > 0.62 ? at : abs( up.x ) > abs( up.z ) ? vec2( at.y, vGroundAt.y ) : vec2( at.x, vGroundAt.y );
			vec2 fdx = abs( up.y ) > 0.62 ? gdx : abs( up.x ) > abs( up.z ) ? vec2( gdx.y, rise.x ) : vec2( gdx.x, rise.x );
			vec2 fdy = abs( up.y ) > 0.62 ? gdy : abs( up.x ) > abs( up.z ) ? vec2( gdy.y, rise.y ) : vec2( gdy.x, rise.y );
			tile = textureGrad( groundTiles, vec3( face / 5.3, 4.0 ), fdx / 5.3, fdy / 5.3 );
			#ifndef GROUND_SMALL
				vec4 broad = textureGrad( groundTiles, vec3( face.yx / 31.0 + 0.3, 4.0 ), fdx.yx / 31.0, fdy.yx / 31.0 );
				tile.r += ( broad.r - 0.5 ) * 0.8;
				tile.gb += ( broad.bg - 0.5 ) * 0.8;
			#endif
			vec3 stone = mix( vec3( 0.21, 0.20, 0.185 ), vec3( 0.32, 0.305, 0.28 ), n1 );
			stone = mix( stone, tint * 0.8, 0.25 );
			stone = mix( stone, vec3( 0.13, 0.135, 0.075 ), 0.5 * smoothstep( 0.55, 0.8, n2 ) * smoothstep( 0.6, 0.85, up.y ) );
			stone = gLit( stone, tile, 1.0, 1.0 );
			if ( walled > 0.0 ) {
				// Cast in panels, stained down from the top by the rain.
				float y = vGroundAt.y, along = dot( at, normalize( vec2( - up.z, up.x ) + 0.0001 ) ), wpx = max( length( rise ), px * 0.5 );
				vec4 poured = G_TILE( vec2( along, y ), 1.5, 1.0 );
				vec2 panel = vec2( along / 3.6, y / 1.8 ), joint = vec2( abs( fract( panel.x ) - 0.5 ) * 3.6 - 1.8, abs( fract( panel.y ) - 0.5 ) * 1.8 - 0.9 );
				vec3 wall = vec3( 0.30, 0.291, 0.272 ) * ( 0.90 + 0.14 * gHash( floor( panel ) ) ) * 2.0 * poured.r;
				wall *= 1.0 - 0.45 * smoothstep( 0.2, 0.4, 1.0 - abs( up.y ) ) * max( gBand( joint.x, 0.014, wpx ), gBand( joint.y, 0.010, wpx ) );
				wall *= mix( 0.96, 0.80 + 0.28 * gNoise( vec2( along * 1.3, y * 0.22 ) ), smoothstep( 0.2, 0.4, 1.0 - level ) ) + 0.08 * ( n3 - 0.5 ) + 0.04;
				stone = mix( stone, wall, walled );
				tile = mix( tile, poured, walled );
			}
			float s = max( w.z + tile.r * 0.4 - best, 0.0 );
			c += stone * s; lean += ( tile.gb - 0.5 ) * 1.8 * s; total += s;
		}
		if ( w.w > best - 0.35 ) {
			tile = G_TILE( at, 1.15, 5.0 );
			float snowy = smoothstep( 0.6, 0.85, min( tint.r, tint.b ) );
			vec3 grit = mix( tint * 0.62, tint * 0.95, snowy ) * ( 0.86 + 0.28 * n1 );
			grit = gLit( grit, tile, mix( 1.0, 0.12, snowy ), 1.0 - snowy ) * ( 0.92 + 0.16 * n2 );
			// (A river's or the sea's bed, coloured as the water: smooth, and it shines.)
			float water = smoothstep( 0.04, 0.12, tint.b - tint.r );
			grit = mix( grit, tint * 0.5, water );
			tile.gb = mix( tile.gb, vec2( 0.5 ), water );
			shine = mix( shine, 0.3, water * step( best, w.w + 0.01 ) );
			float s = max( w.w + tile.r * 0.3 - best + 0.05, 0.0 );
			c += grit * s; lean += ( tile.gb - 0.5 ) * mix( 1.2, 0.3, snowy ) * s; total += s;
		}
		if ( ragPaved > best - 0.35 ) {
			// Between a town's buildings: concrete in big saw-cut bays along the street, and yards of asphalt.
			vec2 bay = vec2( dot( at, vLay ), dot( at, vec2( - vLay.y, vLay.x ) ) );
			vec2 cell = floor( bay / 2.4 ), in_ = abs( fract( bay / 2.4 ) - 0.5 ) * 2.4 - 1.2;
			tile = G_TILE( at, 1.5, 1.0 );
			float own = gHash( cell );
			vec3 slab = vec3( 0.285, 0.278, 0.262 ) * ( 0.93 + 0.09 * own ) * 2.0 * tile.r;
			slab *= 1.0 - 0.6 * max( gBand( in_.x, 0.006, px ), gBand( in_.y, 0.006, px ) );
			if ( laidCount > 0 && abs( up.y ) >= 0.4 ) {
				// (A square laid as the streets round it are: laid-streets.js.)
				float laid = laidAt( at );
				if ( laid > 2.5 ) slab = laidSquare( laid, at, px ) * mix( 1.0, tile.r * 2.0, 0.7 );
			}
			slab *= 0.84 + 0.13 * n2 + 0.12 * n3;
			if ( laidCity > 0.5 ) { laidFrame = bay + vec2( 0.0, 2000.4 ); slab = laidLook( laidCity, at, px ) * 2.0 * tile.r * ( 0.84 + 0.13 * n2 + 0.12 * n3 ); }
			// A quay's wall: courses of cut stone, green and dark near the water.
			if ( abs( up.y ) < 0.4 ) {
				float y = vGroundAt.y, wpx = max( length( rise ), px * 0.5 );
				float row = floor( y / 0.42 ), along = dot( at, normalize( vec2( - up.z, up.x ) + 0.0001 ) ) / 1.1 + gHash( vec2( row, 7.0 ) );
				vec2 joint = vec2( abs( fract( along ) - 0.5 ) * 1.1 - 0.55, abs( fract( y / 0.42 ) - 0.5 ) * 0.42 - 0.21 );
				float block = gHash( vec2( floor( along ), row ) );
				slab = mix( tint, vec3( 0.36, 0.335, 0.285 ), 0.6 ) * ( 0.80 + 0.22 * block ) * ( 0.80 + 0.40 * gNoise( vec2( along * 5.0, y * 5.0 ) ) );
				slab *= 1.0 - 0.45 * max( gBand( joint.x, 0.014, wpx ), gBand( joint.y, 0.014, wpx ) );
				// (Rain's streaks from the top, and the tide mark.)
				slab *= 0.86 + 0.22 * gNoise( vec2( along * 1.7, y * 0.35 ) );
				slab = mix( slab, vec3( 0.055, 0.062, 0.036 ), 0.8 * smoothstep( 1.0, 0.25, y + 0.5 * n3 ) );
				tile.gb = vec2( 0.5 );
			}
			float s = max( ragPaved + tile.r * 0.1 - best + 0.15, 0.0 );
			c += slab * s; lean += ( tile.gb - 0.5 ) * 0.8 * s; total += s;
			stone_ = s;
		}
		c /= max( total, 0.001 );
		bump = lean / max( total, 0.001 );
		// Under a standing crop (pavement.js: over 1, corn 2), from where farms.js no longer sets it out: the crop's own colour, and the shade in corn's rows from above.
		if ( vWild > 1.0 ) {
			vec3 sees = cameraPosition - vGroundAt;
			#ifdef GROUND_SMALL
				float beyond = smoothstep( 110.0, 190.0, length( sees.xz ) );
			#else
				float beyond = smoothstep( 200.0, 300.0, length( sees.xz ) );
			#endif
			beyond *= smoothstep( 1.0, 1.4, vWild );
			c = mix( c, tint * vec3( 0.9, 0.92, 0.82 ) * ( 1.0 - 0.32 * clamp( vWild * 2.0 - 3.0, 0.0, 1.0 ) * smoothstep( 0.25, 0.65, abs( normalize( sees ).y ) ) ), beyond );
			bump *= 1.0 - beyond;
		}
		diffuseColor.rgb = max( c, vec3( 0.004 ) ) * diffuse;
		stone_ = smoothstep( 0.3, 0.8, stone_ / max( total, 0.001 ) ) * ( 1.0 - steep );
		// Snow over all of it, but where it's too steep to stay; thin, the ground shows through.
		float white = snowCover( vSnow, n3 * 0.45 + tile.r * 0.4 ) * ( 1.0 - 0.94 * smoothstep( 0.20, 0.42, 1.0 - level + ( n2 - 0.5 ) * 0.14 + ( n3 - 0.5 ) * 0.08 ) );
		if ( white > 0.0 ) {
			// (Packed a little by feet between a town's buildings; long low drifts out in the open.)
			vec3 snow = ${ SNOW_COLOUR } * ( 0.94 + 0.08 * n1 + 0.05 * ( n2 - 0.5 ) ) * ( 1.0 - 0.10 * stone_ * n3 );
			#ifndef GROUND_SMALL
				float blown = gNoise( vec2( at.x * 0.9 + at.y * 0.35, at.y * 0.22 - at.x * 0.08 ) + n2 * 1.5 ), near = 1.0 - smoothstep( 0.05, 0.4, px );
				snow *= 1.0 - 0.05 * near * blown;
				bump = mix( bump, bump * 0.18 + vec2( dFdx( blown ) * gdy.y - dFdy( blown ) * gdx.y, dFdy( blown ) * gdx.x - dFdx( blown ) * gdy.x ) / max( abs( gdx.x * gdy.y - gdx.y * gdy.x ), 1e-5 ) * -0.10 * near, white );
				// A glint here and there.
				vec2 flake = floor( at * 40.0 );
				snow += step( 0.9965, gHash( flake ) ) * step( 0.6, fract( gHash( flake + 17.0 ) + dot( cameraPosition.xz, vec2( 0.9, 1.3 ) ) ) ) * 0.55 * ( 1.0 - smoothstep( 0.008, 0.025, px ) );
			#endif
			diffuseColor.rgb = mix( diffuseColor.rgb, snow, white );
			shine = mix( shine, 1.0, white );
			stone_ *= 1.0 - white;
		}
		if ( stone_ > 0.0 ) {${ WET_STONE( 'stone_' ) }
		}`,
} );

// The same in a wonder's country (wonders.js): coloured as that is, with stones, grit and what's fallen from the trees close to.
export const wonderMaterial = () => dressed( 'land-wonder', { vertexColors: true }, {
	uniforms: wonderUniforms,
	after( shader ) {

		wonderLit( shader );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = wonderLean( normal, - vViewPosition, wonderRelief );' );

	},
	attributes: 'varying vec3 vSlope;', vertex: 'vSlope = normal;',
	pars: `varying vec3 vSlope;
vec2 wonderSees;
float wonderRelief;
${ WONDER }`,
	colour: /* glsl */`
		vec3 up = normalize( vSlope );
		if ( up.y < 0.0 ) up = - up;
		vec2 rise = vec2( dFdx( vGroundAt.y ), dFdy( vGroundAt.y ) );
		float wet, wood;
		vec3 c = wonderGround( at, vGroundAt.y, up, max( px, length( fwidth( vGroundAt ) ) * 0.4 ), wet, wood, wonderRelief );
		wonderSees = wonderLight( wonderSpot( at ) );
		float n2 = gNoise( at / 5.3 + 11.0 ), steep = smoothstep( 0.12, 0.3, 1.0 - up.y + ( n2 - 0.5 ) * 0.12 );
		vec4 tile = wood > 0.5 ? G_TILE( at, 1.9, 3.0 ) : G_TILE( at, 1.15, 5.0 );
		float k = 0.8;
		if ( steep > 0.02 ) {
			vec2 face = up.y > 0.62 ? at : abs( up.x ) > abs( up.z ) ? vec2( at.y, vGroundAt.y ) : vec2( at.x, vGroundAt.y );
			vec2 fdx = up.y > 0.62 ? gdx : abs( up.x ) > abs( up.z ) ? vec2( gdx.y, rise.x ) : vec2( gdx.x, rise.x );
			vec2 fdy = up.y > 0.62 ? gdy : abs( up.x ) > abs( up.z ) ? vec2( gdy.y, rise.y ) : vec2( gdy.x, rise.y );
			vec4 stone = textureGrad( groundTiles, vec3( face / 5.3, 4.0 ), fdx / 5.3, fdy / 5.3 );
			#ifndef GROUND_SMALL
				vec4 broad = textureGrad( groundTiles, vec3( face.yx / 31.0 + 0.3, 4.0 ), fdx.yx / 31.0, fdy.yx / 31.0 );
				stone.r += ( broad.r - 0.5 ) * 0.7;
				stone.gb += ( broad.bg - 0.5 ) * 0.7;
			#endif
			tile = mix( tile, stone, steep );
			k = mix( k, 0.45, steep );
		}
		tile = mix( tile, vec4( 0.5 ), wet );
		c = gLit( c, tile, k, 0.15 );
		bump = ( tile.gb - 0.5 ) * mix( 1.2, 0.8, steep );
		shine = mix( 1.0, 0.25, wet );
		diffuseColor.rgb = max( c, vec3( 0.004 ) ) * diffuse;`,
} );

// Paths: fine grit, trodden; in a town (uv.x), asphalt and pale slabs' grey.
export const pathMaterial = () => dressed( 'path', {}, {
	attributes: 'varying float vInTown;',
	vertex: 'vInTown = uv.x;',
	pars: 'varying float vInTown;',
	colour: /* glsl */`
		vec4 tile = G_TILE( at, 1.15, 5.0 );
		vec3 c = mix( vec3( 0.27, 0.235, 0.18 ), vec3( 0.33, 0.30, 0.245 ), gNoise( at * 0.17 ) ) * ( 0.84 + 0.3 * gNoise( at * 0.9 ) );
		c = mix( c, vec3( 0.265, 0.26, 0.248 ) * ( 0.88 + 0.2 * gNoise( at * 0.6 ) ), smoothstep( 0.3, 0.75, vInTown ) );
		c = gLit( c, tile, 0.9, 1.0 - vInTown );
		bump = tile.gb - 0.5;
		if ( laidCount > 0 || laidCity > 0.5 ) {
			// (One laid with boards or brick of its own, or as the city's sidewalks are: laid-streets.js.)
			float laid = laidCount > 0 ? laidAt( at ) : 0.0;
			if ( laid < 0.5 && vInTown > 0.6 ) { laid = laidCity; laidFrame = at + vec2( 0.0, 2000.4 ); }
			if ( laid > 0.5 ) { c = gLit( laidLook( laid, at, px ), tile, 0.5, 1.0 ); bump *= 0.4; }
		}
		diffuseColor.rgb *= c;`,
} );

// An airport's pavement (airfield-shapes.js). pave: what it's made of (0 asphalt, 1 concrete, 2 mown grass, 3 dirt), how far across a
// runway, how much rubber the wheels have left there, and 1 on a runway. over: how far it's drawn above what lies under it.
export const airfieldMaterial = over => dressed( 'airfield', { polygonOffset: true, polygonOffsetFactor: - over / 4, polygonOffsetUnits: - over }, {
	attributes: 'attribute vec4 pave;\nvarying vec4 vPave;',
	vertex: 'vPave = pave;',
	pars: 'varying vec4 vPave;',
	colour: /* glsl */`
		float made = floor( vPave.x + 0.5 ), broad = gNoise( at * 0.017 ), blot = gNoise( at * 0.23 + 5.0 );
		vec4 tile = G_TILE( at, 1.3, made < 0.5 ? 0.0 : made < 1.5 ? 1.0 : made < 2.5 ? 2.0 : 5.0 );
		vec3 c;
		bump = tile.gb - 0.5;
		if ( made < 0.5 ) {
			c = mix( vec3( 0.075, 0.077, 0.080 ), vec3( 0.150, 0.148, 0.142 ), broad * 0.7 + blot * 0.3 ) * ( 0.75 + 0.5 * tile.r );
			// (Seams where one width of it was laid beside the next.)
			c *= 1.0 - 0.3 * gBand( ( fract( at.x / 7.5 + at.y * 0.0 ) - 0.5 ) * 7.5, 0.03, px ) * step( 0.35, broad );
		} else if ( made < 1.5 ) {
			vec2 slab = at / 6.0, cell = floor( slab ), in_ = abs( fract( slab ) - 0.5 ) * 6.0;
			c = vec3( 0.330, 0.325, 0.308 ) * ( 0.82 + 0.20 * broad + 0.10 * gHash( cell ) ) * ( 0.90 + 0.2 * blot );
			c = gLit( c, tile, 0.8, 0.8 );
			c *= 1.0 - 0.5 * max( gBand( in_.x - 3.0, 0.03, px ), gBand( in_.y - 3.0, 0.03, px ) );
			bump *= 0.7;
			// Drips of oil and fuel where planes stand.
			c *= 1.0 - 0.22 * ( 1.0 - vPave.w ) * smoothstep( 0.6, 0.95, gNoise( at * 0.35 + 21.0 ) * 0.7 + gNoise( at * 1.9 ) * 0.3 );
		} else if ( made < 2.5 ) c = gLit( mix( vec3( 0.120, 0.170, 0.058 ), vec3( 0.185, 0.205, 0.085 ), blot * 0.6 + broad * 0.4 ), tile, 0.8, 1.0 );
		else c = gLit( mix( vec3( 0.30, 0.24, 0.17 ), vec3( 0.38, 0.32, 0.24 ), blot ), tile, 0.9, 1.0 );
		// Black streaks down a runway where wheels touch, thickest either side of its middle.
		if ( vPave.z > 0.01 ) {
			float s = abs( vPave.y ) - 0.17, streak = 0.5 + 0.5 * gNoise( vec2( vPave.y * 130.0, broad * 3.0 ) );
			float rubber = vPave.z * exp( - s * s * 22.0 ) * streak * ( 0.7 + 0.5 * blot );
			c = mix( c, vec3( 0.028 ), clamp( rubber * 0.85, 0.0, 0.8 ) );
			shine = 1.0 - 0.2 * rubber;
		}
		diffuseColor.rgb *= max( c, vec3( 0.012 ) );
		${ WET }`,
} );

// A car park (car-park-shapes.js). pave.x: what it's made of, as an airport's pavement: 0 asphalt, 1 concrete, 2 grass, 3 gravel; or a
// golf course's (golf-plan.js): 4 fairway, 5 tee, 6 green, 7 sand, 8 the turf round a bunker, 9 rough, with pave.y the way it's mown.
export const lotMaterial = () => dressed( 'lot', { polygonOffset: true, polygonOffsetFactor: - 0.5, polygonOffsetUnits: - 2 }, {
	attributes: 'attribute vec4 pave;\nvarying vec2 vMade;',
	vertex: 'vMade = pave.xy;',
	pars: 'varying vec2 vMade;',
	colour: /* glsl */`
		float made = floor( vMade.x + 0.5 ), broad = gNoise( at * 0.021 + 2.0 ), blot = gNoise( at * 0.31 + 5.0 ), fine = gNoise( at * 1.7 );
		vec4 tile = G_TILE( at, 1.2, made < 0.5 ? 0.0 : made < 1.5 ? 1.0 : made < 2.5 ? 2.0 : made < 3.5 ? 5.0 : made > 6.5 && made < 7.5 ? 5.0 : 2.0 );
		vec3 c;
		bump = tile.gb - 0.5;
		if ( made < 0.5 ) {
			// Gone grey in the sun, here more than there; seams a paver's width apart; oil where cars stand.
			c = mix( vec3( 0.088, 0.089, 0.092 ), vec3( 0.168, 0.166, 0.160 ), smoothstep( 0.2, 0.8, broad * 0.65 + blot * 0.35 ) ) * ( 0.70 + 0.6 * tile.r );
			c *= 1.0 - 0.28 * gBand( ( fract( dot( at, vec2( 0.8, 0.6 ) ) / 5.5 ) - 0.5 ) * 5.5, 0.025, px ) * step( 0.4, broad );
			c *= 1.0 - 0.30 * smoothstep( 0.62, 0.9, gNoise( at * 0.62 + 21.0 ) * 0.7 + fine * 0.3 );
			// Cracks, and the tar run into them.
			#ifndef GROUND_SMALL
				c = mix( c, vec3( 0.032 ), 0.75 * gBand( gLine( at * 0.21 ) / 0.21, 0.035, px ) * step( 0.52, gNoise( at / 17.0 + 8.0 ) ) );
			#endif
		} else if ( made < 1.5 ) {
			vec2 slab = at / 4.5, in_ = abs( fract( slab ) - 0.5 ) * 4.5;
			c = vec3( 0.315, 0.308, 0.290 ) * ( 0.82 + 0.20 * broad + 0.10 * gHash( floor( slab ) ) ) * ( 0.88 + 0.2 * blot );
			c = gLit( c, tile, 0.8, 0.8 );
			c *= 1.0 - 0.5 * max( gBand( in_.x - 2.25, 0.02, px ), gBand( in_.y - 2.25, 0.02, px ) );
			c *= 1.0 - 0.25 * smoothstep( 0.62, 0.9, gNoise( at * 0.62 + 21.0 ) * 0.7 + fine * 0.3 );
			bump *= 0.7;
		} else if ( made < 2.5 ) c = gLit( mix( vec3( 0.120, 0.165, 0.058 ), vec3( 0.215, 0.190, 0.100 ), smoothstep( 0.4, 0.8, blot * 0.5 + fine * 0.5 ) ), tile, 0.8, 1.0 );
		else if ( made > 3.5 ) {
			// (at.x is west: the mower's way on the map, turned to it.)
			vec2 along = vec2( - sin( vMade.y ), cos( vMade.y ) ), way = vec2( dot( at, along ), dot( at, vec2( along.y, - along.x ) ) );
			#define G_STRIPES( across, wide ) smoothstep( - 0.12, 0.12, sin( ( across ) * 3.14159 / wide ) )
			if ( made < 4.5 ) c = mix( vec3( 0.082, 0.150, 0.036 ), vec3( 0.112, 0.188, 0.048 ), G_STRIPES( way.y + 0.8 * broad, 4.5 ) ) * ( 0.85 + 0.3 * blot );
			else if ( made < 5.5 ) c = mix( vec3( 0.090, 0.165, 0.040 ), vec3( 0.118, 0.205, 0.052 ), G_STRIPES( way.x, 1.3 ) ) * ( 0.9 + 0.2 * blot );
			else if ( made < 6.5 ) c = mix( vec3( 0.125, 0.235, 0.060 ), vec3( 0.155, 0.275, 0.074 ), 0.5 * G_STRIPES( way.x, 1.0 ) + 0.5 * G_STRIPES( way.y, 1.0 ) ) * ( 0.93 + 0.14 * blot );
			else if ( made < 7.5 ) c = vec3( 0.66, 0.575, 0.425 ) * ( 0.88 + 0.16 * blot + 0.10 * gBand( ( fract( ( way.y + 0.4 * blot ) / 0.3 ) - 0.5 ) * 0.3, 0.05, px ) );
			else if ( made < 8.5 ) c = mix( vec3( 0.070, 0.118, 0.032 ), vec3( 0.120, 0.150, 0.050 ), blot * 0.6 + fine * 0.4 );
			else c = mix( vec3( 0.072, 0.122, 0.034 ), vec3( 0.108, 0.150, 0.046 ), broad * 0.4 + blot * 0.4 + fine * 0.2 );
			c = gLit( c, tile, made > 6.5 && made < 7.5 ? 0.35 : made > 7.5 ? 1.0 : 0.5, 0.6 );
			bump *= made > 7.5 ? 1.0 : 0.3;
		} else c = gLit( mix( vec3( 0.27, 0.245, 0.205 ), vec3( 0.37, 0.345, 0.30 ), blot * 0.6 + fine * 0.4 ), tile, 0.95, 1.0 );
		diffuseColor.rgb *= max( c, vec3( 0.012 ) );
		${ WET }`,
} );

// The street's paint, worn thin where the wheels go, and there the street itself shows through, whatever it's
// made of: so it's drawn over the finished street (PAINT_ORDER), which keeps its own say in the picture's alpha
// (how much it mirrors, MIRRORED).
export const PAINT_ORDER = 1;
const OVER = { blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };
const PAINTS = { yellow: 'vec3( 0.58, 0.36, 0.035 )', white: 'vec3( 0.60, 0.60, 0.575 )', red: 'vec3( 0.31, 0.062, 0.045 )', green: 'vec3( 0.075, 0.24, 0.115 )', blue: 'vec3( 0.05, 0.16, 0.36 )', brick: 'vec3( 0.30, 0.095, 0.065 )', tar: 'vec3( 0.085, 0.085, 0.09 )' };
const LANES = new Set( [ 'red', 'green', 'blue', 'brick' ] );
export const paintMaterial = ( colour, over = 2 ) => dressed( `paint-${ colour }${ over === 2 ? '' : '-kept' }`, { ...OVER, polygonOffset: true, polygonOffsetFactor: - over, polygonOffsetUnits: - over }, {
	pars: 'float painted = 1.0;',
	colour: /* glsl */`
		vec4 tile = G_TILE( at, 1.1, 0.0 );
		// (Broad reaches of older paint, and in them it goes first from the stones' tops, in specks.)
		float old = gNoise( at * 0.09 ) * 0.42 + gNoise( at * 0.7 ) * 0.2 + tile.r * 0.38 + ( gNoise( at * 9.0 ) - 0.5 ) * ${ LANES.has( colour ) ? '0.1' : '0.2' };
		float gone = ${ LANES.has( colour ) ? '0.55 * smoothstep( 0.52, 0.80, old )' : `${ over === 2 ? '0.68' : '0.45' } * smoothstep( 0.50, 0.74, old )` };
		painted = 1.0 - gone;
		vec3 c = ${ PAINTS[ colour ] } * ( 0.55 + 0.9 * tile.r ) * ( 0.80 + 0.26 * gNoise( at * 0.5 + 3.0 ) );
		bump = ( tile.gb - 0.5 ) * 0.6;
		shine = 0.72;
		diffuseColor.rgb *= c;
		${ WET }`,
	after: shader => { shader.fragmentShader = shader.fragmentShader.replace( /}\s*$/, '\tgl_FragColor.a = painted;\n}' ); },
} );


// A famous road or race track (drive-build.js), in a wonder's country: all of it in one material, so that it's drawn whole.
// way: m across from the middle (+ to the left), m along, the half width (m); what: which part of it (0 asphalt, 1 shoulder,
// 2 kerb, 3 concrete slabs), how hard it's braked on (0 to 1), where across it's driven (0 right to 1 left), and its paint.
export const driveMaterial = kind => dressed( `drive-${ kind }`, {}, {
	uniforms: wonderUniforms,
	after: wonderLit,
	attributes: 'attribute vec3 way;\nattribute vec4 what;\nvarying highp vec3 vWay;\nvarying vec4 vWhat;', vertex: 'vWay = way;\nvWhat = what;',
	pars: `varying highp vec3 vWay;
varying vec4 vWhat;
vec2 wonderSees;
${ WONDER }`,
	colour: /* glsl */`
		wonderSees = wonderLight( wonderSpot( at ) );
		vec4 tile = G_TILE( at, 1.1, 0.0 );
		float across = vWay.x, along = vWay.y, wide = vWay.z, part = floor( vWhat.x * 255.0 + 0.5 );
		vec3 c;
		if ( part > 1.5 && part < 2.5 ) {
			// A kerb: red and white by turns, tyre-black down the side nearest the track.
			float turns = fract( along / 2.4 ), edge = clamp( ( abs( turns - 0.5 ) - 0.25 ) * 2.4 / max( fwidth( along ), 0.004 ) + 0.5, 0.0, 1.0 );
			edge = mix( edge, 0.5, smoothstep( 0.8, 2.4, fwidth( along ) ) );
			c = mix( vec3( 0.62, 0.62, 0.60 ), vec3( 0.42, 0.028, 0.022 ), edge ) * ( 0.7 + 0.6 * tile.r );
			c = mix( c, vec3( 0.05 ), 0.5 * gNoise( vec2( along * 0.13, across * 3.0 ) ) );
			bump = ( tile.gb - 0.5 ) * 0.6;
		} else if ( part > 0.5 && part < 1.5 ) {
			// The shoulder: grit, and earth and grass creeping in over it.
			vec4 grit = G_TILE( at, 1.15, 5.0 );
			c = gLit( mix( vec3( 0.16, 0.145, 0.118 ), vec3( 0.105, 0.115, 0.06 ), smoothstep( 0.35, 0.7, gNoise( at * 0.7 ) ) ), grit, 0.9, 0.2 );
			bump = grit.gb - 0.5;
		} else if ( part > 3.5 ) {
			// A gravel trap, raked, with the ruts of whoever found it.
			vec4 grit = G_TILE( at, 0.8, 5.0 );
			c = gLit( vec3( 0.36, 0.325, 0.265 ) * ( 0.85 + 0.25 * gNoise( at * 0.4 ) ), grit, 1.0, 0.2 );
			c *= 1.0 - 0.12 * ( 1.0 - smoothstep( 0.02, 0.2, px ) ) * smoothstep( 0.3, 0.7, gNoise( vec2( across * 4.0, along * 0.3 ) ) );
			c = mix( c, vec3( 0.10, 0.12, 0.05 ) * ( 0.6 + 0.8 * grit.r ), smoothstep( 0.62, 0.75, gNoise( at * 0.23 + 5.0 ) ) );
			bump = ( grit.gb - 0.5 ) * 1.3;
		} else {
			float reach = gNoise( vec2( along * 0.011, 3.0 ) ), age = clamp( ${ kind === 'race' ? '0.10 + 0.5' : kind === 'pass' ? '0.45 + 0.55' : '0.35 + 0.5' } * reach, 0.0, 1.0 );
			c = mix( vec3( 0.050, 0.052, 0.056 ), vec3( 0.150, 0.147, 0.140 ), age );
			float grain = tile.r * 2.0 - 1.0;
			#ifndef GROUND_SMALL
				vec4 broad = G_TILE( mat2( 0.8, 0.6, -0.6, 0.8 ) * at, 8.3, 0.0 );
				grain += ( broad.r * 2.0 - 1.0 ) * 0.4;
			#endif
			c *= max( 0.1, 1.0 + grain * mix( 0.6, 1.0, age ) );
			c *= 0.86 + 0.28 * gNoise( at * 0.31 + 11.0 );
			bump = tile.gb - 0.5;
			if ( part > 2.5 ) {
				// Concrete slabs, stained, with their joints.
				vec4 slab = G_TILE( at, 2.3, 1.0 );
				c = vec3( 0.30, 0.29, 0.265 ) * ( 0.45 + 1.1 * slab.r ) * ( 0.8 + 0.4 * gNoise( at * 0.6 ) );
				c *= 1.0 - 0.7 * gBand( ( fract( along / 5.0 ) - 0.5 ) * 5.0, 0.03, px );
				bump = slab.gb - 0.5;
			}
			// Resurfaced a lane at a time, with the joint the paver left down the middle.
			float laid = floor( along / 173.0 ), half_ = gHash( vec2( laid, step( 0.0, across ) ) );
			c *= 0.90 + 0.20 * half_;
			c *= 1.0 - 0.35 * gBand( across - 0.12 * ( gNoise( vec2( along * 0.02, 1.0 ) ) - 0.5 ), 0.014, px );
			${ kind === 'race' ? /* glsl */`
			// Where they drive: rubber laid down in a band that swings from side to side, blackest where they brake and lean; clean marbles off it.
			float line = ( vWhat.z * 2.0 - 1.0 ) * ( wide - 1.5 ), off = across - line;
			float band = exp( - off * off / 3.4 ), streaks = 0.55 + 0.9 * gNoise( vec2( across * 5.0, along * 0.035 ) );
			float rubber = band * ( 0.34 + 0.62 * vWhat.y ) * streaks;
			c *= 1.0 - 0.62 * clamp( rubber, 0.0, 1.0 );
			shine = 1.0 - 0.22 * clamp( rubber, 0.0, 1.0 );
			float skid = step( 0.72, gHash( vec2( floor( along / 47.0 ), 5.0 ) ) ) * vWhat.y;
			float from = fract( along / 47.0 ) * 47.0, slew = off + 0.7 * sin( from * 0.06 + laid );
			c *= 1.0 - 0.55 * skid * ( gBand( slew - 0.75, 0.11, px ) + gBand( slew + 0.75, 0.11, px ) ) * smoothstep( 3.0, 9.0, from ) * smoothstep( 34.0, 24.0, from );
			` : /* glsl */`
			// Wheel paths polished by the traffic, and the oil dripped between them.
			float lane = wide - 0.5, inLane = abs( across ) - lane * 0.5;
			float wheel = 1.0 - smoothstep( 0.12, 0.5, abs( abs( inLane ) - 0.78 ) ), oil = ( 1.0 - smoothstep( 0.05, 0.6, abs( inLane ) ) ) * ( 0.4 + 0.6 * gNoise( vec2( along * 0.2, across ) ) );
			c *= 1.0 + 0.05 * wheel - 0.14 * oil;
			shine = 1.0 - 0.05 * wheel - 0.1 * oil;
			` }
			// Repairs, squared off and sealed round; and tarred cracks, more of them where it's old.
			float cell = floor( along / 19.0 ), side = step( 0.0, across ), pick = gHash( vec2( cell, side + 9.0 ) );
			if ( pick > ${ kind === 'race' ? '0.86' : '0.72' } ) {
				float run = fract( along / 19.0 ) * 19.0, a0 = 2.0 + 6.0 * gHash( vec2( cell, 2.0 ) ), a1 = a0 + 2.0 + 7.0 * gHash( vec2( cell, 4.0 ) ), out_ = max( max( a0 - run, run - a1 ), max( 0.15 - abs( across ), abs( across ) - wide * ( 0.55 + 0.35 * gHash( vec2( cell, 6.0 ) ) ) ) );
				c *= mix( 1.0, pick > 0.93 ? 1.16 : 0.72, clamp( 0.5 - out_ / max( px, 0.01 ), 0.0, 1.0 ) );
				c *= 1.0 - 0.5 * gBand( out_ + 0.03 * tile.r, 0.03, px );
			}
			#ifndef GROUND_SMALL
				float worn = smoothstep( 0.5, 0.7, gNoise( at * 0.12 + 31.0 ) ) * age;
				if ( worn > 0.01 ) c *= 1.0 - 0.75 * worn * gBand( gLine( at * 0.5 + gNoise( at * 2.1 ) * 0.25 ) / 0.5, 0.006 + 0.014 * gNoise( at * 1.7 ), px );
			#endif
			c = mix( c, vec3( 0.17, 0.155, 0.13 ) * ( 0.7 + 0.6 * tile.r ), 0.55 * smoothstep( wide - 0.45, wide, abs( across ) ) * smoothstep( 0.3, 0.7, gNoise( at * 0.55 ) ) );
			// The paint.
			float edgeLine = gBand( wide - ${ kind === 'race' ? '0.16' : '0.32' } - abs( across ), ${ kind === 'race' ? '0.075' : '0.06' }, px ), flaked = smoothstep( 0.66, 0.5, gNoise( at * 1.3 ) * 0.45 + gNoise( at * 0.09 ) * 0.35 + ( 1.0 - tile.r ) * 0.2 );
			${ kind === 'race' ? /* glsl */`
			vec3 white = vec3( 0.60, 0.60, 0.575 ) * ( 0.6 + 0.8 * tile.r );
			c = mix( c, white, edgeLine * ( 0.45 + 0.5 * flaked ) * step( part, 2.5 ) );
			// (The start: a line, and the chequers.)
			if ( vWhat.w > 0.5 ) { vec2 check = floor( vec2( across, along ) / 0.6 ); c = mix( white, vec3( 0.03 ), mod( check.x + check.y, 2.0 ) ); }
			` : kind === 'pass' ? /* glsl */`
			vec3 white = vec3( 0.58, 0.58, 0.555 ) * ( 0.6 + 0.8 * tile.r );
			float dash = clamp( ( 1.5 - abs( fract( along / 7.5 ) * 7.5 - 3.75 ) ) / max( fwidth( along ), 0.01 ) + 0.5, 0.0, 1.0 );
			c = mix( c, white, max( edgeLine * 0.8, gBand( across, 0.055, px ) * dash ) * ( 0.25 + 0.7 * flaked ) );
			` : /* glsl */`
			vec3 white = vec3( 0.60, 0.60, 0.575 ) * ( 0.6 + 0.8 * tile.r ), yellow = vec3( 0.58, 0.34, 0.03 ) * ( 0.6 + 0.8 * tile.r );
			c = mix( c, white, edgeLine * ( 0.4 + 0.6 * flaked ) );
			c = mix( c, yellow, max( gBand( across - 0.13, 0.055, px ), gBand( across + 0.13, 0.055, px ) ) * ( 0.5 + 0.5 * flaked ) );
			` }
		}
		diffuseColor.rgb *= max( c, vec3( 0.012 ) );
		${ WET }`,
} );

// What stands along it, in the same light: walls of stone (stone: m along, m up), rails, posts, concrete.
export const besideMaterial = ( what, options = {} ) => dressed( `beside-${ what }`, options, {
	uniforms: wonderUniforms,
	after: wonderLit,
	attributes: 'varying vec2 vStone;', vertex: 'vStone = uv;',
	pars: `varying vec2 vStone;
vec2 wonderSees;
${ WONDER }`,
	colour: /* glsl */`
		wonderSees = wonderLight( wonderSpot( at ) );
		${ what === 'stone' ? /* glsl */`
		// Squared stones in courses, each its own shade, with the mortar between.
		highp vec2 laid = vec2( vStone.x, vStone.y ) / vec2( 0.62, 0.27 );
		float row = floor( laid.y );
		laid.x += 0.5 * mod( row, 2.0 ) + 0.35 * gHash( vec2( row, 3.0 ) ) + 0.12 * gNoise( vStone * 3.0 );
		vec2 in_ = fract( laid ), joint = min( in_, 1.0 - in_ ) * vec2( 0.62, 0.27 );
		float size = length( fwidth( vStone ) ), own = gHash( floor( laid ) ), gap = mix( 1.0 - smoothstep( 0.012, 0.012 + 0.02 + size, min( joint.x, joint.y ) ), 0.12, smoothstep( 0.05, 0.25, size ) );
		vec3 c = mix( vec3( 0.20, 0.19, 0.175 ), vec3( 0.36, 0.345, 0.32 ), mix( own, 0.5, smoothstep( 0.2, 0.6, size ) ) );
		c *= 0.72 + 0.5 * gNoise( vStone * 9.0 ) * ( 1.0 - smoothstep( 0.05, 0.2, size ) ) + 0.12 * gNoise( vStone * 0.4 );
		c = mix( c, vec3( 0.115, 0.11, 0.10 ), gap );
		c = mix( c, vec3( 0.10, 0.115, 0.07 ), 0.4 * smoothstep( 0.55, 0.8, gNoise( vStone * 1.1 + 7.0 ) ) );
		diffuseColor.rgb *= c;
		` : what === 'rock' ? /* glsl */`
		// Limestone, grey and ochre, cracked and streaked.
		vec4 grit = G_TILE( vStone, 3.1, 5.0 ), chips = G_TILE( mat2( 0.8, 0.6, -0.6, 0.8 ) * vStone, 9.7, 5.0 );
		float stain = gNoise( vStone * vec2( 0.3, 0.11 ) + 3.0 ) * 0.6 + gNoise( vStone * vec2( 0.9, 0.5 ) ) * 0.4;
		diffuseColor.rgb *= ( 0.55 + 0.5 * grit.r + 0.4 * chips.r ) * mix( vec3( 0.74, 0.75, 0.75 ), vec3( 0.88, 0.79, 0.66 ), smoothstep( 0.4, 0.8, stain ) ) * ( 0.82 + 0.3 * gNoise( vStone * 0.21 + 9.0 ) );
		` : what === 'concrete' ? /* glsl */`
		diffuseColor.rgb *= 0.82 + 0.22 * gNoise( vStone * vec2( 0.7, 0.35 ) ) + 0.12 * gNoise( vStone * 5.0 ) - 0.16 * smoothstep( 0.5, 0.8, gNoise( vec2( vStone.x * 2.3, vStone.y * 0.2 ) ) );
		` : '' }`,
} );
