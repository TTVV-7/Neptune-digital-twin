import { CustomBlending, OneFactor, ZeroFactor, BufferAttribute, BufferGeometry, Matrix3, Matrix4, Points, ShaderMaterial, Vector3 } from 'three';
import { now } from './daylight.js';
import { sunDirection } from './sun-rules.js';
import { swarmCount, swarmElements, swarmBase } from './swarm-rules.js';
import { gmst } from './swarm-gmst.js';
import { drawRatio } from './pixels.js';

// Every working satellite on the globe (docs/world-drive.md, "The night sky: satellites and the
// aurora"): the ~17,000 CelesTrak follows (two thirds of them Starlink), from the Worker's GET
// /api/satellites/all (sky-feeds.js's swarmOf), each a faint point of light where it really is, going
// round. satellites.js still draws the ~160 bright ones and the stations (flown with SGP4, named); this
// is the crowd round them, on the globe only (from the ground most of these are too faint to see).
// Flown on the GPU so a phone keeps up: once a minute each satellite's orbit is set (swarm-rules.js:
// its mean elements carried on to then with the Earth's J2 pull), and every frame the vertex shader
// moves it along that orbit (Kepler's equation) and turns it with the Earth. Lit by the sun up there,
// a soft white; in the Earth's shadow, a dim blue; behind the Earth, not drawn. Off with the pause
// menu's "Live night sky" switch, as the bright ones are.

// The elements are asked for again after this long (s), or after nothing came back, AGAIN_EMPTY.
const ASK = 6 * 3600;
const AGAIN_EMPTY = 10 * 60;
// The orbits are set afresh this often (s).
const BASE_EVERY = 60;
const TEST = import.meta.env?.DEV ? window.worldDriveSkyTest ?? null : null;

