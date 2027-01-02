// The sea's waves and the boats' wakes, as numbers (water.js draws them; the boats ride them). The sea
// is always rolling a little, more the harder it blows, up to a storm's; it lies down toward the shore,
// so nothing comes up over the land. A boat going leaves two ridges that open out behind it along the
// way it's been, which other boats rock over. The same sums are made here and in the water's shader.

// Each wave: its length (m), the way it runs (radians from +x toward +z), its share of the height.
export const WAVES = [
	[ 83, 0.62, 0.42 ],
	[ 47, 1.13, 0.28 ],
	[ 27, 0.12, 0.19 ],
	[ 14, 0.93, 0.11 ],
].map( ( [ long, way, share ] ) => {

	const k = Math.PI * 2 / long;
	return { k, x: Math.cos( way ), z: Math.sin( way ), share, turns: Math.sqrt( 9.81 * k ) };

} );

// The height (m) of the sea for a wind (m/s): what the waves' shares are shares of.
export const heightFor = wind => Math.min( 3.4, 0.2 + 0.0142 * wind * wind );
// Crests are sharper than troughs: ( 0.5 + 0.5 sin )^1.6, less its mean, twice over.
const SHARP = 1.6, MEAN = 0.79;
// How much of it there is by how far off the shore (m).
const ASHORE = 4, OPEN = 90;
const smooth = ( a, b, v ) => { const t = Math.min( 1, Math.max( 0, ( v - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
export const shoreShare = off => smooth( ASHORE, OPEN, off );

// The waves' height (m, about the sea's level) at a spot, at a time (s).
export function swellAt( x, z, time, height ) {

	let h = 0;
	for ( const w of WAVES ) {

		const s = 0.5 + 0.5 * Math.sin( w.k * ( w.x * x + w.z * z ) - w.turns * time );
		h += w.share * ( 2 * s ** SHARP - MEAN );

	}

	return h * height;

}

// Wakes: a trail of POINTS for each of TRAILS boats, newest first, one every EVERY s. Packed four
// numbers a point: where it was ( x, z ), how far its ridges have opened from there, and their height
// (negative: nothing joins here).
export const TRAILS = 3, POINTS = 16, EVERY = 0.5;
const LASTS = EVERY * ( POINTS - 1 );

export function createTrail() {

	let kept = [], since = 0, going = false;
	return {
		// Each frame: where the boat is, and how fast and how wide.
		update( time, x, z, speed, beam ) {

			const moving = Math.abs( speed ) > 1;
			const last = kept[ 0 ];
			// (Set down somewhere else: nothing joins the two.)
			if ( last && Math.hypot( x - last.x, z - last.z ) > 40 + Math.abs( speed ) * EVERY ) kept = [];
			since = time - ( kept[ 0 ]?.born ?? - Infinity );
			if ( since >= EVERY || moving !== going ) {

				kept.unshift( { x, z, born: time, speed: Math.abs( speed ), beam, gap: ! moving } );
				if ( kept.length > POINTS ) kept.length = POINTS;

			}

			going = moving;
			this.head = moving ? { x, z, born: time, speed: Math.abs( speed ), beam, gap: false } : null;

		},
		head: null,
		clear() { kept = []; this.head = null; },
		// Into `out` from `at` (POINTS * 4 numbers), as they are at `time`. Returns the box they can reach
		// ( [ x0, z0, x1, z1 ] ), or null with nothing to draw.
		pack( time, out, at = 0 ) {

			const points = this.head ? [ this.head, ...kept ] : kept;
			let box = null;
			for ( let i = 0; i < POINTS; i ++ ) {

				const p = points[ i ], k = at + i * 4;
				if ( ! p || p.gap || time - p.born > LASTS ) {

					out[ k ] = out[ k + 1 ] = out[ k + 2 ] = 0;
					out[ k + 3 ] = - 1;
					continue;

				}

				const age = Math.max( 0, time - p.born );
				const spread = p.beam * 0.5 + Math.min( 9, p.speed * 0.34 ) * age;
				// (It stands up in the first moments, and dies away.)
				const high = Math.min( 0.6, 0.035 * p.speed ) * Math.sqrt( p.beam / 2.4 ) * ( 0.35 + 0.65 * smooth( 0, 0.6, age ) ) * Math.exp( - age / 5 ) * ( 1 - age / LASTS );
				out[ k ] = p.x;
				out[ k + 1 ] = p.z;
				out[ k + 2 ] = spread;
				out[ k + 3 ] = high;
				const reach = spread + 6;
				box ??= [ Infinity, Infinity, - Infinity, - Infinity ];
				box[ 0 ] = Math.min( box[ 0 ], p.x - reach );
				box[ 1 ] = Math.min( box[ 1 ], p.z - reach );
				box[ 2 ] = Math.max( box[ 2 ], p.x + reach );
				box[ 3 ] = Math.max( box[ 3 ], p.z + reach );

			}

			return box;

		},
	};

}

// Across a wake, `off` m outside its ridge: the ridge, a trough inside it and a smaller ridge again.
const across = ( off, wide ) => {

	const e = off / wide;
	return Math.exp( - e * e ) - 0.55 * Math.exp( - ( e + 1.7 ) * ( e + 1.7 ) ) + 0.25 * Math.exp( - ( e + 3.4 ) * ( e + 3.4 ) );

};

// The wakes' height (m) at a spot, from packed trails; `skip`: a trail left out (a boat doesn't ride its own).
export function wakeAt( x, z, packed, skip = - 1 ) {

	let h = 0;
	for ( let trail = 0; trail < TRAILS; trail ++ ) {

		if ( trail === skip ) continue;
		let best = Infinity, spread = 0, high = 0;
		for ( let i = 0; i < POINTS - 1; i ++ ) {

			const a = ( trail * POINTS + i ) * 4, b = a + 4;
			if ( packed[ a + 3 ] < 0 || packed[ b + 3 ] < 0 ) continue;
			const dx = packed[ b ] - packed[ a ], dz = packed[ b + 1 ] - packed[ a + 1 ], long = dx * dx + dz * dz;
			const u = long > 0.01 ? Math.min( 1, Math.max( 0, ( ( x - packed[ a ] ) * dx + ( z - packed[ a + 1 ] ) * dz ) / long ) ) : 0;
			const d = Math.hypot( x - packed[ a ] - dx * u, z - packed[ a + 1 ] - dz * u );
			if ( d < best ) {

				best = d;
				spread = packed[ a + 2 ] + ( packed[ b + 2 ] - packed[ a + 2 ] ) * u;
				high = packed[ a + 3 ] + ( packed[ b + 3 ] - packed[ a + 3 ] ) * u;

			}

		}

		if ( best < Infinity ) h += high * across( best - spread, 0.8 + spread * 0.09 );

	}

	return h;

}

const f = v => v.toFixed( 5 );

// The shader's: waterSwell.x the sea's height, .y the time. swellOf() gives ( height, slope x, slope z ),
// leaving out of the slope the waves too short to see `far` m off; wakeOf() the wakes' the same way, and
// in .w how churned the water is there (for the foam).
export const GLSL = /* glsl */`
uniform vec2 waterSwell;
uniform vec4 waterWake[ ${ TRAILS * POINTS } ];
uniform vec4 waterWakeBox[ ${ TRAILS } ];
float swellShare( float off ) { return smoothstep( ${ f( ASHORE ) }, ${ f( OPEN ) }, off ); }
vec3 swellOf( vec2 p, float far ) {
	vec3 sum = vec3( 0.0 );
	float s, a;
${ WAVES.map( w => `	a = ${ f( w.k ) } * dot( vec2( ${ f( w.x ) }, ${ f( w.z ) } ), p ) - ${ f( w.turns ) } * waterSwell.y;
	s = 0.5 + 0.5 * sin( a );
	sum.x += ${ f( w.share ) } * ( 2.0 * pow( s, ${ f( SHARP ) } ) - ${ f( MEAN ) } );
	sum.yz += ${ f( w.share * SHARP * w.k ) } * pow( s, ${ f( SHARP - 1 ) } ) * cos( a ) * ( 1.0 - smoothstep( 20.0, 60.0, far * ${ f( w.k / ( Math.PI * 2 ) ) } ) ) * vec2( ${ f( w.x ) }, ${ f( w.z ) } );` ).join( '\n' ) }
	return sum * waterSwell.x;
}
vec4 wakeOf( vec2 p ) {
	vec4 sum = vec4( 0.0 );
	for ( int t = 0; t < ${ TRAILS }; t ++ ) {
		vec4 box = waterWakeBox[ t ];
		if ( p.x < box.x || p.y < box.y || p.x > box.z || p.y > box.w ) continue;
		float best = 1e9, spread = 0.0, high = 0.0;
		vec2 away = vec2( 0.0 );
		for ( int i = 0; i < ${ POINTS - 1 }; i ++ ) {
			vec4 a = waterWake[ t * ${ POINTS } + i ], b = waterWake[ t * ${ POINTS } + i + 1 ];
			if ( a.w < 0.0 || b.w < 0.0 ) continue;
			vec2 ab = b.xy - a.xy;
			float u = clamp( dot( p - a.xy, ab ) / max( dot( ab, ab ), 0.01 ), 0.0, 1.0 );
			vec2 q = p - a.xy - ab * u;
			float d = dot( q, q );
			if ( d < best ) { best = d; away = q; spread = mix( a.z, b.z, u ); high = mix( a.w, b.w, u ); }
		}
		if ( best >= 1e9 ) continue;
		float d = sqrt( best ), wide = 0.8 + spread * 0.09, e = ( d - spread ) / wide;
		float r1 = exp( - e * e ), r2 = exp( - ( e + 1.7 ) * ( e + 1.7 ) ), r3 = exp( - ( e + 3.4 ) * ( e + 3.4 ) );
		sum.x += high * ( r1 - 0.55 * r2 + 0.25 * r3 );
		sum.yz += high * ( - 2.0 / wide ) * ( r1 * e - 0.55 * r2 * ( e + 1.7 ) + 0.25 * r3 * ( e + 3.4 ) ) * away / max( d, 0.01 );
		// The foam: along the ridges while they're young, and the churned water between.
		sum.w += min( high * 5.0, 1.0 ) * ( r1 * exp( - spread / 9.0 ) + 0.9 * ( 1.0 - smoothstep( 0.4, 2.2, d ) ) * exp( - spread / 14.0 ) );
	}
	return sum;
}
`;
