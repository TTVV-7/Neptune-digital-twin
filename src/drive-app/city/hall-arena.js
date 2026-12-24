import { Vector4 } from 'three';

// The light in the round arena over Pennsylvania Station (halls.js draws it; scripts/blender/new_york_arena.py is its model), and what's
// going on in there: a basketball court under white lamps, its lines and its boards; a full house, each of them drawn in the shader on a strip
// a row (nobody's a model, so twelve thousand cost what two dozen walkers do); the words running round the stands and the board over the
// middle, in dots; coloured beams that wander over the seats. The crowd gets to its feet for whoever drives in, the louder the more they do.

// How loud they are ( 0 to 1 ), the two scores, and the seconds left on the clock.
export const arenaPlay = { value: new Vector4( 0.15, 58, 55, 431 ) };

// Letters in dots, 5 wide and 7 tall: a number for its top four rows, another for the three under them.
const DOTS = {
	A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
	E: '11111 10000 10000 11110 10000 10000 11111', G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
	K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
	O: '01110 10001 10001 10001 10001 10001 01110', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
	U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', Y: '10001 10001 01010 00100 00100 00100 00100',
	0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010',
	5: '11111 10000 11110 00001 00001 10001 01110', 6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110',
	' ': '00000 00000 00000 00000 00000 00000 00000', '!': '00100 00100 00100 00100 00100 00000 00100', '\'': '00100 00100 01000 00000 00000 00000 00000', ':': '00000 00100 00000 00000 00100 00000 00000', '*': '00000 10101 01110 11111 01110 10101 00000',
};
const SORTS = Object.keys( DOTS ), bits = ( ch, from, to ) => DOTS[ ch ].split( ' ' ).slice( from, to ).reduce( ( sum, row, i ) => sum + [ ...row ].reduce( ( s, dot, k ) => s + ( dot === '1' ? 2 ** ( i * 5 + k ) : 0 ), 0 ), 0 );
// (Digits come first in SORTS, as they do in any object: 0 is 0.)
const WORDS = [ 'LET\'S GO NEW YORK  *  ', 'MAKE SOME NOISE!  ', 'NEW YORK  *  ', 'HOME', 'GUEST' ], STARTS = WORDS.map( ( _, i ) => WORDS.slice( 0, i ).join( '' ).length );
const list = values => `int[${ values.length }]( ${ values.join( ', ' ) } )`;

