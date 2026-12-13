// Ride mode's set routes (ride-routes.json, built by scripts/build-ride-routes.mjs from
// OpenStreetMap's roads and Copernicus's heights): where the rider is along one, the steering that
// keeps the bike on its road (most riders on a trainer don't steer), and what's coming up: the
// road's rise and fall ahead, the next climb and how far to its top, and how far to the finish.
// No three.js here, so it's tested on its own (scripts/test-drive-ride.mjs).

const R = 6371008.8;
const RAD = Math.PI / 180;

// How far ahead the steering aims (m): at least AIM, or AIM_TIME s at the speed it's going.
export const AIM = 8;
export const AIM_TIME = 1.1;
// Degrees off the way ahead for full steering.
export const FULL_LOCK = 15;
// Off the road by more than OFF m for OFF_TIME s, or stuck (under STUCK m/s, pedalling) for
// STUCK_TIME s: put back on the road, PUT_AHEAD m on from where it was.
export const OFF = 22;
export const OFF_TIME = 2;
export const STUCK = 0.8;
export const STUCK_TIME = 3;
export const PUT_AHEAD = 6;
// Where it's looked for along the road: from BACK m behind where it was to AHEAD m on (a hairpin's
// other side is near, but not that near along the road).
const BACK = 40;
const AHEAD = 160;
// A climb: at least CLIMB_GAIN m up, at CLIMB_GRADE or more on average, its dips under DIP m.
export const CLIMB_GAIN = 20;
export const CLIMB_GRADE = 0.03;
const DIP = 6;

// Metres east and north from a to b ([ lat, lon ]): flat, as near as these distances need.
export function offsetOf( a, b ) {

	const k = Math.cos( ( a[ 0 ] + b[ 0 ] ) / 2 * RAD );
	return [ ( b[ 1 ] - a[ 1 ] ) * RAD * R * k, ( b[ 0 ] - a[ 0 ] ) * RAD * R ];

}

export const bearingOf = ( a, b ) => {

	const [ e, n ] = offsetOf( a, b );
	return ( Math.atan2( e, n ) / RAD + 360 ) % 360;

};

// -180 to 180: how far to turn from `from` to `to` (degrees, clockwise).
export const turnOf = ( from, to ) => ( ( to - from ) % 360 + 540 ) % 360 - 180;

// The climbs on a route: stretches that rise at least CLIMB_GAIN m at CLIMB_GRADE or more, with the
// dips in them small. Each { from, to (m along), gain (m), grade }.
export function climbsOf( heights, step ) {

	const climbs = [];
	let start = 0, top = 0;
	const close = () => {

		const gain = heights[ top ] - heights[ start ];
		const length = ( top - start ) * step;
		if ( gain >= CLIMB_GAIN && length > 0 && gain / length >= CLIMB_GRADE ) climbs.push( { from: start * step, to: top * step, gain, grade: gain / length } );

	};
	for ( let i = 1; i < heights.length; i ++ ) {

		if ( heights[ i ] > heights[ top ] ) top = i;
		// Dropped more than a dip below the top, or flat on for long enough to bring the average
		// under a climb's: that climb's over, and the next starts from the lowest point since.
		const flat = ( i - top ) * step > 400 && heights[ i ] - heights[ top ] < DIP;
		if ( heights[ top ] - heights[ i ] > DIP || flat ) {

			close();
			start = top = i;

		}

		// (On the flat before it, the climb's foot moves along with the rider.)
		if ( heights[ i ] < heights[ start ] || top === start && heights[ i ] <= heights[ start ] ) start = top = i;

	}

	close();
	return climbs;

}

// A route, ready to ride: { id, name, length (m), climb (m), points: [ lat, lon, height ], ... } and
// what's worked out of it.
export function routeOf( data ) {

	const step = data.step;
	const points = data.points;
	const heights = points.map( p => p[ 2 ] );
	const length = ( points.length - 1 ) * step;
	return {
		...data, points, step, length, heights,
		climbs: climbsOf( heights, step ),
		start: { lat: points[ 0 ][ 0 ], lon: points[ 0 ][ 1 ], heading: bearingOf( points[ 0 ], points[ Math.min( points.length - 1, 3 ) ] ) },
		// The point `along` m from the start (between its points).
		at( along ) {

			const f = Math.min( Math.max( along / step, 0 ), points.length - 1 );
			const i = Math.min( Math.floor( f ), points.length - 2 ), t = f - i;
			const a = points[ i ], b = points[ i + 1 ];
			return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t, a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t ];

		},
		heightAt( along ) {

			return this.at( along )[ 2 ];

		},
	};

}

