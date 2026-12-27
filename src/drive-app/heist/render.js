import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DynamicDrawUsage, EqualStencilFunc, IncrementStencilOp, Mesh, MeshBasicMaterial, NormalBlending, AdditiveBlending, PerspectiveCamera, Scene, ShaderMaterial, NoColorSpace, WebGLRenderer, LinearSRGBColorSpace, ColorManagement } from 'three';
import { drawSheet } from './sprites.js';
import { INK, PROPS } from './look.js';

// Hometown Heist's picture: the camera looks straight down from far up through a long lens, so the streets
// are a flat drawing and only the buildings lean a little as you pass, as in the old top-down car games.
// The ground's patterns (water, grass, tiles, windows) are drawn in the shader; everything that moves is one batch of sprites.

const LOOKS = {
	day: { tint: [ 1, 1, 1 ], shade: 0.36, dark: 0, sky: 0x2ea7b3 },
	dusk: { tint: [ 1.02, 0.78, 0.74 ], shade: 0.46, dark: 0.45, sky: 0x2a7f96 },
	night: { tint: [ 0.36, 0.38, 0.66 ], shade: 0.5, dark: 1, sky: 0x10395c },
};
export const HOURS = Object.keys( LOOKS );

export function createView( canvas, { more = null } = {} ) {

	ColorManagement.enabled = false;	// the drawing's own colours, straight through
	const renderer = new WebGLRenderer( { canvas, antialias: true, stencil: true, powerPreference: 'high-performance' } );
	renderer.outputColorSpace = LinearSRGBColorSpace;
	renderer.info.autoReset = true;
	const scene = new Scene(), camera = new PerspectiveCamera( 20, 1, 20, 900 );
	camera.up.set( 0, 1, 0 );
	const { canvas: art, at, kit } = drawSheet( more );
	const sheet = new CanvasTexture( art );
	sheet.colorSpace = NoColorSpace;
	sheet.anisotropy = 4;
	const shared = { time: { value: 0 }, tint: { value: new Color( 1, 1, 1 ) }, dark: { value: 0 } };

	const town = open => new ShaderMaterial( {
		uniforms: { ...shared, see: { value: open ? 0.5 : 1 } }, transparent: open, depthWrite: ! open,
		vertexShader: `attribute vec4 paint; attribute vec3 spot; varying vec3 c; varying vec3 s;
			void main() { c = paint.rgb; s = spot; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }`,
		fragmentShader: `precision highp float; uniform float time, dark, see; uniform vec3 tint; varying vec3 c; varying vec3 s;
			float h( vec2 p ) { p = fract( p * vec2( .1031, .1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
			float seg( vec2 p, float l, float w ) { p.x -= clamp( p.x, -l, l ); float d = length( p ), a = fwidth( d ); return 1. - smoothstep( w - a, w + a, d ); }
			void main() {
				vec3 k = c; float t = s.z + .5; vec2 p = s.xy; float glow = 0.;
				if ( t < 1. ) {}
				else if ( t < 2. ) { vec2 q = floor( p / 2.6 ), f = fract( p / 2.6 ) - .5; float r = h( q ); if ( r > .55 ) { f -= ( vec2( h( q + 7. ), h( q + 3. ) ) - .5 ) * .5; k = mix( k, k * .84, max( seg( vec2( f.x + f.y * .5, f.y ) .yx, .09, .025 ), seg( vec2( f.x - f.y * .5, f.y ).yx, .09, .025 ) ) ); } }
				else if ( t < 3. ) { vec2 w = vec2( p.x + sin( time * .5 + p.y * .13 ) * 1.4, p.y ); vec2 g = vec2( 11., 4.2 ); float row = floor( w.y / g.y ); w.x += mod( row, 2. ) * 5.5; vec2 q = floor( w / g ), f = ( fract( w / g ) - .5 ) * g; float r = h( q ); f.x -= ( r - .5 ) * 4.; f.y += sin( f.x * 1.7 ) * .32; float on = step( .35, r ) * ( .5 + .5 * sin( time * .9 + r * 40. ) ); k = mix( k, vec3( .79, .94, .88 ), seg( f, 1.5 + r, .17 ) * on * .8 ); k *= .97 + .05 * h( floor( p / 40. ) ); }
				else if ( t < 4. ) { k *= .975 + .05 * h( floor( p * 1.7 ) ); }
				else if ( t < 5. ) { vec2 f = abs( fract( p / 2.4 ) - .5 ); float a = fwidth( p.x ) * .5; k = mix( k, k * .9, ( 1. - smoothstep( .02, .03 + a, .5 - max( f.x, f.y ) ) ) * .8 ); }
				else if ( t < 6. ) { k *= .97 + .05 * h( floor( p * .9 ) ); }
				else if ( t < 7. ) { vec2 g = vec2( 2.6, 3.2 ), f = fract( p / g ), q = floor( p / g ); float a = fwidth( p.x ) * .5; float on = smoothstep( .22, .22 + a, f.x ) * smoothstep( .8, .8 - a, f.x ) * smoothstep( .2, .26, f.y ) * smoothstep( .86, .8, f.y ) * step( 1., p.y ); float lit = step( .52, h( q + floor( c.rg * 50. ) ) ) * dark; k = mix( k, mix( vec3( .23, .29, .47 ), vec3( 1., .82, .42 ), lit ), on * .9 ); glow = on * lit; }
				else if ( t < 8. ) { k *= .97 + .06 * h( floor( p * 2.2 ) ); }
				else if ( t < 9. ) { float f = fract( p.y / .95 ), a = fwidth( p.y ) * 1.2; k *= 1. - .16 * smoothstep( .74 - a, .74, f ) * smoothstep( 2.4, .3, a ); vec2 q = vec2( floor( p.x / 1.5 + floor( p.y / .95 ) * .5 ), floor( p.y / .95 ) ); k *= .965 + .07 * h( q ); }
				else if ( t < 10. ) { vec2 q = floor( p / 3.4 ), f = fract( p / 3.4 ) - .5; float d = length( f - ( vec2( h( q ), h( q + 9. ) ) - .5 ) * .5 ); k = mix( k, k * .88, smoothstep( .2, .17, abs( d - .1 ) + .14 ) ); }
				else if ( t < 12. ) { k *= step( .5, fract( ( p.x + p.y * .4 ) / 9. ) ) * .07 + .95; }
				k = mix( k * tint, k, glow );
				gl_FragColor = vec4( k, see );
			}`,
	} );
	const solid = town( false ), seeThrough = town( true );
	const shadow = new MeshBasicMaterial( { color: INK, transparent: true, opacity: 0.36, depthWrite: false, stencilWrite: true, stencilRef: 0, stencilFunc: EqualStencilFunc, stencilZPass: IncrementStencilOp } );

	// Sprites: quads off the sheet, rewritten every frame.
	const quads = ( room, extra = {} ) => {

		const geometry = new BufferGeometry(), pos = new Float32Array( room * 12 ), uv = new Float32Array( room * 8 ), col = new Float32Array( room * 16 ), index = new Uint32Array( room * 6 );
		for ( let i = 0; i < room; i ++ ) index.set( [ 0, 1, 2, 0, 2, 3 ].map( k => k + i * 4 ), i * 6 );
		for ( const [ name, a, n ] of [ [ 'position', pos, 3 ], [ 'uv', uv, 2 ], [ 'paint', col, 4 ] ] ) geometry.setAttribute( name, new BufferAttribute( a, n ).setUsage( DynamicDrawUsage ) );
		geometry.setIndex( new BufferAttribute( index, 1 ) );
		const mesh = new Mesh( geometry, extra.material ?? spriteMaterial );
		mesh.frustumCulled = false;
		mesh.renderOrder = extra.order ?? 2;
		let n = 0;
		return {
			mesh,
			begin() { n = 0; },
			// a: heading (0 is east), the art's nose is up its picture. grow: size over life. rgba: its tint.
			put( name, x, y, z, a = Math.PI / 2, scale = 1, r = 1, g = 1, b = 1, alpha = 1, sy = scale ) {

				if ( n >= room ) return - 1;
				const s = at[ name ], hw = s.w / 2 * scale, hh = s.h / 2 * sy, c = Math.cos( a - Math.PI / 2 ), d = Math.sin( a - Math.PI / 2 );
				let k = n * 12, u = n * 8, q = n * 16;
				for ( const [ px, py, tu, tv ] of [ [ - hw, - hh, s.u0, s.v0 ], [ hw, - hh, s.u1, s.v0 ], [ hw, hh, s.u1, s.v1 ], [ - hw, hh, s.u0, s.v1 ] ] ) {

					pos[ k ++ ] = x + px * c - py * d; pos[ k ++ ] = y + px * d + py * c; pos[ k ++ ] = z;
					uv[ u ++ ] = tu; uv[ u ++ ] = tv;
					col[ q ++ ] = r; col[ q ++ ] = g; col[ q ++ ] = b; col[ q ++ ] = alpha;

				}

				return n ++;

			},
			drop( i ) { pos.fill( 0, i * 12, i * 12 + 12 ); geometry.attributes.position.needsUpdate = true; },
			end() { geometry.setDrawRange( 0, n * 6 ); for ( const k in geometry.attributes ) { const t = geometry.attributes[ k ]; t.clearUpdateRanges(); t.addUpdateRange( 0, n * 4 * t.itemSize ); t.needsUpdate = true; } },
			dispose() { geometry.dispose(); },
		};

	};
	const spriteMaterial = new ShaderMaterial( {
		uniforms: { ...shared, sheet: { value: sheet }, lift: { value: 0 } }, transparent: true, depthWrite: false, blending: NormalBlending,
		vertexShader: 'attribute vec4 paint; varying vec4 c; varying vec2 u; void main() { c = paint; u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
		fragmentShader: 'uniform sampler2D sheet; uniform vec3 tint; varying vec4 c; varying vec2 u; void main() { vec4 t = texture2D( sheet, u ); if ( t.a * c.a < .01 ) discard; gl_FragColor = vec4( t.rgb * c.rgb * mix( tint, vec3( 1. ), .3 ), t.a * c.a ); }',
	} );
	const lightMaterial = new ShaderMaterial( { ...{ uniforms: { sheet: { value: sheet } }, transparent: true, depthWrite: false, blending: AdditiveBlending }, vertexShader: spriteMaterial.vertexShader, fragmentShader: 'uniform sampler2D sheet; varying vec4 c; varying vec2 u; void main() { vec4 t = texture2D( sheet, u ); gl_FragColor = vec4( t.rgb * c.rgb, t.a * c.a ); }' } );

	const under = quads( 1400, { order: 2 } ), over = quads( 1500, { order: 6 } ), lights = quads( 200, { order: 5, material: lightMaterial } );
	scene.add( under.mesh, over.mesh, lights.mesh );

	const geometryOf = t => { const g = new BufferGeometry(); g.setAttribute( 'position', new BufferAttribute( t.pos, 3 ) ); g.setAttribute( 'paint', new BufferAttribute( t.col, 4, true ) ); g.setAttribute( 'spot', new BufferAttribute( t.uv, 3 ) ); g.computeBoundingSphere(); return g; };
	const TREES = 5;

	return {
		renderer, scene, camera, under, over, lights, art: at, sheet: art,
		// One of the sheet's pictures drawn again by the game's own art (Highway Heist: your car, as it's built).
		redraw( f ) { f( kit ); sheet.needsUpdate = true; },
		add( cell ) {

			const made = [];
			const put = ( geometry, material, order ) => { const m = new Mesh( geometry, material ); m.renderOrder = order; m.matrixAutoUpdate = false; scene.add( m ); made.push( m ); };
			put( geometryOf( cell.ground ), solid, 0 );
			if ( cell.walls.pos.length ) put( geometryOf( cell.walls ), solid, 0 );
			if ( cell.open.pos.length ) put( geometryOf( cell.open ), seeThrough, 7 );
			if ( cell.shade.length ) { const g = new BufferGeometry(); g.setAttribute( 'position', new BufferAttribute( cell.shade, 3 ) ); g.computeBoundingSphere(); put( g, shadow, 1 ); }
			// What stands still: its things to hit (dropped from here when they're hit), then its trees, with their shadows.
			const n = cell.props.length / 4, trees = cell.trees.length / 4;
			const things = n ? quads( n * 2, { order: 3 } ) : null, crowns = trees ? quads( trees * 2, { order: 4 } ) : null;
			if ( things ) { things.begin(); for ( let i = 0; i < n; i ++ ) { const [ t, x, y, a ] = cell.props.subarray( i * 4, i * 4 + 4 ), s = at[ PROPS[ t ] ]; things.put( 'round', x + 0.3, y - 0.3, 0.17, 0, Math.min( s.w, s.h ) * 0.42, 0.14, 0.11, 0.24, 0.35 ); things.put( PROPS[ t ], x, y, 0.4, a ); } things.end(); scene.add( things.mesh ); }
			if ( crowns ) { crowns.begin(); for ( let i = 0; i < trees; i ++ ) { const [ x, y, r, k ] = cell.trees.subarray( i * 4, i * 4 + 4 ), off = k > 14 ? 0.25 : 0.75; crowns.put( 'round', x + r * off, y - r * off, 0.18, 0, r * 0.95, 0.14, 0.11, 0.24, 0.3 ); } for ( let i = 0; i < trees; i ++ ) { const [ x, y, r, k ] = cell.trees.subarray( i * 4, i * 4 + 4 ); // (From 10 up they're another game's own, off its sheet; from 15, lying flat on the ground.)
				crowns.put( k > 9 ? `tree${ k }` : `tree${ k > 2 && i % 5 ? k % 3 : k % TREES }`, x, y, k > 14 ? 0.3 : 3 + r, Math.PI / 2 + i % 7 * 0.2, r / 1.1 ); } crowns.end(); scene.add( crowns.mesh ); }
			return { drop: i => { things.drop( i * 2 ); things.drop( i * 2 + 1 ); }, dispose() { for ( const m of made ) { m.geometry.dispose(); scene.remove( m ); } for ( const q of [ things, crowns ] ) if ( q ) { scene.remove( q.mesh ); q.dispose(); } } };

		},
		hour( name ) { const l = LOOKS[ name ] ?? LOOKS.day; shared.tint.value.setRGB( ...l.tint ); shared.dark.value = l.dark; shadow.opacity = l.shade; renderer.setClearColor( l.sky ); return l.dark; },
		size( w, h, ratio ) { renderer.setPixelRatio( ratio ); renderer.setSize( w, h, false ); camera.aspect = w / h; camera.updateProjectionMatrix(); },
		// Looks at x, y with `tall` metres of ground from the picture's top to its bottom.
		look( x, y, tall, tilt = 0 ) { const high = tall / 2 / Math.tan( camera.fov * Math.PI / 360 ); camera.position.set( x, y, high ); camera.rotation.set( 0, 0, tilt ); camera.near = Math.max( 10, high - 140 ); camera.far = high + 20; camera.updateProjectionMatrix(); },
		draw( time ) { shared.time.value = time; renderer.render( scene, camera ); },
	};

}
