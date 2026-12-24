import {
	CanvasTexture, Color, DepthTexture, DoubleSide, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, Matrix4, MeshDepthMaterial, NoColorSpace,
	Object3D, OrthographicCamera, Scene, ShaderChunk, RedFormat, SRGBColorSpace, UnsignedShortType, Vector3, Vector4, WebGLRenderTarget,
} from 'three';

// The ground of your Moon base (docs/world-drive.md, "The Moon base's look"): paving, paths, wheel
// tracks, pools of lamp light, and the long shadows the buildings cast (Tom, 2026-12-23: "you could do a
// lot better with those 3 minigames. Even just the graphics"). Before, the buildings stood on bare
// grey plain with no shadow, so nothing sat on the ground and nothing led anywhere.
//
// Two pictures seen from above, drawn once each time the base changes, cover the AREA round it:
//   paint   red: paving, green: driven-on ground, blue: painted lines (all worn at their edges by the
//           ground's own grit, in the shader, so a coarse picture still has a crisp edge)
//   light   the light lamps and windows throw on the ground, added to what's there
// and one depth picture of the buildings from the sun, drawn then too: the sun stands still on the
// Moon, so the buildings' shadows cost nothing a frame but the look-up. The ground (body.js's
// material, the Moon's alone) and the buildings (takeShadow) both look themselves up in it. Away from
// the base it's one uniform test.

// The square the pictures cover (m east and north of the garage: its middle, and half its side).
export const AREA = { east: 12, north: - 135, half: 205 };
const SIZE = { full: { paint: 2048, light: 1024, shadow: 4096 }, phone: { paint: 2048, light: 512, shadow: 2048 } };
// What's tall enough to throw a shadow into the square from outside it, or over its top (m).
const TALL = 90;

// (Until the first shadow picture's drawn: a shadow sampler must always have a depth texture in it.)
function noShadow() {

	const depth = new DepthTexture( 1, 1, UnsignedShortType );
	depth.compareFunction = LessEqualCompare;
	depth.minFilter = depth.magFilter = LinearFilter;
	depth.needsUpdate = true;
	return depth;

}

// The uniforms of a base's ground: one set for the Moon's, one for the Mars colony's (colony-ground.js).
export const groundUniforms = area => ( {
	// x: 1 by the base, 0 away from it; y: how strong the buildings' shadows are; z: a texel of the
	// shadow picture; w: the light pools' strength.
	bgOn: { value: new Vector4( 0, 0, 1 / 4096, 1.2 ) },
	// From the scene to the base's own frame (m: x east, y up, z south of the garage).
	bgMatrix: { value: new Matrix4() },
	bgArea: { value: new Vector4( area.east, area.north, area.half, 0 ) },
	bgPaint: { value: null },
	bgLight: { value: null },
	bgShadow: { value: noShadow() },
	bgShadowMatrix: { value: new Matrix4() },
} );
export const baseGroundUniforms = groundUniforms( AREA );

// baseShade( at, normal ): how much of the sun the buildings hide at a point of the scene, 0..1.
export const SHADE_GLSL = /* glsl */ `
	uniform vec4 bgOn;
	uniform mat4 bgShadowMatrix;
	uniform highp sampler2DShadow bgShadow;
	float baseShade( vec3 at ) {
		if ( bgOn.x * bgOn.y <= 0.0 ) return 0.0;
		vec3 c = ( bgShadowMatrix * vec4( at, 1.0 ) ).xyz;
		if ( min( c.x, min( c.y, c.z ) ) <= 0.0 || max( c.x, max( c.y, c.z ) ) >= 1.0 ) return 0.0;
		float lit = 0.0;
		for ( int x = 0; x < 2; x ++ ) for ( int y = 0; y < 2; y ++ ) lit += texture( bgShadow, vec3( c.xy + ( vec2( float( x ), float( y ) ) * 1.3 - 0.65 ) * bgOn.z, c.z ) );
		return ( 1.0 - lit * 0.25 ) * bgOn.y;
	}
`;

