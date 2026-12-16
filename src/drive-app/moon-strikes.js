import {
	AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, Group, Matrix4, Mesh, MeshBasicMaterial, NormalBlending, Points, Quaternion, ShaderMaterial, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { STRIKE, chipOf, reached, showerAt, strikesNear } from './moon-strikes-rules.js';
import { drawRatio } from './pixels.js';

// Meteorite strikes on the Moon (docs/world-drive.md, "Meteorite strikes on the Moon"), for
// everyone, as moon-strikes-rules.js says, the same for everyone there: a white flash, a curtain of
// dust thrown out in clean arcs that falls back as fast as it went up (no air), and the new crater's
// floor glowing as it cools. Reaching one while it's fresh (STRIKE.fresh s) gives a boost rush
// (STRIKE.rush s, as a Discovery's: speed only), once each, never in a challenge's run (onReach,
// main.js). Many more during the Earth's meteor showers (the Geminids, the Perseids...), whose dust the
// Moon goes through too. The nearest MOST are drawn. Off with the pause menu's switch ("Meteorite
// strikes on the Moon", kept in this browser).

const MOST = 6;
const LOOK = 0.5;
// Ejecta grains a strike throws (times the effects' detail), and the Moon's gravity (m/s²).
const GRAINS = 1100;
const G = 1.62;
const KEY = 'world-drive.moon-strikes';
const RAD = Math.PI / 180;

function wanted() {

	try {

		return localStorage.getItem( KEY ) !== 'off';

	} catch {

		return true;

	}

}

// A soft round glow, white in the middle (the flash).
function glowTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 128;
	const c = canvas.getContext( '2d' );
	const g = c.createRadialGradient( 64, 64, 0, 64, 64, 64 );
	g.addColorStop( 0, 'rgba(255,255,255,1)' );
	g.addColorStop( 0.15, 'rgba(255,250,235,0.9)' );
	g.addColorStop( 0.4, 'rgba(255,210,150,0.35)' );
	g.addColorStop( 1, 'rgba(255,180,120,0)' );
	c.fillStyle = g;
	c.fillRect( 0, 0, 128, 128 );
	const texture = new CanvasTexture( canvas );
	return texture;

}

// The ejecta: GRAINS grains, each thrown at its own way round, angle up and speed; where each is at
// `age` s worked out in the shader (ballistic, landing and staying), hot white-orange at first.
function ejectaGeometry() {

	const geometry = new BufferGeometry();
	const way = new Float32Array( GRAINS * 3 );
	let seed = 11;
	const r = () => ( seed = seed * 16807 % 2147483647 ) / 2147483647;
	for ( let n = 0; n < GRAINS; n ++ ) {

		way[ n * 3 ] = r() * Math.PI * 2;
		// Mostly thrown out at about 45°, as a crater's ejecta is (its curtain a cone).
		way[ n * 3 + 1 ] = ( 32 + 26 * r() ) * RAD;
		// Most slow, a few fast (they go furthest).
		way[ n * 3 + 2 ] = r() ** 2.2;

	}

	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( GRAINS * 3 ), 3 ) );
	geometry.setAttribute( 'way', new BufferAttribute( way, 3 ) );
	return geometry;

}

function ejectaMaterial( colour ) {

	return new ShaderMaterial( {
		uniforms: {
			age: { value: 0 },
			size: { value: 1 },
			fast: { value: 40 },
			dust: { value: new Color( colour ) },
			scale: { value: 1 },
		},
		vertexShader: /* glsl */ `
			attribute vec3 way;
			uniform float age;
			uniform float size;
			uniform float fast;
			uniform float scale;
			varying float vHot;
			varying float vFade;
			#include <common>
			#include <logdepthbuf_pars_vertex>
			void main() {
				float speed = mix( 4.0, fast, way.z ) * size;
				float up = speed * sin( way.y ), out_ = speed * cos( way.y );
				// Up and back down by the Moon's gravity; landed, it stays where it fell.
				float t = min( age, 2.0 * up / ${ G.toFixed( 2 ) } );
				vec3 p = vec3( cos( way.x ) * out_ * t, up * t - 0.5 * ${ G.toFixed( 2 ) } * t * t + 0.3, sin( way.x ) * out_ * t );
				vHot = 1.0 - smoothstep( 0.0, 1.6, age );
				// Fading once it's down, all of it gone by the end.
				vFade = ( age < 2.0 * up / ${ G.toFixed( 2 ) } ? 1.0 : 0.5 ) * ( 1.0 - smoothstep( ${ ( STRIKE.lasts * 0.6 ).toFixed( 1 ) }, ${ STRIKE.lasts.toFixed( 1 ) }, age ) );
				vec4 view = modelViewMatrix * vec4( p, 1.0 );
				gl_Position = projectionMatrix * view;
				gl_PointSize = clamp( ( 0.9 + 1.6 * way.z ) * size * scale * 700.0 / max( 1.0, - view.z ), 1.0, 10.0 );
				#include <logdepthbuf_vertex>
			}
		`,
		fragmentShader: /* glsl */ `
			uniform vec3 dust;
			varying float vHot;
			varying float vFade;
			#include <common>
			#include <logdepthbuf_pars_fragment>
			void main() {
				#include <logdepthbuf_fragment>
				vec2 d = gl_PointCoord - 0.5;
				float a = smoothstep( 0.5, 0.15, length( d ) ) * vFade;
				if ( a < 0.01 ) discard;
				vec3 colour = mix( dust * 1.15, vec3( 1.6, 1.25, 0.8 ), vHot );
				gl_FragColor = vec4( colour, a );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
			}
		`,
		transparent: true,
		depthWrite: false,
		blending: NormalBlending,
	} );

}

