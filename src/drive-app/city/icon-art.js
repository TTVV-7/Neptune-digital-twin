import { Float32BufferAttribute } from 'three';
import { waterTime } from './water.js';

// What a landmark's Blender model (scripts/blender/icons.py, city-landmarks.py) wears in the city: its
// stone laid in courses, each block a little lighter or darker, and weather streaked down it, worked
// out in the shader from where on the landmark it is (no textures to load).

// By the material's name in Blender: a block's height and length (m), how dark its joints are, how much
// one block differs from the next, and how weathered it is.
const STONE = {
	stone: [ 0.9, 2.0, 0.13, 0.04, 0.16 ],
	carved: [ 9, 90, 0, 0, 0.16 ],
	travertine: [ 1.1, 2.4, 0.3, 0.13, 0.3 ],
	oldbrick: [ 0.5, 1.3, 0.28, 0.16, 0.34 ],
	marble: [ 0.6, 1.5, 0.08, 0.05, 0.14 ],
	granite: [ 0.75, 1.9, 0.26, 0.1, 0.18 ],
	fortstone: [ 0.7, 1.5, 0.28, 0.1, 0.24 ],
	cloister: [ 0.44, 0.95, 0.2, 0.11, 0.2 ],
	rampart: [ 0.5, 0.85, 0.3, 0.16, 0.26 ],
	rubble: [ 0.31, 0.56, 0.34, 0.18, 0.28 ],
	pantile: [ 0.42, 0.24, 0.24, 0.17, 0.16 ],
	soapstone: [ 0.55, 0.8, 0.03, 0.025, 0.14 ],
	copper: [ 3.2, 4.2, 0.04, 0.02, 0.24 ],
	cast: [ 3, 60, 0.1, 0.02, 0.2 ],
	hc_concrete: [ 3.6, 3.2, 0.14, 0.03, 0.14 ],
	pier: [ 1.5, 60, 0.12, 0.02, 0.24 ],
	ashlar: [ 0.62, 1.5, 0.12, 0.045, 0.22 ],
	brickwork: [ 0.085, 0.24, 0.3, 0.14, 0.24 ],
	weathered: [ 9, 90, 0, 0, 0.24 ],
	tiles: [ 0.34, 0.24, 0.2, 0.12, 0.26 ],
};
// The European ones' materials are named by building and part ("hs_stone"): what each part's made of.
const PARTS = [
	[ /^(stone\d?|pale|wall|base|front|old|quoin|inner)$/, 'ashlar' ],
	[ /^(rubble\d?)$/, 'rubble' ],
	[ /^(brick\d?)$/, 'brickwork' ],
	[ /^(trim|shade|carved|white|cream|relief|frieze|rose|plaster|wash\d?|buff|sand|pink|lead|slate|roof|copper|louvre|mansard|rock)$/, 'weathered' ],
	[ /^(tile\d?)$/, 'tiles' ],
	[ /^marble$/, 'marble' ],
	[ /^granite$/, 'granite' ],
];
const made = name => name in STONE ? name : PARTS.find( ( [ part ] ) => part.test( name.replace( /^[a-z]+_/, '' ) ) )?.[ 1 ];
// (Their windows: the sky in old glass, uneven, not a black hole.)
const isPane = ( { name, metalness } ) => /^[a-z]+_(pane|dark)$/.test( name ) && metalness >= 0.2;

// (A fountain's water, thrown up or falling: "ny_spray", "lv_foam".)
const isSpray = ( { name } ) => /^[a-z]+_(spray|foam|jet|mist|fall)$/.test( name );

const VERTEX = `
varying vec3 vStonePlace;
varying vec3 vStoneFace;
`;
const FRAGMENT = `
varying vec3 vStonePlace;
varying vec3 vStoneFace;
uniform vec2 stoneBlock;
uniform vec3 stoneLook;
float stoneChance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float stoneNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( stoneChance( i ), stoneChance( i + vec2( 1, 0 ) ), f.x ), mix( stoneChance( i + vec2( 0, 1 ) ), stoneChance( i + vec2( 1, 1 ) ), f.x ), f.y );
}
`;
const LAID = `
{
	vec3 face = abs( vStoneFace );
	bool flatOn = face.y > 0.75;
	vec2 at = flatOn ? vStonePlace.xz : vec2( face.x > face.z ? vStonePlace.z : vStonePlace.x, vStonePlace.y );
	float row = floor( at.y / stoneBlock.x );
	vec2 cell = vec2( at.x / stoneBlock.y + fract( row * 0.5 ) + stoneChance( vec2( row, 3.0 ) ) * 0.2, at.y / stoneBlock.x );
	// The joints 3 cm wide, never finer than a pixel, and gone before they'd shimmer.
	vec2 fine = max( fwidth( at ), vec2( 1e-4 ) );
	vec2 edge = min( fract( cell ), 1.0 - fract( cell ) ) * stoneBlock.yx;
	vec2 joint = ( 1.0 - smoothstep( vec2( 0.012 ), vec2( 0.02 ) + fine * 1.2, edge ) ) * ( 1.0 - smoothstep( 0.12, 0.45, fine / stoneBlock.yx ) );
	float shade = 1.0 - stoneLook.x * max( joint.x, joint.y );
	shade *= 1.0 + stoneLook.y * ( stoneChance( floor( cell ) ) - 0.5 ) * 2.0 * ( 1.0 - smoothstep( 0.2, 0.7, max( fine.x / stoneBlock.y, fine.y / stoneBlock.x ) ) );
	// Broad stains, and streaks that run down a wall.
	float stain = stoneNoise( at * 0.13 ) * 0.6 + stoneNoise( at * 0.53 + 7.0 ) * 0.4;
	float streak = flatOn ? 0.5 : stoneNoise( vec2( at.x * 1.7, at.y * 0.09 ) );
	shade *= 1.0 - stoneLook.z * ( stain * 0.6 + streak * 0.4 );
	diffuseColor.rgb *= shade * ( 1.0 + stoneLook.z * 0.4 );
}
`;

