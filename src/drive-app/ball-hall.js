import { AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, ShaderMaterial, SRGBColorSpace, TubeGeometry, Vector3, Vector4 } from 'three';
import { ARENA, GOAL, LINE } from './ball-arena.js';

// The ball arena's hall as it's seen (docs/world-drive.md, "The ball hall's look"; Tom, 2026-12-23:
// "you could do a lot better with those 3 minigames. Even just the graphics"): a floodlit ice stadium.
// Before, a near-black floor in an empty grey box. Now a sheet of ice that mirrors the lights, the
// boards and the ball; glass walls with full stands behind them; lit boards round the foot of the
// glass; screens over the goals with the score; lamps on trusses under a glass roof with Ceres's
// stars over it. Nothing here decides anything: where the car and the ball can go is ball-arena.js's.
//
// The group's frame: x right, y up, z back (ahead is -z), from the middle of the floor. The surfaces
// are the arena's own; the light on the ice isn't rendered but worked out in its shader (where a ray
// off it meets the hall, and what's lit there), so it costs one pass and no picture.

export const TEAMS = [ 0x2fe6c8, 0xffa63d ];
const { width: W, length: L, height: H, curve: R } = ARENA;
// The stands: their first row this far behind the glass, this many rows, each this much further back
// and up; and how far out the hall's outside wall is.
const ROWS = 15;
const ROW = { from: 3.5, back: 1.75, foot: R - 0.5, up: 1.55 };
export const HALL = { out: ROW.from + ROWS * ROW.back + 3, high: 43 };
const NO_RAY = () => {};
const f = n => n.toFixed( 3 );

// What every surface here shares: where things are, and the time.
const shared = () => ( {
	time: { value: 0 },
	// The ball (its middle, and how big it is: 0 when there's none), the car (w: 1 inside).
	ballAt: { value: new Vector4( 0, 0, 0, 0 ) },
	carAt: { value: new Vector4( 0, - 100, 0, 0 ) },
	// Both cars, for their shade on the ice: where (w: half their length, 0 not there), which way they face and are up.
	shadeAt: { value: [ new Vector4(), new Vector4() ] },
	shadeWay: { value: [ new Vector3( 0, 0, - 1 ), new Vector3( 0, 0, - 1 ) ] },
	shadeUp: { value: [ new Vector3( 0, 1, 0 ), new Vector3( 0, 1, 0 ) ] },
	// How loud the crowd is: x the teal end's, y the amber's, 0..1; z a flash over the boards.
	cheer: { value: new Vector3() },
	flash: { value: new Color( 0 ) },
	teal: { value: new Color( TEAMS[ 0 ] ) },
	amber: { value: new Color( TEAMS[ 1 ] ) },
	ice: { value: null },
	words: { value: null },
} );

const VERTEX = /* glsl */ `
	varying vec3 at;
	varying vec3 eye;
	varying vec2 vUv;
	#include <common>
	#include <logdepthbuf_pars_vertex>
	void main() {
		at = position;
		vUv = uv;
		eye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz;
		gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		#include <logdepthbuf_vertex>
	}
`;

