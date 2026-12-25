import { Color, DoubleSide, MathUtils, ShaderMaterial, Vector3, Vector4 } from 'three';
import { glow } from './haze.js';
import { NIGHT } from './lighting.js';
import { OCULUS } from './hall-oculus.js';
import { TRAINS } from './hall-trains.js';
import { BONES, WHALE } from './hall-museum.js';
import { ARENA, arenaGame, arenaPlay } from './hall-arena.js';
import { DENDUR, GREAT } from './hall-met.js';
import { towerLights } from './tower-lights.js';
import { seaHole } from './sea-hole.js';

// The great halls one can drive into: how they're lit inside. The city's own light is no use in there (it's the sky's, and the
// sun's), so what a hall's model has with "_indoor" at the end of its name wears a light of its own, worked out for each point
// from what the hall has: its rows of lamps, daylight from its windows, the sun through them, where it falls on the floor and
// its shafts in the air, and all of that again in the polished floor. Nothing's loaded for it and nothing's drawn twice: a hall is
// a box with windows, so where the sun gets to, and what's mirrored, are sums. Metres, in the model's own axes: x along the
// landmark's heading, y up, z to its right.

// The ride (or whoever's on foot): where it stands in the scene, which way it points and its half length and width, for its shadow on the floor.
export const hallRide = { at: { value: new Vector4( 0, - 1e4, 0, 0 ) }, way: { value: new Vector4( 0, 1, 2.2, 0.9 ) } };

const PARS = /* glsl */`
uniform float cityDark;
uniform float hallTime;
uniform vec4 hazeSun;
varying vec3 vAt;
varying vec3 vFace;
varying vec3 vOpen;
varying vec3 vEye;
varying vec3 vSun;
varying vec4 vRide;
varying float vRideUp;
const vec3 WARM = vec3( 1.0, 0.78, 0.52 );
const vec3 BULB = vec3( 1.0, 0.72, 0.42 );
float hallChance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float hallNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( hallChance( i ), hallChance( i + vec2( 1, 0 ) ), f.x ), mix( hallChance( i + vec2( 0, 1 ) ), hallChance( i + vec2( 1, 1 ) ), f.x ), f.y );
}
// The daylight outside, and the sun's own light, as bright as it is just now.
vec3 daySky() { return mix( vec3( 0.80, 0.90, 1.0 ), vec3( 1.0, 0.86, 0.70 ), hazeSun.w * 0.8 ) * ( 1.0 - cityDark * 0.97 ); }
vec3 daySun() { return mix( vec3( 1.0, 0.93, 0.80 ), vec3( 1.0, 0.70, 0.40 ), clamp( hazeSun.w * 1.2, 0.0, 1.0 ) ) * ( 1.0 - cityDark ) * smoothstep( 0.02, 0.14, hazeSun.y ); }
// A lamp's light on a face: how it falls off, softly close by.
float lampOn( vec3 to, vec3 n, float soft ) { float d = length( to ); return max( dot( n, to / d ) * 0.85 + 0.15, 0.0 ) / ( soft + d * d ); }
// The same from a long row of them, running along z.
float rowOn( vec2 to, vec3 n, float soft ) { float d = length( to ); return max( dot( n.xy, to / d ) * 0.85 + 0.15, 0.0 ) / ( soft + d ); }
// A window's light on a face: to its middle from there, out_ the way it looks into the hall, its size in m2.
float paneOn( vec3 to, vec3 n, vec3 out_, float size ) { float d2 = dot( to, to ); vec3 l = to / sqrt( d2 ); return size * max( dot( n, l ) * 0.92 + 0.08, 0.0 ) * max( - dot( out_, l ), 0.0 ) / ( 3.14 * d2 + size ); }
// How far a line in a window's own plane ( a + v s ) runs inside a round one with its foot cut off level, for s0 < s < s1.
float roundChord( vec2 a, vec2 v, vec2 mid, float r, float foot, float s0, float s1 ) {
	vec2 m = a - mid;
	float A = max( dot( v, v ), 1e-6 ), B = dot( m, v ), D = B * B - A * ( dot( m, m ) - r * r );
	if ( D <= 0.0 ) return 0.0;
	D = sqrt( D );
	s0 = max( s0, ( - B - D ) / A ); s1 = min( s1, ( - B + D ) / A );
	if ( abs( v.y ) > 1e-5 ) { float s = ( foot - a.y ) / v.y; if ( v.y > 0.0 ) s0 = max( s0, s ); else s1 = min( s1, s ); } else if ( a.y < foot ) return 0.0;
	return max( s1 - s0, 0.0 );
}
// The same in a square one, lo to hi.
float squareChord( vec2 a, vec2 v, vec2 lo, vec2 hi, float s0, float s1 ) {
	vec2 w = mix( v, vec2( 1e-5 ), lessThan( abs( v ), vec2( 1e-5 ) ) ), p = ( lo - a ) / w, q = ( hi - a ) / w, near = min( p, q ), far = max( p, q );
	return max( min( min( far.x, far.y ), s1 ) - max( max( near.x, near.y ), s0 ), 0.0 );
}
// Where a line leaves the box it's in.
float boxOut( vec3 p, vec3 r, vec3 lo, vec3 hi ) { vec3 t = max( ( lo - p ) / r, ( hi - p ) / r ); return max( min( t.x, min( t.y, t.z ) ), 0.0 ); }
`;

/*
 * Each hall's own sums:
 * hallSun( p, d, blur )      how much of the sun gets to p, from the way d, its edges softer the further it's come
 * hallLight( p, n )          the light on a face there, from its lamps and windows (but not the sun's own)
 * hallShafts( p, r, far )    how much sunlit air there is on the way from p along r, m
 * hallMirror( p, r )         what's seen in the floor at p, looking along r
 * hallScene( p )             what's to be seen there, in one with scenes behind glass ( and says SCENE )
 */
