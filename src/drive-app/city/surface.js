import { BufferAttribute, DoubleSide } from 'three';
import { LAID, laidUniforms } from './laid-streets.js';
import { LIT_COLOUR, LIT_GLOW, LIT_PARS, litUniforms } from './lit-road.js';

// City Drive's surfaces up close: weathering on walls (grime at the foot, rain streaks, faded
// patches) and rooms behind the windows (an "interior mapping" shader: each window looks into a
// box room, drawn from where you stand, so the glass has depth instead of being a flat panel).
// Both are a few lines of GLSL patched into the walls' MeshStandardMaterial (build.js) and into the
// Gastown block's own materials (weatherHero, below): no textures, no extra draw calls.

// GLSL shared by both. `wearHash`/`wearNoise` are value noise; `applyWear` darkens a wall's colour
// by where it is (world position, its normal, metres above the ground); `roomColour` is the room
// seen through a window at `uv` (0..1 across and up the room's front) looking along `dir`
// (across, up, into the wall, in room units), its look picked from `id`.
export const SURFACE_GLSL = /* glsl */`
float wearHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float wearNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( wearHash( i ), wearHash( i + vec2( 1, 0 ) ), f.x ), mix( wearHash( i + vec2( 0, 1 ) ), wearHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
vec3 applyWear( vec3 colour, vec3 worldPos, vec3 normal, float above, float seed ) {
	float wall = 1.0 - abs( normal.y );
	vec2 across2 = normalize( vec2( - normal.z, normal.x ) + 1e-5 );
	float u = dot( worldPos.xz, across2 );
	// Grime splashed up from the street, heaviest in the first metre.
	float foot = 1.0 - smoothstep( 0.0, 2.4, above );
	foot *= 0.75 + 0.25 * wearNoise( vec2( u * 1.7, seed ) );
	// Rain streaks: long thin stains running down from sills and ledges.
	float streak = wearNoise( vec2( u * 2.3 + seed * 13.0, worldPos.y * 0.09 ) );
	streak = smoothstep( 0.66, 0.93, streak ) * ( 0.55 + 0.45 * wearNoise( vec2( u * 0.6, worldPos.y * 0.6 + seed ) ) );
	// Big faded and sooty patches, a few metres across.
	float patchy = wearNoise( vec2( u, worldPos.y ) / 5.5 + seed * 3.1 ) * 0.6 + wearNoise( vec2( u, worldPos.y ) / 1.7 ) * 0.4;
	float grey = dot( colour, vec3( 0.299, 0.587, 0.114 ) );
	vec3 c = mix( colour, vec3( grey ), 0.18 * wall );
	c *= mix( 1.0, 0.84 + 0.22 * patchy, wall );
	c *= 1.0 - wall * ( 0.5 * foot + 0.24 * streak );
	// A brownish cast in the grime rather than plain grey.
	c = mix( c, c * vec3( 1.04, 0.98, 0.9 ), wall * max( foot, streak ) );
	return c;
}
// Whether a room has its lights on (about two in five do), as roomColour draws it.
float roomLit( vec2 id ) { return step( 0.62, wearHash( id + 41.9 ) ); }
vec3 roomColour( vec2 uv, vec3 dir, vec2 id, float shop ) {
	const float depth = 1.1;
	vec3 p = vec3( uv, 0.0 );
	vec3 d = normalize( dir );
	vec3 t = vec3(
		( d.x > 0.0 ? 1.0 - p.x : - p.x ) / ( abs( d.x ) > 1e-4 ? d.x : 1e-4 ),
		( d.y > 0.0 ? 1.0 - p.y : - p.y ) / ( abs( d.y ) > 1e-4 ? d.y : 1e-4 ),
		depth / max( d.z, 1e-4 ) );
	float near = min( min( t.x, t.y ), t.z );
	vec3 hit = p + d * near;
	float r1 = wearHash( id ), r2 = wearHash( id + 17.3 ), r3 = wearHash( id + 41.9 );
	vec3 paint = mix( vec3( 0.78, 0.72, 0.62 ), mix( vec3( 0.62, 0.68, 0.62 ), vec3( 0.80, 0.78, 0.74 ), r2 ), step( 0.5, r1 ) );
	vec3 c;
	if ( near == t.z ) {
		c = paint;
		// Something against the back wall: a shelf, a counter, a picture.
		float band = step( 0.12, hit.y ) * step( hit.y, 0.12 + 0.3 * r3 ) * step( 0.2 + 0.4 * r2, hit.x ) * step( hit.x, 0.55 + 0.4 * r1 );
		c = mix( c, vec3( 0.25, 0.18, 0.12 ), band );
		float frame = step( 0.55, hit.y ) * step( hit.y, 0.78 ) * step( 0.3, hit.x ) * step( hit.x, 0.55 ) * step( 0.6, r3 );
		c = mix( c, vec3( 0.35, 0.42, 0.5 ), frame );
	} else if ( near == t.y ) {
		c = d.y < 0.0 ? mix( vec3( 0.36, 0.24, 0.15 ), vec3( 0.45, 0.43, 0.4 ), step( 0.6, r2 ) ) : vec3( 0.86, 0.85, 0.82 );
	} else {
		c = paint * 0.86;
	}
	// A shop's walls are shelves of its goods over cupboards.
	if ( shop > 0.5 && near != t.y ) {
		float back = near == t.z ? 1.0 : 0.0, run = mix( hit.z * 1.4, hit.x, back ) * 7.0, row = ( hit.y - 0.14 ) * 9.0;
		vec2 slot = vec2( floor( run * 2.6 ), floor( row ) ) + id * 3.1 + back * 17.0, in_ = fract( vec2( run * 2.6, row ) );
		vec3 wood = mix( vec3( 0.22, 0.14, 0.08 ), vec3( 0.36, 0.34, 0.31 ), step( 0.5, r1 ) );
		vec3 goods = 0.5 + 0.5 * cos( 6.2832 * ( wearHash( slot ) * 0.9 + r2 + vec3( 0.0, 0.33, 0.67 ) ) );
		goods = mix( vec3( dot( goods, vec3( 0.333 ) ) ) * vec3( 1.1, 1.0, 0.86 ), goods, 0.34 ) * ( 0.14 + 0.46 * wearHash( slot + 2.3 ) );
		vec3 shelves = mix( wood * 0.45, goods, step( in_.y, 0.45 + 0.4 * wearHash( slot + 7.1 ) ) * step( 0.1, in_.x ) * step( 0.14, wearHash( slot ) ) );
		shelves = mix( shelves, wood, max( step( 0.9, in_.y ), step( fract( run * 0.5 ), 0.04 ) ) );
		c = hit.y < 0.14 ? wood * 0.7 : hit.y < 0.78 ? shelves : c;
	}
	// Deeper is darker; some rooms have their lights on, most don't.
	float lit = max( step( 0.62, r3 ), 0.8 * shop );
	c *= mix( 0.75, mix( 0.32, 0.5, lit ), clamp( hit.z / depth, 0.0, 1.0 ) );
	c *= mix( 0.28, 1.0, lit ) * mix( vec3( 1.0 ), vec3( 1.12, 0.97, 0.8 ), lit );
	// The light itself, where the ceiling's seen: a panel, or a pair of strips.
	if ( lit > 0.5 && near == t.y && d.y > 0.0 ) {
		vec2 q = vec2( hit.x, hit.z / depth );
		float panel = r1 < 0.5
			? step( 0.3, q.x ) * step( q.x, 0.7 ) * step( 0.3, q.y ) * step( q.y, 0.7 )
			: step( 0.08, abs( q.x - 0.5 ) ) * step( abs( q.x - 0.5 ), 0.3 ) * step( 0.15, q.y ) * step( q.y, 0.85 ) * step( abs( abs( q.x - 0.5 ) - 0.19 ), 0.05 );
		c = mix( c, vec3( 2.4, 2.25, 1.9 ), panel );
	}
	// Blinds or net curtains part way down some windows.
	float blind = step( 0.7, r2 ) * smoothstep( 0.97 - ( 0.25 + 0.5 * r1 ), 1.0 - ( 0.25 + 0.5 * r1 ), uv.y );
	c = mix( c, vec3( 0.6, 0.58, 0.53 ), blind );
	return c;
}
`;

