import { Quaternion, Sprite, SpriteMaterial, Vector3 } from 'three';

const _turn = new Quaternion();

// Dust thrown up off the tyres on the far worlds (drive-fx.js): grains that fly in an arc at the
// world's gravity and are gone once they're back down to where they started, as the dust off the
// Apollo rovers' wheels flew with no air to hold it up. (Where there's air, Mars's, drive-fx.js
// keeps its floating puffs beside them as a haze.) The ground under a wheel is close enough to flat
// over a grain's few metres, so a grain lands by time: 2·vy/g after it's thrown.
//
// A grain lasts at most GRAIN_LONGEST s, so the asteroids' long, slow arcs don't pile up, and fades
// over the last FADE of its life. A pool of `size` sprites, the oldest reused for the newest.

export const GRAIN_LONGEST = 5;
const FADE = 0.3;
// How big a grain looks (m), a little either way.
const GRAIN_SIZE = 0.13;
const OPACITY = 0.85;

// root: the group to fly them in (one that stays put as the car moves: drive-fx.js's world);
// colour: the dust's; map: a soft round texture, if the page has one.
export function createGrains( root, { size = 160, colour, map = null } ) {

	const grains = [];
	for ( let i = 0; i < size; i ++ ) {

		const sprite = new Sprite( new SpriteMaterial( { map, color: colour, transparent: true, depthWrite: false } ) );
		sprite.visible = false;
		sprite.raycast = () => {};
		root.add( sprite );
		grains.push( { sprite, velocity: new Vector3(), gravity: 0, age: 0, life: 0 } );

	}

	let next = 0;
	let flying = 0;

	function land( grain ) {

		grain.sprite.visible = false;
		grain.life = 0;
		flying --;

	}

	return {

		// One grain from `at` at `velocity` (m/s), falling at `gravity` (m/s², this world's).
		throw( at, velocity, gravity ) {

			const grain = grains[ next ];
			next = ( next + 1 ) % grains.length;
			if ( grain.life > 0 ) flying --;
			const up = gravity > 0 ? 2 * velocity.y / gravity : 0;
			const life = Math.min( up, GRAIN_LONGEST );
			if ( ! ( life > 0 ) ) {

				grain.sprite.visible = false;
				grain.life = 0;
				return;

			}

			grain.sprite.position.copy( at );
			grain.velocity.copy( velocity );
			grain.gravity = gravity;
			grain.age = 0;
			grain.life = life;
			grain.sprite.scale.setScalar( GRAIN_SIZE * ( 0.7 + 0.6 * Math.random() ) );
			grain.sprite.material.opacity = OPACITY;
			grain.sprite.visible = true;
			flying ++;

		},

		update( dt ) {

			if ( flying === 0 ) return;
			for ( const grain of grains ) {

				if ( grain.life <= 0 ) continue;
				// Never past its landing: a long frame (a tab in the background) lands it, not under the ground.
				const step = Math.min( dt, grain.life - grain.age );
				grain.age += dt;
				if ( grain.age >= grain.life ) {

					land( grain );
					continue;

				}

				grain.sprite.position.addScaledVector( grain.velocity, step );
				grain.velocity.y -= grain.gravity * step;
				const left = 1 - grain.age / grain.life;
				grain.sprite.material.opacity = OPACITY * Math.min( 1, left / FADE );

			}

		},

		// The frame moved under them (drive-fx.js's transform, as the world is recentred on the car):
		// each where it was, flying the same way.
		transform( matrix ) {

			_turn.setFromRotationMatrix( matrix );
			for ( const grain of grains ) {

				if ( grain.life <= 0 ) continue;
				grain.sprite.position.applyMatrix4( matrix );
				grain.velocity.applyQuaternion( _turn );

			}

		},

		// Put down somewhere else: none left flying.
		clear() {

			for ( const grain of grains ) if ( grain.life > 0 ) land( grain );

		},

		// How many are flying now.
		get count() {

			return flying;

		},

	};

}
