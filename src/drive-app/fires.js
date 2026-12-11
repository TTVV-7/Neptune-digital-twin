import { CanvasTexture, Color, CustomBlending, Group, MathUtils, OneFactor, Sprite, SpriteMaterial, Vector3, ZeroFactor } from 'three';
import { FIRES_REACH, fireWords, firesNear, smokeOf } from './events-rules.js';

// Wildfires burning near the car now (docs/world-drive.md, "Earthquakes, storms and wildfires"), for
// everyone: NASA FIRMS's hotspots of the past day (the Worker's GET /api/fires, earth-events.js), each
// a column of smoke rising where the satellites saw it burn, as tall as the fire's strong, drifting
// and leaning a little; at night a fire's orange glow at its foot, seen from far off. A chip counts
// them, or says where the one is. Only while driving on the Earth; none when the Worker has no FIRMS
// key.

// The car's cell asked again after this long (s), or after nothing came back, AGAIN_EMPTY.
const ASK = 30 * 60;
const AGAIN_EMPTY = 30 * 60;
const CELL = 1;
// How often (s) the fires near the car are looked for, and the most drawn.
const LOOK = 3;
const MOST = 40;
const SMOKE_LAYERS = 4;
const TEST = import.meta.env?.DEV ? window.worldDriveEventsTest ?? null : null;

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

// scene; earth: the Earth's group; ellipsoid; daylight: daylight.js's; chip: its element, or null.
export function createFires( { scene, earth, ellipsoid, daylight, chip = null } ) {

	const group = new Group();
	group.name = 'wildfires';
	const smokeTexture = softDisc( 'rgba(255,255,255,0.9)', 'rgba(255,255,255,0)' );
	// (Added light: its colour fades to black, as its alpha is let be.)
	const glowTexture = softDisc( 'rgba(255,255,255,1)', 'rgba(0,0,0,1)' );
	const smokeColour = new Color( 0x8a8580 );
	const nightSmoke = new Color( 0x6b4a38 );
	const glowColour = new Color( 1, 0.42, 0.12 );
	const smokeMaterials = Array.from( { length: SMOKE_LAYERS }, () => new SpriteMaterial( { map: smokeTexture, color: smokeColour, transparent: true, opacity: 0.5, depthWrite: false, fog: true } ) );
	const glowMaterial = new SpriteMaterial( {
		map: glowTexture, color: glowColour, transparent: true, depthWrite: false,
		blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
	} );

	// One drawn fire: { group, layers: [ Sprite ], glow: Sprite }, reused.
	const drawn = [];
	function drawnAt( i ) {

		if ( drawn[ i ] ) return drawn[ i ];
		const one = new Group();
		const layers = smokeMaterials.map( material => new Sprite( material ) );
		const glow = new Sprite( glowMaterial );
		one.add( ...layers, glow );
		group.add( one );
		drawn[ i ] = { group: one, layers, glow };
		return drawn[ i ];

	}

	let fires = [];
	let cell = null;
	let asking = false;
	let nextAsk = 0;
	let clock = 0;
	let looked = - Infinity;
	let near = [];

	async function ask( car, key ) {

		asking = true;
		let answer = null;
		try {

			answer = TEST?.fires ? { fires: TEST.fires } : await fetch( `/api/fires?lat=${ car.lat.toFixed( 3 ) }&lon=${ car.lon.toFixed( 3 ) }`, { credentials: 'same-origin' } ).then( res => res.status === 200 ? res.json() : null );

		} catch {

			answer = null;

		}

		if ( cell === key ) fires = Array.isArray( answer?.fires ) ? answer.fires : [];
		looked = - Infinity;
		asking = false;
		nextAsk = clock + ( answer ? ASK : AGAIN_EMPTY );

	}

	const _p = new Vector3();
	const _up = new Vector3();
	const DEG = MathUtils.DEG2RAD;

	return {

		group,

		// Every frame. dt (s); car: { lat, lon, height (m over the ellipsoid) } while driving on the
		// Earth, else null.
		update( dt, { car } ) {

			clock += dt;
			if ( ! car ) {

				if ( group.parent ) group.removeFromParent();
				if ( chip && ! chip.hidden ) chip.hidden = true;
				return;

			}

			const key = `${ Math.floor( car.lat / CELL ) },${ Math.floor( car.lon / CELL ) }`;
			if ( key !== cell ) {

				cell = key;
				fires = [];
				nextAsk = clock;

			}

			if ( ! asking && clock >= nextAsk ) ask( car, key );
			if ( clock - looked >= LOOK ) {

				looked = clock;
				near = firesNear( fires, car.lat, car.lon ).slice( 0, MOST );

			}

			if ( chip ) {

				const words = fireWords( near );
				if ( chip.textContent !== words ) chip.textContent = words;
				chip.hidden = ! words;

			}

			if ( ! near.length ) {

				if ( group.parent ) group.removeFromParent();
				return;

			}

			if ( ! group.parent ) scene.add( group );
			const day = daylight.sun.on ? daylight.sun.day : 1;
			smokeMaterials.forEach( ( material, i ) => {

				material.color.lerpColors( nightSmoke, smokeColour, day );
				material.opacity = 0.42 - i * 0.06;

			} );
			earth.updateMatrixWorld();
			near.forEach( ( { fire, km }, i ) => {

				const one = drawnAt( i );
				one.group.visible = true;
				const [ lat, lon, frp ] = fire;
				const { wide, tall } = smokeOf( frp );
				// On the ground as high as the car's (the fire's own ground isn't known): the column's
				// tall enough that a hill's difference doesn't show.
				ellipsoid.getCartographicToPosition( lat * DEG, lon * DEG, car.height - 30, _p );
				ellipsoid.getCartographicToNormal( lat * DEG, lon * DEG, _up );
				_p.applyMatrix4( earth.matrixWorld );
				_up.transformDirection( earth.matrixWorld );
				one.layers.forEach( ( sprite, layer ) => {

					// Each layer higher and wider, drifting and swelling slowly.
					const f = ( layer + 0.5 ) / SMOKE_LAYERS;
					const sway = Math.sin( clock * 0.05 + i * 1.7 + layer ) * wide * 0.15 * f;
					const size = wide * ( 0.7 + 1.1 * f ) * ( 1 + 0.06 * Math.sin( clock * 0.3 + layer * 2 + i ) );
					sprite.position.copy( _p ).addScaledVector( _up, tall * f );
					sprite.position.x += sway;
					sprite.scale.set( size, size * 1.6, 1 );

				} );
				// The glow: at night, at its foot, seen far off.
				one.glow.visible = day < 0.6;
				if ( one.glow.visible ) {

					const flicker = 0.85 + 0.15 * Math.sin( clock * 9 + i * 3 ) * Math.sin( clock * 5.3 + i );
					const size = ( 120 + wide * 0.4 ) * flicker * ( 1 + km / FIRES_REACH );
					one.glow.position.copy( _p ).addScaledVector( _up, 40 );
					one.glow.scale.set( size, size * 0.7, 1 );
					glowMaterial.color.copy( glowColour ).multiplyScalar( 1 - day / 0.6 );

				}

			} );
			for ( let i = near.length; i < drawn.length; i ++ ) drawn[ i ].group.visible = false;

		},

		// For tests: the fires known in the car's cell, and those near it.
		get fires() {

			return fires;

		},
		get near() {

			return near;

		},

	};

}