const COMMON = /* glsl */ `
	uniform float time;
	uniform vec4 ballAt;
	uniform vec4 carAt;
	uniform vec4 shadeAt[ 2 ];
	uniform vec3 shadeWay[ 2 ];
	uniform vec3 shadeUp[ 2 ];
	uniform vec3 cheer;
	uniform vec3 flash;
	uniform vec3 teal;
	uniform vec3 amber;
	uniform sampler2D ice;
	varying vec3 at;
	varying vec3 eye;
	varying vec2 vUv;
	#include <common>
	#include <logdepthbuf_pars_fragment>
	const vec3 HALF = vec3( ${ f( W / 2 ) }, ${ f( H / 2 ) }, ${ f( L / 2 ) } );
	float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
	// Whose half a place is in: 1 ahead (teal), 0 behind (amber).
	float half_( float z ) { return smoothstep( 4.0, - 4.0, z ); }
	vec3 team( float z ) { return mix( amber, teal, half_( z ) ); }
	// How far outside a rounded box a point is (below 0: inside).
	float boxed( vec3 p, vec3 b, float r ) { vec3 q = abs( p ) - b + r; return length( max( q, 0.0 ) ) + min( max( q.x, max( q.y, q.z ) ), 0.0 ) - r; }
	float inHall( vec3 p ) { return boxed( p - vec3( 0.0, HALF.y, 0.0 ), HALF, ${ f( R ) } ); }
	float inGoals( vec3 p ) {
		vec3 q = vec3( p.x, p.y - ${ f( GOAL.high / 2 ) }, abs( p.z ) - ${ f( LINE + ( GOAL.deep - GOAL.over ) / 2 ) } );
		return boxed( q, vec3( ${ f( GOAL.width / 2 ) }, ${ f( GOAL.high / 2 ) }, ${ f( ( GOAL.deep + GOAL.over ) / 2 ) } ), ${ f( GOAL.curve ) } );
	}
	// A line w wide at d from its middle, soft over a pixel, thinning out far off rather than crawling.
	float line( float d, float w ) { float a = fwidth( d ) + 1e-4; return ( 1.0 - smoothstep( w - a * 0.5, w + a * 0.5, abs( d ) ) ) * min( 1.0, w * 2.0 / a ); }
	// The way in off the hall's surface here.
	vec3 inwards( vec3 p ) {
		vec3 c = vec3( 0.0, HALF.y, 0.0 );
		vec3 q = clamp( p - c, - HALF + ${ f( R ) }, HALF - ${ f( R ) } );
		return normalize( q - ( p - c ) + 1e-5 );
	}
	// The lit things of the hall as a ray from p sees them, blurred by soft (0 sharp, 1 smeared).
	vec3 lit( vec3 p, vec3 d, float soft ) {
		vec3 k = ( sign( d ) * HALF - ( p - vec3( 0.0, HALF.y, 0.0 ) ) ) / ( d + sign( d ) * 1e-4 + 1e-6 );
		float t = min( k.x, min( k.y, k.z ) );
		vec3 q = p + d * t;
		vec3 mine = team( q.z );
		vec3 c;
		if ( k.y < k.x && k.y < k.z ) {
			// The roof: two rows of lamps down it, and a haze of light round them.
			float row = abs( abs( q.x ) - 52.0 );
			float cell = abs( fract( q.z / 26.0 ) - 0.5 ) * 26.0;
			float lamp = ( 1.0 - smoothstep( 2.2, 3.4 + soft * 9.0, row ) ) * smoothstep( 5.5 - soft * 5.0, 6.6, cell );
			c = vec3( 0.03, 0.05, 0.08 ) + vec3( 1.0, 0.97, 0.9 ) * ( lamp * mix( 5.0, 1.8, soft ) + 0.10 * exp( - row * 0.06 ) );
		} else {
			// The walls: the ice's bend, the boards, the crowd, the dark over them.
			float y = q.y;
			c = mix( vec3( 0.12, 0.17, 0.21 ), vec3( 0.03, 0.045, 0.07 ), smoothstep( 4.0, 13.0, y ) );
			float along = k.x < k.z ? q.z : q.x;
			float crowd = smoothstep( 15.0, 18.0, y ) * smoothstep( 41.0, 34.0, y );
			c = mix( c, mine * 0.10 + 0.06 + 0.05 * hash( floor( vec2( along, y ) * 0.7 ) ) * ( 1.0 - soft ), crowd );
			float board = smoothstep( ${ f( R - 2.4 ) } - soft * 3.0, ${ f( R - 1.6 ) }, y ) * smoothstep( ${ f( R + 0.4 ) } + soft * 3.0, ${ f( R - 0.4 ) }, y );
			c += ( mine * 0.9 + flash * 0.7 ) * board;
			// (The goal's mouth, glowing.)
			if ( k.z < k.x ) {
				vec2 g = vec2( abs( q.x ) - ${ f( GOAL.width / 2 ) }, y - ${ f( GOAL.high ) } );
				float out_ = max( g.x, g.y );
				c = mix( c, mine * 0.42 + flash * 0.3, 1.0 - smoothstep( - 1.0, 0.5 + soft * 3.0, out_ ) );
				c += mine * 1.6 * ( 1.0 - smoothstep( 0.4, 1.0 + soft * 3.0, abs( out_ ) ) );
			}
		}
		// The ball, seen in it.
		if ( ballAt.w > 0.0 ) {
			vec3 o = p - ballAt.xyz;
			float b = dot( o, d );
			float h = b * b - dot( o, o ) + ballAt.w * ballAt.w;
			float edge = smoothstep( - 1.0 - soft * 8.0, 1.5, h );
			if ( b < 0.0 ) c = mix( c, vec3( 0.75, 0.86, 0.92 ) * ( 0.55 + 0.45 * d.y ), edge * ( 1.0 - soft * 0.4 ) );
		}
		return c;
	}
	// The light that falls on a surface facing n: the lamps' from over it, and its half's colour.
	vec3 floods( vec3 p, vec3 n ) {
		float up = 0.55 + 0.45 * n.y;
		float row = 0.86 + 0.14 * cos( ( abs( p.x ) - 52.0 ) * 0.055 );
		return vec3( 1.0, 0.985, 0.95 ) * up * row * 1.28;
	}
	// A soft dark under the ball and the car.
	float under( vec3 p ) {
		float d = 1.0;
		if ( ballAt.w > 0.0 ) {
			float up = max( 0.0, ballAt.y - ballAt.w );
			d *= 1.0 - 0.62 / ( 1.0 + up * 0.12 ) * ( 1.0 - smoothstep( 0.3, 1.25 + up * 0.04, length( p.xz - ballAt.xz ) / ballAt.w ) );
		}
		for ( int i = 0; i < 2; i ++ ) {
			if ( shadeAt[ i ].w < 0.5 ) continue;
			vec3 o = p - shadeAt[ i ].xyz;
			float up = max( 0.0, - dot( o, shadeUp[ i ] ) );
			vec2 q = abs( vec2( dot( o, shadeWay[ i ] ), dot( o, cross( shadeWay[ i ], shadeUp[ i ] ) ) ) );
			float out_ = length( max( q - vec2( 0.72, 0.36 ) * shadeAt[ i ].w, 0.0 ) );
			d *= 1.0 - 0.72 / ( 1.0 + up * 0.25 ) * ( 1.0 - smoothstep( 0.0, 0.62 * shadeAt[ i ].w + up * 0.2, out_ ) );
		}
		return d;
	}
`;

const END = /* glsl */ `
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
`;

