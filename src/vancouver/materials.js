import { LineBasicMaterial, MeshLambertMaterial } from 'three';

// How our own Vancouver is drawn. Buildings are plain triangles whose corners say what a surface is
// (buildings.js's SURFACE) and where on it they are, in bays and floors; the windows, balconies,
// shopfronts, siding and shingles are worked out here for each pixel, so they're sharp from the
// pavement and cost nothing from across the city, where they blend to their own average instead of
// shimmering. The sky in the glass is a plain gradient, by the way the glass faces.
//
// All of them are Lambert materials with their changes made in onBeforeCompile, as the earthworks',
// underground's and section's changes to a map's materials are (terrain.js's hideUnderEarthworks and
// the rest chain onto them). Each has a define of its own, so none is given another's program.

const VARY = /* glsl */`
varying vec4 vOwnWall;
varying vec3 vOwnWorld;
varying vec3 vOwnPlace;
`;

const NOISE = /* glsl */`
float ownHash( vec2 p ) {

	vec3 q = fract( vec3( p.xyx ) * 0.1031 );
	q += dot( q, q.yzx + 33.33 );
	return fract( ( q.x + q.y ) * q.z );

}

float ownNoise3( vec3 p ) {

	vec3 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	vec4 h = vec4( ownHash( i.xy + i.z * 37.0 ), ownHash( i.xy + vec2( 1.0, 0.0 ) + i.z * 37.0 ), ownHash( i.xy + vec2( 0.0, 1.0 ) + i.z * 37.0 ), ownHash( i.xy + vec2( 1.0, 1.0 ) + i.z * 37.0 ) );
	vec4 k = vec4( ownHash( i.xy + ( i.z + 1.0 ) * 37.0 ), ownHash( i.xy + vec2( 1.0, 0.0 ) + ( i.z + 1.0 ) * 37.0 ), ownHash( i.xy + vec2( 0.0, 1.0 ) + ( i.z + 1.0 ) * 37.0 ), ownHash( i.xy + vec2( 1.0, 1.0 ) + ( i.z + 1.0 ) * 37.0 ) );
	h = mix( h, k, f.z );
	return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y );

}

float ownNoise( vec2 p ) {

	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( ownHash( i ), ownHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( ownHash( i + vec2( 0.0, 1.0 ) ), ownHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );

}
`;