const GRAND_CENTRAL = /* glsl */`
const float XS = - 5.0, XN = 32.0, MID = 13.5, END = 42.0, BAY = 14.4;
bool inConcourse( vec3 p ) { return p.x > - 6.8 && p.x < 33.8 && abs( p.z ) < 43.2; }
bool inWaiting( vec3 p ) { return p.x > - 33.8 && p.x < - 12.4 && abs( p.z ) < 30.7; }
float bayOf( float z ) { return BAY * clamp( floor( z / BAY + 0.5 ), - 2.0, 2.0 ); }

float hallSun( vec3 p, vec3 d, float blur ) {
	float lit = 0.0;
	if ( inConcourse( p ) ) {
		if ( abs( d.x ) > 1e-3 ) {
			float t = ( ( d.x < 0.0 ? XS : XN ) - p.x ) / d.x, soft = 0.05 + t * blur;
			vec3 q = p + d * t;
			if ( t > 0.0 && abs( q.z ) < 33.5 ) { float r = 4.0 - length( vec2( q.z - bayOf( q.z ), ( q.y - 23.35 ) / 1.05 ) ); lit += smoothstep( - soft, soft, r ) * smoothstep( - soft, soft, q.y - 23.35 ); }
		}
		if ( abs( d.z ) > 1e-3 ) {
			float t = ( ( d.z < 0.0 ? - 42.8 : 42.8 ) - p.z ) / d.z, soft = 0.05 + t * blur;
			vec3 q = p + d * t;
			if ( t > 0.0 ) {
				float x = q.x - MID; x -= 9.6 * clamp( floor( x / 9.6 + 0.5 ), - 1.0, 1.0 );
				float r = 3.6 - ( q.y < 20.2 ? abs( x ) : length( vec2( x, q.y - 20.2 ) ) );
				lit += smoothstep( - soft, soft, r ) * smoothstep( - soft, soft, q.y - 8.6 );
			}
		}
	} else if ( inWaiting( p ) && d.x < - 1e-3 ) {
		float t = ( - 33.5 - p.x ) / d.x, soft = 0.05 + t * blur;
		vec3 q = p + d * t;
		float k = clamp( floor( q.z / 12.0 + 0.5 ), - 2.0, 2.0 ), z = q.z - 12.0 * k, r = 3.6 - ( q.y < 8.0 ? abs( z ) : length( vec2( z, q.y - 8.0 ) ) );
		lit += smoothstep( - soft, soft, r ) * smoothstep( - soft, soft, q.y - ( k == 0.0 ? 7.2 : 2.4 ) );
	}
	return lit * 0.82;
}

vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky(), e;
	if ( inConcourse( p ) ) {
		e = WARM * 0.36 + sky * 0.24;
		// The bare bulbs along both cornices, and round the arch at each end.
		e += BULB * 1.5 * ( rowOn( vec2( XS + 1.3 - p.x, 23.4 - p.y ), n, 1.0 ) + rowOn( vec2( XN - 1.3 - p.x, 23.4 - p.y ), n, 1.0 ) );
		float way = p.z < 0.0 ? - 1.0 : 1.0;
		vec2 off = vec2( p.x - MID, p.y - 23.0 );
		vec3 arch = vec3( MID + off.x, 23.0 + off.y, 0.0 ) + vec3( normalize( vec2( off.x, max( off.y, 0.5 ) ) ) * vec2( 17.3, 9.4 ) - off, way * 37.2 );
		e += BULB * 7.0 * lampOn( arch - p, n, 3.0 ) * smoothstep( - 9.0, 1.0, off.y );
		// The chandeliers, before the tall windows on both sides.
		float z0 = BAY * clamp( floor( p.z / BAY ), - 2.0, 2.0 );
		for ( int i = 0; i < 2; i ++ ) {
			float z = z0 + BAY * float( i );
			if ( abs( z ) < 1.0 || abs( z ) > 30.0 ) continue;
			e += BULB * 13.0 * ( lampOn( vec3( XS - 0.9, 11.2, z ) - p, n, 2.2 ) + lampOn( vec3( XN + 0.9, 11.2, z ) - p, n, 2.2 ) );
		}
		// The daylight: three great windows at each end, a row of half moons along each side.
		float x = MID + clamp( p.x - MID, - 11.0, 11.0 );
		e += sky * 1.5 * ( paneOn( vec3( x, 15.5, - 43.0 ) - p, n, vec3( 0, 0, 1 ), 270.0 ) + paneOn( vec3( x, 15.5, 43.0 ) - p, n, vec3( 0, 0, - 1 ), 270.0 ) );
		for ( int i = 0; i < 2; i ++ ) {
			float s = i == 0 ? XS - 0.4 : XN + 0.4;
			vec2 to = vec2( s - p.x, 25.0 - p.y ); float d = length( to );
			e += sky * 2.2 * max( dot( n.xy, to / d ) * 0.92 + 0.08, 0.0 ) * abs( to.x ) / d / ( 1.6 + d ) * smoothstep( 40.0, 31.0, abs( p.z ) );
		}
		// (The desk in the middle, and its clock.)
		e += BULB * 2.2 * lampOn( vec3( MID, 3.4, 0.0 ) - p, n, 5.0 );
	} else if ( inWaiting( p ) ) {
		e = WARM * 0.36 + sky * 0.16;
		float k = clamp( floor( p.z / 12.0 ), - 2.0, 1.0 );
		e += BULB * 30.0 * ( lampOn( vec3( - 23.0, 9.6, 12.0 * k ) - p, n, 5.0 ) + lampOn( vec3( - 23.0, 9.6, 12.0 * k + 12.0 ) - p, n, 5.0 ) );
		vec2 to = vec2( - 33.6 - p.x, 7.0 - p.y ); float d = length( to );
		e += sky * 3.4 * max( dot( n.xy, to / d ) * 0.92 + 0.08, 0.0 ) * abs( to.x ) / d / ( 4.0 + d );
	} else {
		// The ways through: a ring of bulbs every few metres, and what gets in at the street's end.
		vec3 lamp = p.x < - 20.0 ? vec3( - 48.3 + 6.13 * clamp( floor( ( p.x + 48.3 ) / 6.13 + 0.5 ), 0.0, 2.0 ), 4.9, 0.0 ) : p.x < 0.0 ? vec3( - 9.0, 4.9, 0.0 ) : vec3( 13.5, 4.9, - 57.4 + 6.05 * clamp( floor( ( p.z + 57.4 ) / 6.05 + 0.5 ), 0.0, 2.0 ) );
		e = WARM * 0.44 + BULB * 6.0 * lampOn( lamp - p, n, 3.0 );
		float mouth = p.x < - 20.0 ? p.x + 52.0 : p.x < 0.0 ? 40.0 : p.z + 61.0;
		e += sky * 1.3 * exp( - max( mouth, 0.0 ) / 4.5 );
	}
	return e;
}

// (A window's own plane, along the sun's way: a line across the hall is a line there too, and how long it runs inside the window's
// shape is how long it runs in that window's shaft of light. No steps along it, so no bands and no grain.)
float hallShafts( vec3 p, vec3 r, float far ) {
	vec3 d = vSun;
	float s0 = 0.0, s1 = far, sum = 0.0;
	vec3 lo = vec3( XS, 0.0, - END ), hi = vec3( XN, 33.0, END ), in_ = mix( r, vec3( 1e-5 ), lessThan( abs( r ), vec3( 1e-5 ) ) ), a = ( lo - p ) / in_, b = ( hi - p ) / in_, near = min( a, b ), away = max( a, b );
	s0 = max( s0, max( near.x, max( near.y, near.z ) ) ); s1 = min( s1, min( away.x, min( away.y, away.z ) ) );
	if ( s1 > s0 ) {
		if ( abs( d.x ) > 0.05 ) {
			float side = d.x < 0.0 ? XS : XN;
			vec2 q = p.zy + d.zy * ( side - p.x ) / d.x, v = r.zy - d.zy * r.x / d.x;
			for ( int i = - 2; i <= 2; i ++ ) sum += roundChord( q, v, vec2( BAY * float( i ), 23.35 ), 4.0, 23.35, s0, s1 );
		}
		if ( abs( d.z ) > 0.05 ) {
			float side = d.z < 0.0 ? - END : END;
			vec2 q = p.xy + d.xy * ( side - p.z ) / d.z, v = r.xy - d.xy * r.z / d.z;
			for ( int i = - 1; i <= 1; i ++ ) { float x = MID + 9.6 * float( i ); sum += squareChord( q, v, vec2( x - 3.5, 8.6 ), vec2( x + 3.5, 22.6 ), s0, s1 ); }
		}
	}
	// The waiting room's.
	lo = vec3( - 33.0, 0.0, - 30.0 ); hi = vec3( - 13.0, 14.0, 30.0 ); a = ( lo - p ) / in_; b = ( hi - p ) / in_; near = min( a, b ); away = max( a, b );
	s0 = max( 0.0, max( near.x, max( near.y, near.z ) ) ); s1 = min( far, min( away.x, min( away.y, away.z ) ) );
	if ( s1 > s0 && d.x < - 0.05 ) {
		vec2 q = p.zy + d.zy * ( - 33.0 - p.x ) / d.x, v = r.zy - d.zy * r.x / d.x;
		for ( int i = - 2; i <= 2; i ++ ) { float z = 12.0 * float( i ); sum += squareChord( q, v, vec2( z - 3.4, i == 0 ? 7.2 : 2.4 ), vec2( z + 3.4, 10.6 ), s0, s1 ); }
	}
	return sum;
}

vec3 hallMirror( vec3 p, vec3 r ) {
	vec3 sky = daySky(), stone = vec3( 0.66, 0.50, 0.31 ) * ( WARM * 0.5 + sky * 0.3 );
	r = mix( r, vec3( 1e-4 ), lessThan( abs( r ), vec3( 1e-4 ) ) );
	if ( inConcourse( p ) ) {
		float t = boxOut( p, r, vec3( XS - 0.8, 0.0, - END ), vec3( XN + 0.8, 32.0, END ) );
		vec3 q = p + r * t, c = stone;
		float soft = 0.12 + t * 0.022;
		// The desk in the middle stands in the way of some of it.
		vec2 m = p.xz - vec2( MID, 0.0 ); float A = dot( r.xz, r.xz ), B = dot( m, r.xz ), D = B * B - A * ( dot( m, m ) - 9.2 );
		if ( D > 0.0 && B < 0.0 ) {
			float s = ( - B - sqrt( D ) ) / A, h = p.y + r.y * s;
			if ( h < 5.9 && ( h < 3.6 || D > 0.86 * 9.2 * A ) ) return h < 1.1 ? stone * 0.85 : h < 2.8 ? vec3( 0.80, 0.54, 0.30 ) : vec3( 0.10, 0.075, 0.05 );
		}
		if ( abs( q.z ) > END - 0.1 ) {
			float x = q.x - MID; x -= 9.6 * clamp( floor( x / 9.6 + 0.5 ), - 1.0, 1.0 );
			float w = smoothstep( - soft, soft, 3.6 - ( q.y < 20.2 ? abs( x ) : length( vec2( x, q.y - 20.2 ) ) ) ) * smoothstep( - soft, soft, q.y - 8.6 );
			c = mix( c * ( q.y < 6.0 ? 0.8 : 1.0 ), sky * 2.0 + vec3( 0.02, 0.03, 0.05 ), w * 0.78 );
		} else if ( q.y < 31.9 ) {
			float z = q.z - bayOf( q.z ), y = q.y;
			float w = smoothstep( - soft, soft, 4.6 - abs( z ) ) * smoothstep( - soft, soft, y - 8.1 ) * smoothstep( - soft, soft, 19.1 - y );
			c = mix( c, vec3( 1.0, 0.72, 0.42 ) * 0.62, w * 0.72 );
			w = smoothstep( - soft, soft, 4.0 - length( vec2( z, ( y - 23.35 ) / 1.05 ) ) ) * smoothstep( - soft, soft, y - 23.35 );
			c = mix( mix( c, vec3( 0.03, 0.14, 0.12 ), smoothstep( 26.0, 31.0, y ) ), sky * 2.0 + vec3( 0.02, 0.03, 0.05 ), w * 0.85 );
			c += BULB * 2.2 * exp( - abs( y - 23.2 ) / ( 0.12 + soft ) ) * 0.22 / ( 0.12 + soft );
		} else c = vec3( 0.03, 0.14, 0.12 );
		// The chandeliers: a long bright streak under each.
		for ( int i = - 2; i <= 2; i ++ ) if ( i != 0 ) for ( int k = 0; k < 2; k ++ ) {
			vec3 to = vec3( k == 0 ? XS - 0.8 : XN + 0.8, 11.1, BAY * float( i ) ) - p; float s = max( dot( to, r ), 0.0 );
			vec3 miss = to - r * s; float near = dot( miss.xz, miss.xz ) + miss.y * miss.y * 0.35;
			c += BULB * 1.7 * exp( - near / ( 0.6 + s * 0.02 ) );
		}
		return c;
	}
	if ( inWaiting( p ) ) {
		float t = boxOut( p, r, vec3( - 33.4, 0.0, - 30.0 ), vec3( - 13.0, 14.6, 30.0 ) );
		vec3 q = p + r * t, c = stone * ( q.y > 14.4 ? 1.25 : 1.05 );
		float soft = 0.12 + t * 0.022, k = clamp( floor( q.z / 12.0 + 0.5 ), - 2.0, 2.0 ), z = q.z - 12.0 * k;
		if ( q.x < - 33.2 ) { float w = smoothstep( - soft, soft, 3.6 - ( q.y < 8.0 ? abs( z ) : length( vec2( z, q.y - 8.0 ) ) ) ) * smoothstep( - soft, soft, q.y - ( k == 0.0 ? 7.2 : 2.4 ) ); c = mix( c, sky * 2.0 + vec3( 0.02, 0.03, 0.05 ), w * 0.8 ); }
		for ( int i = - 2; i <= 2; i ++ ) { vec3 to = vec3( - 23.0, 9.5, 12.0 * float( i ) ) - p; float s = max( dot( to, r ), 0.0 ); vec3 miss = to - r * s; c += BULB * 1.9 * exp( - ( dot( miss.xz, miss.xz ) + miss.y * miss.y * 0.3 ) / ( 1.1 + s * 0.03 ) ); }
		return c;
	}
	return stone * 1.1 + sky * 0.25 * smoothstep( 14.0, 0.0, p.x < - 20.0 ? p.x + 52.0 : p.x < 0.0 ? 40.0 : p.z + 61.0 );
}
`;

