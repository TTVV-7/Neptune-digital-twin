// The rules of City Drive's submarine: how it moves, what stops it, and what there is to find under a city.
// Sums only, no page and no three.js: scripts/test-city-submarine.mjs runs them in Node. submarine.js is
// what's seen of it.
//
// Heights are the world's, 0 the sea's own level; headings degrees clockwise from north, as the Driver's.

// Deep enough to dive (m of water), how near the floor its middle comes, and how far under the surface it
// is when it's as high as it goes.
export const DIVE_DEPTH = 7;
export const CLEAR = 1.7;
export const TOP = 1.9;
// (m/s, m/s², ° a second)
const AHEAD = 15, ASTERN = 6, PUSH = 7, DRAG = 0.45, BRAKE = 1.2, TURN = 62, LIFT = 6.5, LIFT_EASE = 2.6;
// The bank is climbed as steeply as this and no steeper: past that it's a wall.
const STEEP = 1.6;
// Held up against the surface this long (s), it comes out of the water.
const BREACH = 0.35;

const clamp = ( v, a, b ) => Math.min( b, Math.max( a, v ) );
const ease = ( rate, dt ) => 1 - Math.exp( - rate * dt );
const RAD = Math.PI / 180;

export const createSub = ( { east, north, heading, y = - TOP, speed = 0 } ) => ( { east, north, y, heading, speed, vy: 0, turn: 0, pitch: 0, roll: 0, held: 0, bumped: 0 } );

/**
 * A frame of it. input: { gas, brake (0 to 1), steer (-1 left to 1 right), lift (-1 down to 1 up) }.
 * sea: { floor( e, n ), holds( e, n, room ), top: the highest it goes, solid: [ { e, n, y, r } ] }.
 * Returns true on the frame it breaks the surface. `bumped` is how hard (m/s) it ran into something.
 */
export function moveSub( sub, input, sea, dt ) {

	const gas = clamp( input.gas, 0, 1 ), brake = clamp( input.brake, 0, 1 );
	if ( brake > 0 && sub.speed > 0.3 ) sub.speed = Math.max( 0, sub.speed - ( PUSH * brake + sub.speed * BRAKE ) * dt );
	else sub.speed += PUSH * ( gas - brake * 0.6 ) * dt;
	sub.speed -= sub.speed * DRAG * dt * ( gas || brake ? 0.35 : 1.6 );
	sub.speed = clamp( sub.speed, - ASTERN, AHEAD );
	// (It answers its rudder a little even at a standstill: the side thrusters.)
	const bite = 0.45 + 0.55 * Math.min( 1, Math.abs( sub.speed ) / 6 );
	sub.turn += ( clamp( input.steer, - 1, 1 ) * TURN * bite * ( sub.speed < - 0.5 ? - 1 : 1 ) - sub.turn ) * ease( 3.4, dt );
	sub.heading = ( ( sub.heading + sub.turn * dt ) % 360 + 360 ) % 360;
	sub.vy += ( clamp( input.lift, - 1, 1 ) * LIFT - sub.vy ) * ease( LIFT_EASE, dt );

	sub.bumped = 0;
	const h = sub.heading * RAD, de = Math.sin( h ) * sub.speed * dt, dn = Math.cos( h ) * sub.speed * dt, far = Math.hypot( de, dn );
	const rests = ( e, n ) => sea.floor( e, n ) + CLEAR;
	// A step is open if it stays in the known sea, and the floor there is low enough to be climbed over.
	const open = ( e, n ) => sea.holds( e, n, 40 ) && rests( e, n ) <= Math.min( sea.top, sub.y + sub.vy * dt + far * STEEP + 0.02 );
	if ( far > 0 ) {

		if ( open( sub.east + de, sub.north + dn ) ) { sub.east += de; sub.north += dn; }
		else {

			// (Along the bank, if it's met at a slant.)
			if ( open( sub.east + de, sub.north ) ) sub.east += de;
			else if ( open( sub.east, sub.north + dn ) ) sub.north += dn;
			if ( Math.abs( sub.speed ) > 3 ) sub.bumped = Math.abs( sub.speed );
			sub.speed *= Math.exp( - 6 * dt ) * ( sub.bumped ? 0.6 : 1 );

		}

	}

	sub.y += sub.vy * dt;
	for ( const it of sea.solid ?? [] ) {

		const x = sub.east - it.e, y = sub.y - it.y, z = sub.north - it.n, d = Math.hypot( x, y, z ), room = it.r + CLEAR;
		if ( d >= room || d < 1e-6 ) continue;
		const e = it.e + x / d * room, n = it.n + z / d * room;
		if ( sea.holds( e, n, 40 ) && rests( e, n ) <= sea.top ) { sub.east = e; sub.north = n; }
		sub.y = it.y + y / d * room;
		const into = - ( x * Math.sin( h ) + z * Math.cos( h ) ) / d * sub.speed;
		if ( into > 0 ) { if ( into > 3 ) sub.bumped = into; sub.speed *= Math.exp( - 5 * dt ); }

	}

	const low = Math.min( sea.top, rests( sub.east, sub.north ) );
	if ( sub.y < low ) { sub.y = low; sub.vy = Math.max( 0, sub.vy ); }
	const atTop = sub.y >= sea.top;
	if ( atTop ) { sub.y = sea.top; sub.vy = Math.min( 0, sub.vy ); }
	sub.held = atTop && input.lift > 0.3 ? sub.held + dt : 0;

	// Its nose goes where it's going, and it leans into a turn.
	sub.pitch += ( clamp( sub.vy / ( Math.abs( sub.speed ) * 1.1 + 9 ), - 0.6, 0.6 ) * ( sub.speed < - 0.5 ? - 1 : 1 ) - sub.pitch ) * ease( 3, dt );
	sub.roll += ( - sub.turn / TURN * 0.32 * Math.min( 1, Math.abs( sub.speed ) / 8 ) - sub.roll ) * ease( 3, dt );
	return sub.held > BREACH;

}