// Weathers the Gastown block (a glTF with its own materials) and puts rooms behind its "Smoked
// glass". Each mesh gets an `above` attribute (metres above the ground under each vertex, from
// `heightAt( east, north )`) for the grime at the foot of the walls.
export function weatherHero( root, heightAt ) {

	const patched = new Set();
	root.updateMatrixWorld( true );
	root.traverse( o => {

		if ( ! o.isMesh ) return;
		const position = o.geometry.attributes.position;
		const above = new Float32Array( position.count );
		const v = o.position.clone();
		for ( let i = 0; i < position.count; i ++ ) {

			v.fromBufferAttribute( position, i ).applyMatrix4( o.matrixWorld );
			above[ i ] = v.y - heightAt( - v.x, v.z );

		}

		o.geometry.setAttribute( 'above', new BufferAttribute( above, 1 ) );
		for ( const material of Array.isArray( o.material ) ? o.material : [ o.material ] ) {

			if ( patched.has( material ) || ! material.isMeshStandardMaterial ) continue;
			patched.add( material );
			const glass = /glass/i.test( material.name );
			// Lettering, ironwork and awnings keep their look; walls, trim and joinery weather.
			if ( ! glass && /lettering|cast iron|canvas/i.test( material.name ) ) continue;
			patchHeroMaterial( material, glass );

		}

	} );

}