// What each is made of, by the last word but one of its material's name: how it takes the light.
// 0 plain, 1 stone in courses, 2 polished floor, 3 metal, 4 a lamp, 5 a window, 6 a lit room behind glass, 7 the painted ceiling, 8 polished stone.
// (21: still water, 20: clear glass, 19: stone with figures cut in it, 18: words running along in dots, 17: a screen, 16: a ball court, 15: a row of people in their seats, 14: paint on a wall, in dabs. 13: a hide, or old bone. 12: a painted scene, lit. 11: a glass roof in deep square bars. 10: glass seen at a slant between ribs, tinted. 9: a rib that has the sky behind it: the sun on it is left out, its own edges would be all shade.)
const KINDS = { stone: 1, floor: 2, marble: 8, brass: 3, gold: 3, bronze: 3, lamp: 4, pane: 5, room: 6, sky: 7, rib: 9, veil: 10, grille: 11, scene: 12, hide: 13, paint: 14, crowd: 15, court: 16, screen: 17, ribbon: 18, relief: 19, glaze: 20, pool: 21 };
// tile: how big its floor's stones are, m. level: how high its floor is over its model's foot. under: half the length and width of one that's lower than the sea may be. lamps, warm: the light on what's in it that the scene's own light falls on, and how much of it. bright: how much of its light falls on what's lit by the scene's own. seen: where it's seen from, the middle ( x, z ) and how far, m, when it has more to show the street than doorways.
const HALLS = {
	'grand-central-hall': { sums: GRAND_CENTRAL, tile: 1.22, level: 0.86, lamps: new Color( 0xffdcae ), warm: 0.8 },
	'oculus-hall': { sums: OCULUS, tile: 1.5, level: - 7.43, under: [ 43.4, 20 ], lamps: new Color( 0xfff3e2 ), warm: 0.6 },
	'moynihan-hall': { sums: TRAINS, tile: 1.35, level: 0.56, lamps: new Color( 0xfff0dc ), warm: 0.6 },
	'dinosaur-hall': { sums: BONES, tile: 1.1, level: 2.9, lamps: new Color( 0xffdfb4 ), warm: 0.75 },
	'whale-hall': { sums: WHALE, tile: 1.6, level: 0.56, lamps: new Color( 0x9cc4ff ), warm: 0.75 },
	'garden-hall': { sums: ARENA, tile: 1.2, level: 0.56, lamps: new Color( 0xfff4e4 ), warm: 0.75, bright: 3.4 },
	'met-hall': { sums: GREAT, tile: 0.9, level: 4.5, lamps: new Color( 0xffe6c4 ), warm: 0.7 },
	'dendur-hall': { sums: DENDUR, tile: 1.2, level: 4.5, lamps: new Color( 0xffecd2 ), warm: 0.55, seen: [ - 52, - 112, 330 ] },
};