// The ice: the floor, the bends up from it and the goals' floors. Its marks are lines worked out in
// the shader, under the ice, so they're crisp however near.
const ICE = COMMON + /* glsl */ `
	uniform float kind;
	void main() {
		#include <logdepthbuf_fragment>
		if ( kind == 0.0 && at.y > 0.02 && inGoals( at ) < - 0.02 ) discard;
		vec3 n = at.y < 0.02 ? vec3( 0.0, 1.0, 0.0 ) : inwards( at );
		vec3 view = eye - at;
		float far = length( view );
		view /= far;
		// (How far up the bend: unrolled, so the scratches and seams run on up it.)
		float bend = clamp( acos( clamp( n.y, - 1.0, 1.0 ) ) * ${ f( R ) }, 0.0, 22.0 );
		vec2 sheet = at.xz + ( abs( n.x ) > abs( n.z ) ? vec2( - sign( n.x ) * bend, 0.0 ) : vec2( 0.0, - sign( n.z ) * bend ) ) * 0.4;
		vec4 fine = texture2D( ice, sheet / 11.0 );
		vec4 wide = texture2D( ice, sheet / 53.0 + 0.37 );
		float cut = fine.r * ( 1.0 - smoothstep( 40.0, 120.0, far ) );
		float frost = wide.g * 0.6 + fine.g * 0.4;
		float h = half_( at.z );
		float toEnd = smoothstep( 44.0, 92.0, abs( at.z ) );
		// The ice over its paint: pale blue in the middle, each end washed in its colour.
		vec3 base = mix( vec3( 0.36, 0.56, 0.69 ), vec3( 0.60, 0.76, 0.84 ), smoothstep( 0.25, 0.8, frost ) );
		base = mix( base, mix( vec3( 0.95, 0.40, 0.08 ), vec3( 0.05, 0.56, 0.54 ), h ), toEnd * mix( 0.88, 0.74, h ) );
		vec3 glow = vec3( 0.0 );
		vec3 mine = team( at.z );
		float flat_ = 1.0 - smoothstep( 0.0, 1.5, at.y );
		if ( kind == 0.0 ) {
			float x = abs( at.x ), z = abs( at.z );
			float r = length( at.xz );
			float white = max( line( at.z, 0.35 ), line( r - 22.0, 0.35 ) );
			white = max( white, 1.0 - smoothstep( 1.5, 1.6, r ) );
			// Its edge, where the bend begins.
			vec2 e = vec2( x - ${ f( W / 2 - R - 2 ) }, z - ${ f( L / 2 - R - 2 ) } );
			white = max( white, line( max( e.x, e.y ), 0.3 ) );
			// Two rings lit under the ice round the middle, turning.
			float turn = atan( at.z, at.x );
			glow += vec3( 0.45, 0.85, 1.0 ) * line( r - 24.0, 0.18 ) * smoothstep( 0.1, 0.4, sin( turn * 12.0 + time * 0.7 ) ) * 1.1;
			// Each end's box, its arc, and stripes that point at its goal.
			float bx = x - ${ f( ( GOAL.width + 30 ) / 2 ) }, bz = ${ f( LINE - R - 26 ) } - z;
			float box = line( max( bx, bz ), 0.4 ) * step( - 27.0, bx + 40.0 );
			float arc = line( length( vec2( at.x, z - ${ f( LINE - R - 26 ) } ) ) - 14.0, 0.4 ) * step( z, ${ f( LINE - R - 26 ) } );
			glow += mine * ( box + arc ) * 1.25;
			float chevron = fract( ( z - x * 0.55 ) / 16.0 - time * 0.06 );
			float inLane = ( 1.0 - smoothstep( 15.0, 17.0, x ) ) * smoothstep( 34.0, 40.0, z ) * ( 1.0 - smoothstep( 96.0, 104.0, z ) );
			glow += mine * smoothstep( 0.0, 0.02, chevron ) * ( 1.0 - smoothstep( 0.10, 0.12, chevron ) ) * inLane * 0.30;
			// The kickoff spots.
			white = max( white, line( length( vec2( at.x, z - 40.0 ) ) - 2.6, 0.22 ) );
			base = mix( base, vec3( 0.86, 0.92, 0.95 ), white * 0.9 * flat_ );
			glow *= flat_;
			// The bend: darker panels up it, seams of light between them.
			float up = smoothstep( 1.0, 11.0, at.y );
			base = mix( base, mix( vec3( 0.035, 0.055, 0.085 ), mine * 0.10, 0.5 ), up );
			float along = abs( n.x ) > abs( n.z ) ? at.z : at.x;
			float rib = line( ( fract( along / 12.0 ) - 0.5 ) * 12.0, 0.10 );
			glow += mine * rib * smoothstep( 1.0, 3.0, at.y ) * 0.9;
		} else {
			base = mix( base, mine * 0.35, 0.6 );
			float bars = fract( ( abs( at.z ) - ${ f( LINE ) } ) / 5.0 - time * 0.5 );
			glow += mine * smoothstep( 0.80, 0.9, bars ) * 0.5;
		}
		base += cut * vec3( 0.16, 0.17, 0.17 );
		vec3 colour = base * floods( at, n ) * under( at ) + glow;
		// What it mirrors: sharper on clear ice, smeared where it's frosted, more of it at a glance.
		float glance = 0.05 + 0.50 * pow( 1.0 - max( dot( n, view ), 0.0 ), 4.0 );
		float soft = clamp( 0.28 + frost * 0.5 + smoothstep( 2.0, 12.0, at.y ) * 0.4, 0.0, 1.0 );
		vec3 bump = vec3( fine.b - 0.5, 0.0, fine.g - 0.5 ) * 0.035 * ( 1.0 - smoothstep( 12.0, 70.0, far ) );
		vec3 d = reflect( - view, normalize( n + bump ) );
		colour += lit( at + n * 0.02, d, soft ) * glance * mix( 1.0, 0.7, frost ) * ( 1.0 - 0.75 * smoothstep( 2.0, 11.0, at.y ) );
		// The car's own patch of light on it.
		if ( carAt.w > 0.0 ) colour += vec3( 0.10, 0.12, 0.13 ) * exp( - pow( length( at - carAt.xyz ) / 7.0, 2.0 ) );
		gl_FragColor = vec4( colour, 1.0 );
		${ END }
	}
`;

// The glass over the boards, and the roof: nearly clear, its panes' edges showing, brighter at a
// glance, and a honeycomb of light where the ball or the car is close to it.
const GLASS = COMMON + /* glsl */ `
	float comb( vec2 p ) {
		p /= 1.6;
		vec2 a = mod( p, vec2( 1.0, 1.732 ) ) - vec2( 0.5, 0.866 );
		vec2 b = mod( p - vec2( 0.5, 0.866 ), vec2( 1.0, 1.732 ) ) - vec2( 0.5, 0.866 );
		vec2 c = dot( a, a ) < dot( b, b ) ? a : b;
		c = abs( c );
		return smoothstep( 0.40, 0.48, max( dot( c, vec2( 0.5, 0.866 ) ), c.x ) );
	}
	void main() {
		#include <logdepthbuf_fragment>
		if ( inGoals( at ) < - 0.02 ) discard;
		vec3 n = inwards( at );
		vec3 view = normalize( eye - at );
		vec2 q = abs( n.y ) > 0.7 ? at.xz : abs( n.x ) > abs( n.z ) ? at.zy : at.xy;
		float glance = pow( 1.0 - abs( dot( n, view ) ), 3.0 );
		vec3 colour = vec3( 0.25, 0.45, 0.62 );
		float a = 0.05 + 0.24 * glance;
		vec2 pane = vec2( 12.0, 11.0 );
		float seam = max( line( ( fract( q.x / pane.x ) - 0.5 ) * pane.x, 0.07 ), line( ( fract( ( q.y - 3.0 ) / pane.y ) - 0.5 ) * pane.y, 0.07 ) );
		colour = mix( colour, vec3( 0.55, 0.72, 0.85 ), seam );
		a = max( a, seam * 0.42 );
		float near = ballAt.w > 0.0 ? exp( - pow( max( 0.0, length( at - ballAt.xyz ) - ballAt.w ) / 7.0, 2.0 ) ) : 0.0;
		near = max( near, carAt.w * exp( - pow( length( at - carAt.xyz ) / 8.0, 2.0 ) ) * 0.8 );
		if ( near > 0.01 ) {
			float c = comb( q );
			colour = mix( colour, team( at.z ) * 1.6, near );
			a = max( a, near * ( 0.12 + 0.6 * c ) );
		}
		gl_FragColor = vec4( colour, a );
		${ END }
	}
`;