// Where there's a way under, by city: its own things to find. at: east, north (m) of the city's middle; heading; near: how close (m)
// counts as found; name: as it's announced; what: what submarine.js puts there; about: a line of its story.
// Only the Beaver was really lost there (she ran onto the rocks below Prospect Point in July 1888, and
// broke up in 1892); the rest is made up, and says so by its name.
export const DIVES = {
	vancouver: {
		start: { name: 'The harbour (dive in a submarine)', at: [ - 2880, 1290 ], heading: 300 },
		finds: [
			{ id: 'beaver', what: 'beaver', name: 'Steamer Beaver', about: 'She really sank here, off Prospect Point, in 1892', at: [ - 3105, 1375 ], heading: 62, near: 24 },
			{ id: 'kelp', what: 'kelp', name: 'Kelp forest', about: 'Giant bull kelp, off Siwash Rock', at: [ - 4345, 800 ], heading: 0, near: 24 },
			{ id: 'octopus', what: 'octopus', name: 'Giant octopus', about: 'The biggest kind there is lives on this coast', at: [ - 2440, 860 ], heading: 200, near: 17 },
			{ id: 'plane', what: 'plane', name: 'Sunken seaplane', about: 'It missed its landing', at: [ - 1560, - 830 ], heading: 135, near: 18 },
			{ id: 'car', what: 'car', name: 'A sunken car', about: 'This one didn\'t turn into a boat', at: [ - 1985, - 1040 ], heading: 20, near: 14 },
			{ id: 'tug', what: 'tug', name: 'Sunken tugboat', about: 'Home to more fish than sailors now', at: [ - 640, 330 ], heading: 250, near: 24 },
			{ id: 'freighter', what: 'freighter', name: 'Sunken freighter', about: 'Swim along her deck', at: [ - 60, - 420 ], heading: 78, near: 34 },
			{ id: 'garden', what: 'garden', name: 'Anemone garden', about: 'Plumose anemones love cold, moving water', at: [ 1240, - 160 ], heading: 0, near: 22 },
			{ id: 'chest', what: 'chest', name: 'Sunken treasure', about: 'Finders keepers', at: [ 640, - 380 ], heading: 40, near: 12 },
		],
	},
};
export const FOUND_POINTS = 400, ALL_POINTS = 3000, CHEST_POINTS = 1500;

// The nearest one not found yet: { find, far (m), turn (° right of the way it's heading) }, or null.
export function sonar( finds, found, { east, north, heading } ) {

	let best = null;
	for ( const find of finds ) {

		if ( found.includes( find.id ) ) continue;
		const far = Math.hypot( find.at[ 0 ] - east, find.at[ 1 ] - north );
		if ( ! best || far < best.far ) best = { find, far };

	}

	if ( best ) best.turn = ( ( Math.atan2( best.find.at[ 0 ] - east, best.find.at[ 1 ] - north ) / RAD - heading ) % 360 + 540 ) % 360 - 180;
	return best;

}

// The one that's been come upon just now: near enough along the bed, and not far over it.
export const upon = ( finds, found, sub, floor ) => finds.find( f => ! found.includes( f.id ) && Math.hypot( f.at[ 0 ] - sub.east, f.at[ 1 ] - sub.north ) < f.near && sub.y - floor( ...f.at ) < f.near + 6 ) ?? null;