const VERTEX = /* glsl */`
uniform vec4 hallRideAt;
uniform vec4 hallRideWay;
uniform vec4 hazeSun;
uniform float level;
varying vec3 vAt;
varying vec3 vFace;
varying vec3 vOpen;
varying vec3 vEye;
varying vec3 vSun;
varying vec4 vRide;
varying float vRideUp;
void main() {
	// (Heights from its floor's own level up.)
	vec3 foot = vec3( 0.0, level, 0.0 );
	vAt = position - foot; vFace = normal;
	#ifdef USE_COLOR
	vOpen = color.rgb;
	#else
	vOpen = vec3( 1.0 );
	#endif
	// (The hall only stands and turns, so its own axes are the scene's turned back.)
	mat3 back = transpose( mat3( modelMatrix ) );
	vEye = back * ( cameraPosition - modelMatrix[ 3 ].xyz ) - foot;
	vSun = back * hazeSun.xyz;
	vec3 ride = back * ( hallRideAt.xyz - modelMatrix[ 3 ].xyz ), way = back * vec3( hallRideWay.x, 0.0, hallRideWay.y );
	vRide = vec4( ride.xz, way.xz ); vRideUp = ride.y - level;
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const FRAGMENT = /* glsl */`
uniform vec3 paint;
uniform float kind;
uniform float tile;
uniform vec4 hallRideWay;
void main() {
	vec3 to = vAt - vEye; float far = length( to ); vec3 look = to / far;
	vec3 n = normalize( vFace ); if ( dot( n, look ) > 0.0 ) n = - n;
	vec3 colour = paint, c;
	float clear = 1.0;
	float open = kind == 16.0 ? 1.0 : vOpen.g;
	vec2 at = abs( n.y ) > 0.7 ? vAt.xz : vec2( abs( n.x ) > abs( n.z ) ? vAt.z : vAt.x, vAt.y );
	vec2 fine = fwidth( at ) + 1e-4;
	if ( kind == 4.0 ) c = paint * ( 1.9 + 0.9 * max( - dot( n, look ), 0.0 ) );
	else if ( kind == 5.0 ) {
		// Old glass with the sky behind it, uneven; the night in it after dark, and the hall's own lamps.
		float haze = 0.82 + 0.3 * hallNoise( at * vec2( 0.9, 0.5 ) );
		c = daySky() * haze * ( 1.35 + 0.5 * smoothstep( 8.0, 26.0, vAt.y ) ) + daySun() * 0.5 * max( dot( - n, vSun ), 0.0 ) + vec3( 0.018, 0.026, 0.045 ) + WARM * 0.03;
	} else if ( kind == 10.0 ) c = daySky() * paint * ( 1.02 + 0.22 * hallNoise( at * vec2( 0.5, 0.2 ) ) ) + vec3( 0.014, 0.020, 0.034 );
	#ifdef GRILLE
	else if ( kind == 11.0 ) {
		// The sky between its bars, and the bars, lit from outside and from below.
		vec3 through = daySky() * ( 1.25 + 0.35 * hallNoise( vAt.xz * 0.16 ) ) + daySun() * 0.6 * pow( max( dot( look, vSun ), 0.0 ), 24.0 ) + vec3( 0.016, 0.024, 0.042 );
		c = mix( paint * ( daySky() * 0.62 + vec3( 0.10, 0.11, 0.12 ) * ( 1.0 + 1.6 * cityDark ) ), through, barsOpen( vAt.xz, look, 0.5 * max( fine.x, fine.y ) + 0.004 ) );
	}
	#endif
	#ifdef SCENE
	else if ( kind == 12.0 ) c = hallScene( vAt );
	#endif
	#ifdef CROWD
	else if ( kind == 15.0 ) {
		float shine; vec4 who = hallCrowd( vAt, max( length( fwidth( vAt.xz ) ), fwidth( vAt.y ) ), shine );
		if ( who.a < 0.5 ) discard;
		c = who.rgb * hallLight( vAt, normalize( vec3( inward( vAt.xz ), 0.75 ).xzy ) ) + shine * 9.0;
	}
	#endif
	#ifdef GLAZE
	else if ( kind == 20.0 ) {
		// Clear glass: what's behind it, and a little of what's before it.
		float slant = dot( look, OUTWARD ); clear = 0.10 + 0.75 * pow( 1.0 - min( abs( slant ), 1.0 ), 4.0 );
		if ( slant > 0.0 ) c = hallMirror( vAt - OUTWARD * 0.05, reflect( look, OUTWARD ) );
		else { vec3 r = reflect( look, OUTWARD ); c = daySky() * mix( vec3( 0.12, 0.15, 0.09 ), vec3( 1.2 ), smoothstep( 0.05, 0.30, r.y + 0.12 * hallNoise( r.xz * 9.0 ) ) ) + daySun() * 3.0 * pow( max( dot( r, vSun ), 0.0 ), 400.0 ); clear += 0.14; }
	}
	#endif
	#ifdef POOL
	else if ( kind == 21.0 ) c = hallPool( vAt, look, paint );
	#endif
	#ifdef SCREEN
	else if ( kind == 17.0 ) c = hallScreen( vAt, n );
	else if ( kind == 18.0 ) c = hallRibbon( vAt );
	#endif
	else if ( kind == 6.0 ) {
		// A room with its lamps on: brighter near its ceiling, something standing about in it.
		vec2 cell = floor( at / vec2( 1.45, 2.7 ) );
		c = paint * ( 0.62 + 0.45 * hallNoise( at * vec2( 1.3, 0.8 ) + 3.0 ) ) * ( 0.8 + 0.35 * hallChance( cell ) );
		#ifdef CROWD
		c = hallGuests( vAt, c );
		#endif
	} else {
		if ( kind == 1.0 ) {
			// Stone in courses, its joints only just to be seen.
			float row = floor( at.y / 0.72 ); vec2 q = vec2( at.x / 1.5 + 0.5 * mod( row, 2.0 ), at.y / 0.72 ), edge = min( fract( q ), 1.0 - fract( q ) ) * vec2( 1.5, 0.72 );
			vec2 joint = ( 1.0 - smoothstep( vec2( 0.006 ), vec2( 0.014 ) + fine, edge ) ) * ( 1.0 - smoothstep( 0.04, 0.16, fine / vec2( 1.5, 0.72 ) ) );
			colour *= ( 1.0 - 0.09 * max( joint.x, joint.y ) ) * ( 0.965 + 0.07 * hallChance( floor( q ) ) ) * ( 0.94 + 0.1 * hallNoise( at * 0.35 ) );
		} else if ( kind == 2.0 ) {
			// Tennessee marble: squares of it, pinker and greyer, worn paler where everyone walks.
			vec2 q = vAt.xz / tile, edge = min( fract( q ), 1.0 - fract( q ) ) * tile, joint = ( 1.0 - smoothstep( vec2( 0.006 ), vec2( 0.012 ) + fine, edge ) ) * ( 1.0 - smoothstep( 0.12, 0.45, fine / tile ) );
			float own = hallChance( floor( q ) + 7.0 ), vein = hallNoise( vAt.xz * vec2( 2.3, 5.1 ) + own * 40.0 );
			colour = mix( colour * vec3( 0.93, 0.95, 0.98 ), colour * vec3( 1.06, 0.99, 0.94 ), own ) * ( 0.9 + 0.12 * vein + 0.08 * hallNoise( vAt.xz * 0.23 ) ) * ( 1.0 - 0.2 * max( joint.x, joint.y ) );
		}
		#ifdef RELIEF
		else if ( kind == 19.0 ) colour = hallCarved( vAt, n, colour, max( fine.x, fine.y ) );
		#endif
		#ifdef COURT
		else if ( kind == 16.0 ) colour = hallCourt( vAt.xz, colour, max( fine.x, fine.y ) );
		#endif
		else if ( kind == 8.0 ) {
			float vein = hallNoise( at * vec2( 0.8, 2.6 ) + 3.0 * hallNoise( at * 1.1 ) );
			colour *= 0.88 + 0.2 * vein;
		} else if ( kind == 13.0 ) {
			vec2 q = vAt.xz * 1.7 + vAt.y * vec2( 1.3, - 0.9 );
			colour *= 0.74 + 0.34 * hallNoise( q * 1.3 ) + 0.22 * hallNoise( q * 7.0 );
			colour += paint * 0.42 * smoothstep( 0.76, 0.86, hallNoise( q * 5.3 + 11.0 ) ) * ( 1.0 - smoothstep( 0.1, 0.5, max( fine.x, fine.y ) * 5.0 ) );
		} else if ( kind == 14.0 ) {
			vec2 q = at + 0.35 * vec2( hallNoise( at * 1.7 ), hallNoise( at * 1.9 + 5.0 ) );
			colour *= 0.70 + 0.42 * hallNoise( q * vec2( 1.1, 2.6 ) ) + 0.24 * hallNoise( q * vec2( 6.0, 3.0 ) + 9.0 );
			colour = mix( colour, colour.gbr * vec3( 1.1, 0.95, 0.8 ), 0.22 * hallNoise( q * 0.8 + 21.0 ) );
		} else if ( kind == 7.0 ) colour *= 0.9 + 0.16 * hallNoise( vAt.zx * 0.4 ) + 0.06 * hallNoise( vAt.zx * 2.1 );
		vec3 e = hallLight( vAt, n ) * mix( open, 1.0, 0.12 );
		if ( kind == 9.0 ) e *= mix( 1.0, 1.0 / max( mix( open, 1.0, 0.12 ), 0.2 ), 0.5 );
		float facing = max( dot( n, vSun ), 0.0 ), sun = facing > 0.0 && kind != 9.0 ? hallSun( vAt + n * 0.02, vSun, 0.012 ) : 0.0;
		e += daySun() * 3.4 * facing * sun;
		// (A patch of sun on the floor lights what's round it.)
		if ( n.y > 0.7 && abs( vAt.y - vRideUp ) < 1.6 ) {
			vec2 off = vAt.xz - vRide.xy; vec2 own = vec2( dot( off, vRide.zw ), dot( off, vec2( - vRide.w, vRide.z ) ) );
			float d = length( max( abs( own ) - hallRideWay.zw * vec2( 0.86, 0.8 ), 0.0 ) );
			e *= 1.0 - 0.78 * exp( - d * d * 5.0 ) - 0.12 * exp( - d * 0.9 );
		}
		c = colour * e;
		if ( kind == 2.0 || kind == 8.0 || kind == 3.0 || kind == 16.0 ) {
			// What's mirrored in it: the floor's a little wavy, as laid stone is.
			vec3 m = n;
			if ( kind == 2.0 ) { vec2 q = floor( vAt.xz / tile ); m = normalize( m + vec3( hallChance( q ) - 0.5, 0.0, hallChance( q + 31.0 ) - 0.5 ) * 0.012 ); }
			vec3 r = reflect( look, m );
			float away = pow( 1.0 - clamp( - dot( look, m ), 0.0, 1.0 ), 4.0 );
			if ( kind == 3.0 ) c = c * 0.45 + colour * ( hallMirror( vAt, r ) * 1.15 + hallLight( vAt, r ) * 0.35 ) * mix( open, 1.0, 0.3 );
			else if ( kind == 2.0 || kind == 16.0 || abs( n.y ) < 0.3 ) c += hallMirror( vAt, r ) * ( kind == 2.0 || kind == 16.0 ? 0.075 + 0.62 * away : 0.03 + 0.25 * away ) * mix( open, 1.0, 0.4 );
		}
	}
	// The dust in the sun's shafts.
	vec3 light = daySun();
	if ( light.r > 0.02 ) c += light * hallShafts( vEye, look, far ) * 0.018 * ( 0.75 + 0.9 * pow( max( dot( look, vSun ), 0.0 ), 5.0 ) );
	#ifdef BEAMS
	c += hallBeams( vEye, look, far );
	#endif
	// (One point that's no number, or as good as endless, and the glow round bright things spreads it over half the screen as a black square.)
	if ( ! ( c.r + c.g + c.b < 200.0 ) ) c = paint;
	gl_FragColor = vec4( clamp( c, 0.0, 16.0 ), clear );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}