const PANE = `
{
	vec3 face = abs( vStoneFace );
	vec2 at = vec2( face.x > face.z ? vStonePlace.z : vStonePlace.x, vStonePlace.y );
	float sheen = stoneNoise( at * vec2( 0.55, 0.3 ) + 5.0 ) * 0.65 + stoneNoise( at * vec2( 1.9, 0.8 ) ) * 0.35;
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.165, 0.2 ), 0.6 ) * ( 0.55 + 1.1 * sheen );
}
`;

// Water in the air: see-through, thin at its edges, breaking into drops that run down it.
const SPRAY = `
{
	vec3 at = vStonePlace;
	float across = at.x * 1.7 + at.z * 2.3;
	float drops = stoneNoise( vec2( across * 4.2, at.y * 2.6 + waterTime * 7.0 ) ) * 0.6 + stoneNoise( vec2( across * 11.0 + 9.0, at.y * 6.5 + waterTime * 15.0 ) ) * 0.4;
	float facing = abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) );
	diffuseColor.a *= clamp( smoothstep( 0.2, 0.75, drops ) * 0.8 + 0.14, 0.0, 1.0 ) * mix( 0.25, 1.0, smoothstep( 0.05, 0.75, facing ) );
}
`;

export function lay( material ) {

	if ( isSpray( material ) && ! material.userData.laid ) {

		Object.assign( material, { transparent: true, depthWrite: false } );
		material.userData.laid = true;
		material.onBeforeCompile = shader => {

			shader.uniforms.stoneBlock = { value: [ 1, 1 ] };
			shader.uniforms.stoneLook = { value: [ 0, 0, 0 ] };
			shader.uniforms.waterTime = waterTime;
			shader.vertexShader = VERTEX + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvStonePlace = position; vStoneFace = normal;' );
			shader.fragmentShader = `uniform float waterTime;\n${ FRAGMENT }` + shader.fragmentShader.replace( '#include <color_fragment>', `#include <color_fragment>\n${ SPRAY }` );

		};
		material.customProgramCacheKey = () => 'landmark-spray';
		return material;

	}

	if ( isPane( material ) && ! material.userData.laid ) {

		material.userData.laid = true;
		material.roughness = 0.14;
		material.onBeforeCompile = shader => {

			shader.uniforms.stoneBlock = { value: [ 1, 1 ] };
			shader.uniforms.stoneLook = { value: [ 0, 0, 0 ] };
			shader.vertexShader = VERTEX + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvStonePlace = position; vStoneFace = normal;' );
			shader.fragmentShader = FRAGMENT + shader.fragmentShader.replace( '#include <color_fragment>', `#include <color_fragment>\n${ PANE }` );

		};
		material.customProgramCacheKey = () => 'landmark-pane';
		return material;

	}

	const look = STONE[ made( material.name ) ];
	if ( ! look || material.userData.laid ) return material;
	material.userData.laid = true;
	material.onBeforeCompile = shader => {

		shader.uniforms.stoneBlock = { value: [ look[ 0 ], look[ 1 ] ] };
		shader.uniforms.stoneLook = { value: [ look[ 2 ], look[ 3 ], look[ 4 ] ] };
		shader.vertexShader = VERTEX + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvStonePlace = position; vStoneFace = normal;' );
		shader.fragmentShader = FRAGMENT + shader.fragmentShader.replace( '#include <color_fragment>', `#include <color_fragment>\n${ LAID }` );

	};
	material.customProgramCacheKey = () => 'landmark-stone';
	return material;

}

// A loaded landmark made ready: its packed corners unpacked to metres (the stone is laid by them, and
// what's solid is tested against them), its stone laid, its shade cast.
export function dress( node ) {

	node.updateMatrixWorld( true );
	const back = node.matrixWorld.clone().invert();
	node.traverse( mesh => {

		if ( ! mesh.isMesh ) return;
		const { geometry } = mesh;
		for ( const name of [ 'position', 'normal' ] ) {

			const from = geometry.attributes[ name ], array = new Float32Array( from.count * 3 );
			for ( let i = 0; i < from.count; i ++ ) array.set( [ from.getX( i ), from.getY( i ), from.getZ( i ) ], i * 3 );
			geometry.setAttribute( name, new Float32BufferAttribute( array, 3 ) );

		}

		geometry.applyMatrix4( back.clone().multiply( mesh.matrixWorld ) );
		geometry.computeBoundingBox();
		geometry.computeBoundingSphere();
		mesh.castShadow = mesh.receiveShadow = true;
		// (Water in the air throws no shadow to speak of, and is drawn after the pool it stands in.)
		if ( isSpray( mesh.material ) ) Object.assign( mesh, { castShadow: false, receiveShadow: false, renderOrder: 3 } );
		lay( mesh.material );

	} );
	node.traverse( child => {

		if ( child === node ) return;
		child.position.set( 0, 0, 0 );
		child.quaternion.identity();
		child.scale.set( 1, 1, 1 );
		child.updateMatrix();

	} );
	return node;

}
