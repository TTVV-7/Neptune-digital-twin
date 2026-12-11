import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, SrcAlphaFactor, ZeroFactor, BufferAttribute, BufferGeometry, MathUtils, Matrix4, Points, ShaderMaterial, Vector3 } from 'three';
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
// those in the Earth's shadow dim, and the space stations named: there each is drawn as a little
// satellite (a gold body between two blue solar panels), big enough to see what it is.

// The orbits are asked for again after this long (s), or after nothing came back, AGAIN_EMPTY.
const ASK = 6 * 3600;
const AGAIN_EMPTY = 10 * 60;
// Each is worked out (SGP4) this often (s), and moved in a line between: 7.7 km/s bends nowhere near
// a pixel's worth over it.
const STEP = 2;
// A satellite's least and most size (px), and a dim one's least strength to be drawn or counted.
const SIZE = [ 2.2, 5 ];
const LEAST = 0.06;
// On the globe: the satellite's size (as SIZE: px over 3), the space stations bigger.
const ICON = 9;
const ICON_STATION = 13;
// Counted on the chip over this height (degrees).
const COUNT_OVER = 10;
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
		uniforms: { ratio: { value: 1 }, icon: { value: 0 } },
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
			uniform float icon;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			// A box at the point's middle, half w wide and h high, grown by g.
			float box( vec2 u, float w, float h, float g ) {
				return step( abs( u.x ), w + g ) * step( abs( u.y ), h + g );
			}
			float panels( vec2 u, float g ) {
				return step( 0.15 - g, abs( u.x ) ) * box( u, 0.48, 0.085, g );
			}
			void main() {
				#include <logdepthbuf_fragment>
				if ( icon > 0.5 ) {
					// A satellite: a gold body, struts, two blue panels in cells, outlined dark.
					vec2 u = gl_PointCoord - 0.5;
					float body = box( u, 0.09, 0.11, 0.0 );
					float strut = box( u, 0.16, 0.018, 0.0 );
					float panel = panels( u, 0.0 );
					float edge = max( max( box( u, 0.09, 0.11, 0.035 ), box( u, 0.16, 0.018, 0.035 ) ), panels( u, 0.035 ) );
					if ( edge < 0.5 ) discard;
					float cells = 1.0 - 0.4 * step( 0.78, fract( ( abs( u.x ) - 0.15 ) * 12.0 ) );
					vec3 c = vec3( 0.04, 0.05, 0.08 );
					c = mix( c, vec3( 0.75, 0.75, 0.8 ), strut );
					c = mix( c, vec3( 0.3, 0.58, 1.0 ) * cells, panel );
					c = mix( c, vec3( 1.0, 0.82, 0.42 ), body );
					gl_FragColor = vec4( c * vColour, 1.0 );
					return;
				}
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

	// Whether the Earth stands between `from` and `p` (km, Earth's frame).
	function behindEarth( from, p ) {

		const v = [ p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ], p[ 2 ] - from[ 2 ] ];
		const t = Math.min( 1, Math.max( 0, - ( from[ 0 ] * v[ 0 ] + from[ 1 ] * v[ 1 ] + from[ 2 ] * v[ 2 ] ) / ( v[ 0 ] ** 2 + v[ 1 ] ** 2 + v[ 2 ] ** 2 ) ) );
		return Math.hypot( from[ 0 ] + t * v[ 0 ], from[ 1 ] + t * v[ 1 ], from[ 2 ] + t * v[ 2 ] ) < 6360;

	}

	return {

		points,

		// Every frame. dt (s); on: whether to show them (on the Earth, the switch on); dark: how dark the
		// sky is (sky-rules.js's darkness, 0..1); counting: whether the chip's in view (driving); globe:
		// whether it's the globe (every one shown, the stations named).
		update( dt, { on, dark, counting, globe = false } ) {

			clock += dt;
			if ( globe ) dark = 1;
			if ( ! globe ) hideNames();
			if ( ! on || dark <= 0.01 ) {

				if ( points.parent ) points.removeFromParent();
				if ( chip && ! chip.hidden ) chip.hidden = true;
				hideNames();
				shown = { stations: [], count: 0 };
				return;

			}

			if ( ! asking && clock >= nextAsk ) ask();
			if ( ! satellites.length || ! library ) return;
			if ( ! points.parent ) scene.add( points );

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
			// On the globe, little satellites drawn over what's behind them; in the sky, points of light added
			// to it.
			if ( material.uniforms.icon.value !== ( globe ? 1 : 0 ) ) {

				material.uniforms.icon.value = globe ? 1 : 0;
				material.blendSrc = globe ? SrcAlphaFactor : OneFactor;
				material.blendDst = globe ? OneMinusSrcAlphaFactor : OneFactor;
				material.needsUpdate = true;

			}

			let n = 0;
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
				const warm = satellite.station ? 0.92 : 1;
				const shine = Math.min( 1, 0.25 + strength ) * dark;
				// (On the globe, those in the shadow a dim blue.)
				colours.set( globe ? ( lit ? [ 1, 1, 1 ] : [ 0.4, 0.45, 0.6 ] ) : lit ? [ shine, shine * 0.98, shine * warm ] : [ shine * 0.55, shine * 0.7, shine ], n * 3 );
				if ( globe && satellite.station ) nameAt( satellite.station, _d );
				sizes[ n ] = globe ? ( satellite.station ? ICON_STATION : ICON ) : MathUtils.lerp( SIZE[ 0 ], SIZE[ 1 ], strength );
				n ++;

			}

			geometry.attributes.position.needsUpdate = true;
			geometry.attributes.colour.needsUpdate = true;
			geometry.attributes.size.needsUpdate = true;
			geometry.setDrawRange( 0, n );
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