`;

// The colours a white hall's lit in after dark, by the day of the year (tower-lights.js): near white on most.
const TODAY = towerLights(), HUES = { a: { value: new Color( TODAY.a ) }, b: { value: new Color( TODAY.b ) } };

// (The time, for the light that moves in one: s.)
const clock = { value: 0 };

export const isHall = id => id in HALLS;
/** Whether a material's one of the inside's. */
export const isIndoor = ( { name = '' } ) => /_indoor$/.test( name );

/** What one of a hall's own materials is drawn with, for the material its model came with. */
export function hallPaint( material, id ) {

	const { sums, tile, level } = HALLS[ id ], [ , word ] = /_([a-z]+)_indoor$/.exec( material.name ) ?? [];
	const paint = new ShaderMaterial( {
		name: material.name, side: DoubleSide, vertexColors: material.vertexColors, vertexShader: VERTEX, fragmentShader: `${ /barsOpen/.test( sums ) ? '#define GRILLE\n' : '' }${ PARS }${ sums }${ FRAGMENT }`,
		uniforms: { cityDark: NIGHT, hallTime: clock, hazeSun: { value: glow }, hallRideAt: hallRide.at, hallRideWay: hallRide.way, hallHueA: HUES.a, hallHueB: HUES.b, hallPlay: arenaPlay, paint: { value: new Color( material.color ) }, kind: { value: KINDS[ word ] ?? 0 }, tile: { value: tile }, level: { value: level } },
	} );
	if ( word === 'glaze' ) { paint.transparent = true; paint.depthWrite = false; }
	paint.userData.laid = true;
	return paint;

}

// Where one's inside: each hall's rooms ( x, z to x, z, own axes ) and its doors, and how far over its floor those are (street), m.
const INSIDE = {
	'grand-central-hall': { high: 34, rooms: [ [ - 51.5, - 5, - 33, 5 ], [ - 33.4, - 30.4, - 12.6, 30.4 ], [ - 13, - 5, - 5, 5 ], [ - 6.6, - 42.8, 33.6, 42.8 ], [ 9, - 60.5, 18, - 42 ] ], doors: [ [ - 51.5, 0 ], [ 13.5, - 60.5 ] ] },
	'oculus-hall': { high: 40, street: 8, rooms: [ [ - 52, - 4, 52, 4 ], [ - 49, - 9, 49, 9 ], [ - 43, - 15, 43, 15 ], [ - 30, - 19, 30, 19 ] ], doors: [ [ - 52, 0 ], [ 52, 0 ] ] },
	'moynihan-hall': { high: 17, rooms: [ [ - 58, 0.2, 58, 12.2 ], [ - 37.4, - 21, 38.4, 33.5 ] ], doors: [ [ - 58, 6.2 ], [ 58, 6.2 ] ] },
	'dinosaur-hall': { high: 26, glazed: [ 22, - 90, 58, - 54.2 ], rooms: [ [ 61, - 26.5, 103, - 2.5 ], [ 56, - 19, 62, - 10 ], [ 10.8, - 33.4, 57.2, 4.4 ], [ 35.5, - 54.2, 44.5, - 29 ], [ 15.5, 0, 24.5, 16 ] ], doors: [ [ 103, - 14.5 ], [ 40, - 54.2 ] ] },
	'garden-hall': { high: 31, rooms: [ [ - 51, - 57, 51, 57 ], [ - 63.4, - 4.6, 63.4, 4.6 ], [ - 14.2, - 75.4, 14.2, - 56 ] ], doors: [ [ 63.4, 0 ], [ - 63.4, 0 ], [ 0, - 75.4 ] ] },
	'met-hall': { high: 22, rooms: [ [ - 23.4, - 26.6, 0.4, 26.6 ], [ - 54.2, - 9.2, - 23, 9.2 ], [ - 17.2, 26, - 6, 62.2 ] ], doors: [ [ 0.4, 0 ] ] },
	'dendur-hall': { high: 17, rooms: [ [ - 16.8, - 62.4, - 6.4, - 26.4 ], [ - 19.2, - 102.2, - 4, - 61.8 ], [ - 36.2, - 118.2, - 4, - 101.6 ], [ - 97.2, - 147.6, - 35.8, - 100.8 ] ], doors: [ [ - 40, - 147.6 ] ] },
	'whale-hall': { high: 17, rooms: [ [ - 34.6, 13.4, 28.6, 62.6 ], [ - 11.6, 60, - 1.4, 100.6 ], [ 15.5, 12, 24.5, 17 ] ], doors: [ [ - 6.5, 100.6 ] ] },
};

/** How far in through its nearest door a spot is, m (in a hall's own axes, `up` over its floor), or -1 when it's not inside. */
export function insideOf( id, x, up, z ) {

	const { high, rooms, doors } = INSIDE[ id ];
	if ( up < - 1 || up > high || ! rooms.some( ( [ x0, z0, x1, z1 ] ) => x > x0 && x < x1 && z > z0 && z < z1 ) ) return - 1;
	return Math.min( ...doors.map( ( [ a, b ] ) => Math.hypot( x - a, z - b ) ) );

}

const underGlass = ( id, { x, y, z }, level ) => { const { glazed: box } = INSIDE[ id ]; return !! box && x > box[ 0 ] && x < box[ 2 ] && z > box[ 1 ] && z < box[ 3 ] && y > level - 4 && y < level + 32; };

// The halls standing on the map now, and how far in the ride and the eye are (0 in the street to 1 well inside).
const standing = new Set();
// (`glazed`: the ride or the eye is in a room all of glass, in the street's own light but out of the rain.)
// (`crowd`: how much of the arena's crowd is heard, and how loud they are, 0 to 1 each.)
export const halls = { ride: 0, eye: 0, id: null, glazed: false, crowd: { near: 0, loud: 0 } };
const game = arenaGame();
/** Something the arena's crowd would get up for ( by: 1 for a big one ), if the ride's in there. */
export function cheer( by = 1 ) { if ( halls.crowd.near > 0.3 ) game.shout( by ); }

// The arena: a game's on, and whoever drives in ( or walks: there, it's the eye ) is the best of it. at: where they are in its own axes.
const mine = new Vector3();
function atTheGame( dt, id, { x, y, z }, ride ) {

	const up = y - HALLS[ id ].level, into = insideOf( id, x, up, z ), { crowd } = halls;
	game.step( dt, into < 0 ? null : { x, z, up: ride ? up - 0.5 : 0, speed: ride?.speed ?? 0 } );
	const door = Math.min( ...INSIDE[ id ].doors.map( ( [ a, b ] ) => Math.hypot( x - a, z - b ) ) );
	crowd.near = into < 0 ? 0.12 * MathUtils.smoothstep( 40 - door, 0, 40 ) : 0.16 + 0.84 * MathUtils.smoothstep( into, 6, 42 );
	crowd.loud = game.loud;

}

/** One put on the map: its model, turned and stood where it goes. It's only drawn from close by: from the street all that shows of it is its doorways. */
export function openHall( model, id ) { standing.add( { model, id, seen: false, age: 0 } ); }

const here = new Vector3(), share = into => into < 0 ? 0 : MathUtils.smoothstep( into, 1, 14 );
// Nobody expects to be let in: said once a hall, on the way past one of its open doors (and under way: a drive can start by one, behind the loading game).
const told = new Set(), CALL = 'Doors open: drive in!', CALL_AT = 38;
/** Every frame, once the ride and the camera are where they'll be drawn. ride: { east, north, y, heading (degrees), length, width }, or null when nobody's here. Gives what to tell the driver, when there's something. */
export function updateHalls( dt, { scene, camera, ride = null } ) {

	let call = null;
	clock.value = ( clock.value + dt ) % 3600;
	halls.ride = halls.eye = 0;
	halls.glazed = false;
	halls.crowd.near = 0;
	seaHole.size.value.set( 0, 0 );
	if ( ride && standing.size ) { const turn = ride.heading * Math.PI / 180; hallRide.at.value.set( - ride.east, ride.y, ride.north, 0 ); hallRide.way.value.set( - Math.sin( turn ), Math.cos( turn ), ( ride.length ?? 4.4 ) / 2, ( ride.width ?? 1.8 ) / 2 ); } else hallRide.at.value.y = - 1e4;
	for ( const hall of standing ) {

		const { model, id } = hall;
		let root = model;
		while ( root.parent ) root = root.parent;
		if ( root !== scene ) { hall.age += dt; if ( hall.seen || hall.age > 120 ) standing.delete( hall ); continue; }
		hall.seen = true;
		const { level, under, seen: [ sx, sz, far ] = [ 0, 0, 190 ] } = HALLS[ id ], eye = model.worldToLocal( here.copy( camera.position ) );
		model.visible = Math.hypot( eye.x - sx, eye.z - sz ) < far;
		if ( under && model.visible ) { const { x, z } = model.position, turn = model.rotation.y; seaHole.at.value.set( x, z, Math.cos( turn ), - Math.sin( turn ) ); seaHole.size.value.set( ...under ); }
		const seen = share( insideOf( id, eye.x, eye.y - level, eye.z ) );
		if ( seen > halls.eye ) { halls.eye = seen; halls.id = id; }
		if ( underGlass( id, eye, level ) ) halls.glazed = true;
		if ( id === 'garden-hall' && model.visible ) atTheGame( dt, id, ride ? model.worldToLocal( mine.set( - ride.east, ride.y + 0.5, ride.north ) ) : mine.copy( eye ), ride );
		if ( ! ride ) continue;
		model.worldToLocal( here.set( - ride.east, ride.y + 0.5, ride.north ) );
		const into = insideOf( id, here.x, here.y - level, here.z );
		halls.ride = Math.max( halls.ride, share( into ) );
		if ( underGlass( id, here, level ) ) halls.glazed = true;
		if ( into >= 0 ) told.add( id );
		else if ( ! told.has( id ) && Math.abs( ride.speed ?? 9 ) > 2 && Math.abs( here.y - level - ( INSIDE[ id ].street ?? 0 ) ) < 4 && INSIDE[ id ].doors.some( ( [ x, z ] ) => Math.hypot( here.x - x, here.z - z ) < CALL_AT ) ) { told.add( id ); call = CALL; }

	}

	return call;

}

/** After the clock's light for the frame: what's lit by the scene's own (the ride, the people) is in there too, in the lamps' light and not the sky's. */
export function hallsLight( { lights, scene, night } ) {

	const { eye } = halls;
	if ( eye <= 0 ) return;
	const { lamps, warm, bright = 1.55 } = HALLS[ halls.id ];
	lights.hemisphere.color.lerp( lamps, eye * warm );
	lights.hemisphere.intensity = MathUtils.lerp( lights.hemisphere.intensity, bright, eye );
	lights.sun.intensity *= 1 - eye * ( 0.4 + 0.6 * night );
	scene.environmentIntensity = MathUtils.lerp( scene.environmentIntensity, 0.3, eye );

}

/** How high a hall's floor is over its model's foot, m. */
export const hallLevel = id => HALLS[ id ].level;
