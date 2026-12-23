import { Box3, Color, MathUtils } from 'three';
import { addHitFilter } from '../../walk.js';
import { tunnelLight } from './tunnels.js';

// Being under the ground (tunnels.js): what the drive has to know of it, frame by frame. In a tunnel
// what's over its roof isn't there for the car's rays (nor the sea, below its level); the sun and
// the sky's light go out a little way in and the car's own lights come on; no rain gets in; the
// camera stays under the roof; and the engine sounds off the walls (engine-sound.js's echo).

const smooth = ( a, b, v ) => { const t = MathUtils.clamp( ( v - a ) / ( b - a ), 0, 1 ); return t * t * ( 3 - 2 * t ); };

/**
 * How high to look down from for the ground at ( east, north ), for a ride at `here`: never from
 * over the roof it's under. (Off the top of a car park's ramp at speed it leaves the ground, and
 * looking from 4 m over it found the street over the ramp: it came up through it.)
 */
export function lookUnder( find, east, north, from, here ) {

	const roof = ( e, n ) => { const zone = find( e, n, here.y + 0.1 ); return zone?.roofed && here.y < zone.ceiling ? zone.ceiling - 0.05 : Infinity; };
	const near = Math.hypot( east - here.east, north - here.north ) < 8;
	return near ? Math.min( from, roof( here.east, here.north ), roof( east, north ) ) : from;

}

// find( east, north, height ) => tunnels.js's zone there, in whichever square that is
export function startBelow( { find } ) {

	const state = {
		// The tunnel the ride's in, or null; and how far under it is, 0 in the open to 1 well inside.
		zone: null, share: 0,
		// The camera's.
		eye: null, dark: 0,
	};

	const LAMPS = new Color( 0xffe6bd ), last = { zone: null, east: 0, north: 0, y: 0 }, boxes = new WeakMap(), hidden = new Set();
	addHitFilter( hit => {

		const { zone } = state;
		if ( ! zone ) return true;
		const name = hit.object.name;
		if ( /^tunnel/.test( name ) ) return true;
		if ( name === 'water' ) return false;
		// (Well in, there's nothing but the tunnel: a landmark's or a building's foot reaches down into some.)
		if ( zone.roofed && zone.kind !== 'parkade' && zone.out > 8 ) return false;
		return ! zone.roofed || hit.point.y < zone.ceiling - 0.3;

	} );

	return {
		state,
		// ( here: { east, north, y }, what's driven or walked; camera; built: the squares' tunnels )
		// ( landmarks: the city's, whose feet reach down through some tunnels )
		update( dt, here, camera, built, landmarks = [] ) {

			state.zone = here ? find( here.east, here.north, here.y + 0.6 ) : null;
			// (Pushed out through a wall, by a train or a hard corner: back to the last spot inside, never up
			// into the street.)
			if ( ! state.zone && here && last.zone?.roofed && last.zone.kind !== 'parkade' && last.zone.out > 6 && Math.hypot( here.east - last.east, here.north - last.north ) < 5 ) {

				const { off, left, half } = last.zone, back = Math.max( 0, Math.abs( off ) - half + 1.3 ) * Math.sign( off );
				Object.assign( here, { east: last.east - left[ 0 ] * back, north: last.north - left[ 1 ] * back, y: last.y, vy: 0 } );
				if ( here.speed ) here.speed *= 0.5;
				state.zone = last.zone;

			} else if ( here ) Object.assign( last, { zone: state.zone, east: here.east, north: here.north, y: here.y } );
			else last.zone = null;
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
				position.y = Math.min( position.y, Math.max( low - ( eye.kind === 'rail' ? 1 : 0.6 ), eye.floor + 0.8 ) );

			}

			// (Nor with its nose in the wall, seeing out past it: a hand's breadth or two in from it.)
			if ( eye?.roofed && eye.left ) {

				// (More of it up where the walls turn over into the roof.)
				const room = Math.min( 0.95, eye.half * 0.4 ) + ( /road|rail/.test( eye.kind ) ? Math.max( 0, 1.2 - ( eye.ceiling - position.y ) ) * 0.8 : 0 ), over = Math.abs( eye.off ) - ( eye.half - room ), way = Math.sign( eye.off );
				if ( over > 0 && ! find( - position.x + eye.left[ 0 ] * way * room * 1.05, position.z + eye.left[ 1 ] * way * room * 1.05, position.y ) ) { position.x += eye.left[ 0 ] * way * over; position.z -= eye.left[ 1 ] * way * over; }

			}

			state.eye = eye;
			const { zone } = state, goal = zone?.roofed ? smooth( 2, 32, zone.out ) : 0;
			state.share += ( goal - state.share ) * ( 1 - Math.exp( - dt * 5 ) );
			if ( Math.abs( goal - state.share ) < 0.002 ) state.share = goal;
			state.dark = here ? state.share : eye?.roofed ? smooth( 2, 32, eye.out ) : 0;
			// A landmark's foot, down across a tunnel: not drawn from in there (nor in its way, above).
			const deep = eye?.roofed && eye.kind !== 'parkade' ? eye.out : 0;
			if ( deep > 8 || hidden.size ) for ( const mark of landmarks ) {

				if ( deep > 8 && ! boxes.has( mark ) ) boxes.set( mark, new Box3().setFromObject( mark ) );
				const box = boxes.get( mark ), off = box ? Math.hypot( Math.max( box.min.x - position.x, 0, position.x - box.max.x ), Math.max( box.min.z - position.z, 0, position.z - box.max.z ) ) : Infinity;
				const hide = deep > 8 && box.min.y < eye.ceiling && off < ( deep > 60 ? 200 : 12 );
				if ( hide && mark.visible ) { mark.visible = false; hidden.add( mark ); } else if ( ! hide && hidden.delete( mark ) ) mark.visible = true;

			}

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
		light( { lights, scene, base, night, glare = [], ride = null } ) {

			const { dark } = state;
			tunnelLight.day.value = base.dim ?? 1;
			// (Its headlights, on the walls: the lining isn't lit by the scene's own lamps.)
			tunnelLight.beam.value = ride ? dark : 0;
			if ( ride ) { const turn = ride.heading * Math.PI / 180; tunnelLight.car.value.set( - ride.east, ride.y + 0.7, ride.north ); tunnelLight.aim.value.set( - Math.sin( turn ), - 0.05, Math.cos( turn ) ).normalize(); }
			for ( const material of glare ) { material.opacity = 0.75 * smooth( 0.35, 1, dark ) * ( 1 - night ); material.visible = material.opacity > 0.01; }
			if ( dark <= 0 ) return;
			// (The clock sets the sky's own colour again each frame, daytime.js.)
			lights.hemisphere.color.lerp( LAMPS, dark );
			lights.sun.intensity *= 1 - smooth( 0, 0.5, dark );
			lights.hemisphere.intensity = MathUtils.lerp( lights.hemisphere.intensity, 1.1, dark * 0.9 );
			scene.environmentIntensity = MathUtils.lerp( scene.environmentIntensity, 0.12, dark );

		},
	};

}