// Where a spot is along the route, looked for near where it was (`along`): { along, off } (m along
// it, and m off its line).
export function locate( route, spot, along = 0 ) {

	const { points, step } = route;
	const from = Math.max( 0, Math.floor( ( along - BACK ) / step ) );
	const to = Math.min( points.length - 1, Math.ceil( ( along + AHEAD ) / step ) );
	let best = { along, off: Infinity };
	for ( let i = from; i < to; i ++ ) {

		// Onto the piece from point i to i + 1, flat round point i.
		const [ be, bn ] = offsetOf( points[ i ], points[ i + 1 ] );
		const [ pe, pn ] = offsetOf( points[ i ], spot );
		const len2 = be * be + bn * bn || 1;
		const t = Math.min( 1, Math.max( 0, ( pe * be + pn * bn ) / len2 ) );
		const off = Math.hypot( pe - be * t, pn - bn * t );
		if ( off < best.off ) best = { along: ( i + t ) * step, off };

	}

	return best;

}

// The steering (-1 left to 1 right) that turns `heading` toward the road AIM m (or more, at speed)
// on from `along`, and that bearing.
export function steerOf( route, spot, heading, speed, along ) {

	const aim = route.at( along + Math.max( AIM, Math.abs( speed ) * AIM_TIME ) );
	const bearing = bearingOf( spot, aim );
	const turn = turnOf( heading, bearing );
	return { steer: Math.max( - 1, Math.min( 1, turn / FULL_LOCK ) ), bearing };

}

// The road's heights from `along` to `span` m on, every `every` m: [ { along, height } ].
export function profileAhead( route, along, span = 2000, every = 20 ) {

	const out = [];
	const end = Math.min( route.length, along + span );
	for ( let d = along; d <= end + 0.01; d += every ) out.push( { along: d, height: route.heightAt( d ) } );
	return out;

}

// What's coming up from `along`: the climb it's on or the next one ({ on, start (m to its foot),
// top (m to its top), left (m to climb), grade, gain }), and the metres to the finish.
export function comingUp( route, along ) {

	const climb = route.climbs.find( c => c.to > along + 1 );
	return {
		toFinish: Math.max( 0, route.length - along ),
		climb: climb && {
			on: climb.from <= along,
			start: Math.max( 0, climb.from - along ),
			top: climb.to - along,
			left: Math.max( 0, climb.to > along ? route.heightAt( climb.to ) - route.heightAt( Math.max( along, climb.from ) ) : 0 ),
			gain: climb.gain,
			grade: climb.grade,
		},
	};

}

// The rider's way along a route, a frame at a time: `step( spot, heading, speed, pedalling, dt )`
// gives the steering, and whether it should be put back on the road (and where: { de, dn,
// heading } from where it is), as `put`; `along`, `off` and `done` say where it is.
export function follow( route ) {

	let along = 0, off = 0, offFor = 0, stuckFor = 0, done = false;
	return {
		get along() {

			return along;

		},
		get off() {

			return off;

		},
		get done() {

			return done;

		},
		step( spot, heading, speed, pedalling, dt ) {

			const here = locate( route, [ spot.lat, spot.lon ], along );
			// Forward only, as far as the race is concerned (a wobble back doesn't take distance off).
			along = Math.max( along, here.along );
			off = here.off;
			if ( along >= route.length - 3 ) done = true;
			offFor = off > OFF ? offFor + dt : 0;
			stuckFor = pedalling && Math.abs( speed ) < STUCK ? stuckFor + dt : 0;
			let put = null;
			if ( ! done && ( offFor >= OFF_TIME || stuckFor >= STUCK_TIME ) ) {

				offFor = stuckFor = 0;
				along = Math.min( route.length, along + PUT_AHEAD );
				const to = route.at( along );
				const [ de, dn ] = offsetOf( [ spot.lat, spot.lon ], to );
				put = { de, dn, heading: bearingOf( to, route.at( along + 10 ) ) };

			}

			return { ...steerOf( route, [ spot.lat, spot.lon ], heading, speed, along ), put };

		},
	};

}