// scene; earth: the Earth's group (its frame, the ellipsoid's); camera; legend: the globe's legend's
// satellites element (its count written in), or null.
export function createSatelliteSwarm( { scene, earth, camera, legend = null } ) {

	const geometry = new BufferGeometry();
	const material = new ShaderMaterial( {
		uniforms: {
			ratio: { value: 1 },
			// Minutes since the orbits were set.
			t: { value: 0 },
			toEcf: { value: new Matrix3() },
			earthKm: { value: new Matrix4() },
			camEcf: { value: new Vector3() },
			camWorld: { value: new Vector3() },
			sun: { value: new Vector3() },
			reach: { value: 1e9 },
			size: { value: 1 },
		},
		vertexShader: `
			attribute vec3 p;
			attribute vec3 q;
			// a (km), e, mean anomaly when set (rad), mean motion (rad/min)
			attribute vec4 orbit;
			uniform float ratio, t, reach, size;
			uniform mat3 toEcf;
			uniform mat4 earthKm;
			uniform vec3 camEcf, camWorld, sun;
			varying vec3 vColour;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				float a = orbit.x, e = orbit.y;
				float M = orbit.z + orbit.w * t;
				float E = M + e * sin( M );
				for ( int k = 0; k < 5; k ++ ) E -= ( E - e * sin( E ) - M ) / ( 1.0 - e * cos( E ) );
				vec3 r = toEcf * ( p * ( a * ( cos( E ) - e ) ) + q * ( a * sqrt( 1.0 - e * e ) * sin( E ) ) );
				// Behind the Earth from the camera: not drawn.
				vec3 v = r - camEcf;
				float s = clamp( - dot( camEcf, v ) / dot( v, v ), 0.0, 1.0 );
				if ( length( camEcf + s * v ) < 6360.0 ) {
					gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
					gl_PointSize = 0.0;
					return;
				}
				float d = dot( r, sun );
				bool lit = d >= 0.0 || length( r - d * sun ) > 6371.0;
				vColour = lit ? vec3( 0.66, 0.66, 0.62 ) : vec3( 0.13, 0.17, 0.28 );
				vec3 world = ( earthKm * vec4( r, 1.0 ) ).xyz;
				vec3 to = world - camWorld;
				float far = length( to );
				if ( far > reach ) world = camWorld + to * ( reach / far );
				gl_Position = projectionMatrix * viewMatrix * vec4( world, 1.0 );
				gl_PointSize = size * ( lit ? 1.0 : 0.75 ) * ratio * 3.0;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			varying vec3 vColour;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				float d = length( gl_PointCoord - 0.5 ) * 2.0;
				float a = exp( - d * d * 9.0 );
				if ( a < 0.02 ) discard;
				gl_FragColor = vec4( vColour * a, 1.0 );
			}`,
		transparent: true, depthWrite: false,
		// Light added to what's behind, the canvas's alpha left as it was (as satellites.js's).
		blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );
	const points = new Points( geometry, material );
	points.frustumCulled = false;
	points.name = 'satellite-swarm';
	points.renderOrder = 1;

	// The satellites' elements (swarm-rules.js's swarmElements), and the arrays the orbits go in.
	let elements = null;
	let arrays = null;
	let asking = false;
	let nextAsk = 0;
	let clock = 0;
	let baseAt = null;

	async function ask() {

		asking = true;
		let got = null;
		try {

			const answer = TEST?.swarm ?? await fetch( '/api/satellites/all', { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );
			got = answer && swarmElements( answer );
			if ( got?.count ) {

				elements = got;
				const n = got.count;
				arrays = { p: new Float32Array( n * 3 ), q: new Float32Array( n * 3 ), orbit: new Float32Array( n * 4 ) };
				geometry.setAttribute( 'p', new BufferAttribute( arrays.p, 3 ) );
				geometry.setAttribute( 'q', new BufferAttribute( arrays.q, 3 ) );
				geometry.setAttribute( 'orbit', new BufferAttribute( arrays.orbit, 4 ) );
				// (three.js draws as many as its position attribute holds: one, unused, of the same count.)
				geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( n * 3 ), 3 ) );
				geometry.setDrawRange( 0, n );
				baseAt = null;
				if ( legend ) legend.textContent = `${ swarmCount( n ) } satellites`;

			}

		} catch {

			got = null;

		}

		asking = false;
		nextAsk = clock + ( got?.count ? ASK : AGAIN_EMPTY );

	}

	const _inverse = new Matrix4();
	const _scale = new Matrix4().makeScale( 1000, 1000, 1000 );
	const _cam = new Vector3();

	return {

		points,

		// Every frame. dt (s); on: whether to show them (the globe of the Earth, the switch on).
		update( dt, { on } ) {

			clock += dt;
			if ( ! on ) {

				if ( points.parent ) points.removeFromParent();
				return;

			}

			if ( ! asking && clock >= nextAsk ) ask();
			if ( ! elements ) return;
			if ( ! points.parent ) scene.add( points );
			const ms = now();
			if ( baseAt === null || ms - baseAt > BASE_EVERY * 1000 || ms < baseAt ) {

				baseAt = ms;
				swarmBase( elements, ms, arrays );
				for ( const name of [ 'p', 'q', 'orbit' ] ) geometry.attributes[ name ].needsUpdate = true;

			}

			const u = material.uniforms;
			u.t.value = ( ms - baseAt ) / 60e3;
			// The Earth's turn (the sidereal time's angle): the inertial frame into the Earth's.
			const g = gmst( ms );
			const [ c, s ] = [ Math.cos( g ), Math.sin( g ) ];
			u.toEcf.value.set( c, s, 0, - s, c, 0, 0, 0, 1 );
			earth.updateMatrixWorld();
			camera.updateMatrixWorld();
			u.earthKm.value.multiplyMatrices( earth.matrixWorld, _scale );
			_cam.setFromMatrixPosition( camera.matrixWorld );
			u.camWorld.value.copy( _cam );
			_inverse.copy( earth.matrixWorld ).invert();
			u.camEcf.value.copy( _cam ).applyMatrix4( _inverse ).divideScalar( 1000 );
			u.sun.value.fromArray( sunDirection( ms ) );
			u.reach.value = camera.far * 0.85;
			u.ratio.value = drawRatio();
			// (A phone's globe is small: its lights a little smaller.)
			u.size.value = window.innerWidth < 760 ? 0.8 : 1;

		},

		// For tests: how many there are, and whether they're drawn.
		get known() {

			return elements?.count ?? 0;

		},
		get drawn() {

			return points.parent ? geometry.drawRange.count : 0;

		},

	};

}