// For the Moon's ground (body.js): the pictures' part of its fragment shader.
export const BASE_GROUND_GLSL = /* glsl */ `
	${ SHADE_GLSL }
	uniform mat4 bgMatrix;
	uniform vec4 bgArea;
	uniform sampler2D bgPaint;
	uniform sampler2D bgLight;
	float bgHash( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 4375.5 ); }
	// A line every step metres, w wide, soft over a pixel.
	float bgSeam( vec2 q, float gap, float w ) {
		vec2 f = abs( fract( q / gap + 0.5 ) - 0.5 ) * gap;
		vec2 aa = fwidth( q ) + 0.01;
		vec2 l = 1.0 - smoothstep( vec2( w ), vec2( w ) + aa, f );
		return max( l.x, l.y ) * ( 1.0 - smoothstep( 0.6, 1.8, max( aa.x, aa.y ) ) );
	}
	// The ground's colour with the base on it, how much of it is paved (its bumps go), and its light.
	void baseGround( vec3 world, float grit, inout vec3 albedo, out float paved, out vec3 lamps ) {
		paved = 0.0;
		lamps = vec3( 0.0 );
		if ( bgOn.x <= 0.0 ) return;
		vec3 q = ( bgMatrix * vec4( world, 1.0 ) ).xyz;
		vec2 at = vec2( q.x, - q.z );
		vec2 uv = ( at - bgArea.xy ) / bgArea.z * 0.5 + 0.5;
		if ( min( uv.x, uv.y ) <= 0.0 || max( uv.x, uv.y ) >= 1.0 || abs( q.y ) > 30.0 ) return;
		vec3 p = texture2D( bgPaint, uv ).rgb;
		// (Dust: what the grit is here, blown over the paving most by its edges.)
		float rough = grit - 0.5;
		paved = smoothstep( 0.38, 0.62, p.r + rough * 0.45 );
		albedo *= 1.0 - 0.42 * p.g * ( 1.0 - paved );
		vec2 cell = floor( at / 4.0 + 0.5 );
		float tone = 0.88 + 0.2 * bgHash( cell );
		vec3 slab = vec3( 0.158, 0.156, 0.158 ) * tone * ( 0.86 + 0.36 * grit );
		slab *= 1.0 - 0.55 * bgSeam( at + 2.0, 4.0, 0.03 );
		float line = smoothstep( 0.28, 0.72, p.b + rough * 0.2 );
		slab = mix( slab, vec3( 0.72, 0.42, 0.05 ) * ( 0.5 + 0.55 * grit ), line );
		float dust = smoothstep( 0.35, 0.95, grit * 0.9 + ( 1.0 - p.r ) * 0.7 ) * 0.55;
		albedo = mix( albedo, mix( slab, albedo, dust ), paved );
		lamps = texture2D( bgLight, uv ).rgb * bgOn.w;
	}
`;

