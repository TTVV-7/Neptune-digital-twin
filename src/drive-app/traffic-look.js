import { Color, InstancedBufferAttribute, InstancedMesh } from 'three';

// How the Earth's made-up traffic (traffic.js) looks: City Drive's own car models (city/fleet.js), their
// wheels turning, brake lamps lit, and a dark patch on the road under each (city/car-shadows.js), as
// Google's ground takes no shadow of theirs. Fetched the first time there's traffic to draw.

// Of the cars: mostly the everyday ones, with a taxi and a van or two among them.
export const FLEET = {
	car: [ 'sedan', 'suv', 'hatchback', 'taxi', 'compact', 'pickup', 'wagon', 'sedan', 'minivan', 'hatchback', 'postvan', 'suv', 'coupe', 'compact', 'wagon', 'offroad', 'sport', 'hatchback', 'sedan', 'suv' ],
	bus: [ 'citybus' ],
};
// Every car there can be of one kind (traffic.js's MOST and its buses).
const MOST = 28;
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// (Only the traffic is under it, all of it near.)
const MIDDLE = { x: 0, z: 0 };
const BURNT = new Color( 0x1d1a18 );

// The fleet's cars in `group`: each frame begin(), put() for each car, end().
export async function dressed( group ) {

	const [ { loadFleet, fleetPaint }, { carShadows } ] = await Promise.all( [ import( './city/fleet.js' ), import( './city/car-shadows.js' ) ] );
	const { kinds, map } = await loadFleet(), { material } = fleetPaint( map ), shades = carShadows(), meshes = {}, colour = new Color(), under = [];
	if ( shades ) group.add( shades.mesh );

	function meshOf( name ) {

		if ( meshes[ name ] ) return meshes[ name ];
		const geometry = ( TOUCH ? kinds[ name ].geometry : kinds[ name ].close ?? kinds[ name ].geometry ).clone();
		geometry.setAttribute( 'drive', new InstancedBufferAttribute( new Float32Array( MOST * 4 ), 4 ) );
		const mesh = new InstancedMesh( geometry, material, MOST );
		mesh.name = `traffic-${ name }`;
		mesh.setColorAt( 0, colour );
		mesh.frustumCulled = false;
		mesh.count = 0;
		group.add( mesh );
		return meshes[ name ] = mesh;

	}

	return {
		meshes,
		sizeOf: car => kinds[ car.model ] ?? null,
		begin() {

			under.length = 0;
			for ( const mesh of Object.values( meshes ) ) mesh.count = 0;

		},
		put( car, matrix, hex, onRoad ) {

			const kind = kinds[ car.model ];
			if ( ! kind ) return;
			const mesh = meshOf( car.model );
			if ( mesh.count >= MOST ) return;
			const i = mesh.count ++, ride = car.ride;
			mesh.setMatrixAt( i, matrix );
			mesh.setColorAt( i, car.burnt ? colour.set( hex ).lerp( BURNT, 0.8 ) : colour.set( hex ) );
			mesh.geometry.attributes.drive.setXYZW( i, ( ( ride?.gone ?? 0 ) / kind.radius ) % ( Math.PI * 2 ), ride?.steer ?? 0, onRoad && ride?.brake ? 1 : 0, 1 );
			if ( onRoad ) under.push( { on: true, e: - ride.x, y: ride.y, n: ride.z, heading: ride.heading, pitch: ride.pitch, length: kind.length, width: kind.width } );

		},
		end() {

			for ( const mesh of Object.values( meshes ) ) {

				mesh.visible = mesh.count > 0;
				if ( ! mesh.count ) continue;
				mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = mesh.geometry.attributes.drive.needsUpdate = true;

			}

			shades?.update( MIDDLE, under );

		},
		clear() {

			this.begin();
			this.end();

		},
	};

}

const RAD = Math.PI / 180;
const turnBy = ( a, b ) => Math.atan2( Math.sin( b - a ), Math.cos( b - a ) );

/**
 * How a car sits on the road this frame, from how it sat the last: its ground's only looked for a few
 * times a second, so it's carried on along the slope between two looks and eased onto the next.
 * @param was the last frame's, or null for a car just put there
 * @param now { x, z where it is (scene), y the ground last found and when it was `looked` for, heading (°), speed (m/s) }
 * @returns { x, y, z, heading (rad), pitch (rad, its front up), steer (rad), brake, gone (m), ... }
 */
export function rideOver( was, { x, z, y, looked, heading, speed }, dt ) {

	const to = heading * RAD;
	if ( ! was || Math.hypot( x - was.x, z - was.z ) > 12 ) return { x, y, z, heading: to, pitch: 0, slope: 0, steer: 0, brake: false, since: 0, gone: 0, speed, from: { x, z, y, looked } };
	let { slope, from, since } = was;
	if ( looked !== from.looked ) {

		const run = Math.hypot( x - from.x, z - from.z );
		// (Hardly moved: the same ground. A step up or down is a car in Google's picture, or a kerb: no hill.)
		if ( run > 1 ) { const rise = ( y - from.y ) / run; slope = Math.abs( rise ) > 0.35 ? 0 : slope + ( rise - slope ) * 0.5; from = { x, z, y, looked }; }
		else from = { ...from, looked };

	}

	const step = speed * dt, ease = Math.min( 1, dt * 5 ), by = turnBy( was.heading, to ), turned = by * Math.min( 1, dt * 7 );
	// (Lit a moment at least, so they don't flicker.)
	since = speed < was.speed - 1.2 * dt || speed < 0.3 ? 0.25 : Math.max( 0, since - dt );
	return {
		x, z, slope, from, since, speed,
		y: was.y + slope * step + ( y - was.y - slope * step ) * ease,
		heading: was.heading + turned,
		pitch: was.pitch + ( Math.atan( slope ) - was.pitch ) * ease,
		steer: Math.max( - 0.5, Math.min( 0.5, step > 0.01 ? Math.atan( turned / step * 2.7 ) : was.steer ) ),
		brake: since > 0,
		gone: was.gone + step,
	};

}
