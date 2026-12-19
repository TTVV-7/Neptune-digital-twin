import {
	BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Matrix4, Mesh, NormalBlending, Points, Quaternion, ShaderMaterial, Vector3,
} from 'three';
import { DEVIL, STORM_LOOK, chipOf, devilsNear, inDevil, marsLs, stormAt, windAt } from './mars-weather-rules.js';
import { drawRatio } from './pixels.js';

// Mars's weather (docs/world-drive.md, "Mars's dust devils and dust storms"), for everyone, as
// mars-weather-rules.js says it is where and when the car is: the same for everyone there.
//
// - Dust devils: tall, twisting, see-through columns of dust, wider at the top, leaning with the
//   wind, kicking up a skirt of dust at their foot, wandering downwind, growing in and dying away.
//   The nearest MOST are drawn (fewer on a phone). Driving into one (its core, not from high over it)
//   gives a boost rush (DEVIL.rush s, as a Discovery's: speed only), once each, never in a challenge's
//   run (onCatch, main.js).
// - Dust storms: the haze closes in to a few hundred metres and the sky goes one murky butterscotch
//   all round (body.js's storm), the sun dims, Phobos is lost, and dust blows past the camera on the
//   wind (a box of points round it, moved on the GPU).
// - The chip: a storm, or the nearest dust devil's distance and way.
// Off with the pause menu's switch ("Mars dust devils and storms", kept in this browser).

// Dust devils drawn at most; and the share of them on a phone (the effects' detail).
const MOST = 10;
// How often (s) the devils round the car are looked for again (in between, the drawn ones move on).
const LOOK = 0.5;
// The storm's look: eased in and out over this many s.
const EASE = 4;
// Blowing dust: points in a box this many m across round the camera.
const DUST = { count: 3200, box: 70 };
// A storm's colours: the haze, and the sky all round.
const MURK = { colour: 0xd9a06a, sky: 0xd9a06a };
const RAD = Math.PI / 180;

const KEY = 'world-drive.mars-weather';

function wanted() {

	try {

		return localStorage.getItem( KEY ) !== 'off';

	} catch {

		return true;

	}

}