const FACADE = /* glsl */`
${ NOISE }

// 1 inside lo to hi, with soft edges a pixel wide; its share of the bay where a bay is under a pixel.
float ownPane( vec2 p, vec2 lo, vec2 hi, vec2 wide ) {

	vec2 a = clamp( wide, 1e-4, 0.5 );
	vec2 m = smoothstep( lo - a * 0.5, lo + a * 0.5, p ) * ( 1.0 - smoothstep( hi - a * 0.5, hi + a * 0.5, p ) );
	vec2 even = clamp( ( wide - 0.45 ) * 2.2, 0.0, 1.0 );
	m = mix( m, hi - lo, even );
	return m.x * m.y;

}

// What a surface looks like: changes its colour, and gives how much of it is glass.
float ownFacade( vec4 wall, inout vec3 colour, inout vec3 pane ) {

	// (The seed is one of 250, and rounded back to it: corners' numbers come here a hair apart.)
	int what = int( wall.w + 0.001 );
	float seed = floor( fract( wall.w + 0.001 ) * 256.0 + 0.25 ) / 250.0;
	if ( what == 0 ) return 0.0;
	vec2 uv = wall.xy;
	vec2 wide = fwidth( uv );
	float blur = clamp( ( max( wide.x, wide.y ) - 0.3 ) * 1.6, 0.0, 1.0 );

	if ( what == 8 ) {

		// A bridge's deck: across, along, how many lanes.
		float lanes = wall.z;
		if ( lanes < 0.5 ) return 0.0;
		float at = uv.x / 3.5 + lanes * 0.5;
		float edge = abs( fract( at + 0.5 ) - 0.5 ) * 3.5;
		float line = 1.0 - smoothstep( 0.07, 0.07 + wide.x, edge );
		float outer = step( 0.5, at ) * step( at, lanes - 0.5 );
		float dash = mix( 1.0, step( fract( uv.y / 9.0 ), 0.34 ), outer );
		if ( at > - 0.2 && at < lanes + 0.2 ) colour = mix( colour, vec3( 0.8 ), line * dash * ( 1.0 - clamp( wide.x * 2.0 - 0.4, 0.0, 0.8 ) ) );
		return 0.0;

	}

	if ( what == 9 ) {

		// A flat roof: gravel or membrane, laid in strips, stained here and there.
		float grain = ownNoise( uv * 0.35 + seed * 40.0 ) * 0.5 + ownNoise( uv * 1.7 ) * 0.3 + ownNoise( uv * 9.0 ) * 0.2 * ( 1.0 - blur );
		colour *= 0.84 + 0.3 * grain;
		float seam = 1.0 - smoothstep( 0.02, 0.02 + wide.x, abs( fract( uv.x / 2.0 ) - 0.5 ) * 2.0 );
		colour *= 1.0 - 0.12 * seam * ( 1.0 - blur );
		return 0.0;

	}

	if ( what == 10 ) {

		// Shingles: courses down the slope, each shingle a little its own shade.
		vec2 s = vec2( uv.x * 3.0, uv.y * 5.5 );
		float row = floor( s.y );
		float each = ownHash( vec2( floor( s.x + mod( row, 2.0 ) * 0.5 ), row ) );
		float near = 1.0 - clamp( ( max( fwidth( s.x ), fwidth( s.y ) ) - 0.3 ) * 1.2, 0.0, 1.0 );
		colour *= 1.0 + ( ( each - 0.5 ) * 0.22 - 0.2 * smoothstep( 0.8, 1.0, fract( s.y ) ) ) * near;
		colour *= 0.88 + 0.24 * ownNoise( uv * 0.45 + seed * 60.0 );
		return 0.0;

	}

	float floors = wall.z;
	vec2 bay = floor( uv );
	vec2 cell = uv - bay;
	float own = ownHash( bay + seed * 91.0 );
	bool on = uv.y > 0.0 && uv.y < floors;
	// Weather down the wall, and dirt at its foot.
	colour *= 0.95 + 0.1 * ownNoise( vec2( uv.x * 1.3, uv.y * 0.5 ) + seed * 20.0 );
	colour *= 0.82 + 0.18 * smoothstep( 0.0, 0.35, uv.y );
	pane = mix( vec3( 0.055, 0.07, 0.08 ), vec3( 0.17, 0.2, 0.21 ), own * own );
	if ( ! on ) return 0.0;

	if ( what == 1 ) {

		// A window a bay, in a pale frame; one bay in six has none.
		if ( own > 0.86 && blur < 0.5 ) return 0.0;
		float w = 0.17 + 0.1 * fract( seed * 7.0 );
		vec2 lo = vec2( 0.5 - w, 0.34 ), hi = vec2( 0.5 + w, 0.8 );
		float frame = ownPane( cell, lo - vec2( 0.03, 0.035 ), hi + vec2( 0.03, 0.035 ), wide );
		float glass = ownPane( cell, lo, hi, wide );
		float bar = ( 1.0 - smoothstep( 0.008, 0.008 + wide.x, abs( cell.x - 0.5 ) ) ) * ( 1.0 - blur );
		colour = mix( colour, vec3( 0.78, 0.77, 0.74 ), frame );
		pane = mix( pane, vec3( 0.62, 0.6, 0.55 ), step( 0.72, own ) * step( 0.55, cell.y ) * 0.75 );
		return glass * ( 1.0 - bar );

	}

	if ( what == 3 && uv.y < 1.0 ) {

		// A shop: glass to the pavement, a door now and then, and its sign over it.
		float sign_ = ownPane( cell, vec2( 0.03, 0.78 ), vec2( 0.97, 0.95 ), wide );
		float hue = ownHash( vec2( floor( bay.x * 0.5 ), seed * 17.0 ) );
		vec3 board = 0.5 + 0.35 * cos( 6.28318 * ( hue + vec3( 0.0, 0.33, 0.67 ) ) );
		colour = mix( colour, mix( board, vec3( 0.3, 0.27, 0.23 ), 0.72 ), sign_ );
		pane = mix( vec3( 0.1, 0.09, 0.08 ), vec3( 0.42, 0.35, 0.26 ), own * smoothstep( 0.7, 0.1, cell.y ) );
		return ownPane( cell, vec2( 0.06, 0.1 ), vec2( 0.94, 0.72 ), wide ) * ( 1.0 - ( 1.0 - smoothstep( 0.01, 0.01 + wide.x, abs( cell.x - 0.5 ) ) ) * ( 1.0 - blur ) );

	}

	if ( what == 3 ) {

		float glass = ownPane( vec2( fract( cell.x * 2.0 ), cell.y ), vec2( 0.2, 0.28 ), vec2( 0.8, 0.8 ), wide * vec2( 2.0, 1.0 ) );
		return glass;

	}

	if ( what == 4 ) {

		// A flat tower: pale slab edges, window wall between, and stacks of balconies.
		float stack = ownHash( vec2( bay.x, seed * 53.0 ) );
		vec3 slab = mix( colour, vec3( 0.86, 0.86, 0.84 ), 0.5 );
		float glass = ownPane( cell, vec2( 0.04, 0.17 ), vec2( 0.96, 0.97 ), wide );
		float post = ( 1.0 - smoothstep( 0.014, 0.014 + wide.x, abs( fract( cell.x * 2.0 + 0.5 ) - 0.5 ) * 0.5 ) ) * ( 1.0 - blur );
		// Some of the glass is a solid panel.
		float panel = step( 0.62, stack ) * step( stack, 0.8 );
		colour = mix( slab, colour, glass );
		pane = mix( pane, vec3( 0.16, 0.24, 0.25 ), 0.55 );
		if ( stack < 0.42 ) {

			// Set back behind its rail: shaded, the rail glass across its lower part.
			float rail = ownPane( cell, vec2( 0.0, 0.17 ), vec2( 1.0, 0.5 ), wide );
			colour *= mix( 1.0, 0.62, glass * ( 1.0 - rail ) );
			pane = mix( pane * 0.55, vec3( 0.3, 0.38, 0.38 ), rail );
			return glass * ( 1.0 - post * ( 1.0 - rail ) ) * 0.92;

		}

		return glass * ( 1.0 - post ) * ( 1.0 - panel * 0.85 );

	}

	if ( what == 7 || what == 2 ) {

		// Offices: bands of glass between spandrels, or glass all the way with thin mullions.
		bool all = what == 2 || seed > 0.45;
		vec2 lo = all ? vec2( 0.035, 0.03 ) : vec2( 0.05, 0.3 );
		float glass = ownPane( cell, lo, vec2( all ? 0.965 : 0.95, all ? 0.97 : 0.88 ), wide );
		float spandrel = all && what == 7 ? ownPane( cell, vec2( 0.0, 0.0 ), vec2( 1.0, 0.24 ), wide ) : 0.0;
		vec3 tint = mix( vec3( 0.09, 0.15, 0.17 ), vec3( 0.1, 0.12, 0.17 ), fract( seed * 13.0 ) );
		pane = mix( pane, tint, 0.7 ) * ( 1.0 - 0.3 * spandrel ) + spandrel * 0.05;
		colour = all ? mix( colour, vec3( 0.5, 0.53, 0.54 ), 0.6 ) : colour;
		return glass;

	}

	if ( what == 5 ) {

		// Sheds: ribbed siding, big doors along the ground, a few high windows.
		float rib = 0.5 + 0.5 * sin( uv.x * 6.28318 * 18.0 );
		colour *= 1.0 - 0.13 * rib * ( 1.0 - clamp( wide.x * 30.0 - 0.6, 0.0, 1.0 ) );
		if ( uv.y < 1.0 && own < 0.3 ) {

			float door = ownPane( cell, vec2( 0.14, 0.02 ), vec2( 0.8, 0.8 ), wide );
			float slats = smoothstep( 0.86, 1.0, fract( cell.y * 11.0 ) ) * ( 1.0 - clamp( wide.y * 16.0 - 0.5, 0.0, 1.0 ) );
			colour = mix( colour, vec3( 0.74, 0.74, 0.71 ) * ( 1.0 - 0.3 * slats ), door );
			return 0.0;

		}

		return own > 0.72 ? ownPane( cell, vec2( 0.2, 0.62 ), vec2( 0.8, 0.8 ), wide ) : 0.0;

	}

	if ( what == 6 ) {

		// A parkade: open above each floor's upstand.
		float open = ownPane( cell, vec2( 0.03, 0.42 ), vec2( 0.97, 0.9 ), wide );
		colour = mix( colour, vec3( 0.07, 0.07, 0.075 ), open );
		return 0.0;

	}

	return 0.0;

}

vec3 ownSky( vec3 way ) {

	vec3 up = mix( vec3( 0.72, 0.82, 0.89 ), vec3( 0.3, 0.5, 0.74 ), clamp( way.y * 1.3, 0.0, 1.0 ) );
	return mix( vec3( 0.3, 0.31, 0.3 ), up, smoothstep( - 0.12, 0.06, way.y ) );

}
`;