// A goal's inside: a net of light in its colour, brighter to its back.
const NET = COMMON + /* glsl */ `
	void main() {
		#include <logdepthbuf_fragment>
		if ( inHall( at ) < - 0.02 || at.y < 0.02 ) discard;
		vec3 mine = team( at.z );
		float deep = clamp( ( abs( at.z ) - ${ f( LINE ) } ) / ${ f( GOAL.deep ) }, 0.0, 1.0 );
		vec3 g = abs( fract( vec3( at.x, at.y, at.z ) / 1.7 ) - 0.5 ) * 1.7;
		vec3 fw = fwidth( at );
		// (Diamonds on its back; squares along its sides and roof.)
		float back = smoothstep( 0.96, 1.0, deep );
		vec2 p = back > 0.5 ? vec2( at.x + at.y, at.x - at.y ) : abs( abs( at.x ) - ${ f( GOAL.width / 2 ) } ) < 1.6 ? vec2( at.z + at.y, at.z - at.y ) : vec2( at.x + at.z, at.x - at.z );
		vec2 c = ( fract( p / 2.4 ) - 0.5 ) * 2.4;
		float net = max( line( c.x, 0.07 ), line( c.y, 0.07 ) );
		float wave = 0.5 + 0.5 * sin( deep * 9.0 - time * 3.0 );
		float hit = ballAt.w > 0.0 ? exp( - pow( length( at - ballAt.xyz ) / 9.0, 2.0 ) ) : 0.0;
		vec3 colour = mix( mine, vec3( 1.0 ), net * 0.55 ) * ( 0.45 + net * 0.75 + hit * 1.5 ) + flash * 0.15;
		float a = 0.05 + 0.12 * deep + 0.04 * wave + net * 0.55 + hit * 0.3;
		gl_FragColor = vec4( colour, min( a, 0.95 ) );
		${ END }
	}
`;

// The boards: words running round in lights, on their half's colour; a goal floods them.
const BOARD = COMMON + /* glsl */ `
	uniform sampler2D words;
	void main() {
		#include <logdepthbuf_fragment>
		if ( abs( at.x ) < ${ f( GOAL.width / 2 + 0.5 ) } && abs( at.z ) > ${ f( L / 2 - 1 ) } ) discard;
		vec3 mine = team( at.z );
		float word = texture2D( words, vec2( vUv.x / 56.0 - time * 0.035, vUv.y ) ).r;
		vec2 px = fract( vec2( vUv.x * 5.0, vUv.y * 12.0 ) ) - 0.5;
		float dots = mix( 1.0, 1.0 - smoothstep( 0.30, 0.5, length( px ) ) * 0.6, 1.0 - smoothstep( 0.15, 0.5, fwidth( vUv.x * 5.0 ) ) );
		vec3 colour = mix( mine * 0.24, vec3( 1.0, 1.0, 0.98 ) * 1.25, word ) * dots;
		colour += mine * 1.5 * ( smoothstep( 0.90, 0.94, vUv.y ) + smoothstep( 0.10, 0.06, vUv.y ) );
		float run = smoothstep( 0.7, 1.0, sin( vUv.x * 0.35 - time * 9.0 ) );
		colour += flash * ( 0.5 + run );
		gl_FragColor = vec4( colour, 1.0 );
		${ END }
	}
`;

