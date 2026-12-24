import { Vector3, Vector4 } from 'three';

// Streets laid with something of their own in a city whose streets are known (street-character.js's `laid`):
// Gastown's red brick, Granville Street's grey stone, the old middle of Rome's black cobbles, Lisbon's black and white
// mosaics, Amsterdam's clinkers, Coney Island's boardwalk, Copacabana's waves. Each is a line and how far either side of it; the sidewalks', the roads' and the squares'
// shaders (ground-materials.js, streets.js) ask what's laid at a spot and draw that in place of their concrete or asphalt.
// The same shader everywhere: where there are none, one look at a number.
//
//   brick    red brick                             stone    slabs of grey stone, the sidewalks only
//   sett     Rome's black lava                     granite  grey setts in fans (Prague, Vienna)
//   calcada  Lisbon's white limestone mosaic with black stars in it, granite setts in the road; wave: the same in black and white waves
//   mozaika  Prague's: the same in greys           flag     big flagstones laid every way (Florence, Venice)
//   masegni  St Mark's Square: flagstones between lines of white marble
//   klinker  Amsterdam's brown bricks on edge      panot    Barcelona's grey tiles, a flower in each
//   boards   a boardwalk (Coney Island)       setts    grey granite blocks in rows (San Telmo)
//   waves    Copacabana's: black and white waves along the line; diamonds: white stones with black diamonds (Ipanema); the sidewalks only
//   mosaic   a whole city's sidewalks (street-character.js's `paving`): Rio's Portuguese stone, each reach with its own figure in black
//   tiles    the same: Buenos Aires' grooved tiles, each house front its own colour
//   ochre    Sofia's glazed yellow bricks, laid slantwise
//   damier   Nice's Place Massena: squares of white and dark grey stone along its line, setts in the streets through it
//   campo    Siena's shell: brick in nine leaves between lines of pale stone, run together where its line begins; flagstones in the streets round it
//   gravel   red gravel, a square and the paths over it, not the roads round it (Lyon's Place Bellecour)
//
// ' walks' after its name: its sidewalks only, the roads between asphalt.

const MOST = 28;
export const KINDS = { brick: 1, stone: 2, sett: 3, granite: 4, calcada: 5, wave: 6, flag: 7, klinker: 8, masegni: 9, mozaika: 10, panot: 11, boards: 12, waves: 13, setts: 14, diamonds: 15, mosaic: 16, tiles: 17, campo: 18, damier: 19, ochre: 20, gravel: 21 };
export const kindOf = name => { const [ kind, walks ] = name.split( ' ' ); return walks ? - KINDS[ kind ] : KINDS[ kind ]; };
export const laidUniforms = {
	laidCount: { value: 0 },
	laidCity: { value: 0 },
	laidWays: { value: Array.from( { length: MOST }, () => new Vector4() ) },
	laidHow: { value: Array.from( { length: MOST }, () => new Vector3() ) },
};

// own: street-character.js's characterOf(), or null for a city with none.
export function setLaid( own ) {

	let i = 0;
	for ( const { kind, wide, line } of own?.laid ?? [] ) for ( let k = 2, along = 0; k + 1 < line.length && i < MOST; k += 2, i ++ ) {

		// (The scene's x is west.)
		laidUniforms.laidWays.value[ i ].set( - line[ k - 2 ], line[ k - 1 ], - line[ k ], line[ k + 1 ] );
		laidUniforms.laidHow.value[ i ].set( wide, kindOf( kind ), along );
		along += Math.hypot( line[ k ] - line[ k - 2 ], line[ k + 1 ] - line[ k - 1 ] );

	}

	laidUniforms.laidCount.value = i;
	laidUniforms.laidCity.value = own?.paving ? kindOf( own.paving ) : 0;

}