function changed( material, name, change ) {

	material.name = `vancouver ${ name }`;
	material.defines = { ...material.defines, [ `OWN_${ name.toUpperCase() }` ]: 1 };
	material.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>\n#ifdef OWN_BUILDINGS\nattribute vec4 wall;\n#endif\n${ VARY }` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
	vOwnPlace = position;
	vOwnWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
	#ifdef OWN_BUILDINGS
		vOwnWall = wall;
	#else
		vOwnWall = vec4( 0.0 );
	#endif` );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', `#include <common>\n${ VARY }` );
		change( shader );

	};
	return material;

}

// Everything's materials: { buildings, plain, leaves, water, far, wires, ground( texture ) }.
// loaded: { value: a texture, a pixel a tile, lit where the tile's own ground is drawn }, range the
// tiles it covers.
export function createMaterials( { loaded, range } ) {

	const buildings = changed( new MeshLambertMaterial( { vertexColors: true } ), 'buildings', shader => {

		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ FACADE }` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
	vec3 ownPaneColour = vec3( 0.1 );
	float ownGlass = ownFacade( vOwnWall, diffuseColor.rgb, ownPaneColour );
	diffuseColor.rgb = mix( diffuseColor.rgb, ownPaneColour, ownGlass );` )
			.replace( '#include <opaque_fragment>', `
	if ( ownGlass > 0.01 ) {

		vec3 ownOut = normalize( cross( dFdx( vOwnWorld ), dFdy( vOwnWorld ) ) );
		vec3 ownView = normalize( vOwnWorld - cameraPosition );
		if ( dot( ownOut, ownView ) > 0.0 ) ownOut = - ownOut;
		// Each pane sits a hair its own way.
		ownOut.xz += ( ownHash( floor( vOwnWall.xy ) + 3.7 ) - 0.5 ) * 0.03;
		float ownGrazing = pow( 1.0 - clamp( - dot( ownView, ownOut ), 0.0, 1.0 ), 4.0 );
		outgoingLight = mix( outgoingLight, ownSky( reflect( ownView, ownOut ) ), ownGlass * ( 0.3 + 0.6 * ownGrazing ) );

	}
	#include <opaque_fragment>` );

	} );

	const plain = new MeshLambertMaterial( { vertexColors: true, name: 'vancouver plain' } );
	plain.defines = { OWN_PLAIN: 1 };

	const leaves = changed( new MeshLambertMaterial( { vertexColors: true } ), 'leaves', shader => {

		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ NOISE }` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
	// Sprays of leaves: light and dark, and their gaps where the crown turns away to the sky.
	float ownWide = length( fwidth( vOwnPlace ) );
	float ownNear = 1.0 - clamp( ownWide * 2.5 - 0.3, 0.0, 1.0 );
	float ownSpray = ownNoise3( vOwnPlace * 3.1 ) * 0.45 + ownNoise3( vOwnPlace * 9.0 ) * 0.55;
	float ownFacing = abs( dot( normalize( vViewPosition ), normalize( vNormal ) ) );
	// (A conifer's boughs, the bluer greens, are let be: a cone has nothing but edges.)
	if ( vColor.r * 0.9 < vColor.g && vColor.b < vColor.g * 0.38 && ownFacing < ( 0.95 * ownSpray + 0.02 ) * ownNear ) discard;
	diffuseColor.rgb *= 1.0 + ( ownSpray - 0.5 ) * 1.5 * ownNear + ( ownNoise3( vOwnPlace * 19.0 ) - 0.5 ) * 0.5 * clamp( 1.0 - ownWide * 12.0, 0.0, 1.0 );` );

	} );

	const water = changed( new MeshLambertMaterial( { color: 0x3d5f6b } ), 'water', shader => {

		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ NOISE }` )
			.replace( '#include <opaque_fragment>', `
	vec3 ownView = normalize( vOwnWorld - cameraPosition );
	float ownNear = 1.0 / ( 1.0 + length( vOwnWorld - cameraPosition ) * 0.012 );
	vec2 ownRipple = vec2( ownNoise( vOwnPlace.xz * 0.9 ) + 0.5 * ownNoise( vOwnPlace.xz * 2.7 ), ownNoise( vOwnPlace.zx * 0.8 + 40.0 ) + 0.5 * ownNoise( vOwnPlace.zx * 2.9 ) ) - 0.75;
	vec3 ownUp = normalize( vec3( ownRipple.x * 0.16 * ownNear, 1.0, ownRipple.y * 0.16 * ownNear ) );
	vec3 ownWay = reflect( ownView, ownUp );
	vec3 ownSkyColour = mix( vec3( 0.72, 0.82, 0.89 ), vec3( 0.3, 0.5, 0.74 ), clamp( ownWay.y * 1.3, 0.0, 1.0 ) );
	float ownGrazing = 0.04 + 0.7 * pow( 1.0 - clamp( - dot( ownView, ownUp ), 0.0, 1.0 ), 4.0 );
	outgoingLight = mix( outgoingLight * ( 0.92 + 0.16 * ownNoise( vOwnPlace.xz * 0.02 ) ), ownSkyColour, ownGrazing );
	#include <opaque_fragment>` );

	} );

	const uniforms = { ownLoaded: loaded, ownRange: { value: range } };
	const far = changed( new MeshLambertMaterial( { vertexColors: true } ), 'far', shader => {

		Object.assign( shader.uniforms, uniforms );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nuniform sampler2D ownLoaded;\nuniform vec4 ownRange;' )
			.replace( '#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
	vec2 ownTile = floor( vec2( - vOwnPlace.x, vOwnPlace.z ) / 500.0 ) - ownRange.xy;
	if ( ownTile.x >= 0.0 && ownTile.y >= 0.0 && ownTile.x < ownRange.z && ownTile.y < ownRange.w && texelFetch( ownLoaded, ivec2( ownTile ), 0 ).r > 0.5 ) discard;` )
			.replace( '#include <opaque_fragment>', `
	// The sea and the lakes, as the nearer water is: the sky in them, more the lower you look across.
	float ownWet = smoothstep( 1.2, 1.5, vColor.b / max( vColor.r, 0.001 ) ) * step( vColor.g * 1.05, vColor.b );
	if ( ownWet > 0.0 ) {

		vec3 ownView = normalize( vOwnWorld - cameraPosition );
		vec3 ownWay = reflect( ownView, vec3( 0.0, 1.0, 0.0 ) );
		vec3 ownSkyColour = mix( vec3( 0.72, 0.82, 0.89 ), vec3( 0.3, 0.5, 0.74 ), clamp( ownWay.y * 1.3, 0.0, 1.0 ) );
		outgoingLight = mix( outgoingLight, ownSkyColour, ownWet * ( 0.04 + 0.7 * pow( 1.0 - clamp( - ownView.y, 0.0, 1.0 ), 4.0 ) ) );

	}
	#include <opaque_fragment>` );

	} );

	const wires = new LineBasicMaterial( { color: 0x23262a, transparent: true, opacity: 0.75, name: 'vancouver wires' } );

	const ground = map => changed( new MeshLambertMaterial( { map } ), 'ground', shader => {

		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>\n${ NOISE }` )
			// Grain close up, where the picture runs out: blades and grit.
			.replace( '#include <map_fragment>', `#include <map_fragment>
	float ownNear = 1.0 - clamp( length( fwidth( vOwnPlace.xz ) ) * 9.0 - 0.15, 0.0, 1.0 );
	float ownGreen = clamp( ( diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ) * 28.0, 0.0, 1.0 );
	float ownGrain = ownNoise( vOwnPlace.xz * 6.0 ) * 0.3 + ownNoise( vOwnPlace.xz * 23.0 ) * 0.35 + ownNoise( vOwnPlace.xz * 71.0 ) * 0.35 - 0.5;
	diffuseColor.rgb *= 1.0 + ownGrain * mix( 0.32, 1.1, ownGreen ) * ownNear;
	diffuseColor.rgb *= 1.0 + ( ownNoise( vOwnPlace.xz * 1.1 ) - 0.5 ) * mix( 0.08, 0.3, ownGreen );
	diffuseColor.rgb *= 0.92 + 0.16 * ownNoise( vOwnPlace.xz * 0.11 );` );

	} );

	// Every tile's at once: not to be thrown away, or forgotten, with one of them (see-below.js).
	for ( const material of [ buildings, plain, leaves, water, far, wires ] ) material.userData.shared = true;
	return { buildings, plain, leaves, water, far, wires, ground };

}
