// The light in the white station hall at the World Trade Center (halls.js draws it; scripts/blender/new_york_oculus.py is its model): daylight
// through the glass between its ribs, the sun through the slot of sky along its top and in stripes between the ribs, lamps along their
// feet after dark, in the day's own colours. Heights are from its marble floor, the street 8 m over it.
export const OCULUS = /* glsl */`
uniform vec3 hallHueA;
uniform vec3 hallHueB;
const float STREET = 8.0, GAP = 1.295;
const vec3 CLEAN = vec3( 1.0, 0.94, 0.85 );
float roundAt( float u ) { return sqrt( max( 1.0 - u * u / 3080.0, 0.0 ) ); }
float footAt( float u ) { return 2.0 + 15.6 * pow( roundAt( u ), 0.9 ); }
float ridgeAt( float u ) { return STREET + 8.5 + 19.5 * roundAt( u ); }
// How far out the glass between the ribs is, at a height: their own bend.
float wallAt( float u, float y ) {
	float w = footAt( u ), t = clamp( ( y - STREET ) / ( ridgeAt( u ) - STREET ), 0.0, 1.0 ), t2 = t * t, q = t * ( 0.76 + 0.24 * t2 * t2 * t2 ), o = 1.0 - q;
	return o * o * o * w + 3.0 * o * o * q * ( w + 1.2 ) + 3.0 * o * q * q * 0.72 * w + q * q * q * 2.1 - 0.9;
}
// Where a line from inside meets the hall's skin: feeling its way out, as far each time as there's sure to be room.
vec4 hallOut( vec3 p, vec3 d ) {
	float t = 0.0; vec3 q = p;
	for ( int i = 0; i < 14; i ++ ) {
		float side = wallAt( q.x, q.y ) - abs( q.z ), up = ridgeAt( q.x ) - q.y, room = min( max( side, 0.0 ) / ( abs( d.z ) + 0.35 ), max( up, 0.0 ) / ( abs( d.y ) + 0.15 ) );
		t += min( room * 0.92, 14.0 ); q = p + d * t;
	}
	return vec4( q, t );
}
// How much of the way between two ribs is clear at a spot on the skin, looking along d: 1 all of it.
float betweenRibs( vec3 q, vec3 d, float soft ) {
	float f = abs( fract( ( q.x + 50.5 ) / GAP + 0.5 ) - 0.5 ) * GAP, shut = 0.17 + 0.5 * abs( d.x ) / max( length( d.yz ), 0.05 );
	return mix( smoothstep( - soft, soft, f - shut ), clamp( 1.0 - shut / ( GAP * 0.5 ), 0.0, 1.0 ), smoothstep( 0.25, 0.8, soft ) );
}

float hallSun( vec3 p, vec3 d, float blur ) {
	if ( d.y < 0.03 ) return 0.0;
	vec4 q = hallOut( p, d );
	float soft = 0.05 + q.w * blur, top = ridgeAt( q.x );
	float slot = smoothstep( - soft, soft, 1.15 - abs( p.z + d.z * ( top - p.y ) / d.y ) );
	if ( q.y < STREET + 1.2 || abs( q.x ) > 50.0 ) return slot;
	return max( slot, betweenRibs( q.xyz, d, soft ) * 0.62 * smoothstep( - 0.6, 1.2, top - 1.2 - q.y ) );
}

vec3 hallLight( vec3 p, vec3 n ) {
	vec3 sky = daySky();
	float high = p.y - STREET, wide = footAt( p.x ), out_ = abs( p.z ) / wide;
	// The sky's light comes from all along both sides over the street, most from the slot; little of it gets in under the storey between.
	float under = smoothstep( 0.80, 1.0, out_ ) * smoothstep( 0.6, - 0.4, high ), deep = smoothstep( 30.0, 0.0, abs( high - 9.0 ) );
	vec3 e = sky * ( 0.62 + 0.10 * n.y + 0.26 * deep ) * ( 1.0 - 0.62 * under );
	vec2 to = vec2( - p.z, ridgeAt( p.x ) - p.y ); float d = length( to ) + 0.01;
	e += sky * 4.0 * max( dot( n.zy, to / d ) * 0.9 + 0.1, 0.0 ) / ( 5.0 + d );
	// Its own lamps: along the foot of the ribs, shining up them, and down under the beam and the storey between.
	float dark = cityDark;
	float beam = max( 0.0, high );
	vec3 hue = mix( hallHueA, hallHueB, smoothstep( 0.35, 0.65, abs( fract( p.x / 41.4 + 0.5 ) - 0.5 ) * 2.0 ) );
	e += mix( CLEAN, hue, 0.72 * smoothstep( 1.5, 7.0, high ) ) * dark * step( 0.01, high ) * 1.5 / ( 1.0 + beam * 0.075 ) * ( 0.55 + 0.45 * out_ );
	float side = p.z < 0.0 ? - 1.0 : 1.0;
	e += CLEAN * ( 0.30 + 0.30 * dark ) * ( 0.75 + 0.25 * n.y );
	if ( high < 1.0 ) {
		vec2 at = vec2( side * ( wide - 2.0 ), 7.1 ) - p.zy, low = vec2( side * ( wide - 2.4 ), 3.4 ) - p.zy;
		e += CLEAN * ( 1.1 * lampOn( vec3( 0.0, at.y, at.x ), n, 2.5 ) * 6.0 + 0.9 * lampOn( vec3( 0.0, low.y, low.x ), n, 1.6 ) * 4.0 );
		// (What comes out of the shops, on the floor before them.)
		e += vec3( 1.0, 0.80, 0.56 ) * 0.30 * exp( - max( wide + 2.0 - abs( p.z ), 0.0 ) / 3.0 );
	}
	return e;
}

// The sheet of sun that hangs from the slot along the top.
float hallShafts( vec3 p, vec3 r, float far ) {
	vec3 d = vSun;
	if ( d.y < 0.08 ) return 0.0;
	vec3 in_ = mix( r, vec3( 1e-5 ), lessThan( abs( r ), vec3( 1e-5 ) ) ), a = ( vec3( - 49.0, 0.0, - 17.0 ) - p ) / in_, b = ( vec3( 49.0, 34.0, 17.0 ) - p ) / in_, near = min( a, b ), away = max( a, b );
	float s0 = max( 0.0, max( near.x, max( near.y, near.z ) ) ), s1 = min( far, min( away.x, min( away.y, away.z ) ) );
	if ( s1 <= s0 ) return 0.0;
	float lean = d.z / d.y, z = p.z + lean * ( 33.0 - p.y ), v = r.z - lean * r.y;
	if ( abs( v ) < 1e-4 ) return abs( z ) < 1.15 ? s1 - s0 : 0.0;
	vec2 cut = ( vec2( - 1.15, 1.15 ) - z ) / v;
	return max( min( s1, max( cut.x, cut.y ) ) - max( s0, min( cut.x, cut.y ) ), 0.0 ) * 1.6;
}

vec3 hallMirror( vec3 p, vec3 r ) {
	vec3 sky = daySky();
	vec4 q = hallOut( p, r );
	float soft = 0.05 + q.w * 0.02, high = q.y - STREET;
	vec3 white = vec3( 0.86 ) * ( sky * 0.85 + CLEAN * 0.3 + mix( CLEAN, mix( hallHueA, hallHueB, 0.5 ), 0.6 ) * cityDark * 0.9 / ( 1.0 + max( high, 0.0 ) * 0.075 ) );
	if ( abs( q.x ) > 49.0 ) return white * 0.9;
	if ( high < 1.2 ) {
		// The posts, and the shops' light between them, a storey over a storey.
		float post = 1.0 - smoothstep( 0.2 - soft, 0.24 + soft, abs( fract( ( q.x + 50.5 ) / 2.59 + 0.5 ) - 0.5 ) * 2.59 ), edge = max( smoothstep( 0.35 + soft, 0.2, abs( q.y - 3.8 ) ), smoothstep( - 1.0, - 0.7, high ) );
		return mix( vec3( 1.0, 0.76, 0.48 ) * 0.72, white * 0.95, clamp( max( post, edge ), 0.0, 1.0 ) );
	}
	float pane = betweenRibs( q.xyz, r, soft ), slot = smoothstep( - soft, soft, 1.15 - abs( q.z ) ) * smoothstep( 3.0, 1.0, ridgeAt( q.x ) - q.y );
	return mix( white, sky * 1.7 + vec3( 0.02, 0.03, 0.05 ), max( pane * 0.85, slot ) );
}
`;
