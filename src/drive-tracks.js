import { BufferAttribute, BufferGeometry, CustomBlending, DstColorFactor, HalfFloatType, Matrix3, Mesh, ShaderMaterial, SrcColorFactor, Vector3 } from 'three';

// Tyre tracks on the far worlds' dust (World Drive's Moon, Mars, Vesta, Ceres: drive.js lays them
// where worlds.js gives a `surface`): a strip pressed into the ground behind each rear wheel, a
// segment every STEP m, darker and wider while it slides, fading out over the surface's `life` s
// (longer where there's no air to blow them away). Each wheel's strip is a ring of at most
// MOST × detail segments, the oldest given up for the newest, all in one mesh laid in `root`: the
// group that moves with the ground, so a track stays where it was laid as the frame follows the car.
//
// Each strip is drawn as a groove, not a flat stripe (since 2026-12-07; one shade of the dust before):
// across it, a pressed floor with a faint tread, a wall either side lit or shadowed by where the sun
// is (the scene's DirectionalLight), and a low lip of pushed-up dust along each edge. It's drawn as a
// "2× multiply" over the ground (the colour it writes, times two, times what's there), so it only
// lightens or darkens the ground's own colour and grit: the ground shows through every part of it.
//
// On the Earth (`skid`, since 2026-12-09) they're skid marks instead: no groove, just a soft-edged
// band of rubber streaks that darkens whatever is under it by the same multiply, so it comes out near
// black on asphalt, grey on pale concrete and a darker, scuffed shade on grass or dirt, whatever
// colour the map's ground is there. Laid only while the tyres scrub (drive.js), and they stay.

const STEP = 0.4;
const MOST = 1500;
// How strong a track is: this much, plus `dark` (0..1, how hard it slides) times DARKER.
const ALPHA = 0.7;
const DARKER = 0.3;
// The strip drawn is this much wider than the tyre's, for the lips either side.
const LIPS = 1.6;
// Lifted off the ground (m), so it isn't lost in it.
const LIFT = 0.02;
// Skid marks: the band as wide as the tyre (no lips), lifted a little more over the map's bumpier
// ground, and darkening it by up to this much where it's laid hardest.
const SKID_LIFT = 0.05;
const SKID_DARK = 0.65;
// (A touch wider than the tyre: the rubber smears as it scrubs sideways.)
const SKID_WIDE = 1.3;
// On the Earth's open ground (`grounds`) a groove is its own in each: pressed deep and blue in snow, a flat band in sod that's torn
// to the earth where it slides, a rut in dirt with the tread in it. Each one's number for the shader, and how much wider than the tyre.
const GROUNDS = { snow: [ 1, 1.5 ], sod: [ 2, 1.05 ], dirt: [ 3, 1.15 ] };
// How often (s) the fading is repainted.
const REPAINT = 0.1;

const _side = new Vector3();
const _dir = new Vector3();
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _d = new Vector3();
const _n = new Matrix3();