// A building's material, given the other buildings' shadows (once). uniforms: whose ground it's on.
export function takeShadow( material, uniforms = baseGroundUniforms ) {

	if ( ! material?.isMeshStandardMaterial || material.userData.baseShadow ) return;
	material.userData.baseShadow = true;
	const before = material.onBeforeCompile;
	material.onBeforeCompile = function ( shader, renderer ) {

		before?.call( this, shader, renderer );
		Object.assign( shader.uniforms, uniforms );
		// (The point in the scene, out of the view's frame, lifted a little off its own surface so it
		// doesn't shade itself.)
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ SHADE_GLSL }` )
			.replace( '#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace(
				'getDirectionalLightInfo( directionalLight, directLight );',
				`getDirectionalLightInfo( directionalLight, directLight );
				directLight.color *= 1.0 - baseShade( ( vec4( geometryPosition + geometryNormal * 0.35 + directLight.direction * 0.25 - viewMatrix[ 3 ].xyz, 0.0 ) * viewMatrix ).xyz );`,
			) );

	};
	const key = material.customProgramCacheKey;
	material.customProgramCacheKey = function () {

		return `${ key?.call( this ) ?? '' }|baseshadow`;

	};
	material.needsUpdate = true;

}

const BIAS = new Matrix4().set( 0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1 );
const _sun = new Vector3();
const _corner = new Vector3();
const _inverse = new Matrix4();
const _clear = new Color();

// phone: smaller pictures. uniforms, area, sizes, tall: another ground's than the Moon's (its own
// pictures drawn with canvasOf, or made whole by its owner).
export function createBaseGround( { phone = false, uniforms: u = baseGroundUniforms, area = AREA, sizes = SIZE, tall = TALL } = {} ) {

	const size = phone ? sizes.phone : sizes.full;
	u.bgOn.value.z = 1 / size.shadow;
	// Where the base is on its world: its frame (placed by moon-base.js, in the world's group).
	const anchor = new Object3D();
	const canvases = {};
	let target = null;
	let camera = null;
	let holder = null;
	const baked = new Vector3();
	const seen = new Vector3();
	let stale = true;

	function canvasOf( name, colorSpace ) {

		if ( ! canvases[ name ] ) {

			const canvas = document.createElement( 'canvas' );
			canvas.width = canvas.height = size[ name ];
			const texture = new CanvasTexture( canvas );
			texture.colorSpace = colorSpace;
			texture.generateMipmaps = true;
			texture.minFilter = LinearMipmapLinearFilter;
			texture.magFilter = LinearFilter;
			texture.anisotropy = 8;
			canvases[ name ] = { canvas, texture };

		}

		const ctx = canvases[ name ].canvas.getContext( '2d' );
		const s = size[ name ] / ( 2 * area.half );
		ctx.setTransform( 1, 0, 0, 1, 0, 0 );
		ctx.globalCompositeOperation = 'source-over';
		ctx.fillStyle = '#000';
		ctx.fillRect( 0, 0, size[ name ], size[ name ] );
		// Drawn in metres: x east, y south of the garage.
		ctx.setTransform( s, 0, 0, s, ( area.half - area.east ) * s, ( area.half + area.north ) * s );
		ctx.globalCompositeOperation = 'lighter';
		ctx.lineCap = ctx.lineJoin = 'round';
		return ctx;

	}

	return {
		anchor,
		canvasOf,
		// A picture drawn with canvasOf, given to the ground as uniform `into`.
		show( name, into ) {

			canvases[ name ].texture.needsUpdate = true;
			u[ into ].value = canvases[ name ].texture;
			stale = true;

		},
		// The pictures, from a layout (base-layout.js's layoutOf).
		draw( { paving, tracks, lines, pools } ) {

			const ctx = canvasOf( 'paint', NoColorSpace );
			// Driven-on ground first (green), the paving (red) and its lines (blue).
			for ( const { points, width, twin, strength = 0.7 } of tracks ) {

				ctx.strokeStyle = `rgb( 0, ${ Math.round( strength * 255 ) }, 0 )`;
				for ( const side of twin ? [ - twin / 2, twin / 2 ] : [ 0 ] ) stroke( ctx, points, width, side );

			}

			ctx.globalCompositeOperation = 'lighten';
			ctx.fillStyle = ctx.strokeStyle = '#ff0000';
			for ( const shape of paving ) fill( ctx, shape );
			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = ctx.strokeStyle = '#0000ff';
			for ( const shape of lines ) {

				ctx.setLineDash( shape.dash ?? [] );
				ctx.lineCap = 'butt';
				fill( ctx, shape );

			}

			ctx.setLineDash( [] );
			const glow = canvasOf( 'light', SRGBColorSpace );
			for ( const { at: [ x, n ], r, colour, strength = 1 } of pools ) {

				// (The colour's own bytes: a Color's r, g and b are linear, and drawn here would come out red.)
				const shade = k => `rgba( ${ colour >> 16 }, ${ colour >> 8 & 255 }, ${ colour & 255 }, ${ ( k * strength ).toFixed( 3 ) } )`;
				const pool = glow.createRadialGradient( x, - n, 0, x, - n, r );
				for ( const [ stop, k ] of [ [ 0, 1 ], [ 0.15, 0.82 ], [ 0.35, 0.45 ], [ 0.6, 0.16 ], [ 0.82, 0.04 ], [ 1, 0 ] ] ) pool.addColorStop( stop, shade( k ) );
				glow.fillStyle = pool;
				glow.fillRect( x - r, - n - r, r * 2, r * 2 );

			}

			for ( const { texture } of Object.values( canvases ) ) texture.needsUpdate = true;
			u.bgPaint.value = canvases.paint.texture;
			u.bgLight.value = canvases.light.texture;
			stale = true;

		},
		// The base has changed: its shadows are drawn again.
		touch() {

			stale = true;

		},
		// Every frame, `near`: by the base (its pictures drawn). casters(): what throws a shadow.
		// sun: the way to the sun in the scene. renderer: the page's.
		update( { near, casters, sun, renderer } ) {

			u.bgOn.value.x = near && u.bgPaint.value ? 1 : 0;
			if ( ! u.bgOn.value.x || ! sun || ! renderer ) return;
			anchor.updateWorldMatrix( true, false );
			u.bgMatrix.value.copy( anchor.matrixWorld ).invert();
			_sun.copy( sun ).transformDirection( u.bgMatrix.value );
			// Once the sun's come to rest (it swings round as you drop in).
			const still = _sun.distanceToSquared( seen ) < 1e-8;
			seen.copy( _sun );
			if ( still && ( stale || _sun.distanceToSquared( baked ) > 1e-5 ) ) {

				bake( casters(), renderer );
				baked.copy( _sun );
				stale = false;

			}

			// (The shadow picture's matrix is kept in the base's frame: the scene's is recentred as you go.)
			if ( camera ) u.bgShadowMatrix.value.copy( camera.userData.look ).multiply( u.bgMatrix.value );

		},
		get baked() {

			return ! stale && !! target;

		},
		dispose() {

			target?.dispose();
			target?.depthTexture?.dispose();
			for ( const { texture } of Object.values( canvases ) ) texture.dispose();
			for ( const key of [ 'bgPaint', 'bgLight' ] ) u[ key ].value = null;
			u.bgShadow.value = noShadow();
			u.bgOn.value.x = 0;

		},
	};

	// The depth picture from the sun, of `list` as it stands.
	function bake( list, renderer ) {

		if ( ! target ) {

			const depth = new DepthTexture( size.shadow, size.shadow, UnsignedShortType );
			depth.compareFunction = LessEqualCompare;
			depth.minFilter = depth.magFilter = LinearFilter;
			target = new WebGLRenderTarget( size.shadow, size.shadow, { depthTexture: depth, format: RedFormat, generateMipmaps: false } );
			camera = new OrthographicCamera( - 1, 1, 1, - 1, 0, 1 );
			camera.matrixAutoUpdate = false;
			holder = new Scene();
			holder.matrixWorldAutoUpdate = false;
			holder.overrideMaterial = new MeshDepthMaterial( { side: DoubleSide } );

		}

		// Looking down the sun's way in the base's frame, just wide enough for the square and what's on it.
		camera.position.copy( _sun ).multiplyScalar( 1000 ).add( _corner.set( area.east, 0, - area.north ) );
		camera.up.set( 0, 1, 0 );
		camera.lookAt( area.east, 0, - area.north );
		camera.updateMatrix();
		_inverse.copy( camera.matrix ).invert();
		const low = new Vector3( Infinity, Infinity, Infinity ), high = low.clone().negate();
		for ( const x of [ - 1, 1 ] ) for ( const z of [ - 1, 1 ] ) for ( const y of [ - 8, tall ] ) {

			_corner.set( area.east + x * area.half * ( y > 0 ? 0.75 : 0.95 ), y, - area.north + z * area.half * ( y > 0 ? 0.75 : 0.95 ) ).applyMatrix4( _inverse );
			low.min( _corner );
			high.max( _corner );

		}

		Object.assign( camera, { left: low.x, right: high.x, bottom: low.y, top: high.y, near: - high.z, far: - low.z } );
		camera.updateProjectionMatrix();
		camera.userData.look = new Matrix4().multiplyMatrices( BIAS, camera.projectionMatrix ).multiply( _inverse );
		camera.matrixWorldAutoUpdate = false;
		camera.matrixWorld.multiplyMatrices( anchor.matrixWorld, camera.matrix );
		camera.matrixWorldInverse.copy( camera.matrixWorld ).invert();
		// (The buildings are drawn where they are, their parents left alone: drive-sun-shadow.js's way.)
		const hidden = [];
		for ( const one of list ) {

			one.updateWorldMatrix( true, true );
			one.traverseVisible( child => {

				if ( ( child.isMesh || child.isSprite || child.isPoints ) && ! casts( child ) ) hidden.push( child );

			} );

		}

		for ( const one of hidden ) one.visible = false;
		const parents = list.map( one => one.parent );
		holder.children.push( ...list );
		const before = renderer.getRenderTarget();
		renderer.getClearColor( _clear );
		const alpha = renderer.getClearAlpha();
		renderer.setRenderTarget( target );
		renderer.setClearColor( 0xffffff, 1 );
		renderer.clear();
		renderer.render( holder, camera );
		renderer.setRenderTarget( before );
		renderer.setClearColor( _clear, alpha );
		holder.children.length = 0;
		list.forEach( ( one, i ) => one.parent = parents[ i ] );
		for ( const one of hidden ) one.visible = true;
		u.bgShadow.value = target.depthTexture;
		u.bgOn.value.y = 1;

	}

}

// What throws no shadow: signs, glows, beams, glass.
function casts( mesh ) {

	if ( mesh.isSprite || mesh.isPoints || mesh.userData.noShadow ) return false;
	const material = Array.isArray( mesh.material ) ? mesh.material[ 0 ] : mesh.material;
	return !! material && material.visible !== false && ! material.transparent;

}

export function stroke( ctx, points, width, side = 0 ) {

	ctx.lineWidth = width;
	ctx.beginPath();
	points.forEach( ( [ x, n ], i ) => {

		// (To one side of the line: a wheel's track.)
		const [ ax, an ] = points[ Math.max( 0, i - 1 ) ], [ bx, bn ] = points[ Math.min( points.length - 1, i + 1 ) ];
		const l = Math.hypot( bx - ax, bn - an ) || 1;
		const px = x + ( bn - an ) / l * side, pn = n - ( bx - ax ) / l * side;
		if ( i ) ctx.lineTo( px, - pn );
		else ctx.moveTo( px, - pn );

	} );
	ctx.stroke();

}

// A shape in metres: { at: [ east, north ], r } a disc (ring: only its edge, that wide), { box: [ west,
// south, east, north ], round }, or { points, width } a way.
export function fill( ctx, shape ) {

	if ( shape.points ) return stroke( ctx, shape.points, shape.width );
	ctx.beginPath();
	if ( shape.box ) {

		const [ w, s, e, n ] = shape.box;
		ctx.roundRect( w, - n, e - w, n - s, shape.round ?? 0 );

	} else ctx.arc( shape.at[ 0 ], - shape.at[ 1 ], shape.r, 0, Math.PI * 2 );
	if ( shape.ring ) {

		ctx.lineWidth = shape.ring;
		ctx.stroke();

	} else ctx.fill();

}
