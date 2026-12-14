import { BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, Mesh, OneFactor, ShaderMaterial, Vector3, ZeroFactor } from 'three';
import { now } from './daylight.js';
import { FIREBALL, SHOWERS, SPORADIC, awayFrom, inViewPerSecond, meteorWords, ratesAt, starWay, streakOf } from './meteor-rules.js';

// Meteors in the Earth's night sky (docs/world-drive.md, "Meteor showers"), for everyone: the real
// showers' meteors coming from their radiants where they really are tonight, and the sporadic ones,
// as quick streaks of light, only in the dark (rules in meteor-rules.js). Each streak is one quad
// drawn just inside the far plane along its way from the camera: a meteor's path is a great circle,
// which from the eye is a straight line, so a quad from its tail to its head is all it needs. Now and
// then a shower's meteor is a fireball: brighter, longer, leaving a glowing train; one seen while
// driving (never in a challenge's run) gives a short boost rush.

// Streaks drawn at once, at most (a fireball's train takes one too).
const SLOTS = 16;
// How wide a streak's core is (radians across the sky; the quad is a few times wider for its glow),
// and a fireball's.
const WIDE = 0.0028;
const FIREBALL_WIDE = 0.007;
// How long a fireball's train glows after it (s).
const TRAIN = 2.6;
// How often (s) the rates are worked out again.
const LOOK = 5;
const DEG = Math.PI / 180;
const TEST = import.meta.env?.DEV ? window.worldDriveMeteorTest ?? null : null;