// A dust devil's column: a unit cylinder, open, its foot at y 0 and its top at 1, shaped in the
// vertex shader (widening upward, leaning, wobbling) and filled with swirling dust in the fragment's.
function devilMaterial( colour, skirt ) {

	return new ShaderMaterial( {
		uniforms: {
			time: { value: 0 },
			radius: { value: 10 },
			height: { value: 500 },
			lean: { value: new Vector3() },
			strength: { value: 1 },
			spin: { value: 1 },
			seed: { value: 0 },
			dust: { value: new Color( colour ) },
			sun: { value: new Vector3( 0, 1, 0 ) },
			skirt: { value: skirt ? 1 : 0 },
			// The ground's haze (body.js's), so a far devil fades into it as the hills do.
			haze: { value: new Color() },
			hazeHalf: { value: 0 },
		},
		vertexShader: /* glsl */ `
			uniform float time;
			uniform float radius;
			uniform float height;
			uniform vec3 lean;
			uniform float seed;
			uniform float skirt;
			varying float vH;
			varying float vA;
			varying vec3 vNormal;
			varying vec3 vView;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				float h = position.y;
				vH = h;
				vA = atan( position.z, position.x );
				// A funnel: narrow near the foot, opening out above; its skirt a low, wide, squat bowl.
				float r = skirt > 0.5 ? radius * ( 1.6 + 1.6 * h ) : radius * ( 0.75 + 0.25 * smoothstep( 0.0, 0.1, h ) + 1.8 * pow( h, 1.5 ) );
				float hh = skirt > 0.5 ? min( height * 0.05, radius * 1.8 ) : height;
				// Wobbling about its own axis, more the higher, and leaning with the wind.
				vec3 p = vec3( position.x * r, h * hh, position.z * r );
				p.x += sin( time * 0.7 + h * 5.0 + seed ) * radius * 0.6 * h;
				p.z += cos( time * 0.55 + h * 4.0 + seed * 1.7 ) * radius * 0.6 * h;
				p += lean * h * hh;
				vec4 world = modelMatrix * vec4( p, 1.0 );
				vNormal = normalize( mat3( modelMatrix ) * vec3( position.x, 0.0, position.z ) );
				vView = cameraPosition - world.xyz;
				gl_Position = projectionMatrix * viewMatrix * world;
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float time;
			uniform float strength;
			uniform float spin;
			uniform float seed;
			uniform float skirt;
			uniform vec3 dust;
			uniform vec3 sun;
			uniform vec3 haze;
			uniform float hazeHalf;
			varying float vH;
			varying float vA;
			varying vec3 vNormal;
			varying vec3 vView;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			float hash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
			float vnoise( vec2 p ) {
				vec2 i = floor( p ), f = fract( p );
				f = f * f * ( 3.0 - 2.0 * f );
				return mix( mix( hash2( i ), hash2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash2( i + vec2( 0.0, 1.0 ) ), hash2( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
			}
			// Wrapping round the column (round: how many cells), so no seam.
			float wnoise( vec2 p, float round ) {
				vec2 i = floor( p ), f = fract( p );
				f = f * f * ( 3.0 - 2.0 * f );
				float i0 = mod( i.x, round ), i1 = mod( i.x + 1.0, round );
				return mix( mix( hash2( vec2( i0, i.y ) ), hash2( vec2( i1, i.y ) ), f.x ), mix( hash2( vec2( i0, i.y + 1.0 ) ), hash2( vec2( i1, i.y + 1.0 ) ), f.x ), f.y );
			}
			void main() {
				#include <logdepthbuf_fragment>
				float u = vA / 6.2831853 + 0.5;
				// Swirling round (faster low down) and rising, the bands twisted up the column.
				float swirl = spin * time * ( skirt > 0.5 ? 0.5 : 0.22 ) / ( 0.4 + vH );
				vec2 q = vec2( u * 12.0 + swirl * 12.0 - vH * 9.0 + seed, vH * ( skirt > 0.5 ? 4.0 : 30.0 ) - time * 1.4 );
				float n = 0.5 * wnoise( q, 12.0 ) + 0.3 * wnoise( q * 2.0 + 3.1, 24.0 ) + 0.2 * vnoise( q * vec2( 4.0, 6.0 ) + 7.7 );
				float dense = smoothstep( 0.38, 0.78, n );
				// Thicker seen edge on (looking through more of it), thinning up the column and fading
				// out at its top; its skirt thick at the ground, gone at its rim.
				vec3 v = normalize( vView );
				float edge = mix( 0.45, 1.0, pow( 1.0 - abs( dot( vNormal, v ) ), 1.5 ) );
				float fade = skirt > 0.5
					? ( 1.0 - smoothstep( 0.0, 1.0, vH ) )
					: smoothstep( 0.0, 0.02, vH ) * ( 1.0 - smoothstep( 0.45, 1.0, vH ) ) * mix( 1.0, 0.55, vH );
				float alpha = dense * edge * fade * strength * ( skirt > 0.5 ? 0.75 : mix( 0.9, 0.55, vH ) );
				if ( alpha < 0.004 ) discard;
				// Lit by the sun on one side, the shaded side darker and redder.
				float lit = 0.55 + 0.45 * max( dot( vNormal, normalize( sun ) ), 0.0 );
				vec3 colour = dust * mix( vec3( 0.5, 0.4, 0.33 ), vec3( 0.95, 0.88, 0.8 ), lit ) * ( 0.8 + 0.3 * n );
				if ( hazeHalf > 0.0 ) colour = mix( colour, haze, 1.0 - exp2( - length( vView ) / hazeHalf ) );
				gl_FragColor = vec4( colour, alpha );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		transparent: true,
		depthWrite: false,
		side: DoubleSide,
		blending: NormalBlending,
	} );

}

// Dust blowing past in a storm: DUST.count points in a box DUST.box m across that follows the
// camera, each carried on the wind and wrapped round in the shader (nothing sent each frame but the
// wind's offset and the camera).
function makeBlowing( colour ) {

	const geometry = new BufferGeometry();
	const p = new Float32Array( DUST.count * 3 );
	const s = new Float32Array( DUST.count );
	let seed = 7;
	const r = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
	for ( let n = 0; n < DUST.count; n ++ ) {

		p[ n * 3 ] = r() * DUST.box;
		p[ n * 3 + 1 ] = r() * DUST.box;
		p[ n * 3 + 2 ] = r() * DUST.box;
		s[ n ] = r();

	}

	geometry.setAttribute( 'position', new BufferAttribute( p, 3 ) );
	geometry.setAttribute( 'seed', new BufferAttribute( s, 1 ) );
	const material = new ShaderMaterial( {
		uniforms: {
			offset: { value: new Vector3() },
			centre: { value: new Vector3() },
			box: { value: DUST.box },
			amount: { value: 0 },
			dust: { value: new Color( colour ) },
			scale: { value: 1 },
		},
		vertexShader: /* glsl */ `
			attribute float seed;
			uniform vec3 offset;
			uniform vec3 centre;
			uniform float box;
			uniform float scale;
			varying float vSeed;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				vSeed = seed;
				// Each carried by the wind (faster or slower by its seed), wrapped round the camera.
				vec3 p = mod( position + offset * ( 0.7 + 0.6 * seed ) - centre, box ) - box * 0.5 + centre;
				vec4 view = viewMatrix * vec4( p, 1.0 );
				gl_Position = projectionMatrix * view;
				gl_PointSize = clamp( ( 0.25 + 0.6 * seed ) * scale * 700.0 / max( 1.0, - view.z ), 1.5, 24.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform float amount;
			uniform vec3 dust;
			varying float vSeed;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				vec2 d = gl_PointCoord - 0.5;
				float a = smoothstep( 0.5, 0.0, length( d ) ) * amount * ( 0.35 + 0.45 * vSeed );
				if ( a < 0.003 ) discard;
				gl_FragColor = vec4( dust * ( 0.9 + 0.3 * vSeed ), a );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		transparent: true,
		depthWrite: false,
		blending: NormalBlending,
	} );
	const points = new Points( geometry, material );
	points.name = 'mars-blowing-dust';
	points.frustumCulled = false;
	points.renderOrder = 2;
	return points;

}

// scene: where the blowing dust goes; bodyOf( id ): a world's body; lights: the scene's ({ sun,
// hemisphere }); base(): the world's own light ({ sun, sky }: LOOKS[ world ].lights); dustColour( id ):
// its dust's colour; detail(): the effects' detail (1, less on a phone); still(): asking for less
// motion; challengeRunning(); onCatch( devil ): a devil driven into; chip: its element; pause: the
// pause menu (its .mars-weather-toggle); now(): ms (the tests set it).
export function createMarsWeather( { scene, bodyOf, lights, base, dustColour = () => 0xb87a55, detail = () => 1, still = () => false, challengeRunning = () => false, onCatch = () => {}, chip = null, pause = null, now = () => Date.now(), particles = null } ) {

	let world = null;
	let on = wanted();
	let group = null;
	const geometry = new CylinderGeometry( 1, 1, 1, 32, 48, true ).translate( 0, 0.5, 0 );
	const devils = [];
	let found = [];
	let since = LOOK;
	let storm = 0;
	let stormWant = 0;
	let forced = null;
	let ls = 0;
	const caught = new Set();
	let blowing = null;
	const windOffset = new Vector3();
	const _p = new Vector3(), _up = new Vector3(), _north = new Vector3(), _east = new Vector3(), _south = new Vector3();
	const _basis = new Matrix4(), _q = new Quaternion(), _inverse = new Matrix4(), _cam = new Vector3(), _wind = new Vector3(), _sun = new Vector3();
	let chipText = null;

	const box = pause?.querySelector( '.mars-weather-toggle' );
	if ( box ) {

		box.checked = on;
		box.addEventListener( 'change', () => {

			on = box.checked;
			try {

				localStorage.setItem( KEY, on ? 'on' : 'off' );

			} catch {

				// (Kept for this visit only.)

			}

		} );

	}

	function setWorld( id ) {

		if ( id === world ) return;
		clear();
		world = id === 'mars' ? id : null;
		if ( ! world ) return;
		const body = bodyOf( world );
		if ( ! body ) {

			world = null;
			return;

		}

		group = body.group;
		const colour = dustColour( world );
		for ( let n = 0; n < MOST; n ++ ) {

			const column = new Mesh( geometry, devilMaterial( colour, false ) );
			const skirt = new Mesh( geometry, devilMaterial( colour, true ) );
			column.frustumCulled = skirt.frustumCulled = false;
			column.renderOrder = skirt.renderOrder = 1;
			column.name = `dust-devil-${ n }`;
			skirt.name = `dust-devil-skirt-${ n }`;
			column.visible = skirt.visible = false;
			column.raycast = skirt.raycast = () => {};
			group.add( column, skirt );
			devils.push( { column, skirt, devil: null } );

		}

		blowing = makeBlowing( colour );
		scene.add( blowing );
		since = LOOK;
		// Each devil's debris (quarks-fx.js), once three.quarks is here.
		particles?.load().then( () => {

			if ( world !== 'mars' ) return;
			const dust = new Color( colour );
			for ( const d of devils ) {

				d.debris ??= particles.devilDebris( d.column, dust );
				if ( d.debris ) d.debris.show( d.column.visible );

			}

		} );

	}

	function clear() {

		const body = world ? bodyOf( world ) : null;
		for ( const d of devils ) {

			d.column.removeFromParent();
			d.skirt.removeFromParent();
			d.column.material.dispose();
			d.skirt.material.dispose();
			if ( d.debris ) particles.remove( d.debris.system );

		}

		devils.length = 0;
		found = [];
		if ( blowing ) {

			blowing.removeFromParent();
			blowing.geometry.dispose();
			blowing.material.dispose();
			blowing = null;

		}

		if ( body ) body.storm( 0, { half: STORM_LOOK.half, colour: MURK.colour, sky: MURK.sky, sunLost: STORM_LOOK.sunLost } );
		storm = stormWant = 0;
		group = null;
		showChip( null );

	}

	// Every frame: `car` { lat, lon, above } on Mars (driving or paused), else null; `driving`: the
	// car is being driven (a devil can be caught); `camera`: the scene's.
	function update( dt, { car, driving, camera } ) {

		if ( ! world ) return;
		const body = bodyOf( world );
		const ms = now();
		const active = on && !! car;
		if ( ! active ) {

			for ( const d of devils ) {

				d.column.visible = d.skirt.visible = false;
				if ( d.debris ) d.debris.show( false );

			}

			stormWant = 0;
			// Switched off: clear at once.
			if ( ! on ) storm = 0;

		}

		since += dt;
		if ( active && since >= LOOK ) {

			since = 0;
			ls = marsLs( ms );
			stormWant = forced?.storm ?? stormAt( car.lat, car.lon, ms, ls );
			const most = Math.max( 2, Math.round( MOST * Math.min( 1, detail() ) ) );
			found = devilsNear( car.lat, car.lon, ms, { radius: body.radius ?? 3389500, ls } ).slice( 0, most );
			if ( forced?.devils ) found.unshift( ...forced.devils( car, ms ) );
			found = found.slice( 0, most );

		}

		// The storm, eased.
		storm += ( stormWant - storm ) * Math.min( 1, dt / EASE * 3 );
		if ( Math.abs( storm - stormWant ) < 1e-3 ) storm = stormWant;
		body.storm( storm, { half: STORM_LOOK.half, colour: MURK.colour, sky: MURK.sky, sunLost: STORM_LOOK.sunLost } );
		const light = base();
		if ( light && lights ) {

			lights.sun.intensity = light.sun * ( 1 - STORM_LOOK.sunLost * storm );
			lights.hemisphere.intensity = light.sky * ( 1 - 0.2 * storm );

		}

		if ( ! active ) {

			if ( blowing ) blowing.visible = false;
			showChip( null );
			return;

		}

		// The wind where the car is, in the scene: its way along the ground there.
		group.updateWorldMatrix( true, false );
		const wind = windAt( car.lat, car.lon, ms );
		const to = ( wind.from + 180 ) * RAD;
		frameAt( body, car.lat, car.lon, 0 );
		_wind.copy( _east ).multiplyScalar( Math.sin( to ) ).addScaledVector( _north, Math.cos( to ) ).transformDirection( group.matrixWorld );
		_sun.copy( lights?.sun?.position ?? _up ).normalize();
		const time = ms / 1000;

		// The dust devils: each drawn one moved to where it is now.
		const lean = _east.clone().multiplyScalar( Math.sin( to ) ).addScaledVector( _north, Math.cos( to ) );
		for ( let n = 0; n < devils.length; n ++ ) {

			const slot = devils[ n ];
			const devil = found[ n ];
			slot.devil = devil ?? null;
			if ( ! devil || still() && devil.strength < 0.2 ) {

				slot.column.visible = slot.skirt.visible = false;
				if ( slot.debris ) slot.debris.show( false );
				continue;

			}

			placeOn( body, devil.lat, devil.lon, slot.column );
			if ( slot.debris ) {

				slot.debris.show( true );
				slot.debris.set( devil.radius, devil.height, devil.spin, still() ? 0 : devil.strength );

			}

			slot.skirt.position.copy( slot.column.position );
			slot.skirt.quaternion.copy( slot.column.quaternion );
			for ( const mesh of [ slot.column, slot.skirt ] ) {

				mesh.visible = true;
				const u = mesh.material.uniforms;
				u.time.value = still() ? 0 : time;
				u.radius.value = devil.radius;
				u.height.value = devil.height;
				u.strength.value = devil.strength;
				u.spin.value = devil.spin;
				u.seed.value = ( n * 7.31 ) % 13;
				// (Its lean in its own frame: the wind's way, upright being its y.)
				u.lean.value.set( lean.dot( _east ), 0, - lean.dot( _north ) ).multiplyScalar( 0.12 + 0.1 * wind.strength );
				u.sun.value.copy( _sun );
				const ground = body.material?.uniforms;
				if ( ground ) {

					u.haze.value.setRGB( ground.haze.value.x, ground.haze.value.y, ground.haze.value.z );
					u.hazeHalf.value = ground.hazeHalf.value;

				}

			}

			slot.column.updateMatrixWorld();
			slot.skirt.updateMatrixWorld();

		}

		// Caught: the car in one's core.
		if ( driving && ! challengeRunning() ) {

			for ( const devil of found ) {

				if ( caught.has( devil.id ) ) continue;
				const mPerLat = ( body.radius ?? 3389500 ) * RAD;
				const north = ( car.lat - devil.lat ) * mPerLat;
				const east = ( car.lon - devil.lon ) * mPerLat * Math.cos( car.lat * RAD );
				if ( ! inDevil( devil, east, north, car.above ?? 0 ) ) continue;
				caught.add( devil.id );
				onCatch( devil );

			}

		}

		// Blowing dust round the camera, carried by the storm's wind.
		if ( blowing ) {

			blowing.visible = storm > 0.02;
			if ( blowing.visible ) {

				const speed = STORM_LOOK.wind * ( 0.4 + 0.6 * wind.strength ) * ( still() ? 0.3 : 1 );
				windOffset.addScaledVector( _wind, speed * dt );
				// (Kept small, so the floats stay exact: it only matters modulo the box.)
				for ( const axis of [ 'x', 'y', 'z' ] ) windOffset[ axis ] %= DUST.box;
				const u = blowing.material.uniforms;
				u.offset.value.copy( windOffset );
				camera.getWorldPosition( _cam );
				u.centre.value.copy( _cam );
				u.amount.value = storm;
				u.scale.value = drawRatio();
				blowing.geometry.setDrawRange( 0, Math.round( DUST.count * Math.min( 1, detail() ) * ( still() ? 0.5 : 1 ) ) );

			}

		}

		// The chip.
		const nearest = found.find( d => d.strength > 0.35 );
		let devilWay = null;
		if ( nearest ) {

			const mPerLat = ( body.radius ?? 3389500 ) * RAD;
			const north = ( nearest.lat - car.lat ) * mPerLat;
			const east = ( nearest.lon - car.lon ) * mPerLat * Math.cos( car.lat * RAD );
			devilWay = { away: Math.hypot( north, east ), bearing: Math.atan2( east, north ) / RAD };

		}

		showChip( chipOf( { storm, devil: devilWay, ls, lat: car.lat } ) );

	}

	// _east, _north, _up at ( lat, lon ) `height` m over the ground on `body`, in its group's frame;
	// _p the point.
	function frameAt( body, lat, lon, height ) {

		const ground = ( body.heightAt( lat, lon ) ?? 0 ) + height;
		body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, ground, _p );
		body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, ground + 1, _up ).sub( _p ).normalize();
		body.ellipsoid.getCartographicToPosition( ( lat + 0.001 ) * RAD, lon * RAD, ground, _north ).sub( _p );
		_north.addScaledVector( _up, - _north.dot( _up ) ).normalize();
		_east.crossVectors( _north, _up ).normalize();

	}

	// `mesh` stood upright on the ground at ( lat, lon ), its y up and -z north.
	function placeOn( body, lat, lon, mesh ) {

		frameAt( body, lat, lon, - 2 );
		_south.copy( _north ).negate();
		_basis.makeBasis( _east, _up, _south );
		_q.setFromRotationMatrix( _basis );
		mesh.position.copy( _p );
		mesh.quaternion.copy( _q );

	}

	function showChip( text ) {

		if ( ! chip || text === chipText ) return;
		chipText = text;
		chip.hidden = ! text;
		chip.textContent = text ?? '';

	}

	return {
		setWorld,
		update,
		// How stormy it is round the car now (0 to 1), the devils drawn and those caught (the tests).
		get storm() {

			return storm;

		},
		get devils() {

			return found.map( d => ( { ...d } ) );

		},
		get caught() {

			return caught.size;

		},
		get on() {

			return on;

		},
		// For the tests and the owner's screenshots: { storm: 0..1 } in place of the real one, and/or
		// { devils( car, ms ): [ devil ] } put before the real ones; null to go back.
		force( what ) {

			forced = what;
			since = LOOK;
			// (A forced storm at once, not eased in.)
			if ( Number.isFinite( what?.storm ) ) storm = stormWant = what.storm;

		},
	};

}

export { DEVIL };