function patchHeroMaterial( material, glass ) {

	// The block's walls are single-sided: let both sides cast, or walls facing the sun cast nothing.
	material.shadowSide = DoubleSide;
	if ( glass ) {

		material.metalness = 0.0;
		material.roughness = 0.08;

	}

	// (Its road and its sidewalks: laid with what the street round them is, laid-streets.js.)
	const laid = { Clinker: 'laidRoad', Flags: 'laidLook' }[ material.name ];
	material.onBeforeCompile = shader => {

		if ( ! glass ) Object.assign( shader.uniforms, litUniforms, laid ? laidUniforms : {} );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute float above;
varying float vAbove;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vAbove = above;
vWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying float vAbove;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
${ glass ? '' : LIT_PARS }${ laid ? LAID : '' }${ SURFACE_GLSL }` )
			.replace( '#include <map_fragment>', glass ? `#include <map_fragment>
vec3 roomLight;
{
	vec3 n = normalize( vWorldNormal );
	vec3 view = normalize( vWorldPos - cameraPosition );
	if ( dot( view, n ) > 0.0 ) n = - n;
	vec3 across = normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) + 1e-5 );
	// (A shop's floor is the sidewalk's height.)
	float shop = step( vAbove, 3.9 );
	vec2 room = vec2( dot( vWorldPos, across ) / 3.2, mix( vWorldPos.y / 3.6, clamp( vAbove / 3.95, 0.0, 0.999 ), shop ) );
	vec3 dir = vec3( dot( view, across ) / 3.2, view.y / 3.6, dot( view, - n ) / 3.6 );
	roomLight = roomColour( fract( room ), dir, floor( room ), shop );
	diffuseColor.rgb *= 0.15;
}` : `#include <map_fragment>
diffuseColor.rgb = applyWear( diffuseColor.rgb, vWorldPos, normalize( vWorldNormal ), vAbove, 0.0 );
${ laid ? 'float laidPx = min( length( dFdx( vWorldPos.xz ) ), length( dFdy( vWorldPos.xz ) ) );' : '' }
// (The block's own street, gold once it's driven.)
if ( vAbove < 0.6 && ${ laid ? 'abs( vWorldNormal.y )' : 'vWorldNormal.y' } > 0.9 ) {
	vec2 at = vWorldPos.xz;
	${ laid ? `float kind = laidCount > 0 ? ${ laid === 'laidLook' ? 'abs( laidAt( at ) )' : 'laidAt( at )' } : 0.0;
	if ( kind > 0.5 ) diffuseColor.rgb = ${ laid }( kind, at, laidPx );` : '' }
	${ LIT_COLOUR }
}` )
			.replace( '#include <emissivemap_fragment>', glass ? `#include <emissivemap_fragment>
{
	vec3 view = normalize( vWorldPos - cameraPosition );
	float facing = abs( dot( view, normalize( vWorldNormal ) ) );
	totalEmissiveRadiance += roomLight * mix( 0.25, 0.85, facing );
}` : LIT_GLOW );

	};

	material.customProgramCacheKey = () => `hero-${ glass ? 'glass' : laid ?? 'wall' }`;
	material.needsUpdate = true;

}