// The stands: rows of people, each in a cell of its own: standing, swaying, up with their arms in
// the air for a goal, now and then the flash of a camera. uv: metres along, and up from their feet;
// kind.x: the row, kind.y: 1 the people, 0 the step they stand on.
const CROWD = COMMON + /* glsl */ `
	varying vec2 kind_;
	void main() {
		#include <logdepthbuf_fragment>
		if ( abs( at.x ) < ${ f( GOAL.width / 2 + 2 ) } && at.y < ${ f( GOAL.high + 2 ) } && abs( at.z ) > ${ f( L / 2 ) } ) discard;
		vec3 mine = team( at.z );
		float light = mix( 0.62, 0.34, smoothstep( 14.0, 40.0, at.y ) ) * ( 1.0 + mix( cheer.y, cheer.x, half_( at.z ) ) * 0.5 );
		if ( kind_.y < 0.5 ) {
			vec3 step_ = mix( vec3( 0.030, 0.038, 0.055 ), mine * 0.12, 0.35 );
			step_ += mine * 0.5 * smoothstep( 0.90, 0.95, vUv.y );
			gl_FragColor = vec4( step_, 1.0 );
			${ END }
			return;
		}
		float loud = mix( cheer.y, cheer.x, half_( at.z ) );
		float s = vUv.x / 0.95 + kind_.x * 0.37;
		float id = floor( s );
		float x = ( fract( s ) - 0.5 ) * 0.95;
		float r1 = hash( vec2( id, kind_.x ) ), r2 = hash( vec2( id + 7.0, kind_.x * 3.0 ) );
		// (An aisle every 24 m.)
		float aisle = step( abs( fract( vUv.x / 24.0 ) - 0.5 ) * 24.0, 0.8 );
		if ( r1 > 0.93 || aisle > 0.5 ) discard;
		float hop = abs( sin( time * ( 5.0 + r2 * 2.0 ) + r1 * 6.3 ) ) * loud * 0.42 + sin( time * 1.3 + r1 * 40.0 ) * 0.02;
		float y = vUv.y - hop;
		x += sin( time * 0.9 + r2 * 20.0 ) * 0.03;
		float aa = fwidth( vUv.x ) + 0.01;
		float body = max( abs( x ) - 0.25 + smoothstep( 0.55, 0.85, y ) * 0.10, y - 0.86 );
		float head = length( vec2( x, y - 1.03 ) ) - 0.15;
		float lift = smoothstep( 0.25, 0.7, loud ) * step( r2, 0.85 );
		vec2 arm = vec2( abs( x ) - 0.24 - max( 0.0, y - 0.75 ) * 0.22, 0.0 );
		float arms = lift > 0.5 && y > 0.65 ? max( abs( arm.x ) - 0.055, y - 1.35 ) : 1.0;
		float person = min( min( body, head ), arms );
		float cover = 1.0 - smoothstep( - aa * 0.5, aa * 0.5, person );
		float blur = smoothstep( 0.22, 0.6, aa );
		cover = mix( cover, vUv.y < 1.15 ? 0.85 : 0.0, blur );
		if ( cover < 0.4 ) discard;
		// (More of them in their end's colour than not.)
		float r3 = fract( r1 * 91.7 );
		vec3 top = r3 < 0.42 ? mine * 0.85 : r3 < 0.58 ? vec3( 0.75, 0.78, 0.80 ) : r3 < 0.76 ? vec3( 0.05, 0.07, 0.12 ) : r3 < 0.84 ? vec3( 0.55, 0.08, 0.07 ) : r3 < 0.92 ? vec3( 0.08, 0.17, 0.50 ) : vec3( 0.75, 0.55, 0.10 );
		vec3 skin = mix( vec3( 0.55, 0.34, 0.22 ), vec3( 0.20, 0.11, 0.07 ), fract( r1 * 7.0 ) );
		vec3 colour = head < min( body, arms ) ? skin : top;
		colour = mix( colour, top * 0.8, blur );
		colour *= light * ( 0.72 + 0.4 * smoothstep( 0.0, 1.0, y ) );
		float snap = step( 0.9985 - loud * 0.012, hash( vec2( id * 1.7 + kind_.x, floor( time * 7.0 ) ) ) );
		colour += vec3( 4.0 ) * snap * ( blur > 0.5 ? 0.6 : step( head, 0.1 ) );
		gl_FragColor = vec4( colour, 1.0 );
		${ END }
	}
`;

// A picture that repeats: r skate cuts, g cloudy frost, b how the ice tips.
function icePicture() {

	const n = 512;
	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = n;
	const g = canvas.getContext( '2d' );
	g.fillStyle = '#000';
	g.fillRect( 0, 0, n, n );
	let seed = 11;
	const random = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
	g.lineCap = 'round';
	for ( let i = 0; i < 170; i ++ ) {

		const x = random() * n, y = random() * n, a = random() * Math.PI * 2, long = 40 + random() * 200, curl = ( random() - 0.5 ) * 0.9;
		g.strokeStyle = `rgba( 255, 255, 255, ${ 0.10 + random() * 0.45 } )`;
		g.lineWidth = 0.5 + random() * 0.9;
		for ( const dx of [ - n, 0, n ] ) for ( const dy of [ - n, 0, n ] ) {

			g.beginPath();
			g.moveTo( x + dx, y + dy );
			g.quadraticCurveTo( x + dx + Math.cos( a ) * long * 0.5, y + dy + Math.sin( a ) * long * 0.5, x + dx + Math.cos( a + curl ) * long, y + dy + Math.sin( a + curl ) * long );
			g.stroke();

		}

	}

	const cuts = g.getImageData( 0, 0, n, n );
	// Frost: smooth noise at five sizes, each repeating over the picture.
	const cloud = new Float32Array( n * n );
	for ( let o = 0, size = 4, k = 0.5; o < 5; o ++, size *= 2, k *= 0.55 ) {

		const grid = Array.from( { length: size * size }, random );
		for ( let y = 0; y < n; y ++ ) for ( let x = 0; x < n; x ++ ) {

			const u = x / n * size, v = y / n * size;
			const i = Math.floor( u ), j = Math.floor( v );
			const s = ( u - i ) ** 2 * ( 3 - 2 * ( u - i ) ), t = ( v - j ) ** 2 * ( 3 - 2 * ( v - j ) );
			const get = ( a, b ) => grid[ ( b % size ) * size + a % size ];
			cloud[ y * n + x ] += k * ( ( get( i, j ) * ( 1 - s ) + get( i + 1, j ) * s ) * ( 1 - t ) + ( get( i, j + 1 ) * ( 1 - s ) + get( i + 1, j + 1 ) * s ) * t );

		}

	}

	for ( let y = 0; y < n; y ++ ) for ( let x = 0; x < n; x ++ ) {

		const i = y * n + x;
		const here = cloud[ i ];
		cuts.data[ i * 4 + 1 ] = Math.max( 0, Math.min( 255, ( here - 0.25 ) * 1.7 * 255 / 1.1 ) );
		cuts.data[ i * 4 + 2 ] = Math.max( 0, Math.min( 255, 128 + ( cloud[ y * n + ( x + 1 ) % n ] - here ) * 4000 ) );

	}

	g.putImageData( cuts, 0, 0 );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.anisotropy = 8;
	return texture;

}