// bodyOf( id ); blocked( lat, lon ): no strike there (your Moon base, the landers); dustColour( id );
// detail(); still(); challengeRunning(); onReach( strike ); chip; pause; now().
export function createMoonStrikes( { bodyOf, blocked = () => false, dustColour = () => 0xcfc8bc, detail = () => 1, still = () => false, challengeRunning = () => false, onReach = () => {}, chip = null, pause = null, now = () => Date.now(), particles = null } ) {

	let world = null;
	let on = wanted();
	let group = null;
	const slots = [];
	let found = [];
	let since = LOOK;
	let shower = { name: null, factor: 1 };
	let forced = null;
	const got = new Set();
	let chipText = null;
	const geometry = ejectaGeometry();
	const disc = new CircleGeometry( 1, 32 ).rotateX( - Math.PI / 2 );
	let glow = null;
	const _p = new Vector3(), _up = new Vector3(), _north = new Vector3(), _east = new Vector3(), _south = new Vector3();
	const _basis = new Matrix4(), _q = new Quaternion();

	const box = pause?.querySelector( '.moon-strikes-toggle' );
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
		world = id === 'moon' ? id : null;
		if ( ! world ) return;
		const body = bodyOf( world );
		if ( ! body ) {

			world = null;
			return;

		}

		group = body.group;
		glow ??= glowTexture();
		const colour = dustColour( world );
		for ( let n = 0; n < MOST; n ++ ) {

			const root = new Group();
			root.name = `meteorite-strike-${ n }`;
			root.visible = false;
			const ejecta = new Points( geometry, ejectaMaterial( colour ) );
			ejecta.frustumCulled = false;
			ejecta.renderOrder = 1;
			const flash = new Sprite( new SpriteMaterial( { map: glow, blending: AdditiveBlending, depthWrite: false, transparent: true } ) );
			flash.renderOrder = 2;
			// The new crater's floor, glowing as it cools; and a dark splash of fresh ejecta round it.
			const ember = new Mesh( disc, new MeshBasicMaterial( { color: 0xff8a3c, blending: AdditiveBlending, depthWrite: false, transparent: true } ) );
			ember.position.y = 0.15;
			const splash = new Mesh( disc, new MeshBasicMaterial( { color: 0x000000, depthWrite: false, transparent: true, opacity: 0.35 } ) );
			splash.position.y = 0.1;
			for ( const o of [ ejecta, flash, ember, splash ] ) o.raycast = () => {};
			root.add( splash, ember, ejecta, flash );
			group.add( root );
			slots.push( { root, ejecta, flash, ember, splash } );

		}

		since = LOOK;
		particles?.load();

	}

	function clear() {

		for ( const s of slots ) {

			if ( s.sparks ) particles.remove( s.sparks.system );
			s.root.removeFromParent();
			s.ejecta.material.dispose();
			s.flash.material.dispose();
			s.ember.material.dispose();
			s.splash.material.dispose();

		}

		slots.length = 0;
		found = [];
		group = null;
		showChip( null );

	}

	// Every frame: `car` { lat, lon } on the Moon (driving or paused), else null; `driving`.
	function update( dt, { car, driving } ) {

		if ( ! world ) return;
		const active = on && !! car;
		if ( ! active ) {

			for ( const s of slots ) s.root.visible = false;
			showChip( null );
			return;

		}

		const body = bodyOf( world );
		const ms = now();
		const radius = body.radius ?? 1737400;
		since += dt;
		if ( since >= LOOK ) {

			since = 0;
			shower = showerAt( ms );
			found = strikesNear( car.lat, car.lon, ms, { radius, factor: shower.factor } ).filter( strike => ! blocked( strike.lat, strike.lon ) );
			if ( forced?.strikes ) found.unshift( ...forced.strikes( car, ms ) );
			found = found.slice( 0, MOST );

		}

		// Each strike's age now (not only at the last look).
		for ( const strike of found ) strike.age = ( ms - strike.at ) / 1000;
		const mPerLat = radius * RAD;
		for ( let n = 0; n < slots.length; n ++ ) {

			const s = slots[ n ];
			const strike = found[ n ];
			if ( ! strike || strike.age < 0 || strike.age > Math.max( STRIKE.lasts, STRIKE.fresh ) ) {

				s.root.visible = false;
				continue;

			}

			s.root.visible = true;
			placeOn( body, strike.lat, strike.lon, s.root );
			const age = strike.age;
			// Molten droplets with the flash (quarks-fx.js): thrown once, when a strike's first seen
			// within its first second; taken away once they've burnt out.
			if ( s.sparks && ( s.sparks.id !== strike.id || age > s.sparks.done ) ) {

				particles.remove( s.sparks.system );
				s.sparks = null;

			}

			if ( ! s.sparks && s.sparked !== strike.id && age < 1 && ! still() && particles?.loaded ) {

				s.root.updateMatrixWorld( true );
				const made = particles.strikeSparks( s.root, { size: strike.size, gravity: G } );
				if ( made ) s.sparks = { ...made, id: strike.id };
				s.sparked = strike.id;

			}

			// The flash: a few tenths of a second, seen from km off.
			const flash = still() ? 0 : Math.max( 0, 1 - age / 0.6 ) ** 2;
			s.flash.visible = flash > 0.01;
			s.flash.material.opacity = flash;
			s.flash.position.y = 6 * strike.size;
			s.flash.scale.setScalar( ( 40 + 140 * strike.size ) * ( 0.6 + 0.4 * flash ) );
			// The ejecta.
			const u = s.ejecta.material.uniforms;
			u.age.value = age;
			u.size.value = strike.size;
			u.fast.value = 30 + 25 * strike.seed;
			u.scale.value = drawRatio();
			s.ejecta.geometry.setDrawRange( 0, Math.round( GRAINS * Math.min( 1, detail() ) ) );
			// The glowing floor, cooling over the strike's time; the dark splash round it, there for good
			// while it's shown (fading at the end with the rest).
			const cool = Math.max( 0, 1 - age / STRIKE.lasts );
			s.ember.material.opacity = 0.95 * cool;
			s.ember.scale.setScalar( 6 * strike.size );
			const out = Math.min( 1, age / 3 );
			s.splash.scale.setScalar( ( 6 + 22 * out ) * strike.size );
			s.splash.material.opacity = 0.32 * Math.min( 1, ( Math.max( STRIKE.lasts, STRIKE.fresh ) - age ) / 10 );
			s.root.updateMatrixWorld( true );

		}

		// Reached: the car on a fresh crater.
		if ( driving && ! challengeRunning() ) {

			for ( const strike of found ) {

				if ( got.has( strike.id ) ) continue;
				const north = ( car.lat - strike.lat ) * mPerLat;
				const east = ( car.lon - strike.lon ) * mPerLat * Math.cos( car.lat * RAD );
				if ( ! reached( strike, east, north ) ) continue;
				got.add( strike.id );
				onReach( strike );

			}

		}

		// The chip: the nearest fresh one not yet reached.
		const next = found.filter( s => s.age >= 0 && s.age <= STRIKE.fresh && ! got.has( s.id ) )
			.map( s => {

				const north = ( s.lat - car.lat ) * mPerLat;
				const east = ( s.lon - car.lon ) * mPerLat * Math.cos( car.lat * RAD );
				return { ...s, away: Math.hypot( north, east ), bearing: Math.atan2( east, north ) / RAD };

			} )
			.sort( ( a, b ) => a.away - b.away )[ 0 ];
		showChip( chipOf( { strike: next, shower } ) );

	}

	// `object` stood upright on the ground at ( lat, lon ), its y up and -z north.
	function placeOn( body, lat, lon, object ) {

		const ground = body.heightAt( lat, lon ) ?? 0;
		body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, ground, _p );
		body.ellipsoid.getCartographicToPosition( lat * RAD, lon * RAD, ground + 1, _up ).sub( _p ).normalize();
		body.ellipsoid.getCartographicToPosition( ( lat + 0.001 ) * RAD, lon * RAD, ground, _north ).sub( _p );
		_north.addScaledVector( _up, - _north.dot( _up ) ).normalize();
		_east.crossVectors( _north, _up ).normalize();
		_south.copy( _north ).negate();
		_basis.makeBasis( _east, _up, _south );
		_q.setFromRotationMatrix( _basis );
		object.position.copy( _p );
		object.quaternion.copy( _q );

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
		// The strikes looked at, how many reached, and the shower now (the tests).
		get strikes() {

			return found.map( s => ( { ...s } ) );

		},
		get reached() {

			return got.size;

		},
		get shower() {

			return { ...shower };

		},
		// For the tests and the owner's screenshots: { strikes( car, ms ): [ strike ] } put before the
		// real ones; null to go back.
		force( what ) {

			forced = what;
			since = LOOK;

		},
	};

}

export { STRIKE };
