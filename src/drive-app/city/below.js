import { Color, MathUtils } from 'three';
import { addHitFilter } from '../../walk.js';
import { tunnelLight } from './tunnels.js';

// Being under the ground (tunnels.js): what the drive has to know of it, frame by frame. In a tunnel
// what's over its roof isn't there for the car's rays (nor the sea, below its level); the sun and
// the sky's light go out a little way in and the car's own lights come on; no rain gets in; the
// camera stays under the roof; and the engine sounds off the walls (engine-sound.js's echo).

const smooth = ( a, b, v ) => { const t = MathUtils.clamp( ( v - a ) / ( b - a ), 0, 1 ); return t * t * ( 3 - 2 * t ); };

// find( east, north, height ) => tunnels.js's zone there, in whichever square that is
export function startBelow( { find } ) {

	const state = {
		// The tunnel the ride's in, or null; and how far under it is, 0 in the open to 1 well inside.
		zone: null, share: 0,
		// The camera's.
		eye: null, dark: 0,
	};

	// (The sky's own colour, put back when it's out again.)
	const LAMPS = new Color( 0xffe6bd ), sky = new Color();
	let tinted = false;
	addHitFilter( hit => {

		const { zone } = state;
		if ( ! zone ) return true;
		const name = hit.object.name;
		if ( /^tunnel/.test( name ) ) return true;
		if ( name === 'water' ) return false;
		return ! zone.roofed || hit.point.y < zone.ceiling - 0.3;

	} );

	return {
		state,
		// ( here: { east, north, y }, what's driven or walked; camera; built: the squares' tunnels )
		update( dt, here, camera, built ) {

			state.zone = here ? find( here.east, here.north, here.y + 0.6 ) : null;
			const { position } = camera;
			let eye = find( - position.x, position.z, position.y );
			// (Following somebody in under a roof, never up through it. Low roofs pull it in closer.)
			if ( ! eye && state.zone?.roofed ) {

				// (On a slope the floor there is lower than the ride's, or higher.)
				const near = ( e, n ) => { for ( const up of [ 1.5, 0, 3, - 1.5, 4.5, - 3 ] ) { const at = find( e, n, state.zone.floor + up ); if ( at?.roofed ) return at; } return null; };
				const under = near( - position.x, position.z );
				if ( under ) eye = under;
				// (Nor out through a wall: in along the line to what it follows, to the last spot inside.)
				else for ( let t = 0.1; t < 1 && ! eye; t += 0.1 ) {

					const e = - position.x + ( here.east + position.x ) * t, n = position.z + ( here.north - position.z ) * t, inside = near( e, n );
					if ( ! inside ) continue;
					eye = inside;
					position.x = - e;
					position.z = n;

				}

			}

			// (As far under it as the camera sees through what's close to it; in a car park, under the hall's
			// too from up its ramp.)
			if ( eye?.roofed ) {

				const low = eye.kind === 'parkade' && state.zone?.kind === 'parkade' ? Math.min( eye.ceiling, state.zone.ceiling ) : eye.ceiling;
				position.y = Math.min( position.y, Math.max( low - 0.6, eye.floor + 0.8 ) );

			}

			state.eye = eye;
			const { zone } = state, goal = zone?.roofed ? smooth( 2, 32, zone.out ) : 0;
			state.share += ( goal - state.share ) * ( 1 - Math.exp( - dt * 5 ) );
			if ( Math.abs( goal - state.share ) < 0.002 ) state.share = goal;
			state.dark = here ? state.share : eye?.roofed ? smooth( 2, 32, eye.out ) : 0;
			// What's not near isn't drawn at all: under the ground it's never seen from over it.
			const inside = !! ( eye || zone );
			for ( const { under, dx = 0, dy = 0 } of built ) if ( under?.count ) {

				const x = position.x + dx, z = position.z - dy;
				for ( const root of [ under.group, under.cover ] ) for ( const mesh of root.children ) {

					const s = mesh.geometry?.boundingSphere;
					if ( s ) mesh.visible = Math.hypot( s.center.x - x, s.center.z - z ) - s.radius < ( inside ? 700 : mesh.name === 'tunnel-cuts' ? 1500 : 260 );

				}

			}

		},
		// After the weather's and the clock's light for the frame: less of it, in here.
		light( { lights, scene, base, night, glare = [] } ) {

			const { dark } = state;
			tunnelLight.day.value = base.dim ?? 1;
			for ( const material of glare ) { material.opacity = 0.75 * smooth( 0.35, 1, dark ) * ( 1 - night ); material.visible = material.opacity > 0.01; }
			if ( tinted ) { lights.hemisphere.color.copy( sky ); tinted = false; }
			if ( dark <= 0 ) return;
			sky.copy( lights.hemisphere.color );
			tinted = true;
			lights.hemisphere.color.lerp( LAMPS, dark );
			lights.sun.intensity *= 1 - smooth( 0, 0.5, dark );
			lights.hemisphere.intensity = MathUtils.lerp( lights.hemisphere.intensity, 1.1, dark * 0.9 );
			scene.environmentIntensity = MathUtils.lerp( scene.environmentIntensity, 0.12, dark );

		},
	};

}