// The groove's shading. Per point: across (-1 one edge, 1 the other), along (m down the track, for the
// tread), the ground's up and the strip's side (in root's frame), and its strength (0 gone). Each
// part's brightness is how lit its slope is next to flat ground's, so the sun lights one wall and
// shades the other; written as half that (0.5 changes nothing under the 2× multiply). (With the
// logarithmic depth buffer's chunks, as the page's renderer has one: without them the ground hid it.)
const VERTEX = `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float across;
attribute float along;
attribute float strength;
attribute vec3 up;
attribute vec3 side;
#ifdef GROUNDS
attribute float ground;
flat varying float vGround;
#endif
varying float vAcross;
varying float vAlong;
varying float vStrength;
varying vec3 vUp;
varying vec3 vSide;
varying float vFar;
void main() {
	vAcross = across;
	vAlong = along;
	vStrength = strength;
	#ifdef GROUNDS
	vGround = ground;
	#endif
	vUp = normalize( mat3( modelMatrix ) * up );
	vSide = normalize( mat3( modelMatrix ) * side );
	vec4 seen = modelViewMatrix * vec4( position, 1.0 );
	vFar = - seen.z;
	gl_Position = projectionMatrix * seen;
	#include <logdepthbuf_vertex>
}`;
const FRAGMENT = `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 sun;
uniform float gamma;
varying float vAcross;
varying float vAlong;
varying float vStrength;
varying vec3 vUp;
varying vec3 vSide;
varying float vFar;
#ifdef GROUNDS
flat varying float vGround;
float trackHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float trackNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( trackHash( i ), trackHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( trackHash( i + vec2( 0.0, 1.0 ) ), trackHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
#endif
float lit( vec3 n ) {
	return ( max( dot( normalize( n ), sun ), 0.0 ) + 0.25 ) / ( max( dot( vUp, sun ), 0.0 ) + 0.25 );
}
// The groove's height across it (0 the middle, 1 the edge): sunk at the middle, rising softly up its
// walls to a low lip of pushed-up dust, and level with the ground at the edge.
float sunk( float x ) {
	return 1.0 - smoothstep( 0.22, 0.62, x );
}
float rise( float x ) {
	float d = ( x - 0.7 ) / 0.15;
	return - sunk( x ) + 0.35 * exp( - d * d );
}
void main() {
	#include <logdepthbuf_fragment>
	float strength = vStrength;
	#ifdef FADE_F
	strength *= 1.0 - smoothstep( FADE_F * 0.4, FADE_F, vFar );
	#endif
	if ( strength <= 0.001 ) discard;
	float x = abs( vAcross );
	#ifdef SKID
	// Rubber: a band, soft at its edges, of fine streaks along it (where the tread's ribs scrubbed),
	// patchy down its length as the tyre's weight came and went.
	float band = 1.0 - smoothstep( 0.6, 1.0, x );
	float streaks = 0.75 + 0.25 * sin( vAcross * 23.0 + sin( vAcross * 7.0 ) * 2.0 );
	float patchy = 0.8 + 0.2 * sin( vAlong * 1.7 + sin( vAlong * 0.43 ) * 3.0 );
	float dark = clamp( strength * SKID_DARK_F * band * streaks * patchy, 0.0, 0.85 );
	gl_FragColor = vec4( vec3( 0.5 * pow( 1.0 - dark, gamma ) ), 1.0 );
	return;
	#endif
	float s = sign( vAcross );
	#ifdef GROUNDS
	if ( vGround > 0.5 ) {
		// (How hard it slid here, back out of its strength.)
		float slid = clamp( ( vStrength - 0.7 ) / 0.3, 0.0, 1.0 ), rough = trackNoise( vec2( vAcross * 4.0, vAlong * 5.0 ) ), h = 0.02;
		// Its edges wander, as soft ground's do.
		float w = x + ( trackNoise( vec2( s * 7.0, vAlong * 2.2 ) ) - 0.5 ) * ( vGround > 2.5 ? 0.14 : 0.22 ), tilt = ( rise( w + h ) - rise( max( w - h, 0.0 ) ) ) / ( w + h - max( w - h, 0.0 ) );
		float in_ = sunk( w ), ribs = smoothstep( 0.3, 0.55, abs( fract( vAlong * 4.0 + x * 1.3 ) - 0.5 ) * 2.0 );
		vec3 c;
		if ( vGround < 1.5 ) {
			// Deep: one wall in blue shade, the other bright, the floor pressed smooth with the tread in it, crumbs along the lips.
			c = vec3( lit( vUp - s * vSide * tilt * 0.42 ) ) * mix( vec3( 1.0 ), vec3( 0.72, 0.80, 0.91 ) * ( 1.0 - 0.10 * ribs * ( 1.0 - slid ) ), in_ );
			c *= 1.0 + 0.12 * ( rough - 0.5 ) * ( 1.0 - in_ );
		} else if ( vGround < 2.5 ) {
			// The blades laid flat, paler and streaked along; torn out where it slid, brown with crumbs of earth.
			float flat_ = 1.0 - smoothstep( 0.5, 0.95, w ), streak = trackNoise( vec2( vAcross * 9.0, vAlong * 0.8 ) ), torn = smoothstep( 0.25, 0.7, slid + ( rough - 0.5 ) * 0.7 );
			c = mix( vec3( 1.0 ), mix( vec3( 0.80, 0.84, 0.66 ) * ( 0.82 + 0.36 * streak ), vec3( 0.60, 0.40, 0.33 ) * ( 0.75 + 0.5 * rough ), torn ), flat_ );
		} else {
			// A rut: its floor damp and dark with the tread across it, loose stuff pushed up pale along both sides.
			c = vec3( lit( vUp - s * vSide * tilt * 0.30 ) ) * mix( vec3( 1.0 ), vec3( 0.74, 0.69, 0.63 ) * ( 1.0 - 0.16 * ribs * ( 1.0 - slid ) ), in_ );
			c *= 1.0 + 0.24 * ( trackNoise( vec2( vAcross * 9.0, vAlong * 12.0 ) ) - 0.5 );
		}
		c = clamp( mix( vec3( 1.0 ), c, min( 1.0, strength * 1.2 ) * ( 1.0 - smoothstep( 0.9, 1.0, x ) ) ), 0.15, 1.7 );
		gl_FragColor = vec4( 0.5 * pow( c, vec3( gamma ) ), 1.0 );
		return;
	}
	#endif
	// Its slope, outward, lights it: a wall facing the sun brighter, the other in shade.
	float e = 0.02;
	float slope = ( rise( x + e ) - rise( max( x - e, 0.0 ) ) ) / ( x + e - max( x - e, 0.0 ) );
	float shade = lit( vUp - s * vSide * slope * 0.18 );
	// The floor pressed firmer, a little darker, with a faint tread of chevrons.
	float tread = smoothstep( 0.35, 0.5, abs( fract( vAlong * 3.0 + x * 1.2 ) - 0.5 ) * 2.0 );
	shade *= 1.0 - sunk( x ) * ( 0.12 + 0.06 * tread );
	shade = clamp( mix( 1.0, shade, strength ), 0.2, 1.7 );
	gl_FragColor = vec4( vec3( 0.5 * pow( shade, gamma ) ), 1.0 );
}`;

