import { CustomBlending, OneFactor, ZeroFactor, BufferAttribute, BufferGeometry, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Points, ShaderMaterial, Vector3 } from 'three';
import { now } from './daylight.js';
import { sunDirection } from './sun-rules.js';
import { bigness, lookAt, satelliteBright, satelliteWords, stationName, sunlit } from './sky-rules.js';

// The satellites really going over the Earth now (docs/world-drive.md, "The night sky: satellites and
// the aurora"), for everyone: the ~160 bright enough to see with the eye and the space stations, from
// CelesTrak's orbits (the Worker's GET /api/satellites, sky-feeds.js), flown here with satellite.js's
// SGP4, each a point of light where it really is. Like the real ones, they only show in a dark sky
// while the sun still lights them up there: an hour or two after sunset and before sunrise, and from
// space; in the Earth's shadow they go out. The ISS is the brightest. Far beyond the view's far plane
// (they're 400 km and more up), each is drawn along its way from the camera, just inside it; flying
// high enough, where it really is. The pause menu's "Live night sky" switch (shared with the aurora)
// turns them off. On the globe, every one of them is shown going round, the sunlit ones bright and
// those in the Earth's shadow dim, and the space stations named; each draws a fading trail of where
// it's been the last few minutes, so they read as going round.

// The orbits are asked for again after this long (s), or after nothing came back, AGAIN_EMPTY.
const ASK = 6 * 3600;
const AGAIN_EMPTY = 10 * 60;
// Each is worked out (SGP4) this often (s), and moved in a line between: 7.7 km/s bends nowhere near
// a pixel's worth over it.
const STEP = 2;
// A satellite's least and most size (px), and a dim one's least strength to be drawn or counted.
const SIZE = [ 2.2, 5 ];
const LEAST = 0.06;
// Counted on the chip over this height (degrees).
const COUNT_OVER = 10;
// On the globe: the trail's points, this far apart (s), so many.
const TRAIL_EVERY = 30;
const TRAIL_POINTS = 10;
const TEST = import.meta.env?.DEV ? window.worldDriveSkyTest ?? null : null;