// laidAt( p ): 0 nothing of its own, else its number in KINDS (less than 0: the sidewalks only). laidLook( kind, p, px ): its colour (px a pixel's size there, m); laidRoad(): that
// in the road; laidSquare(): that on open paved ground.
export const LAID = /* glsl */`
uniform int laidCount;
uniform float laidCity;
uniform vec4 laidWays[ ${ MOST } ];
uniform vec3 laidHow[ ${ MOST } ];
vec2 laidFrame = vec2( 0.0 );
float laidAt( vec2 p ) {
	for ( int i = 0; i < laidCount; i ++ ) {
		vec2 way = laidWays[ i ].zw - laidWays[ i ].xy, q = p - laidWays[ i ].xy;
		if ( length( q - way * clamp( dot( q, way ) / dot( way, way ), 0.0, 1.0 ) ) < laidHow[ i ].x ) {
			way = normalize( way );
			laidFrame = vec2( laidHow[ i ].z + dot( q, way ), dot( q, vec2( - way.y, way.x ) ) );
			return laidHow[ i ].y;
		}
	}
	return 0.0;
}
// Whether the road itself is laid with it, not the sidewalks alone.
bool laidUnder( float kind ) { return kind > 0.5 && abs( kind - 2.0 ) > 0.5 && ( kind < 12.5 || abs( kind - 14.0 ) < 0.5 || ( kind > 17.5 && kind < 20.5 ) ); }
float laidHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float laidJoint( vec2 in_, vec2 size, float wide, float px ) {
	vec2 d = abs( in_ ) - size * 0.5 + wide;
	return clamp( max( d.x, d.y ) / max( px, 0.002 ) + 0.5, 0.0, 1.0 ) * min( 1.0, 2.0 * wide / max( px, 0.002 ) );
}
float laidIn( float off, float px ) { return clamp( 0.5 - off / max( px, 0.03 ), 0.0, 1.0 ); }
// Little stones 7 cm across, dark ones among the pale making a figure: each stone is all one or the other.
vec3 laidMosaic( float kind, vec2 p, float px ) {
	vec2 size = vec2( 0.07 ), b = p / size;
	b.x += 0.5 * mod( floor( b.y ), 2.0 );
	vec2 cell = floor( b ), m = p - ( fract( b ) - 0.5 ) * size * ( 1.0 - smoothstep( 0.02, 0.05, px ) );
	float own = laidHash( cell ), off;
	if ( kind > 9.5 ) { vec2 q = ( fract( mat2( 0.7071, - 0.7071, 0.7071, 0.7071 ) * m / 1.3 ) - 0.5 ) * 1.3; off = max( abs( q.x ), abs( q.y ) ) - 0.2; }
	else if ( kind > 5.5 ) off = abs( fract( ( m.y + 0.42 * sin( m.x * 2.2 ) ) / 1.5 ) - 0.5 ) * 1.5 - 0.36;
	else { vec2 q = abs( fract( m / 2.7 ) - 0.5 ) * 2.7; float star = q.x + q.y; off = min( abs( star - 0.66 ) - 0.07, min( star - 0.17, min( q.x + 2.6 * q.y, q.y + 2.6 * q.x ) - 0.44 ) ); }
	vec3 pale = kind > 9.5 ? vec3( 0.345, 0.340, 0.335 ) : vec3( 0.505, 0.480, 0.425 ), dark = kind > 9.5 ? vec3( 0.150, 0.155, 0.180 ) : vec3( 0.062, 0.064, 0.070 );
	vec3 c = mix( pale, dark, laidIn( off, px ) ) * mix( 0.80 + 0.36 * own, 0.98, smoothstep( 0.02, 0.08, px ) );
	c *= 1.0 - 0.42 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.006, px );
	return c * ( 0.90 + 0.18 * laidHash( floor( p / 2.9 ) ) );
}
// Big flagstones, no row as long or as wide as the next.
vec3 laidFlags( vec2 p, float px ) {
	float row = floor( p.y / 0.52 ), w = 0.74 + 0.5 * laidHash( vec2( row, 3.0 ) );
	vec2 size = vec2( w, 0.52 ), b = vec2( p.x / w + 7.0 * laidHash( vec2( row, 5.0 ) ), p.y / 0.52 );
	float own = laidHash( floor( b ) );
	vec3 c = mix( vec3( 0.190, 0.184, 0.172 ), vec3( 0.305, 0.294, 0.272 ), own );
	c *= 1.0 - 0.6 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.007, px );
	return c * ( 0.9 + 0.2 * laidHash( floor( p / 3.7 ) ) );
}
// The Americas'.
vec3 laidAmericas( float kind, vec2 p, float px ) {
	float far = smoothstep( 0.03, 0.14, px );
	if ( kind > 15.5 && kind < 16.5 ) {
		// Portuguese stone the length of a city: worn white cubes, a black line in from the kerb, and in black by turns diamonds, a grid, a lattice or nothing.
		vec2 s = laidFrame, cube = floor( p / 0.065 );
		float turn = laidHash( floor( p / 130.0 ) + 3.0 ), d = 9.0;
		if ( turn < 0.34 ) d = ( abs( mod( s.x, 2.2 ) - 1.1 ) + abs( mod( s.y, 2.2 ) - 1.1 ) - 0.42 ) * 0.7;
		else if ( turn < 0.58 ) d = min( abs( mod( s.x, 1.7 ) - 0.85 ), abs( mod( s.y + 0.5, 1.7 ) - 0.85 ) ) - 0.06;
		else if ( turn < 0.8 ) d = min( abs( mod( s.x + s.y, 2.0 ) - 1.0 ), abs( mod( s.x - s.y, 2.0 ) - 1.0 ) ) * 0.7 - 0.05;
		d = max( d, 0.62 - s.y );
		d = min( d, abs( s.y - 0.44 ) - 0.09 );
		float black = smoothstep( 0.02 + px * 0.5, - 0.02 - px * 0.5, d );
		vec3 c = mix( vec3( 0.43, 0.418, 0.39 ), vec3( 0.062, 0.063, 0.067 ), black );
		c *= mix( 0.80 + 0.40 * laidHash( cube ), 1.0, far );
		return c * ( 1.0 - 0.28 * laidJoint( ( fract( p / 0.065 ) - 0.5 ) * 0.065, vec2( 0.065 ), 0.005, px ) * ( 1.0 - far ) );
	}
	if ( kind > 16.5 ) {
		// Cement tiles 20 cm square, seven grooves in each, laid by whoever owns the house behind: another colour every front.
		vec2 s = laidFrame, b = s / 0.2, in_ = ( fract( b ) - 0.5 ) * 0.2;
		float front = floor( s.x / 8.6 + 0.35 * laidHash( vec2( floor( s.x / 8.6 ), 5.0 ) ) ), own = s.y > 1000.0 ? 0.0 : laidHash( vec2( front, floor( p.x / 260.0 ) ) ), old = laidHash( floor( b ) );
		vec3 c = own < 0.42 ? vec3( 0.330, 0.322, 0.300 ) : own < 0.70 ? vec3( 0.385, 0.340, 0.245 ) : own < 0.89 ? vec3( 0.255, 0.252, 0.245 ) : vec3( 0.285, 0.178, 0.138 );
		c *= mix( 0.86 + 0.24 * old, 0.98, far ) * ( old > 0.975 ? 0.62 : 1.0 );
		float groove = own > 0.70 ? 0.0 : ( 1.0 - smoothstep( 0.10, 0.22, abs( fract( in_.x / 0.0286 ) - 0.5 ) ) ) * ( 1.0 - smoothstep( 0.004, 0.012, px ) );
		return c * ( 1.0 - 0.3 * groove ) * ( 1.0 - 0.5 * laidJoint( in_, vec2( 0.2 ), 0.004, px ) );
	}
	if ( kind < 13.5 || kind > 14.5 ) {
		// Portuguese stone, 6 cm cubes of limestone and basalt: waves two and a half metres deep and five long, or white with black diamonds.
		vec2 s = laidFrame, cube = floor( p / 0.06 );
		float d = kind < 13.5 ? ( abs( fract( ( s.y + 1.3 * sin( s.x * 1.2566 ) ) / 2.4 ) - 0.5 ) * 2.4 - 0.6 ) * 0.7
			: ( abs( mod( s.x, 3.2 ) - 1.6 ) + abs( mod( s.y, 3.2 ) - 1.6 ) - 0.75 ) * 0.7;
		float black = smoothstep( 0.02 + px * 0.5, - 0.02 - px * 0.5, d );
		vec3 c = mix( vec3( 0.50, 0.485, 0.45 ), vec3( 0.045, 0.046, 0.05 ), black );
		c *= mix( 0.84 + 0.32 * laidHash( cube ), 1.0, far );
		return c * ( 1.0 - 0.25 * laidJoint( ( fract( p / 0.06 ) - 0.5 ) * 0.06, vec2( 0.06 ), 0.004, px ) * ( 1.0 - far ) ) * ( 0.92 + 0.14 * laidHash( floor( p / 3.1 ) ) );
	}
	// Granite setts, 20 by 12 cm, no two quite the same grey.
	vec2 size = vec2( 0.2, 0.125 ), b = p / size;
	b.x += 0.5 * mod( floor( b.y ), 2.0 ) + 0.2 * laidHash( vec2( floor( b.y ), 3.0 ) );
	vec3 c = mix( vec3( 0.13, 0.128, 0.125 ), vec3( 0.27, 0.262, 0.25 ), laidHash( floor( b ) ) );
	c = mix( c, vec3( 0.20, 0.195, 0.187 ), far );
	return c * ( 1.0 - 0.6 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.009, px ) * ( 1.0 - 0.6 * far ) ) * ( 0.86 + 0.28 * laidHash( floor( p / 2.3 ) ) );
}
vec3 laidLook( float kind, vec2 p, float px ) {
	if ( kind > 20.5 ) {
		// Crushed red stone, a centimetre or so across, rolled flat: paler where it's trodden, darker where rain stands.
		vec2 b = p / 0.014;
		float own = laidHash( floor( b ) ), far = smoothstep( 0.006, 0.03, px );
		vec3 c = mix( vec3( 0.270, 0.128, 0.080 ), vec3( 0.500, 0.285, 0.190 ), mix( own, 0.5, far ) );
		vec2 at = p * 0.17, cell = floor( at ), in_ = smoothstep( 0.0, 1.0, at - cell );
		float worn = mix( mix( laidHash( cell ), laidHash( cell + vec2( 1.0, 0.0 ) ), in_.x ), mix( laidHash( cell + vec2( 0.0, 1.0 ) ), laidHash( cell + 1.0 ), in_.x ), in_.y );
		return mix( c, vec3( 0.420, 0.268, 0.192 ), 0.45 * worn ) * ( 0.88 + 0.24 * worn );
	}
	if ( kind > 19.5 ) {
		// Yellow bricks 20 by 10 cm, slantwise, some gone grey, some patched in grey ones.
		vec2 size = vec2( 0.2, 0.1 ), b = mat2( 0.7071, - 0.7071, 0.7071, 0.7071 ) * p / size;
		b.x += 0.5 * mod( floor( b.y ), 2.0 );
		float own = laidHash( floor( b ) ), far = smoothstep( 0.03, 0.14, px );
		vec3 c = mix( vec3( 0.300, 0.232, 0.120 ), vec3( 0.440, 0.350, 0.190 ), own );
		c = mix( c, vec3( 0.300, 0.282, 0.245 ), step( 0.86, laidHash( floor( b ) + 13.0 ) ) );
		c = mix( c, vec3( 0.362, 0.290, 0.162 ), far );
		c *= 1.0 - 0.5 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.005, px ) * ( 1.0 - 0.6 * far );
		return c * ( 0.88 + 0.24 * laidHash( floor( p / 2.8 ) ) );
	}
	if ( kind > 17.5 ) kind = kind > 18.5 ? 4.0 : 7.0;
	if ( kind > 12.5 ) return laidAmericas( kind, p, px );
	if ( kind > 3.5 ) {
		float far = smoothstep( 0.03, 0.14, px );
		if ( kind > 11.5 ) {
			// Boards 14 cm wide, laid slantwise in bays 4.6 m across, the slant turned about from one bay to the next, a plain board between.
			vec2 q = vec2( p.x * 0.991 - p.y * 0.134, p.x * 0.134 + p.y * 0.991 );
			float bay = q.y / 4.6, in_ = fract( bay ), turned = mod( floor( bay ), 2.0 ) * 2.0 - 1.0;
			float edge = step( min( in_, 1.0 - in_ ) * 4.6, 0.16 ), across = edge > 0.5 ? q.y : ( q.x + turned * q.y ) * 0.7071, run = edge > 0.5 ? q.x : ( q.y - turned * q.x ) * 0.7071;
			float board = floor( across / 0.14 ), own = laidHash( vec2( board, floor( run / 3.6 + laidHash( vec2( board, 7.0 ) ) ) + bay * 0.0 ) );
			vec3 c = mix( vec3( 0.235, 0.190, 0.145 ), vec3( 0.375, 0.318, 0.250 ), own );
			c = mix( c, vec3( 0.300, 0.250, 0.193 ), far );
			c *= 1.0 - 0.62 * clamp( ( 0.006 - 0.14 * abs( fract( across / 0.14 + 0.5 ) - 0.5 ) ) / max( px, 0.002 ) + 0.5, 0.0, 1.0 ) * min( 1.0, 0.012 / max( px, 0.002 ) );
			return c * ( 0.88 + 0.24 * laidHash( floor( q / 5.3 ) ) );
		}
		if ( kind > 10.5 ) {
			// Tiles 20 cm square, a flower of four petals pressed in each.
			vec2 b = p / 0.2, q = abs( fract( b ) - 0.5 ) * 0.2;
			vec3 c = vec3( 0.315, 0.308, 0.292 ) * ( 0.88 + 0.22 * laidHash( floor( b ) ) );
			float petal = abs( length( q - vec2( 0.034 ) ) - 0.030 ) - 0.0035;
			c *= 1.0 - 0.34 * clamp( 0.5 - petal / max( px, 0.003 ), 0.0, 1.0 ) * ( 1.0 - smoothstep( 0.006, 0.022, px ) );
			c *= 1.0 - 0.45 * laidJoint( ( fract( b ) - 0.5 ) * 0.2, vec2( 0.2 ), 0.004, px );
			return c * ( 0.9 + 0.2 * laidHash( floor( p / 2.4 ) ) );
		}
		if ( kind > 9.5 || ( kind > 4.5 && kind < 6.5 ) ) return laidMosaic( kind, p, px );
		if ( kind > 8.5 ) {
			// (Lined up with the square: its long way, and across it.)
			vec2 q = vec2( dot( p, vec2( -0.956, 0.292 ) ), dot( p, vec2( 0.292, 0.956 ) ) );
			vec3 c = laidFlags( q, px );
			vec2 g = abs( fract( q / vec2( 21.0, 10.5 ) ) - 0.5 ) * vec2( 21.0, 10.5 );
			float off = min( abs( g.y - 4.2 ) - 0.24, max( abs( g.x - 9.6 ) - 0.24, g.y - 4.2 ) );
			return mix( c, vec3( 0.52, 0.505, 0.47 ), 0.85 * laidIn( off, px ) );
		}
		if ( kind > 7.5 ) {
			// Bricks laid on edge, 21 by 6 cm: brown, some red, some nearly black.
			vec2 size = vec2( 0.21, 0.062 ), b = p / size;
			b.x += 0.5 * mod( floor( b.y ), 2.0 );
			float own = laidHash( floor( b ) ), other = laidHash( floor( b ) + 19.0 );
			vec3 c = mix( vec3( 0.150, 0.092, 0.078 ), vec3( 0.265, 0.140, 0.104 ), own );
			c = mix( c, vec3( 0.205, 0.176, 0.160 ), step( 0.78, other ) );
			c = mix( c, vec3( 0.208, 0.126, 0.100 ), far );
			c *= 1.0 - 0.45 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.004, px ) * ( 1.0 - 0.6 * far );
			return c * ( 0.94 + 0.12 * laidHash( floor( p / 3.3 ) ) );
		}
		if ( kind > 6.5 ) return laidFlags( mat2( 0.819, 0.574, -0.574, 0.819 ) * p, px );
		// Granite, 10 cm setts in fans 1.3 m wide.
		float u = ( fract( p.x / 1.3 ) - 0.5 ) * 1.3, fan = floor( p.x / 1.3 );
		vec2 b = vec2( asin( u / 0.92 ) * 0.92, p.y - sqrt( 0.8464 - u * u ) ) / 0.1;
		b.x += 0.5 * mod( floor( b.y ), 2.0 );
		vec2 cell = floor( b ) + vec2( fan * 17.0, 0.0 );
		float own = laidHash( cell );
		vec3 c = mix( vec3( 0.165, 0.163, 0.162 ), vec3( 0.300, 0.290, 0.276 ), own );
		c = mix( c, vec3( 0.225, 0.218, 0.210 ), far );
		vec2 in_ = fract( b ) - 0.5;
		c *= 1.0 - 0.55 * laidJoint( in_ * 0.1, vec2( 0.1 ), 0.007, px ) * ( 1.0 - 0.6 * far );
		c *= 1.0 + 0.22 * ( 1.0 - far ) * ( 0.25 - dot( in_, in_ ) * 2.0 );
		return c * ( 0.94 + 0.12 * laidHash( floor( p / 3.1 ) ) );
	}
	float far = smoothstep( 0.03, 0.14, px );
	if ( kind < 1.5 ) {
		// Brick, 20 by 10 cm in a running bond, a soldier course every 3 m.
		vec2 size = vec2( 0.2, 0.1 ), b = p / size;
		b.x += 0.5 * mod( floor( b.y ), 2.0 );
		float own = laidHash( floor( b ) );
		vec3 c = mix( vec3( 0.200, 0.078, 0.052 ), vec3( 0.345, 0.148, 0.098 ), own );
		c = mix( c, vec3( 0.268, 0.110, 0.073 ), far );
		c *= 1.0 - 0.45 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.005, px ) * ( 1.0 - 0.6 * far );
		return c * ( 0.90 + 0.2 * laidHash( floor( p / 2.6 ) ) );
	}
	if ( kind > 2.5 ) {
		// Setts of black lava, 12 cm square and laid slantwise, sand in the joints, no two set quite alike.
		vec2 size = vec2( 0.12 ), b = mat2( 0.7071, - 0.7071, 0.7071, 0.7071 ) * p / size;
		float own = laidHash( floor( b ) );
		vec3 c = mix( vec3( 0.070, 0.072, 0.080 ), vec3( 0.170, 0.168, 0.168 ), own * own );
		c = mix( c, vec3( 0.118, 0.116, 0.114 ), far );
		vec2 in_ = fract( b ) - 0.5 + ( vec2( laidHash( floor( b ) + 7.0 ), own ) - 0.5 ) * 0.08;
		c = mix( c, vec3( 0.205, 0.188, 0.160 ), 0.8 * laidJoint( in_ * size, size, 0.009, px ) * ( 1.0 - 0.7 * far ) );
		c *= 1.0 + 0.25 * ( 1.0 - far ) * ( 0.25 - dot( in_, in_ ) * 2.0 );
		return c * ( 0.88 + 0.24 * laidHash( floor( p / 3.1 ) ) );
	}
	// Stone, 60 by 30 cm in greys, a dark course every 4.8 m.
	vec2 size = vec2( 0.6, 0.3 ), b = p / size;
	b.x += 0.5 * mod( floor( b.y ), 2.0 );
	vec3 c = mix( vec3( 0.27, 0.268, 0.26 ), vec3( 0.40, 0.395, 0.38 ), laidHash( floor( b ) ) );
	c *= mix( 1.0, 0.45, step( mod( floor( b.y ), 16.0 ), 0.5 ) );
	c *= 1.0 - 0.5 * laidJoint( ( fract( b ) - 0.5 ) * size, size, 0.005, px );
	return c;
}
// The same in the road, darker and in worn reaches.
vec3 laidRoad( float kind, vec2 p, float px ) {
	vec2 at = p * 0.31 + 11.0, cell = floor( at ), in_ = smoothstep( 0.0, 1.0, at - cell );
	float worn = mix( mix( laidHash( cell ), laidHash( cell + vec2( 1.0, 0.0 ) ), in_.x ), mix( laidHash( cell + vec2( 0.0, 1.0 ) ), laidHash( cell + 1.0 ), in_.x ), in_.y );
	return laidLook( ( kind > 9.5 && kind < 11.5 ) || ( kind > 4.5 && kind < 6.5 ) ? 4.0 : kind, p, px ) * 0.78 * ( 0.84 + 0.32 * worn );
}
vec3 laidSquare( float kind, vec2 p, float px ) {
	if ( kind > 19.5 ) return laidLook( kind, p, px );
	if ( kind > 18.5 ) {
		// The chessboard of Nice: squares 1.1 m wide, each slab a little its own.
		vec2 s = laidFrame / 1.1, f = clamp( ( abs( fract( s * 0.5 ) - 0.5 ) * 4.0 - 1.0 ) * 0.55 / max( px, 0.004 ), - 1.0, 1.0 );
		vec3 c = mix( vec3( 0.150, 0.150, 0.155 ), vec3( 0.560, 0.545, 0.510 ), 0.5 + 0.5 * f.x * f.y );
		return c * ( 0.92 + 0.16 * laidHash( floor( s + 0.5 ) ) * ( 1.0 - smoothstep( 0.1, 0.6, px ) ) );
	}
	if ( kind > 17.5 ) {
		// The Campo: leaves 19 degrees wide, their edges two courses of travertine.
		vec2 s = laidFrame;
		vec3 c = mix( laidLook( 1.0, p, px ), vec3( 0.330, 0.190, 0.130 ), 0.45 );
		float off = abs( fract( atan( s.y, s.x ) / 0.3316 ) - 0.5 ) * 0.3316 * length( s ) - 0.26;
		return mix( c, vec3( 0.52, 0.49, 0.43 ), 0.8 * laidIn( off, px ) );
	}
	return laidLook( kind > 9.5 && kind < 11.5 ? 4.0 : kind, p, px );
}`;