// root: the group to lay them in; life: s a track lasts; colour: the dust's, the track a shade of it;
// detail: the share of MOST segments kept (fewer on a phone); skid: the Earth's skid marks (above),
// not a groove in dust; lift: how far (m) off the ground; fade: gone by
// this far (m) from the camera (a city's haze, which they'd otherwise darken), or null; grounds: whether it's told what it's in (GROUNDS).
export function createTyreTracks( root, { life, colour, detail = 1, skid = false, lift: raised = skid ? SKID_LIFT : LIFT, fade = null, grounds = false } ) {

	const most = Math.max( 1, Math.round( MOST * detail ) );
	// Two wheels, each `most` segments of two triangles (6 points), with a colour and alpha each.
	const segments = most * 2;
	const points = segments * 6;
	const positions = new Float32Array( points * 3 );
	const acrosses = new Float32Array( points );
	const alongs = new Float32Array( points );
	const strengths = new Float32Array( points );
	const ups = new Float32Array( points * 3 );
	const sides = new Float32Array( points * 3 );
	const kinds = grounds ? new Float32Array( points ) : null;
	const geometry = new BufferGeometry();
	if ( kinds ) geometry.setAttribute( 'ground', new BufferAttribute( kinds, 1 ) );
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'across', new BufferAttribute( acrosses, 1 ) );
	geometry.setAttribute( 'along', new BufferAttribute( alongs, 1 ) );
	geometry.setAttribute( 'strength', new BufferAttribute( strengths, 1 ) );
	geometry.setAttribute( 'up', new BufferAttribute( ups, 3 ) );
	geometry.setAttribute( 'side', new BufferAttribute( sides, 3 ) );
	const material = new ShaderMaterial( {
		uniforms: { gamma: { value: 1 }, sun: { value: new Vector3( 0.4, 0.8, 0.45 ).normalize() } },
		vertexShader: VERTEX, fragmentShader: FRAGMENT,
		defines: {
			...skid ? { SKID: '', SKID_DARK_F: SKID_DARK.toFixed( 3 ) } : {},
			...grounds ? { GROUNDS: '' } : {},
			...fade ? { FADE_F: fade.toFixed( 1 ) } : {},
		},
		transparent: true, depthWrite: false, toneMapped: false,
		blending: CustomBlending, blendSrc: DstColorFactor, blendDst: SrcColorFactor,
		polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.name = skid ? 'skid-marks' : 'tyre-tracks';
	mesh.frustumCulled = false;
	mesh.renderOrder = 1;
	// The sun: the scene's first DirectionalLight, found once, its direction read each frame.
	let light;
	mesh.onBeforeRender = ( renderer, scene ) => {

		// (Multiplied over a picture still in linear light, City Drive's on a computer, a share looks much
		// weaker than over the screen's own colours: raised to match.)
		material.uniforms.gamma.value = renderer.getRenderTarget()?.texture.type === HalfFloatType ? 2.2 : 1;

		if ( light === undefined ) {

			light = null;
			scene.traverse( o => {

				if ( ! light && o.isDirectionalLight ) light = o;

			} );

		}

		if ( light ) material.uniforms.sun.value.subVectors( light.position, light.target.position ).normalize();

	};
	root.add( mesh );
	// (colour, the dust's, was the stripe's shade: the groove takes the ground's own now.)
	void colour;

	// Per wheel: its last point and edges, where its ring writes next, and each segment's age and
	// strength (age Infinity: none there).
	const wheels = [ 0, 1 ].map( n => ( {
		base: n * most, last: null, left: new Vector3(), right: new Vector3(), next: 0, along: 0,
		age: new Float32Array( most ).fill( Infinity ), strength: new Float32Array( most ),
	} ) );
	let live = 0;
	// How long (s) since the fade was last painted.
	let since = 0;

	// The edges of a track `width` wide at `at`, going `dir`, on ground facing `up`.
	function edges( at, dir, up, width, left, right ) {

		_side.crossVectors( dir, up ).normalize().multiplyScalar( width / 2 );
		left.copy( at ).addScaledVector( up, raised ).sub( _side );
		right.copy( at ).addScaledVector( up, raised ).add( _side );

	}

	function lay( wheel, at, up, width, dark, [ number, wide ] = [ 0, 1 ] ) {

		if ( ! wheel.last ) {

			wheel.last = at.clone();
			wheel.pending = true;
			return;

		}

		_dir.subVectors( at, wheel.last );
		if ( _dir.length() < STEP ) return;
		const step = _dir.length();
		_dir.normalize();
		const w = skid ? width * SKID_WIDE : width * ( 1 + dark * ( number ? 0.6 : 1 ) ) * LIPS * wide;
		// The first segment's start edges are worked out now, its way known.
		if ( wheel.pending ) {

			edges( wheel.last, _dir, up, w, wheel.left, wheel.right );
			wheel.pending = false;

		}

		edges( at, _dir, up, w, _c, _d );
		const n = wheel.next;
		const s = wheel.base + n;
		const p = s * 18;
		const from = wheel.along;
		const to = from + step;
		// (left, right, new left) and (right, new right, new left).
		const corners = [ [ wheel.left, - 1, from ], [ wheel.right, 1, from ], [ _c, - 1, to ], [ wheel.right, 1, from ], [ _d, 1, to ], [ _c, - 1, to ] ];
		_side.crossVectors( _dir, up ).normalize();
		for ( const [ k, [ v, across, along ] ] of corners.entries() ) {

			positions[ p + k * 3 ] = v.x;
			positions[ p + k * 3 + 1 ] = v.y;
			positions[ p + k * 3 + 2 ] = v.z;
			acrosses[ s * 6 + k ] = across;
			if ( kinds ) kinds[ s * 6 + k ] = number;
			// (Kept small, for the shader's precision: the tread repeats every third of a metre.)
			alongs[ s * 6 + k ] = along % 300;
			ups[ p + k * 3 ] = up.x;
			ups[ p + k * 3 + 1 ] = up.y;
			ups[ p + k * 3 + 2 ] = up.z;
			sides[ p + k * 3 ] = _side.x;
			sides[ p + k * 3 + 1 ] = _side.y;
			sides[ p + k * 3 + 2 ] = _side.z;

		}

		// A segment straddling the wrap starts afresh rather than smearing the tread.
		if ( to % 300 < from % 300 ) for ( let k = 0; k < 6; k ++ ) alongs[ s * 6 + k ] = corners[ k ][ 2 ] - from;
		wheel.along = to % 300;

		if ( wheel.age[ n ] === Infinity ) live ++;
		wheel.age[ n ] = 0;
		// (A skid mark as dark as it scrubbed hard: a light scuff of wheelspin, a drift's full black.)
		wheel.strength[ n ] = skid ? 0.4 + 0.6 * dark : ALPHA + DARKER * dark;
		wheel.next = ( n + 1 ) % most;
		// Only this segment sent to the GPU, not the whole ring.
		colour( s, wheel.strength[ n ] );
		for ( const [ name, size ] of [ [ 'position', 18 ], [ 'up', 18 ], [ 'side', 18 ] ] ) geometry.attributes[ name ].addUpdateRange( p, size );
		for ( const name of kinds ? [ 'across', 'along', 'ground' ] : [ 'across', 'along' ] ) geometry.attributes[ name ].addUpdateRange( s * 6, 6 );
		if ( kinds ) geometry.attributes.ground.needsUpdate = true;
		for ( const name of [ 'position', 'up', 'side', 'across', 'along', 'strength' ] ) geometry.attributes[ name ].needsUpdate = true;
		wheel.left.copy( _c );
		wheel.right.copy( _d );
		wheel.last.copy( at );

	}

	// Segment s's six points' strength (0: gone).
	function colour( s, alpha ) {

		for ( let k = 0; k < 6; k ++ ) strengths[ s * 6 + k ] = alpha;
		geometry.attributes.strength.addUpdateRange( s * 6, 6 );

	}

	function paint() {

		for ( const wheel of wheels ) {

			for ( let n = 0; n < most; n ++ ) {

				const age = wheel.age[ n ];
				colour( wheel.base + n, age === Infinity ? 0 : wheel.strength[ n ] * Math.max( 0, 1 - age / life ) );

			}

		}

		// (All of it: whatever single segments were waiting go with it.)
		geometry.attributes.strength.clearUpdateRanges();
		geometry.attributes.strength.needsUpdate = true;
		since = 0;

	}

	return {
		life,
		skid,
		mesh,
		// Each frame on the ground: the rear wheels' contact points and the ground's up (in `root`'s
		// frame), the tyres' width (m), and how hard it's sliding (0..1). A two-wheeler gives its one
		// rear wheel's as `left` and null for `right`: one track, not two.
		// ground: 'snow', 'sod' or 'dirt', where it's told.
		add( left, right, up, width, dark = 0, ground = null ) {

			lay( wheels[ 0 ], _a.copy( left ), up, width, dark, GROUNDS[ ground ] );
			if ( right ) lay( wheels[ 1 ], _b.copy( right ), up, width, dark, GROUNDS[ ground ] );

		},
		// The frame moved by `matrix` (in root's frame: the asteroids' recentre): every track and the
		// wheels' last points carried with it.
		transform( matrix ) {

			geometry.attributes.position.applyMatrix4( matrix );
			_n.getNormalMatrix( matrix );
			geometry.attributes.up.applyNormalMatrix( _n );
			geometry.attributes.side.applyNormalMatrix( _n );
			for ( const name of [ 'position', 'up', 'side' ] ) {

				geometry.attributes[ name ].clearUpdateRanges();
				geometry.attributes[ name ].needsUpdate = true;

			}
			for ( const wheel of wheels ) {

				wheel.last?.applyMatrix4( matrix );
				wheel.left.applyMatrix4( matrix );
				wheel.right.applyMatrix4( matrix );

			}

		},
		// Off the ground: the next track starts afresh where it comes down.
		lift() {

			for ( const wheel of wheels ) wheel.last = null;

		},
		update( dt ) {

			// Nothing laid, nothing to fade: no work (standing still, or not on the dust); and where they
			// never fade (no air), none ever.
			if ( live === 0 || life === Infinity ) return;
			// (One going, painted at once: with none left there'd be no later paint to clear it.)
			let gone = false;
			for ( const wheel of wheels ) {

				for ( let n = 0; n < most; n ++ ) {

					if ( wheel.age[ n ] === Infinity ) continue;
					wheel.age[ n ] += dt;
					if ( wheel.age[ n ] >= life ) {

						wheel.age[ n ] = Infinity;
						live --;
						gone = true;

					}

				}

			}

			// Repainted only a few times a second as they fade, or at once for a new segment.
			since += dt;
			if ( gone || since >= REPAINT ) paint();

		},
		clear() {

			for ( const wheel of wheels ) {

				wheel.age.fill( Infinity );
				wheel.last = null;
				wheel.next = 0;

			}

			live = 0;
			paint();

		},
		dispose() {

			mesh.removeFromParent();
			geometry.dispose();
			material.dispose();

		},
		// How many segments each wheel's track has now.
		get count() {

			return live / 2;

		},
	};

}
