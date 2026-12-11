import { CanvasTexture, Color, CustomBlending, Group, MathUtils, Matrix4, OneFactor, Sprite, SpriteMaterial, Vector3, ZeroFactor } from 'three';
import { FLIGHT, SEE_REACH, ahead, ascentAt, flying, headingOf } from './launch-rules.js';
import { along, lookAt, sunlit } from './sky-rules.js';
import { now } from './daylight.js';
import { sunDirection } from './sun-rules.js';

// Real rocket launches flown up the sky at their time (docs/world-drive.md, "Real rocket launches"),
// for everyone: a launch from Launch Library 2 (events.js asks the Worker for them) that's gone, seen
// from a car within SEE_REACH of its pad, climbs from the pad along a typical ascent (launch-rules.js's
// ascentAt), heading the way its orbit takes it: a bright flame at its head and a trail behind it, a
// white smoke column low down by day, a glowing one by night; up where the sunlight still reaches
// after dark, the trail spreads into the pale "jellyfish" plume. It's drawn for FLIGHT seconds, to
// second-stage cut-off. Nothing for a scrub, a hold or a time not known to the minute.

// How much of the climb (s) the trail reaches back, the points drawn along it, the most launches flown.
const TRAIL = 150;
const POINTS = 36;
const MOST = 2;
const KM = 1000;
const DEG = MathUtils.DEG2RAD;

function softDisc( inner, outer ) {

	const canvas = Object.assign( document.createElement( 'canvas' ), { width: 64, height: 64 } );
	const context = canvas.getContext( '2d' );
	const gradient = context.createRadialGradient( 32, 32, 0, 32, 32, 32 );
	gradient.addColorStop( 0, inner );
	gradient.addColorStop( 1, outer );
	context.fillStyle = gradient;
	context.fillRect( 0, 0, 64, 64 );
	return new CanvasTexture( canvas );

}

const ADDED = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor };

// scene; earth: the Earth's group; ellipsoid; camera; daylight: daylight.js's.
export function createLaunches( { scene, earth, ellipsoid, camera, daylight } ) {

	const group = new Group();
	group.name = 'rocket launches';
	const smokeTexture = softDisc( 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)' );
	// (Added light: its colour fades to black, as its alpha is let be.)
	const glowTexture = softDisc( 'rgba(255,255,255,1)', 'rgba(0,0,0,1)' );
	const flameColour = new Color( 1, 0.86, 0.55 );
	const plumeColour = new Color( 1, 0.55, 0.2 );
	const jellyColour = new Color( 0.55, 0.75, 1 );

	// One flown launch: { head: Sprite (flame), smoke: [ Sprite ], glow: [ Sprite ] }, reused.
	const flown = [];
	function flownAt( i ) {

		if ( flown[ i ] ) return flown[ i ];
		const head = new Sprite( new SpriteMaterial( { map: glowTexture, color: flameColour, ...ADDED } ) );
		const smoke = Array.from( { length: POINTS }, () => new Sprite( new SpriteMaterial( { map: smokeTexture, color: 0xf2f0ec, transparent: true, depthWrite: false, fog: true } ) ) );
		const glow = Array.from( { length: POINTS }, () => new Sprite( new SpriteMaterial( { map: glowTexture, color: 0x000000, ...ADDED } ) ) );
		group.add( head, ...smoke, ...glow );
		flown[ i ] = { head, smoke, glow };
		return flown[ i ];

	}

	let up = [];
	const _p = new Vector3();
	const _cam = new Vector3();
	const _d = new Vector3();
	const _ecef = new Vector3();
	const _inverse = new Matrix4();

	// Puts a sprite at the Earth-fixed point `ecef` (m), `size` m across, or hides it when it's under
	// the horizon from the camera: inside the view, pulled along the line to it (keeping how big it
	// looks) when it's past the far plane.
	function place( sprite, ecef, size, from, low ) {

		const look = lookAt( from, [ ecef.x / KM, ecef.y / KM, ecef.z / KM ] );
		if ( low && look.height < - 0.5 ) {

			sprite.visible = false;
			return;

		}

		_d.copy( ecef ).applyMatrix4( earth.matrixWorld ).sub( _cam );
		const far = _d.length();
		const keep = Math.min( 1, camera.far * 0.85 / far );
		sprite.position.copy( _d.multiplyScalar( keep ) ).add( _cam );
		sprite.scale.setScalar( size * keep );
		sprite.visible = true;

	}

	return {

		group,

		// Every frame. dt (s); launches: events.js's; car: { lat, lon, height (m) } while driving on the
		// Earth, else null.
		update( dt, { launches, car } ) {

			const ms = now();
			up = car ? ( launches ?? [] )
				.filter( launch => flying( launch, ms ) )
				.map( launch => ( { launch, ...along( car.lat, car.lon, launch[ 6 ], launch[ 7 ] ) } ) )
				.filter( one => one.km <= SEE_REACH )
				.sort( ( a, b ) => a.km - b.km )
				.slice( 0, MOST ) : [];
			if ( ! up.length ) {

				if ( group.parent ) group.removeFromParent();
				return;

			}

			if ( ! group.parent ) scene.add( group );
			const day = daylight.sun.on ? daylight.sun.day : 1;
			const dark = 1 - day;
			const sun = sunDirection( ms );
			earth.updateMatrixWorld();
			camera.updateMatrixWorld();
			_cam.setFromMatrixPosition( camera.matrixWorld );
			_p.copy( _cam ).applyMatrix4( _inverse.copy( earth.matrixWorld ).invert() );
			const from = [ _p.x / KM, _p.y / KM, _p.z / KM ];
			const low = Math.hypot( ...from ) < 6371 + 200;

			up.forEach( ( { launch, km }, i ) => {

				const { head, smoke, glow } = flownAt( i );
				const [ , , net, , , , lat, lon ] = launch;
				const t = ( ms - net ) / 1000;
				const way = headingOf( launch );
				// The pad's ground: the car's, when it's close; else sea level (pads are on the coast).
				const ground = km < 20 ? car.height - 2 : 5;
				const at = s => {

					const { height, down } = ascentAt( s );
					const spot = ahead( lat, lon, way, down / KM );
					ellipsoid.getCartographicToPosition( spot.lat * DEG, spot.lon * DEG, ground + height, _ecef );
					return { ecef: _ecef, height };

				};

				// The flame: a point of light, bigger as the plume spreads in the thin air up high.
				const flame = at( t );
				const fade = 1 - MathUtils.smoothstep( t, FLIGHT * 0.8, FLIGHT );
				place( head, flame.ecef, ( 90 + flame.height * 0.03 ) * ( 1 + 2 * dark ), from, low );
				head.material.color.copy( flameColour ).multiplyScalar( ( 0.6 + 0.9 * dark ) * fade * MathUtils.smoothstep( t, 0, 2 ) );

				for ( let n = 0; n < POINTS; n ++ ) {

					// Older points further back along the trail, spread wider.
					const age = ( n + 1 ) / POINTS * Math.min( TRAIL, t );
					const s = t - age;
					const { ecef, height } = at( s );
					const old = age / TRAIL;
					const spread = 40 + height * ( 0.02 + 0.08 * old ) + age * 6;
					// By day, smoke low down where there's air to hold it, thinning with age.
					const puff = smoke[ n ];
					const thick = MathUtils.clamp( 1 - height / 40e3, 0, 1 ) * ( 1 - old * 0.6 );
					if ( thick > 0.02 && day > 0.05 ) {

						place( puff, ecef, spread * 1.3, from, low );
						puff.material.opacity = 0.55 * thick * day * fade;

					} else puff.visible = false;

					// By night the trail glows: orange near the flame, and up in the sunlight, pale blue.
					const light = glow[ n ];
					const lit = height > 60e3 && sunlit( [ ecef.x / KM, ecef.y / KM, ecef.z / KM ], sun ) ? 1 : 0;
					const strength = dark * fade * ( ( 1 - old ) ** 2 * 0.5 + lit * 0.35 * ( 1 - old * 0.5 ) );
					if ( strength > 0.01 ) {

						place( light, ecef, spread * ( lit ? 3 : 1 ), from, low );
						light.material.color.copy( lit ? jellyColour : plumeColour ).multiplyScalar( strength );

					} else light.visible = false;

				}

			} );
			for ( let i = up.length; i < flown.length; i ++ ) {

				flown[ i ].head.visible = false;
				flown[ i ].smoke.forEach( sprite => sprite.visible = false );
				flown[ i ].glow.forEach( sprite => sprite.visible = false );

			}

		},

		// For tests: the launches being flown now, [ { launch, km, way } ].
		get flying() {

			return up;

		},

	};

}