// scene; earth: the Earth's group (its frame); camera; chip: the chip's element, or null; onFireball:
// called with the shower's name when a fireball is seen while driving outside a challenge's run.
export function createMeteors( { scene, earth, camera, chip = null, onFireball = null, challengeRunning = () => false } ) {

	const positions = new Float32Array( SLOTS * 4 * 3 );
	const along = new Float32Array( SLOTS * 4 * 2 );
	const looks = new Float32Array( SLOTS * 4 * 4 );
	const index = [];
	for ( let s = 0; s < SLOTS; s ++ ) {

		const v = s * 4;
		index.push( v, v + 1, v + 2, v + 2, v + 1, v + 3 );
		// Tail left, tail right, head left, head right: along 0 at the tail, past 1 beyond the head
		// (its round glow); across -1..1.
		along.set( [ 0, - 1, 0, 1, 1, - 1, 1, 1 ], v * 2 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	geometry.setAttribute( 'along', new BufferAttribute( along, 2 ) );
	geometry.setAttribute( 'look', new BufferAttribute( looks, 4 ) );
	geometry.setIndex( index );
	const material = new ShaderMaterial( {
		vertexShader: `
			attribute vec2 along;
			attribute vec4 look;
			varying vec2 vAlong;
			varying vec4 vLook;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vAlong = along;
				vLook = look;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				#include <logdepthbuf_vertex>
			}`,
		fragmentShader: `
			varying vec2 vAlong;
			varying vec4 vLook;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				// look: rgb its colour times how bright, a: the share of the quad that's its head (past 1).
				float head = vLook.a;
				float a = vAlong.x;
				float across = vAlong.y;
				// Brightest at the head, fading to nothing at the tail; a round glow just past the head.
				float body = a <= 1.0 ? pow( clamp( a, 0.0, 1.0 ), 1.8 ) : 0.0;
				float cap = head > 0.0 ? exp( - pow( max( 0.0, a - 1.0 ) / max( head, 1e-4 ), 2.0 ) * 6.0 ) : 0.0;
				float core = exp( - across * across * 7.0 );
				float glow = exp( - across * across * 1.6 ) * 0.25;
				float light = ( max( body, a > 1.0 ? cap : 0.0 ) ) * ( core + glow );
				if ( light < 0.003 ) discard;
				gl_FragColor = vec4( vLook.rgb * light, 1.0 );
			}`,
		// Either way round (a streak's quad faces the camera one way or the other).
		side: DoubleSide, transparent: true, depthWrite: false,
		// Light added to what's behind, the canvas's alpha left as it was (as the aurora does): the
		// page's night sky behind the canvas still shows through round it.
		blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );
	const mesh = new Mesh( geometry, material );
	mesh.frustumCulled = false;
	mesh.name = 'meteors';
	mesh.renderOrder = 2;

	// The streaks going: { start (way, world), dir (tangent, world), length (rad), time (s), age (s),
	// tint, bright, wide, fireball, train (a train: its tail and head stay put) }.
	const flying = [];
	let clock = 0;
	let looked = - Infinity;
	let rates = null;
	let lastFireball = - Infinity;
	let due = 0;
	let seen = 0;
	let fireballs = 0;

	const _eye = new Vector3(), _centre = new Vector3(), _up = new Vector3(), _fwd = new Vector3();
	const _a = new Vector3(), _b = new Vector3(), _mid = new Vector3(), _side = new Vector3(), _v = new Vector3();
	const _r = new Vector3();

	const rand = Math.random;

	// A way in the sky in view, over the horizon (8° to 70° up): world, length 1; or null.
	function wayInView() {

		for ( let tries = 0; tries < 8; tries ++ ) {

			_v.set( ( rand() * 2 - 1 ) * 0.85, - 0.35 + rand() * 1.25, 0.5 ).unproject( camera ).sub( _eye ).normalize();
			const up = _v.dot( _up );
			if ( up > Math.sin( 8 * DEG ) && up < Math.sin( 70 * DEG ) ) return _v.clone();

		}

		return null;

	}

	// A new meteor: of a shower (by its rate) or sporadic. `force`: 'fireball' for a shower's fireball
	// now, whatever the odds (tests and pictures).
	function spawn( force = null ) {

		const start = wayInView();
		if ( ! start ) return null;
		const ms = now();
		const total = rates?.total ?? SPORADIC.zhr;
		let pick = rand() * total;
		let shower = null;
		for ( const on of rates?.showers ?? [] ) {

			if ( on.rate <= 0 ) continue;
			if ( pick < on.rate ) {

				shower = on.shower;
				break;

			}

			pick -= on.rate;

		}

		if ( force === 'fireball' && ! shower ) shower = ( rates?.showers ?? [] ).find( on => on.rate > 0 )?.shower ?? SHOWERS.find( s => s.id === 'geminids' );
		let radiant;
		if ( shower ) {

			radiant = _r.fromArray( starWay( shower.ra, shower.dec, ms ) ).transformDirection( earth.matrixWorld ).clone();

		} else {

			// A sporadic one: from anywhere, a little over the horizon or under it.
			radiant = new Vector3( rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1 ).normalize();
			radiant.addScaledVector( _up, 0.4 - radiant.dot( _up ) ).normalize();

		}

		const dirArr = awayFrom( start.toArray(), radiant.toArray() );
		if ( ! dirArr ) return null;
		const dir = new Vector3().fromArray( dirArr );
		const away = Math.acos( Math.max( - 1, Math.min( 1, start.dot( radiant ) ) ) ) / DEG;
		const fireball = !! shower && ( force === 'fireball' || ( clock - lastFireball >= FIREBALL.apart && rand() < FIREBALL.share ) );
		const streak = streakOf( away, shower?.speed ?? SPORADIC.speed, rand() );
		const meteor = {
			start, dir,
			length: streak.length * DEG * ( fireball ? 1.7 : 1 ),
			time: streak.time * ( fireball ? 1.5 : 1 ),
			age: 0,
			tint: shower?.tint ?? SPORADIC.tint,
			bright: fireball ? 4 : 0.6 + rand() * 1.1,
			wide: fireball ? FIREBALL_WIDE : WIDE * ( 0.8 + rand() * 0.5 ),
			fireball, train: false, name: shower?.name ?? null,
		};
		if ( flying.length >= SLOTS ) flying.shift();
		flying.push( meteor );
		seen ++;
		if ( fireball ) {

			lastFireball = clock;
			fireballs ++;

		}

		return meteor;

	}

	// Where a streak's tail and head are now (ways in the sky, world), into _a and _b.
	function ends( m ) {

		const t = Math.min( 1, m.age / m.time );
		const head = m.train ? m.length : m.length * t;
		const tail = m.train ? 0 : Math.max( 0, head - m.length * 0.5 );
		_a.copy( m.start ).multiplyScalar( Math.cos( tail ) ).addScaledVector( m.dir, Math.sin( tail ) );
		_b.copy( m.start ).multiplyScalar( Math.cos( head ) ).addScaledVector( m.dir, Math.sin( head ) );

	}

	function draw( far ) {

		for ( let s = 0; s < SLOTS; s ++ ) {

			const m = flying[ s ];
			const p = s * 12, l = s * 16;
			if ( ! m ) {

				positions.fill( 0, p, p + 12 );
				looks.fill( 0, l, l + 16 );
				continue;

			}

			ends( m );
			let bright;
			if ( m.train ) {

				bright = 0.35 * Math.max( 0, 1 - m.age / TRAIN ) ** 1.5;

			} else {

				const t = Math.min( 1, m.age / m.time );
				// Flaring up, then out at the end; a fireball bursts near its end.
				bright = m.bright * Math.sin( Math.PI * Math.min( 1, t * 1.05 ) ) ** 0.6 * ( m.fireball ? 1 + 1.5 * Math.exp( - ( ( ( t - 0.8 ) / 0.08 ) ** 2 ) ) : 1 );

			}

			_mid.addVectors( _a, _b ).normalize();
			_side.subVectors( _b, _a ).cross( _mid ).normalize();
			const half = far * m.wide * ( m.train ? 2.2 : 3 );
			// The head's glow reaches this far past it (a share of the quad's length).
			const span = Math.max( _a.angleTo( _b ), 1e-4 );
			const cap = m.train ? 0 : Math.min( 0.6, ( m.wide * 2.5 ) / span );
			const tailP = _a.clone().multiplyScalar( far ).add( _eye );
			const headDir = _b.clone().addScaledVector( _b.clone().sub( _a ).normalize(), span * cap ).normalize();
			const headP = headDir.multiplyScalar( far ).add( _eye );
			const put = ( v, point, sign ) => {

				positions[ p + v * 3 ] = point.x + _side.x * half * sign;
				positions[ p + v * 3 + 1 ] = point.y + _side.y * half * sign;
				positions[ p + v * 3 + 2 ] = point.z + _side.z * half * sign;

			};

			put( 0, tailP, - 1 );
			put( 1, tailP, 1 );
			put( 2, headP, - 1 );
			put( 3, headP, 1 );
			// along.x past 1 at the head's end of the quad: 1 + cap.
			along[ s * 8 + 4 ] = along[ s * 8 + 6 ] = 1 + cap;
			const tint = m.train ? [ 0.55, 0.95, 0.7 ] : m.tint;
			for ( let v = 0; v < 4; v ++ ) looks.set( [ tint[ 0 ] * bright, tint[ 1 ] * bright, tint[ 2 ] * bright, cap ], l + v * 4 );

		}

		geometry.attributes.position.needsUpdate = true;
		geometry.attributes.along.needsUpdate = true;
		geometry.attributes.look.needsUpdate = true;

	}

	return {

		mesh,

		// Every frame. dt (s); on: whether to show them (on the Earth, the switch on); dark: how dark the
		// sky is where the camera is (0..1); space: how far into space (0 low .. 1 above the sky: none
		// drawn from up there); place: { lat, lon } of the camera; counting: whether the chip's in view
		// (driving).
		update( dt, { on, dark, space = 0, place, counting } ) {

			clock += dt;
			const shown = on && dark > 0.02 && space < 0.6 && place;
			if ( ! shown ) {

				if ( mesh.parent ) mesh.removeFromParent();
				flying.length = 0;
				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			if ( clock - looked >= LOOK ) {

				looked = clock;
				rates = ratesAt( place.lat, place.lon, now(), dark * ( 1 - space ) );

			}

			earth.updateMatrixWorld();
			camera.updateMatrixWorld();
			_eye.setFromMatrixPosition( camera.matrixWorld );
			_centre.setFromMatrixPosition( earth.matrixWorld );
			_up.subVectors( _eye, _centre ).normalize();
			camera.getWorldDirection( _fwd );

			// New ones: a Poisson stream at the rate in view.
			const perSecond = inViewPerSecond( rates?.total ?? 0 ) * ( TEST?.many ?? 1 );
			due -= dt;
			if ( due <= 0 ) {

				if ( due > - 10 && perSecond > 0 ) {

					const meteor = spawn();
					if ( meteor?.fireball && counting && ! challengeRunning() ) onFireball?.( meteor.name );

				}

				due = perSecond > 0 ? - Math.log( 1 - rand() ) / perSecond : 5;

			}

			for ( const m of flying ) m.age += dt;
			// A fireball done leaves its train where it went.
			for ( let n = flying.length - 1; n >= 0; n -- ) {

				const m = flying[ n ];
				if ( ! m.train && m.age >= m.time ) {

					if ( m.fireball ) flying[ n ] = { ...m, train: true, age: 0 };
					else flying.splice( n, 1 );

				} else if ( m.train && m.age >= TRAIN ) flying.splice( n, 1 );

			}

			if ( flying.length && ! mesh.parent ) scene.add( mesh );
			if ( ! flying.length && mesh.parent ) mesh.removeFromParent();
			if ( flying.length ) draw( camera.far * 0.85 );

			if ( chip ) {

				const words = counting ? meteorWords( rates ) : '';
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

		},

		// For tests and pictures: a meteor now (a fireball with 'fireball'), and the onFireball call as
		// if it were seen while driving.
		spawn( kind = null ) {

			const meteor = spawn( kind );
			if ( meteor?.fireball && ! challengeRunning() ) onFireball?.( meteor.name );
			return !! meteor;

		},
		get rates() {

			return rates;

		},
		get flying() {

			return flying.length;

		},
		get seen() {

			return { meteors: seen, fireballs };

		},

	};

}