export const ARENA = /* glsl */`
#define CROWD
#define COURT
#define SCREEN
#define BEAMS
uniform vec4 hallPlay;
const vec2 BOX = vec2( 5.0, 11.0 );
const float EDGE = 13.0, ROW = 0.86, TAU = 6.28318;
const vec3 ORANGE = vec3( 1.0, 0.36, 0.08 ), BLUE = vec3( 0.12, 0.34, 1.0 ), WHITE = vec3( 1.0, 0.97, 0.90 );
const int TOPS[${ SORTS.length }] = ${ list( SORTS.map( ch => bits( ch, 0, 4 ) ) ) };
const int FEET[${ SORTS.length }] = ${ list( SORTS.map( ch => bits( ch, 4, 7 ) ) ) };
const int SAYS[${ WORDS.join( '' ).length }] = ${ list( [ ...WORDS.join( '' ) ].map( ch => SORTS.indexOf( ch ) ) ) };

// How far from the box every row's laid out round; which way the floor is from there.
float outBy( vec2 p ) { return length( p - clamp( p, - BOX, BOX ) ); }
vec2 inward( vec2 p ) { vec2 d = clamp( p, - BOX, BOX ) - p; return d / max( length( d ), 0.01 ); }
bool inLobby( vec3 p ) { return p.z < - 57.9 && abs( p.x ) < 14.6; }
// How far in under the stands, 0 in the open to 1, along one of the ways in.
float inWay( vec3 p ) {
	if ( p.y > 7.3 ) return 0.0;
	if ( abs( p.x ) < 4.75 && p.z < - 24.0 ) return smoothstep( 34.0, 41.0, - p.z );
	if ( abs( p.z ) < 4.75 && abs( p.x ) > 18.0 ) return smoothstep( 28.0, 35.0, abs( p.x ) );
	return 0.0;
}
// Four lamps on the ring wander over the seats: where one's light falls, on the floor's level.
vec3 beamAt( float i ) {
	float t = hallTime * ( 0.23 + 0.05 * i ) * ( mod( i, 2.0 ) < 0.5 ? 1.0 : - 1.0 ) + i * 1.57, wide = 0.74 + 0.26 * sin( hallTime * 0.31 + i * 2.1 );
	return vec3( cos( t ) * 33.0 * wide, 6.5 * wide, sin( t ) * 41.0 * wide );
}
vec3 beamHue( float i ) { return mod( i, 2.0 ) < 0.5 ? ORANGE : BLUE; }

float hallSun( vec3 p, vec3 d, float blur ) { return 0.0; }

vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky(), e;
	if ( inLobby( p ) ) {
		e = WARM * ( 0.52 + 0.10 * n.y ) + sky * 0.9 * exp( - max( p.z + 75.6, 0.0 ) / 5.0 );
		float x = 5.0 * clamp( floor( p.x / 5.0 + 0.5 ), - 2.0, 2.0 );
		return e + BULB * 1.5 * rowOn( vec2( x - p.x, 9.0 - p.y ), n, 1.6 );
	}
	float way = inWay( p );
	vec3 low = vec3( 0.0 );
	if ( way > 0.0 ) {
		bool front = abs( p.x ) < 4.75 && p.z < - 24.0;
		float mouth = front ? 90.0 : 63.4 - abs( p.x ), along = front ? p.z : p.x, across = front ? p.x : p.z;
		low = vec3( 0.24, 0.26, 0.32 ) + WHITE * 0.95 * ( rowOn( vec2( - 2.6 - across, 7.0 - p.y ), front ? n : n.zyx, 1.2 ) + rowOn( vec2( 2.6 - across, 7.0 - p.y ), front ? n : n.zyx, 1.2 ) ) * ( 0.75 + 0.25 * cos( along * 1.2566 ) );
		low += ORANGE * 0.32 * exp( - abs( p.y - 1.15 ) * 1.6 ) * smoothstep( 2.0, 4.6, abs( across ) ) + sky * 1.2 * exp( - max( mouth, 0.0 ) / 4.5 );
		if ( way >= 1.0 ) return low;
	}
	float out_ = outBy( p.xz );
	vec2 off = abs( p.xz ) - vec2( 9.0, 16.0 );
	float court = length( max( off, 0.0 ) ), r = length( p.xz );
	e = vec3( 0.085, 0.088, 0.115 );
	// White lamps on the ring, turned down on the court: it's the brightest thing in there, the front rows get what's left.
	vec3 lamps = vec3( 0.0 );
	for ( int i = 0; i < 4; i ++ ) { vec3 at = vec3( i < 2 ? - 13.0 : 13.0, 25.5, mod( float( i ), 2.0 ) < 0.5 ? - 19.0 : 19.0 ); lamps += lampOn( at - p, n, 40.0 ); }
	e += WHITE * 430.0 * lamps * ( 0.045 + 0.955 * smoothstep( 21.0, - 1.0, court ) ) * smoothstep( 27.0, 21.0, p.y );
	// What comes back up off the wood.
	vec3 to = normalize( vec3( clamp( p.x, - 7.0, 7.0 ), 0.0, clamp( p.z, - 14.0, 14.0 ) ) - p + vec3( 0.0, 0.001, 0.0 ) );
	e += vec3( 1.0, 0.70, 0.42 ) * 0.42 * max( dot( n, to ), 0.0 ) * exp( - max( court - 2.0, 0.0 ) / 15.0 );
	// The words round the stands light what's by them.
	e += mix( BLUE, ORANGE, 0.5 + 0.5 * sin( hallTime * 0.7 + p.z * 0.1 ) ) * 0.24 * exp( - abs( p.y - 11.6 ) * 0.5 ) * smoothstep( 34.0, 27.0, out_ );
	// The ceiling: its own lamps on the wood, warm, brighter toward the ring.
	if ( p.y > 22.5 ) e += vec3( 1.0, 0.74, 0.46 ) * smoothstep( 22.5, 26.5, p.y ) * ( 0.50 + 0.38 * smoothstep( 46.0, 14.0, r ) ) * ( 0.85 + 0.35 * cos( atan( p.z, p.x ) * 48.0 ) * smoothstep( 6.0, 24.0, r ) );
	for ( int i = 0; i < 4; i ++ ) { vec3 q = beamAt( float( i ) ); vec2 d = p.xz - q.xz; e += beamHue( float( i ) ) * ( 0.7 + 1.1 * hallPlay.x ) * exp( - dot( d, d ) / 22.0 ) * smoothstep( 24.0, 18.0, p.y ); }
	return mix( e, low, way );
}

float hallShafts( vec3 p, vec3 r, float far ) { return 0.0; }

// The beams themselves, in the air: how near the look goes by each, and how wide it is there.
vec3 hallBeams( vec3 eye, vec3 look, float far ) {
	vec3 sum = vec3( 0.0 );
	if ( outBy( eye.xz ) > 30.0 || inWay( eye ) > 0.9 || eye.y > 26.0 ) return sum;
	for ( int i = 0; i < 4; i ++ ) {
		float a = 0.785 + 1.5708 * float( i );
		vec3 from = vec3( cos( a ) * 19.0, 24.2, sin( a ) * 19.0 ), way = beamAt( float( i ) ) - from; float much = length( way ); way /= much;
		vec3 w = eye - from; float b = dot( look, way ), d = dot( look, w ), f = dot( way, w ), k = max( 1.0 - b * b, 1e-3 );
		float u = clamp( ( f - b * d ) / k, 0.0, much ), s = clamp( dot( from + way * u - eye, look ), 0.0, far );
		u = clamp( dot( eye + look * s - from, way ), 0.0, much );
		vec3 miss = eye + look * s - from - way * u; float wide = 0.16 + u * 0.055;
		sum += beamHue( float( i ) ) * exp( - dot( miss, miss ) / ( wide * wide ) ) / ( 0.6 + u * 0.11 ) * ( 0.14 + 0.16 * hallPlay.x ) / sqrt( k );
	}
	return sum;
}

// A letter's dot, and a word's: p in dots from its left and its top, how many words' width on it runs.
float dotOf( int ch, vec2 p ) {
	ivec2 i = ivec2( floor( p ) );
	if ( i.x < 0 || i.x > 4 || i.y < 0 || i.y > 6 ) return 0.0;
	int bit = i.y * 5 + i.x;
	return float( ( bit < 20 ? TOPS[ ch ] >> bit : FEET[ ch ] >> ( bit - 20 ) ) & 1 );
}
float wordAt( vec2 p, int start, int much ) { int i = int( floor( p.x / 6.0 ) ); if ( i < 0 || i >= much ) return 0.0; return dotOf( SAYS[ start + i ], vec2( p.x - 6.0 * float( i ), p.y ) ); }
float numberAt( vec2 p, int value, int digits ) { int i = int( floor( p.x / 6.0 ) ); if ( i < 0 || i >= digits ) return 0.0; int by = 1; for ( int k = i + 1; k < digits; k ++ ) by *= 10; return dotOf( ( value / by ) % 10, vec2( p.x - 6.0 * float( i ), p.y ) ); }
// ( Each dot's a round lamp from close by; from far off there's no telling. )
float lampDot( vec2 p, float fine ) { vec2 q = fract( p ) - 0.5; return mix( 0.35 + 1.0 * smoothstep( 0.52, 0.30, length( q ) ), 0.88, smoothstep( 0.18, 0.55, fine ) ); }

// Words running round the stands' two fronts and round the board, and arrows on its corners.
vec3 hallRibbon( vec3 p ) {
	float fine = max( length( fwidth( p.xz ) ), fwidth( p.y ) ) / 0.115, loud = hallPlay.x, r = length( p.xz );
	if ( r < 8.0 && p.y > 10.1 && p.y < 15.5 ) {
		float up = fract( p.y * 0.42 - hallTime * 0.8 - abs( abs( p.x ) - abs( p.z ) ) * 0.34 );
		return mix( BLUE * 0.35, ORANGE * 1.7, smoothstep( 0.45, 0.5, up ) * smoothstep( 1.0, 0.95, up ) );
	}
	float s, total, foot, tall;
	int start = 0, much = ${ WORDS[ 0 ].length };
	if ( r < 8.0 ) {
		foot = p.y > 13.0 ? 15.55 : 9.15; tall = p.y > 13.0 ? 1.1 : 0.85;
		s = - atan( p.z, p.x ) * r; total = TAU * r; start = ${ STARTS[ 2 ] }; much = ${ WORDS[ 2 ].length };
	} else {
		vec2 q = clamp( p.xz, - BOX, BOX ), d = p.xz - q; float D = length( d ), C = 1.5708 * D;
		if ( abs( d.y ) < 0.02 ) s = d.x > 0.0 ? p.z + 11.0 : 43.0 + 2.0 * C - p.z;
		else if ( abs( d.x ) < 0.02 ) s = d.y > 0.0 ? 27.0 + C - p.x : 59.0 + 3.0 * C + p.x;
		else { float a = atan( d.y, d.x ); s = d.x > 0.0 && d.y > 0.0 ? 22.0 + a * D : d.y > 0.0 ? 32.0 + C + ( a - 1.5708 ) * D : d.x < 0.0 ? 54.0 + 2.0 * C + ( a + 3.14159 ) * D : 64.0 + 3.0 * C + ( a + 1.5708 ) * D; }
		total = 64.0 + 4.0 * C; foot = p.y > 5.0 ? 11.15 : 0.45; tall = p.y > 5.0 ? 1.05 : 0.8;
		if ( loud > 0.62 ) { start = ${ STARTS[ 1 ] }; much = ${ WORDS[ 1 ].length }; }
	}
	float size = tall / 9.0, period = float( much ) * 6.0 * size, turns = max( 1.0, floor( total / period + 0.5 ) );
	float x = mod( s / total * turns * period + hallTime * ( r < 8.0 ? 1.1 : 3.2 ), period ) / size, y = ( foot + tall - p.y ) / size - 1.0, on = wordAt( vec2( x, y ), start, much );
	vec3 word = start == 0 ? ( x < 54.0 ? ORANGE * 1.9 : WHITE * 1.4 ) : mix( ORANGE * 2.0, WHITE * 1.7, step( 0.5, fract( hallTime * 1.7 ) ) ), back = start == ${ STARTS[ 1 ] } ? BLUE * 0.55 : BLUE * 0.16;
	return mix( back, word, on ) * lampDot( vec2( x, y ), fine );
}

// The board's four big screens: the scores and the clock over a ball that's always just gone in.
vec3 hallScreen( vec3 p, vec3 n ) {
	float s = abs( n.x ) > abs( n.z ) ? - p.z * sign( n.x ) : p.x * sign( n.z ), v = p.y - 10.4, size = 0.092;
	vec2 q = vec2( s, 4.8 - v ) / size;
	float fine = max( fwidth( q.x ), fwidth( q.y ) ), on, loud = hallPlay.x;
	vec3 c = vec3( 0.010, 0.014, 0.030 );
	// The one that looks straight down: a ball, and rings going out from it.
	if ( n.y < - 0.7 || n.y > 0.7 ) {
		float r = length( p.xz ), ring = fract( r * 0.5 - hallTime * ( 0.35 + 0.8 * loud ) ); vec2 a = abs( p.xz );
		c = mix( BLUE * 0.5, ORANGE * 1.5, smoothstep( 0.62, 0.68, ring ) );
		if ( r < 2.3 ) c = r > 2.1 ? WHITE * 1.3 : ORANGE * vec3( 1.5, 1.6, 1.4 ) * step( 0.05, min( min( a.x, a.y ), abs( length( vec2( a.x - 2.9, a.y ) ) - 1.85 ) ) );
		return c * lampDot( p.xz / 0.12, length( fwidth( p.xz ) ) / 0.12 );
	}
	// ( Down to 2.5 m from the foot: the numbers. )
	if ( v > 2.45 ) {
		on = wordAt( q - vec2( - 42.0, 2.0 ), ${ STARTS[ 3 ] }, 4 ) + wordAt( q - vec2( 14.0, 2.0 ), ${ STARTS[ 4 ] }, 5 );
		c += WHITE * 1.5 * on;
		c += ORANGE * 2.2 * numberAt( ( q - vec2( - 43.0, 11.5 ) ) / 2.0, int( hallPlay.y + 0.5 ), 2 ) + BLUE * vec3( 2.6, 2.2, 1.7 ) * numberAt( ( q - vec2( 19.0, 11.5 ) ) / 2.0, int( hallPlay.z + 0.5 ), 2 );
		int left = int( hallPlay.w ); vec2 t = q - vec2( - 14.5, 9.0 );
		c += vec3( 1.0, 0.86, 0.30 ) * 1.8 * ( numberAt( t, left / 60, 2 ) + ( t.x > 11.0 && t.x < 17.0 ? dotOf( ${ SORTS.indexOf( ':' ) }, t - vec2( 11.0, 0.0 ) ) : 0.0 ) + numberAt( t - vec2( 17.0, 0.0 ), left % 60, 2 ) );
		return c * lampDot( q, fine );
	}
	float line = smoothstep( 0.03, 0.0, abs( v - 2.42 ) );
	if ( loud > 0.62 ) {
		vec3 flash = mix( ORANGE, BLUE, step( 0.5, fract( hallTime * 1.7 ) ) );
		on = wordAt( ( q - vec2( - 44.0, 31.0 ) ) / vec2( 1.0, 2.0 ), ${ STARTS[ 1 ] }, 16 );
		return mix( flash * 0.8, WHITE * 2.0, on ) * lampDot( q, fine ) + line;
	}
	// A hoop at the right, a ball that comes over to it from the left.
	float t = fract( hallTime / 2.6 ), a = min( t / 0.62, 1.0 ), drop = max( t - 0.62, 0.0 );
	vec2 at = vec2( mix( - 3.6, 2.3, a ), 0.55 + 1.15 * a + 2.6 * a * ( 1.0 - a ) - 14.0 * drop * drop ), o = vec2( s, v ) - at;
	c = mix( vec3( 0.03, 0.07, 0.26 ), vec3( 0.30, 0.10, 0.03 ), clamp( v / 2.4, 0.0, 1.0 ) ) + 0.10 * step( 0.5, fract( ( s + v ) * 0.6 - hallTime * 0.4 ) );
	c = mix( c, WHITE * 1.2, smoothstep( 0.04, 0.0, abs( max( abs( s - 3.05 ) - 0.06, abs( v - 1.95 ) - 0.45 ) ) ) );
	float net = v < 1.62 && v > 1.02 ? step( abs( s - 2.35 ), 0.42 - ( 1.62 - v ) * 0.28 ) : 0.0;
	c = mix( c, WHITE, net * 0.75 * step( 0.62, max( fract( ( s + v ) * 5.0 ), fract( ( s - v ) * 5.0 ) ) ) );
	c = mix( c, ORANGE * 2.2, smoothstep( 0.05, 0.02, abs( v - 1.64 ) ) * step( abs( s - 2.35 ), 0.46 ) );
	float ball = smoothstep( 0.30, 0.27, length( o ) ), turn = hallTime * 5.0; vec2 w = mat2( cos( turn ), - sin( turn ), sin( turn ), cos( turn ) ) * o;
	c = mix( c, ORANGE * vec3( 1.5, 1.6, 1.4 ) * ( 0.8 + 0.8 * smoothstep( 0.3, - 0.3, o.x - o.y ) ) * ( 1.0 - 0.85 * smoothstep( 0.03, 0.012, min( min( abs( w.x ), abs( w.y ) ), abs( abs( w.x ) - 0.17 - w.y * w.y * 0.8 ) ) ) ), ball );
	return c * mix( 0.8 + 0.3 * step( 0.18, fract( q.y ) ), 1.0, smoothstep( 0.3, 0.8, fine ) ) + line;
}

// The court: maple in strips, its paint, its lines. q: across it and along it, m from the middle.
float lineAt( float d, float px ) { float w = max( 0.026, 0.55 * px ); return ( 1.0 - smoothstep( w - 0.5 * px, w + 0.5 * px, abs( d ) ) ) * min( 1.0, 0.06 / px ); }
vec3 hallCourt( vec2 q, vec3 wood, float px ) {
	float x = abs( q.x ), z = abs( q.y ), strip = floor( q.x / 0.066 ), plank = floor( q.y / 1.9 + hallChance( vec2( strip, 3.0 ) ) );
	float grain = mix( 0.90 + 0.20 * hallChance( vec2( strip, plank ) ), 1.0, smoothstep( 0.010, 0.045, px ) );
	float edge = max( x - 7.62, z - 14.33 ), key = max( x - 2.44, 8.54 - z );
	vec2 hoop = vec2( x, z - 12.755 );
	vec3 paint = wood * grain, blue = vec3( 0.035, 0.105, 0.36 ), orange = vec3( 0.80, 0.19, 0.035 );
	if ( edge > 0.0 ) paint = max( x - 9.7, z - 17.0 ) < 0.0 ? blue * ( 0.9 + 0.1 * grain ) : wood * vec3( 0.34, 0.27, 0.24 ) * grain;
	else if ( key < 0.0 ) paint = orange * ( 0.85 + 0.15 * grain );
	float r = length( q ), on = 0.0;
	// ( A ball in the middle, a ring round it. )
	if ( r < 1.9 ) {
		float seam = min( min( x, z ), abs( length( vec2( x - 2.55, z ) ) - 1.62 ) );
		paint = r < 1.62 ? mix( orange * 1.12, blue * 0.45, 1.0 - smoothstep( 0.035, 0.035 + px, seam ) ) : blue;
	}
	if ( edge < 0.03 ) {
		on = max( lineAt( edge, px ), max( lineAt( z, px ) * step( 1.86, r ), lineAt( r - 1.86, px ) ) );
		if ( z > 8.4 ) on = max( on, key < 0.03 ? lineAt( key, px ) : 0.0 );
		on = max( on, lineAt( length( vec2( x, z - 8.54 ) ) - 1.83, px ) * ( z < 8.54 ? 1.0 : step( 0.5, fract( atan( z - 8.54, x ) * 3.4 ) ) ) );
		on = max( on, z > 10.05 ? lineAt( x - 6.71, px ) : lineAt( length( hoop ) - 7.24, px ) );
		if ( z < 12.755 ) on = max( on, lineAt( length( hoop ) - 1.22, px ) );
	}
	return mix( paint, vec3( 0.93, 0.92, 0.88 ), on );
}

// Whoever has the seat at p: their colours and how much of them is there. shine: a camera going off.
vec4 hallCrowd( vec3 p, float px, out float shine ) {
	vec2 q = clamp( p.xz, - BOX, BOX ), d = p.xz - q;
	float D = length( d ), along, wide, base, stair, loud = hallPlay.x;
	bool up = p.y > 11.5;
	if ( abs( d.y ) < 0.02 ) { along = p.z + 11.0; wide = 0.55; base = d.x > 0.0 ? 0.0 : 100.0; stair = min( min( along, 22.0 - along ), up ? abs( along - 11.0 ) : 9.0 ); }
	else if ( abs( d.x ) < 0.02 ) { along = p.x + 5.0; wide = 10.0 / 18.0; base = d.y > 0.0 ? 200.0 : 300.0; stair = min( along, 10.0 - along ); }
	else { float a = atan( abs( d.y ), abs( d.x ) ), n = floor( 1.5708 * D / 0.55 ); wide = 1.5708 * D / n; along = a * D; base = 400.0 + ( d.x > 0.0 ? 0.0 : 200.0 ) + ( d.y > 0.0 ? 0.0 : 400.0 ); stair = abs( mod( a + 0.2618, 0.5236 ) - 0.2618 ) * D; }
	// ( Nobody hangs over the edge of a way in. )
	if ( ! up && ( abs( p.z ) < 5.05 || ( p.z < 0.0 && abs( p.x ) < 5.05 ) ) ) stair = 0.0;
	float i = floor( along / wide ), row = up ? floor( ( D - 28.4 ) / ROW ) : floor( ( D - 13.4 ) / ROW ), y = p.y - ( up ? 12.3 + 0.56 * row : 1.5 + 0.40 * row );
	if ( up ) row += 40.0;
	float own = hallChance( vec2( base + i, row ) ), b = fract( own * 17.31 ), c = fract( own * 91.73 ), e = fract( own * 289.1 );
	shine = 0.0;
	if ( stair < 0.62 || own > 0.965 ) return vec4( 0.0 );
	// On their feet: more of them the louder it is, and all of them as the wave goes by ( now and then ).
	float turn = fract( atan( p.z * 0.8, p.x ) / TAU - hallTime / 9.0 ), wave = smoothstep( 0.0, 0.035, turn ) * smoothstep( 0.13, 0.06, turn ) * smoothstep( 0.35, 0.5, sin( hallTime * 0.11 ) );
	float stand = max( smoothstep( b * 0.75, b * 0.75 + 0.2, loud * 1.05 ), wave ), beat = hallTime * ( 7.0 + 2.0 * b ) + c * TAU;
	float x = along - ( i + 0.5 ) * wide + 0.035 * sin( hallTime * ( 0.6 + b ) + own * 40.0 ) * ( 1.0 + stand );
	float h = mix( 0.80, 1.36, stand ) + 0.16 * ( e - 0.5 ) + stand * 0.09 * abs( sin( beat * 0.5 ) ), soft = max( px, 0.012 );
	float side = abs( x ), under_ = h - y;
	float head = 1.0 - length( vec2( x / 0.108, ( y - h - 0.23 ) / 0.140 ) ), neck = 0.05 - max( side, abs( y - h - 0.05 ) - 0.03 );
	float body = under_ > 0.0 ? min( 0.10 + 0.115 * sqrt( min( under_ / 0.11, 1.0 ) ) - side - 0.05 * smoothstep( 0.55, 0.75, under_ ) * stand, under_ ) : - 1.0;
	float arms = - 1.0, hands = - 1.0;
	if ( stand > 0.4 && c > 0.3 ) {
		// ( Arms up, clapping or waving. )
		float lift = clamp( ( y - h + 0.10 ) / 0.62, 0.0, 1.0 ), reach = 0.20 + ( 0.07 + 0.07 * sin( beat ) ) * lift - ( e > 0.5 ? 0.14 * lift * lift : 0.0 );
		arms = 0.042 - abs( side - reach ) - 9.0 * max( abs( y - h - 0.21 ) - 0.31, 0.0 );
		hands = y > h + 0.36 ? arms + 0.012 : - 1.0;
	}
	float here = max( max( head * 0.12, neck ), max( body, arms ) );
	if ( here < - 0.35 * soft ) return vec4( 0.0 );
	vec3 skin = mix( vec3( 0.20, 0.10, 0.055 ), vec3( 0.78, 0.50, 0.36 ), smoothstep( 0.1, 0.9, fract( own * 53.7 ) ) ), hair = e < 0.45 ? vec3( 0.025, 0.018, 0.015 ) : e < 0.75 ? vec3( 0.11, 0.055, 0.028 ) : e < 0.88 ? vec3( 0.40, 0.27, 0.12 ) : vec3( 0.42 );
	vec3 shirt = c < 0.24 ? vec3( 0.035, 0.036, 0.045 ) + 0.06 * b : c < 0.36 ? vec3( 0.72, 0.71, 0.68 ) : c < 0.56 ? vec3( 0.86, 0.22, 0.04 ) : c < 0.76 ? vec3( 0.035, 0.12, 0.46 ) : c < 0.83 ? vec3( 0.42, 0.045, 0.05 ) : c < 0.91 ? vec3( 0.24, 0.25, 0.27 ) : c < 0.96 ? vec3( 0.05, 0.24, 0.22 ) : vec3( 0.62, 0.45, 0.12 );
	vec3 paint = shirt * ( 0.72 + 0.34 * smoothstep( 0.22, 0.0, side ) );
	if ( body <= 0.0 && arms > 0.0 ) paint = hands > 0.0 ? skin : shirt * 0.9;
	if ( stand > 0.5 && under_ > 0.62 && arms <= 0.0 ) paint = mix( vec3( 0.03, 0.035, 0.05 ), vec3( 0.07, 0.10, 0.18 ), b );
	if ( neck > 0.0 && body <= 0.0 ) paint = skin * 0.7;
	if ( head > - 0.05 ) {
		bool cap = b > 0.80;
		paint = y > h + ( cap ? 0.27 : 0.29 ) || ( e > 0.55 && ! cap && side > 0.074 ) ? ( cap ? ( c < 0.5 ? vec3( 0.035, 0.12, 0.46 ) : vec3( 0.86, 0.22, 0.04 ) ) : hair ) : skin * ( 0.82 + 0.3 * smoothstep( - 0.1, 0.1, x ) );
	}
	// ( Each a little their own, all of them darker down between the seats. )
	paint *= ( 0.8 + 0.4 * b ) * mix( 0.42, 1.0, smoothstep( 0.25, 0.85, y ) );
	float when = hallChance( vec2( base * 3.1 + i, row * 7.0 + floor( hallTime * 7.0 + own * 9.0 ) ) );
	if ( when > 0.9994 - 0.0014 * loud ) shine = smoothstep( 0.11, 0.02, length( vec2( x - 0.05, y - h - 0.12 ) ) );
	return vec4( paint, 1.0 );
}

// Whoever's in the boxes between the stands, dark against the light behind them.
vec3 hallGuests( vec3 p, vec3 lit ) {
	vec2 d = p.xz - clamp( p.xz, - BOX, BOX ); float along = abs( d.y ) < 0.02 ? p.z : abs( d.x ) < 0.02 ? p.x : atan( d.y, d.x ) * length( d );
	for ( int k = 0; k < 2; k ++ ) {
		float wide = k == 0 ? 0.83 : 1.27, i = floor( along / wide ), own = hallChance( vec2( i, float( k ) * 9.0 + 2.0 ) );
		if ( own > 0.52 ) continue;
		float x = abs( along - ( i + 0.5 ) * wide + 0.05 * sin( hallTime * 0.7 + own * 50.0 ) ), h = 9.0 + own * 0.5 + 0.10 * hallPlay.x * abs( sin( hallTime * 4.0 + own * 60.0 ) );
		if ( length( vec2( x / 0.12, ( p.y - h - 0.24 ) / 0.15 ) ) < 1.0 || ( p.y < h && x < 0.12 + 0.13 * sqrt( min( ( h - p.y ) / 0.13, 1.0 ) ) ) ) lit = mix( vec3( 0.05, 0.05, 0.07 ), vec3( 0.26, 0.10, 0.05 ), own * 1.8 ) * ( k == 0 ? 0.8 : 1.5 );
	}
	return lit;
}

vec3 hallMirror( vec3 p, vec3 r ) {
	vec3 sky = daySky();
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	if ( inLobby( p ) ) {
		float t = boxOut( p, r, vec3( - 14.2, - 0.1, - 75.6 ), vec3( 14.2, 9.2, - 58.0 ) );
		vec3 q = p + r * t, c = vec3( 0.66, 0.58, 0.46 ) * ( WARM * 0.7 + sky * 0.15 );
		if ( q.z < - 75.5 ) c = mix( sky * 1.1 + vec3( 0.03, 0.035, 0.05 ), c, 0.15 );
		if ( q.y > 9.1 ) c += BULB * 1.8 * smoothstep( 0.5, 0.2, abs( q.x - 5.0 * floor( q.x / 5.0 + 0.5 ) ) );
		return c;
	}
	float t = boxOut( p, r, vec3( - 46.0, - 0.1, - 52.0 ), vec3( 46.0, 26.5, 52.0 ) ), soft = 0.3 + t * 0.03;
	vec3 q = p + r * t, c;
	// The board over the middle: the screen that looks down, and the four round it.
	if ( r.y > 0.0 ) {
		vec2 h = p.xz + r.xz * ( 9.2 - p.y ) / r.y; float d = length( h ), blur = 0.25 + 0.03 * length( h - p.xz );
		if ( d < 4.45 - blur ) return mix( ORANGE, BLUE, smoothstep( 2.4 - blur, 2.4 + blur, d ) ) * 0.75 * smoothstep( 4.45 - blur, 4.4 - 3.0 * blur, d );
	}
	vec3 a = ( vec3( - 5.2, 10.2, - 5.2 ) - p ) / r, b = ( vec3( 5.2, 16.6, 5.2 ) - p ) / r, near = min( a, b ), away = max( a, b );
	float s0 = max( near.x, max( near.y, near.z ) ), s1 = min( away.x, min( away.y, away.z ) );
	if ( s1 > max( s0, 0.0 ) && s0 > 0.0 ) { vec3 h = p + r * s0; return h.y < 10.3 ? vec3( 0.02, 0.022, 0.03 ) : mix( vec3( 0.10, 0.16, 0.42 ), vec3( 0.75, 0.34, 0.14 ), smoothstep( 13.5, 12.0, h.y ) ) * ( 0.8 + 0.4 * hallNoise( h.xz * 1.3 + h.y ) ); }
	if ( q.y > 26.4 ) {
		float away_ = length( q.xz ), turn = atan( q.z, q.x );
		c = vec3( 0.40, 0.20, 0.085 ) * ( 0.75 + 0.4 * cos( turn * 48.0 ) * smoothstep( 6.0, 24.0, away_ ) );
		c *= smoothstep( 0.0, 9.0, min( 46.0 - abs( q.x ), 52.0 - abs( q.z ) ) );
		c += WHITE * 5.0 * exp( - pow( ( away_ - 19.0 ) / ( 0.6 + soft ), 2.0 ) ) * smoothstep( 0.2, 0.9, 0.5 + 0.5 * cos( turn * 16.0 ) );
		return c + WHITE * 2.6 * exp( - pow( ( away_ - 31.0 ) / ( 0.6 + soft ), 2.0 ) ) * smoothstep( 0.2, 0.9, 0.5 + 0.5 * cos( turn * 24.0 ) );
	}
	c = vec3( 0.17, 0.13, 0.12 ) * ( 0.5 + 0.9 * hallNoise( vec2( q.x + q.z, q.y ) * 0.4 ) ) * smoothstep( 24.0, 2.0, q.y );
	return c + mix( BLUE, ORANGE, 0.5 + 0.5 * sin( ( q.x + q.z ) * 0.7 + hallTime ) ) * 1.1 * smoothstep( 1.2 + soft, 0.3, abs( q.y - 14.5 ) );
}
`;