function wordsPicture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 2048;
	canvas.height = 64;
	const g = canvas.getContext( '2d' );
	g.fillStyle = '#000';
	g.fillRect( 0, 0, 2048, 64 );
	g.fillStyle = '#fff';
	g.font = 'italic 900 46px system-ui, sans-serif';
	g.textBaseline = 'middle';
	g.textAlign = 'center';
	[ 'WORLD DRIVE', 'CERES ICE HALL', 'BALL MATCH', 'PLAY ON' ].forEach( ( word, i ) => {

		g.fillText( word, 256 + i * 512, 34, 440 );
		g.beginPath();
		g.arc( i * 512 + 2, 32, 9, 0, Math.PI * 2 );
		g.fill();

	} );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = RepeatWrapping;
	texture.anisotropy = 8;
	return texture;

}

// Points round the hall, `out` m outside its walls, anticlockwise from above: { x, z, s (m along) }.
function round( out, corner = 10, step = 12 ) {

	const a = W / 2 + out, b = L / 2 + out, c = R + out;
	const points = [];
	const add = ( x, z ) => {

		const last = points[ points.length - 1 ];
		points.push( { x, z, s: last ? last.s + Math.hypot( x - last.x, z - last.z ) : 0 } );

	};
	for ( const [ cx, cz, start ] of [ [ a - c, b - c, 0 ], [ - a + c, b - c, 1 ], [ - a + c, - b + c, 2 ], [ a - c, - b + c, 3 ] ] ) {

		for ( let i = 0; i <= corner; i ++ ) {

			const t = ( start + i / corner ) * Math.PI / 2;
			add( cx + Math.cos( t ) * c, cz + Math.sin( t ) * c );

		}

		// (The straight after it, in pieces: the shaders' halves turn over the middle of the long ones.)
		const from = points[ points.length - 1 ];
		const to = start === 0 ? [ - a + c, b ] : start === 1 ? [ - a, - b + c ] : start === 2 ? [ a - c, - b ] : [ a, b - c ];
		const n = Math.ceil( Math.hypot( to[ 0 ] - from.x, to[ 1 ] - from.z ) / step );
		for ( let i = 1; i <= n; i ++ ) add( from.x + ( to[ 0 ] - from.x ) * i / n, from.z + ( to[ 1 ] - from.z ) * i / n );

	}
	return points;

}

// A strip between two rounds (the same number of points): quads, uv x metres along, y 0 to v.
function strip( into, low, high, y0, y1, v = 1, kind = [ 0, 0 ] ) {

	for ( let i = 0; i + 1 < low.length; i ++ ) {

		const [ a, b, c, d ] = [ low[ i ], low[ i + 1 ], high[ i + 1 ], high[ i ] ];
		into.at.push( a.x, y0, a.z, b.x, y0, b.z, c.x, y1, c.z, a.x, y0, a.z, c.x, y1, c.z, d.x, y1, d.z );
		into.uv.push( a.s, 0, b.s, 0, b.s, v, a.s, 0, b.s, v, a.s, v );
		for ( let k = 0; k < 6; k ++ ) into.kind.push( ...kind );

	}

}

const newStrip = () => ( { at: [], uv: [], kind: [] } );

function meshFrom( { at, uv, kind }, material ) {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( at, 3 ) );
	if ( uv ) geometry.setAttribute( 'uv', new Float32BufferAttribute( uv, 2 ) );
	if ( kind ) geometry.setAttribute( 'kind', new Float32BufferAttribute( kind, 2 ) );
	return new Mesh( geometry, material );

}