// scene; earth: the Earth's group (its frame, the ellipsoid's); camera; chip: the chip's element, or
// null; labels: the element the stations' names go in on the globe, or null.
export function createSatellites( { scene, earth, camera, chip = null, labels = null } ) {

	const MOST = 260;
	const positions = new Float32Array( MOST * 3 );
	const colours = new Float32Array( MOST * 3 );
	const sizes = new Float32Array( MOST );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'colour', new BufferAttribute( colours, 3 ) );
	geometry.setAttribute( 'size', new BufferAttribute( sizes, 1 ) );
	const material = new ShaderMaterial( {
		uniforms: { ratio: { value: 1 } },
		vertexShader: `
			attribute vec3 colour;
			attribute float size;
			uniform float ratio;
			varying vec3 vColour;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vColour = colour;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				gl_PointSize = size * ratio * 3.0;
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			varying vec3 vColour;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				float d = length( gl_PointCoord - 0.5 ) * 2.0;
				float a = exp( - d * d * 9.0 ) + 0.35 * exp( - d * d * 2.5 );
				if ( a < 0.01 ) discard;
				gl_FragColor = vec4( vColour * a, 1.0 );
			}`,
		transparent: true, depthWrite: false,
		// Light added to what's behind, the canvas's alpha left as it was: the night's sky behind the
		// canvas (the page's stars) still shows through round it.
		blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );
	// The trails on the globe: a line from each one's place back through where it was.
	const trailPositions = new Float32Array( MOST * TRAIL_POINTS * 2 * 3 );
	const trailColours = new Float32Array( MOST * TRAIL_POINTS * 2 * 3 );
	const trailGeometry = new BufferGeometry();
	trailGeometry.setAttribute( 'position', new BufferAttribute( trailPositions, 3 ) );
	trailGeometry.setAttribute( 'color', new BufferAttribute( trailColours, 3 ) );
	const trails = new LineSegments( trailGeometry, new LineBasicMaterial( {
		vertexColors: true, transparent: true, depthWrite: false,
		blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} ) );
	trails.frustumCulled = false;
	trails.name = 'satellite trails';
	trails.renderOrder = 1;
	const points = new Points( geometry, material );
	points.frustumCulled = false;
	points.name = 'satellites';
	points.renderOrder = 2;

	// Each satellite: { name, big, station, satrec, a, b (its places, km, Earth's frame, at the step's
	// start and end) }.
	let satellites = [];
	let library = null;
	let asking = false;
	let nextAsk = 0;
	let clock = 0;
	let stepAt = null;
	let shown = { stations: [], count: 0 };

	async function ask() {

		asking = true;
		let rows = null;
		try {

			const answer = TEST?.satellites ? { satellites: TEST.satellites } : await fetch( '/api/satellites', { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );
			rows = Array.isArray( answer?.satellites ) ? answer.satellites : null;
			if ( rows?.length ) {

				library ??= await import( './sgp4.js' );
				satellites = rows.slice( 0, MOST ).flatMap( ( [ name, line1, line2 ] ) => {

					try {

						const satrec = library.twoline2satrec( line1, line2 );
						return satrec.error ? [] : [ { name, big: bigness( name ), station: stationName( name ), satrec, a: null, b: null } ];

					} catch {

						return [];

					}

				} );
				stepAt = null;

			}

		} catch {

			rows = null;

		}

		asking = false;
		nextAsk = clock + ( rows?.length ? ASK : AGAIN_EMPTY );

	}

	// Where `satellite` is at `ms`: [ x, y, z ] km in the Earth's frame, or null (decayed, or SGP4 gave
	// up on it).
	function placeAt( satellite, ms ) {

		const date = new Date( ms );
		const got = library.propagate( satellite.satrec, date );
		if ( ! got?.position || typeof got.position === 'boolean' ) return null;
		const p = library.eciToEcf( got.position, library.gstime( date ) );
		return Number.isFinite( p.x ) ? [ p.x, p.y, p.z ] : null;

	}

	const _inverse = new Matrix4();
	const _cam = new Vector3();
	const _p = new Vector3();
	const _d = new Vector3();
	const KM = 1000;
	// The stations' names on the globe: { [ station ]: element }.
	const named = {};
	function hideNames() {

		for ( const element of Object.values( named ) ) if ( ! element.hidden ) element.hidden = true;

	}

	function nameAt( station, at ) {

		if ( ! labels ) return;
		let element = named[ station ];
		if ( ! element ) {

			element = named[ station ] = Object.assign( document.createElement( 'span' ), { className: 'station-name', textContent: station } );
			labels.append( element );

		}

		_p.copy( at ).project( camera );
		const shown = _p.z < 1 && Math.abs( _p.x ) < 1.05 && Math.abs( _p.y ) < 1.05;
		element.hidden = ! shown;
		if ( shown ) element.style.transform = `translate( ${ ( ( _p.x + 1 ) / 2 * window.innerWidth ).toFixed( 1 ) }px, ${ ( ( 1 - _p.y ) / 2 * window.innerHeight ).toFixed( 1 ) }px )`;

	}

	// Where `satellite` was at `at` (ms, a multiple of TRAIL_EVERY s), kept: [ x, y, z ] km or null.
	function wasAt( satellite, at ) {

		satellite.trail ??= new Map();
		if ( ! satellite.trail.has( at ) ) {

			satellite.trail.set( at, placeAt( satellite, at ) );
			for ( const key of satellite.trail.keys() ) if ( key < at - ( TRAIL_POINTS + 1 ) * TRAIL_EVERY * 1000 ) satellite.trail.delete( key );

		}

		return satellite.trail.get( at );

	}

	// Adds `satellite`'s trail on the globe from `head` (its place in the scene) back through where it
	// was at `back` and every TRAIL_EVERY s before, fading from `shine`: segments written from
	// `segments` on; returns how many there are now.
	const _a = new Vector3();
	const _b = new Vector3();
	function trailOf( satellite, head, back, shine, segments ) {

		_a.copy( head );
		for ( let k = 0; k < TRAIL_POINTS; k ++ ) {

			const p = wasAt( satellite, back - k * TRAIL_EVERY * 1000 );
			if ( ! p ) break;
			_b.set( p[ 0 ] * KM, p[ 1 ] * KM, p[ 2 ] * KM ).applyMatrix4( earth.matrixWorld );
			const i = segments * 6;
			trailPositions.set( [ _a.x, _a.y, _a.z, _b.x, _b.y, _b.z ], i );
			const [ near, far ] = [ shine * ( 1 - k / TRAIL_POINTS ), shine * ( 1 - ( k + 1 ) / TRAIL_POINTS ) ];
			trailColours.set( [ near * 0.75, near * 0.85, near, far * 0.75, far * 0.85, far ], i );
			segments ++;
			_a.copy( _b );

		}

		return segments;

	}

	// Whether the Earth stands between `from` and `p` (km, Earth's frame).
	function behindEarth( from, p ) {

		const v = [ p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ], p[ 2 ] - from[ 2 ] ];
		const t = Math.min( 1, Math.max( 0, - ( from[ 0 ] * v[ 0 ] + from[ 1 ] * v[ 1 ] + from[ 2 ] * v[ 2 ] ) / ( v[ 0 ] ** 2 + v[ 1 ] ** 2 + v[ 2 ] ** 2 ) ) );
		return Math.hypot( from[ 0 ] + t * v[ 0 ], from[ 1 ] + t * v[ 1 ], from[ 2 ] + t * v[ 2 ] ) < 6360;

	}

	return {

		points,
		trails,

		// Every frame. dt (s); on: whether to show them (on the Earth, the switch on); dark: how dark the
		// sky is (sky-rules.js's darkness, 0..1); counting: whether the chip's in view (driving); globe:
		// whether it's the globe (every one shown, the stations named).
		update( dt, { on, dark, counting, globe = false } ) {

			clock += dt;
			if ( globe ) dark = 1;
			if ( ! globe ) hideNames();
			if ( ! on || dark <= 0.01 ) {

				if ( points.parent ) points.removeFromParent();
				if ( trails.parent ) trails.removeFromParent();
				if ( chip && ! chip.hidden ) chip.hidden = true;
				hideNames();
				shown = { stations: [], count: 0 };
				return;

			}

			if ( ! asking && clock >= nextAsk ) ask();
			if ( ! satellites.length || ! library ) return;
			if ( ! points.parent ) scene.add( points );
			if ( globe && ! trails.parent ) scene.add( trails );
			if ( ! globe && trails.parent ) trails.removeFromParent();

			const ms = now();
			// The step's two ends, worked out afresh as it passes (or the clock jumps).
			const step = Math.floor( ms / ( STEP * 1000 ) ) * STEP * 1000;
			if ( stepAt !== step ) {

				const moved = stepAt !== null && step - stepAt === STEP * 1000;
				for ( const satellite of satellites ) {

					satellite.a = moved ? satellite.b : placeAt( satellite, step );
					satellite.b = placeAt( satellite, step + STEP * 1000 );

				}

				stepAt = step;

			}

			const f = ( ms - step ) / ( STEP * 1000 );
			const sun = sunDirection( ms );
			earth.updateMatrixWorld();
			camera.updateMatrixWorld();
			_inverse.copy( earth.matrixWorld ).invert();
			_cam.setFromMatrixPosition( camera.matrixWorld );
			const from = _p.copy( _cam ).applyMatrix4( _inverse ).divideScalar( KM ).toArray();
			const reach = camera.far * 0.85;
			material.uniforms.ratio.value = window.devicePixelRatio || 1;
			let n = 0;
			let segments = 0;
			const back = Math.floor( ms / ( TRAIL_EVERY * 1000 ) ) * TRAIL_EVERY * 1000;
			const stations = [];
			let count = 0;
			for ( const satellite of satellites ) {

				if ( ! satellite.a || ! satellite.b ) continue;
				const p = [ 0, 1, 2 ].map( i => satellite.a[ i ] + ( satellite.b[ i ] - satellite.a[ i ] ) * f );
				const lit = sunlit( p, sun );
				if ( globe ) {

					if ( behindEarth( from, p ) ) {

						if ( satellite.station ) named[ satellite.station ] && ( named[ satellite.station ].hidden = true );
						continue;

					}

				} else if ( ! lit ) continue;
				const look = lookAt( from, p );
				// (Under the horizon from near the ground: behind the Earth. From space the Earth's own
				// depth hides those behind it.)
				const low = Math.hypot( ...from ) < 6371 + 200;
				if ( low && look.height < - 1 ) continue;
				const strength = globe ? ( lit ? 0.45 + 0.55 * satellite.big : 0.12 ) : satelliteBright( satellite.big, look.km ) * dark * ( low ? MathUtils.smoothstep( look.height, - 1, 12 ) : 1 );
				if ( strength < LEAST ) continue;
				if ( ! globe && look.height > COUNT_OVER ) {

					count ++;
					if ( satellite.station && ! stations.includes( satellite.station ) ) stations.push( satellite.station );

				}

				// In the scene: where it really is if that's inside the view, else along the way to it.
				_d.set( p[ 0 ] * KM, p[ 1 ] * KM, p[ 2 ] * KM ).applyMatrix4( earth.matrixWorld ).sub( _cam );
				const far = _d.length();
				_d.multiplyScalar( Math.min( far, reach ) / far ).add( _cam );
				positions.set( [ _d.x, _d.y, _d.z ], n * 3 );
				if ( globe ) segments = trailOf( satellite, _d, back, lit ? 0.5 : 0.18, segments );
				const warm = satellite.station ? 0.92 : 1;
				const shine = Math.min( 1, 0.25 + strength ) * dark;
				// (On the globe, those in the shadow a dim blue.)
				colours.set( lit ? [ shine, shine * 0.98, shine * warm ] : [ shine * 0.55, shine * 0.7, shine ], n * 3 );
				if ( globe && satellite.station ) nameAt( satellite.station, _d );
				sizes[ n ] = MathUtils.lerp( SIZE[ 0 ], SIZE[ 1 ], strength );
				n ++;

			}

			geometry.attributes.position.needsUpdate = true;
			geometry.attributes.colour.needsUpdate = true;
			geometry.attributes.size.needsUpdate = true;
			geometry.setDrawRange( 0, n );
			if ( globe ) {

				trailGeometry.attributes.position.needsUpdate = true;
				trailGeometry.attributes.color.needsUpdate = true;
				trailGeometry.setDrawRange( 0, segments * 2 );

			}
			shown = { stations, count };
			if ( chip ) {

				const words = counting ? satelliteWords( shown ) : '';
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		// What's in view now (for tests): { stations, count }, how many are drawn and how many known.
		get drawn() {

			return points.parent ? geometry.drawRange.count : 0;

		},
		get shown() {

			return shown;

		},
		get known() {

			return satellites.length;

		},

	};

}