/** What the crowd's making of it: how loud they are, the score, the clock. step( dt, ride ) with the ride where it is in the arena's own axes ( { x, up, z, speed }, or null ); shout( by ) for something worth a roar. */
export function arenaGame( play = arenaPlay.value, dice = Math.random ) {

	let roar = 0, next = 9, been = false;
	const shout = ( by = 1 ) => { roar = Math.max( roar, by * 1.6 ); };
	return {
		shout,
		get loud() { return play.x; },
		step( dt, ride = null ) {

			const on = !! ride && Math.abs( ride.x ) < 18 && Math.abs( ride.z ) < 24 && ride.up < 7;
			// (Up on its feet for whoever comes out of the tunnel, and for wheels off the wood.)
			if ( on && ! been ) shout( 1.9 );
			if ( on && ride.up > 0.9 ) shout( 1 );
			been = on;
			// The game goes on by itself: a basket every so often, the home side's the ones they cheer.
			if ( ( next -= dt ) <= 0 ) {

				const ours = dice() < 0.58;
				next = 9 + dice() * 11;
				play[ ours ? 'y' : 'z' ] = ( play[ ours ? 'y' : 'z' ] + ( dice() < 0.3 ? 3 : 2 ) ) % 100;
				if ( ours ) shout( 0.55 );

			}

			roar = Math.max( 0, roar - dt * 0.42 );
			play.w = play.w - dt <= 0 ? 720 : play.w - dt;
			const wanted = Math.min( 1, Math.max( Math.min( 1, roar ), on ? 0.24 + Math.min( 0.4, Math.abs( ride.speed ) / 32 ) : 0.14 ) );
			play.x += ( wanted - play.x ) * Math.min( 1, dt * ( wanted > play.x ? 3.2 : 0.9 ) );

		},
	};

}