// surfaces: ball-roll.js's, sorted from the arena's own shape, points in the group's frame:
// { bends, walls, goals } (flat lists of x, y, z). below: how deep the ground is under the floor.
// phone: fewer rows of people. → { group, update( dt, state ), cheer( end, loud ), dispose }.
export function createBallHall( { surfaces, below, phone = false } ) {

	const group = new Group();
	group.name = 'ball-hall';
	const u = shared();
	u.ice.value = icePicture();
	u.words.value = wordsPicture();
	const look = ( fragmentShader, more = {}, uniforms = {}, vertexShader = VERTEX ) => new ShaderMaterial( { uniforms: { ...u, ...uniforms }, vertexShader, fragmentShader, ...more } );
	const clear = { transparent: true, depthWrite: false, side: DoubleSide };
	const iceLook = look( ICE, { side: DoubleSide }, { kind: { value: 0 } } );
	const add = ( mesh, order = 0 ) => {

		mesh.renderOrder = order;
		group.add( mesh );
		return mesh;

	};

	// The ice.
	add( new Mesh( new PlaneGeometry( W - 2 * R, L - 2 * R ).rotateX( - Math.PI / 2 ), iceLook ) );
	add( meshFrom( { at: surfaces.bends }, iceLook ) );
	const inGoal = look( ICE, {}, { kind: { value: 1 } } );
	for ( const end of [ 1, - 1 ] ) add( new Mesh( new PlaneGeometry( GOAL.width - 2 * GOAL.curve, GOAL.deep + 0.2 ).rotateX( - Math.PI / 2 ).translate( 0, 0.01, - end * ( LINE + GOAL.deep / 2 - 0.1 ) ), inGoal ) );
	for ( const end of [ 1, - 1 ] ) add( new Mesh( new PlaneGeometry( GOAL.width - 2 * GOAL.curve, R ).rotateX( - Math.PI / 2 ).translate( 0, 0.005, - end * ( LINE - R / 2 ) ), iceLook ) );

	// The stands, behind the glass.
	const crowdVertex = VERTEX.replace( 'varying vec2 vUv;', 'varying vec2 vUv;\nattribute vec2 kind;\nvarying vec2 kind_;' ).replace( 'vUv = uv;', 'vUv = uv;\nkind_ = kind;' );
	const crowdLook = look( CROWD, { side: DoubleSide }, {}, crowdVertex );
	const people = newStrip();
	// (The gangway between the glass and the first row: seen from a car up on the glass.)
	strip( people, round( 0 ), round( ROW.from ), ROW.foot - ROW.up, ROW.foot - ROW.up, 0, [ 0, 0 ] );
	for ( let i = 0; i < ROWS; i ++ ) {

		const y = ROW.foot + i * ROW.up;
		const here = round( ROW.from + i * ROW.back ), next = round( ROW.from + ( i + 1 ) * ROW.back );
		strip( people, here, here, y - ROW.up, y, 1, [ i, 0 ] );
		strip( people, here, next, y, y, 0, [ i, 0 ] );
		if ( ! phone || i % 2 === 0 || i < 8 ) {

			const feet = round( ROW.from + ( i + 0.45 ) * ROW.back );
			strip( people, feet, feet, y, y + 1.75, 1.75, [ i, 1 ] );

		}

	}

	add( meshFrom( people, crowdLook ) );

	// The boards at the foot of the glass, a little inside it (their shader leaves the goals' mouths open).
	const boards = newStrip();
	const ring = round( - 0.25 );
	strip( boards, ring, ring, R - 2.3, R + 0.1 );
	add( meshFrom( boards, look( BOARD, { side: DoubleSide } ) ) );

	// The hall's outside wall and its foundation, dark, with fins of light up it.
	const shell = newStrip();
	const outer = round( HALL.out );
	strip( shell, outer, outer, - below, HALL.high, 1 );
	const outsideLook = look( COMMON + /* glsl */ `
		void main() {
			#include <logdepthbuf_fragment>
			vec3 mine = team( at.z );
			vec3 colour = vec3( 0.045, 0.058, 0.085 ) * ( gl_FrontFacing ? 0.6 : 0.8 + 0.5 * smoothstep( 0.0, 40.0, at.y ) );
			float fin = line( ( fract( vUv.x / 9.0 ) - 0.5 ) * 9.0, 0.16 );
			colour += mine * fin * 0.8 * smoothstep( 0.0, 6.0, at.y );
			colour += mine * 1.4 * line( at.y - ${ f( HALL.high - 1 ) }, 0.4 );
			gl_FragColor = vec4( colour, 1.0 );
			${ END }
		}
	`, { side: DoubleSide } );
	add( meshFrom( shell, outsideLook ) );

	// The trusses under the roof and their lamps.
	const steel = new MeshBasicMaterial( { color: 0x1b2430 } );
	const lampLook = new MeshBasicMaterial( { color: new Color( 1, 0.97, 0.9 ).multiplyScalar( 3 ) } );
	const bars = [];
	const lamps = [];
	const y = H + 2.2;
	for ( const side of [ - 1, 1 ] ) {

		for ( const dx of [ - 2.4, 2.4 ] ) bars.push( [ side * 52 + dx, y, 0, 0.35, 0.35, L + 20 ], [ side * 52 + dx, y + 3, 0, 0.35, 0.35, L + 20 ] );
		for ( let z = - L / 2; z <= L / 2; z += 13 ) bars.push( [ side * 52, y, z, 4.8, 0.25, 0.25 ], [ side * 52 - 2.4, y + 1.5, z, 0.25, 3, 0.25 ], [ side * 52 + 2.4, y + 1.5, z, 0.25, 3, 0.25 ] );
		// (Every 26 m from the middle, as the ice's mirror has them.)
		for ( let i = - 5; i <= 5; i ++ ) lamps.push( [ side * 52, y - 0.5, i * 26, 4.2, 0.5, 13 ] );

	}
	for ( let z = - L / 2; z <= L / 2; z += L / 4 ) bars.push( [ 0, y + 3.4, z, W + HALL.out, 0.6, 0.6 ] );
	const box = new BoxGeometry( 1, 1, 1 );
	const m = new Matrix4();
	for ( const [ list, material ] of [ [ bars, steel ], [ lamps, lampLook ] ] ) {

		const mesh = new InstancedMesh( box, material, list.length );
		list.forEach( ( [ x, h, z, sx, sy, sz ], i ) => mesh.setMatrixAt( i, m.makeScale( sx, sy, sz ).setPosition( x, h, z ) ) );
		add( mesh );

	}

	// Light in the air under each lamp.
	const beams = newStrip();
	for ( const [ x, , z ] of lamps ) for ( const turn of [ 0, Math.PI / 2 ] ) {

		const [ cx, cz ] = [ Math.cos( turn ), Math.sin( turn ) ];
		const [ t, b ] = [ turn ? 6.5 : 2, turn ? 17 : 13 ];
		const p = [ [ x - cx * b, 4, z - cz * b ], [ x + cx * b, 4, z + cz * b ], [ x + cx * t, H, z + cz * t ], [ x - cx * t, H, z - cz * t ] ];
		for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) beams.at.push( ...p[ i ] );
		for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) beams.uv.push( [ 0, 1, 1, 0 ][ i ], [ 0, 0, 1, 1 ][ i ] );

	}
	beams.kind = null;
	if ( ! phone ) add( meshFrom( beams, look( COMMON + /* glsl */ `
		void main() {
			#include <logdepthbuf_fragment>
			float across = 1.0 - pow( abs( vUv.x * 2.0 - 1.0 ), 1.5 );
			gl_FragColor = vec4( vec3( 0.75, 0.88, 1.0 ), across * across * pow( vUv.y, 1.3 ) * 0.13 );
			${ END }
		}
	`, { ...clear, blending: AdditiveBlending } ) ), 3 );

	// The glass, the roof and the goals' nets.
	add( meshFrom( { at: surfaces.walls }, look( GLASS, clear ) ), 2 );
	add( meshFrom( { at: surfaces.goals }, look( NET, clear ) ), 2 );
	for ( const end of [ 0, 1 ] ) add( goalFrame( end ), 1 );

	// The screens over the goals.
	const screen = document.createElement( 'canvas' );
	screen.width = 1024;
	screen.height = 320;
	const picture = new CanvasTexture( screen );
	picture.colorSpace = SRGBColorSpace;
	picture.anisotropy = 8;
	const screenLook = new MeshBasicMaterial( { map: picture, toneMapped: false } );
	for ( const end of [ 1, - 1 ] ) {

		const face = new Mesh( new PlaneGeometry( 48, 15 ), screenLook );
		face.position.set( 0, 34, - end * ( L / 2 + 1.2 ) );
		if ( end < 0 ) face.rotation.y = Math.PI;
		add( face );
		const frame = new Mesh( new BoxGeometry( 50, 17, 1.4 ), steel );
		frame.position.set( 0, 34, - end * ( L / 2 + 2 ) );
		add( frame );

	}
	let shown = '';
	function score( { you, rival, clock, kick = 0, big = null } ) {

		const key = `${ you }|${ rival }|${ clock }|${ kick }|${ big ?? '' }`;
		if ( key === shown ) return;
		shown = key;
		const g = screen.getContext( '2d' );
		g.fillStyle = '#060b14';
		g.fillRect( 0, 0, 1024, 320 );
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		if ( big ) {

			g.fillStyle = big[ 1 ];
			g.fillRect( 0, 0, 1024, 320 );
			g.fillStyle = '#05121a';
			g.font = 'italic 900 210px system-ui, sans-serif';
			g.fillText( big[ 0 ], 512, 170, 960 );

		} else {

			for ( const [ x, colour, name, n ] of [ [ 0, '#2fe6c8', 'YOU', you ], [ 704, '#ffa63d', rival == null ? 'BEST KICK' : 'RIVAL', rival ?? `${ kick }m` ] ] ) {

				g.fillStyle = colour;
				g.fillRect( x, 0, 320, 320 );
				g.fillStyle = '#05121a';
				g.font = '800 50px system-ui, sans-serif';
				g.fillText( name, x + 160, 46, 290 );
				g.font = '900 230px system-ui, sans-serif';
				g.fillText( String( n ), x + 160, 196, 300 );

			}
			g.fillStyle = '#f2f8ff';
			g.font = '900 140px system-ui, sans-serif';
			g.fillText( clock || 'FREE', 512, 176, 360 );
			g.fillStyle = '#7fa6c4';
			g.font = '700 38px system-ui, sans-serif';
			g.fillText( 'CERES ICE HALL', 512, 54, 360 );

		}
		picture.needsUpdate = true;

	}

	group.traverse( o => {

		o.raycast = NO_RAY;

	} );
	const loud = [ 0, 0 ];
	const flash = { colour: new Color(), left: 0, long: 1 };
	return {
		group,
		// Every frame. ball, car: where they are (group's frame) or null; ballSize; match: for the
		// screens ({ you, rival, clock }; no rival: kick, the longest).
		// cars: both, { at, way, up (Vector3s), half (m long) } or null, for their shade.
		update( dt, { ball, ballSize, car, cars = [], match, tense = 0 } ) {

			for ( const i of [ 0, 1 ] ) {

				const it = cars[ i ];
				if ( ! it ) u.shadeAt.value[ i ].w = 0;
				if ( ! it ) continue;
				u.shadeAt.value[ i ].set( it.at.x, it.at.y, it.at.z, it.half );
				u.shadeWay.value[ i ].copy( it.way );
				u.shadeUp.value[ i ].copy( it.up );

			}

			u.time.value = ( u.time.value + dt ) % 3600;
			if ( ball ) u.ballAt.value.set( ball.x, ball.y, ball.z, ballSize );
			else u.ballAt.value.w = 0;
			if ( car ) u.carAt.value.set( car.x, car.y, car.z, 1 );
			else u.carAt.value.w = 0;
			for ( const i of [ 0, 1 ] ) loud[ i ] = Math.max( tense, loud[ i ] - dt * 0.28 );
			u.cheer.value.set( Math.min( 1, loud[ 0 ] ), Math.min( 1, loud[ 1 ] ), 0 );
			flash.left = Math.max( 0, flash.left - dt );
			const k = flash.left / flash.long;
			u.flash.value.copy( flash.colour ).multiplyScalar( k * ( 0.55 + 0.45 * Math.sin( u.time.value * 16 ) ) );
			score( flash.words && flash.left > 0 ? { big: flash.words } : match ?? { you: 0, rival: null, clock: '' } );

		},
		// The crowd at an end (0 teal, 1 amber) up on its feet, and `words` on the boards and screens.
		cheer( end, much = 1, words = null, long = 2.6 ) {

			loud[ end ] = Math.max( loud[ end ], much );
			if ( ! words ) return;
			flash.colour.setHex( TEAMS[ end ] ).multiplyScalar( 1.5 );
			flash.left = flash.long = long;
			flash.words = [ words, end ? '#ffa63d' : '#2fe6c8' ];

		},
		// How loud the crowd is now, for its sound.
		get loud() {

			return Math.max( u.cheer.value.x, u.cheer.value.y );

		},
		dispose() {

			group.traverse( o => {

				o.geometry?.dispose();
				o.material?.dispose();

			} );
			for ( const map of [ u.ice.value, u.words.value, picture ] ) map.dispose();

		},
	};

	// A goal's mouth: a tube of light in a dark hood, along the line where the goal's cut into the
	// hall (so it leans up the bend with it), as ball-arena.js has the two.
	function goalFrame( end ) {

		const frame = new Group();
		const { width: w, high: h, curve: c } = GOAL;
		const side = ( x, out ) => {

			const points = [];
			for ( let i = 0; i <= 10; i ++ ) {

				const t = i / 10 * Math.PI / 2;
				points.push( new Vector3( x * ( w / 2 + out ), R - Math.cos( t ) * R, - ( LINE - R + Math.sin( t ) * R ) ) );

			}
			points.push( new Vector3( x * ( w / 2 + out ), h - c, - LINE ), new Vector3( x * ( w / 2 + out - c * 0.3 ), h + out - c * 0.3, - LINE ), new Vector3( x * ( w / 2 - c ), h + out, - LINE ) );
			return points;

		};
		for ( const [ thick, out, material ] of [ [ 0.38, 0.1, new MeshBasicMaterial( { color: new Color( TEAMS[ end ] ).multiplyScalar( 2.2 ) } ) ], [ 0.95, 1.2, new MeshBasicMaterial( { color: 0x131c29 } ) ] ] ) {

			const line = new CatmullRomCurve3( [ ...side( - 1, out ), ...side( 1, out ).reverse() ], false, 'centripetal' );
			frame.add( new Mesh( new TubeGeometry( line, 110, thick, 8 ), material ) );

		}
		if ( end ) frame.rotation.y = Math.PI;
		return frame;

	}

}
