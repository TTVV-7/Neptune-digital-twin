import { BufferGeometry, CircleGeometry, DataTexture, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4, MeshBasicMaterial, Quaternion, Sphere, Vector3 } from 'three';
import { FRAMES, crowdPaint, loadCrowd } from './walkers.js';
import { hallRide } from './halls.js';
import { runs } from './turning.js';

// The people in a great hall (halls.js): in from the street and across to a train, off a train and out, some stood under the
// board or at the desk in the middle, all of them getting out of a car's way. The street's own walkers' shapes and clothes.
// Each hall says where they come from and go to, in its own axes (m: x along its heading, z to its right).

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const KINDS = TOUCH ? 5 : 9, FAR = TOUCH ? 110 : 170, STRIDE = 1.45, CLOSE = 0.62;

const span = ( a, b, t ) => a + ( b - a ) * t;
const GRAND_CENTRAL = {
	count: 150,
	// Off the desk in the middle.
	round: [ 13.5, 0, 4.4 ],
	// How high the floor is over its own level, there: out on Vanderbilt Avenue it climbs.
	rise: ( x, z ) => z < - 60.2 ? Math.min( 0.4, ( - 60.2 - z ) * 0.033 ) : 0,
	// Each: how many use it, and the way from it into the middle of the hall, for a number 0 to 1 of their own.
	ends: [
		// 42nd Street, either way along it.
		{ share: 3, way: q => [ [ - 57.4, q < 0.5 ? - 21 : 21 ], [ - 56.2, span( - 3.6, 3.6, q ) ], [ - 31, span( - 3.4, 3.4, q ) ], [ - 14, span( - 3, 3, q ) ], [ - 3.4, span( - 3.6, 3.6, q ) ] ] },
		// Vanderbilt Avenue, between the stairs and under the balcony.
		{ share: 2.2, way: q => [ [ span( 4, 12, q ), - 77 ], [ span( 10.2, 16.8, q ), - 64 ], [ span( 10.2, 16.8, q ), - 44 ], [ span( 10, 17, q ), - 22.5 ] ] },
		// The gates to the trains, all along the north side.
		...[ - 2, - 1, 0, 1, 2 ].flatMap( bay => [ - 2.6, 2.6 ].map( off => ( { share: 0.75, way: q => { const z = bay * 14.4 + off; return [ [ 34.1, z + span( - 0.8, 0.8, q ) ], [ 31, z + span( - 1, 1, q ) ], ...Math.abs( z ) > 23 ? [ [ 28.2, Math.sign( z ) * 21.8 ] ] : [] ]; } } ) ) ),
		// The ways on under the balconies' ends.
		...[ - 1, 1 ].flatMap( e => [ - 1, 1 ].map( s => ( { share: 0.35, way: q => [ [ 13.5 + s * span( 13.4, 15.8, q ), e * 40.6 ], [ 13.5 + s * span( 13.4, 15.6, q ), e * 22.6 ] ] } ) ) ),
	],
	// Where some stop on their way ( x, z, how far about it, which way they look: x, z ), and for how long at most.
	stops: [
		...[ - 28.8, - 14.4, 14.4, 28.8 ].map( z => ( { at: [ - 3.6, z ], about: [ 0.5, 4 ], look: [ - 1, 0 ], long: 45 } ) ),
		{ ring: 4.7, long: 40 }, { ring: 5.1, long: 40 },
		{ at: [ 8, - 6 ], about: [ 6, 7 ], look: [ - 1, 0.1 ], long: 60 }, { at: [ 20, 9 ], about: [ 5, 6 ], look: [ - 1, - 0.4 ], long: 60 },
	],
};
// The World Trade Center's white hall: in off the street at each end and down a ramp, 8 m, to the floor; off to the trains under the
// balconies the ramps leave from, and in and out of the shops down both sides. Its outline is new_york_sites.py's (oc_foot).
const STREET = 8, RAMP = [ 15, 40 ], rim = x => 1.35 + 15.6 * Math.max( 0, 1 - x * x / 3080 ) ** 0.45;
const ramp = x => { const t = Math.max( 0, Math.min( 1, ( Math.abs( x ) - RAMP[ 0 ] ) / ( RAMP[ 1 ] - RAMP[ 0 ] ) ) ), e = 0.12; return STREET * ( t < e ? t * t / ( 2 * e ) : t > 1 - e ? 1 - e - ( 1 - t ) ** 2 / ( 2 * e ) : t - e / 2 ) / ( 1 - e ); };
const lip = z => 36 - 1.6 * ( 1 - Math.min( 1, ( Math.abs( z ) - 4.3 ) / ( rim( 36 ) - 5.5 ) ) ** 2 );
const OCULUS = {
	count: 170,
	round: [ 0, 0, 0 ],
	rise: ( x, z ) => Math.abs( x ) > 49 ? STREET - 0.05 : Math.abs( z ) < 4.6 ? ramp( x ) : 0,
	// Kept on a ramp or off it, out from under it, and behind the balconies' rails.
	hold: who => {

		const far = Math.abs( who.x ), off = Math.abs( who.z ), side = who.z < 0 ? - 1 : 1, end = who.x < 0 ? - 1 : 1;
		if ( who.fixed ) { who.z = side * Math.max( 4.9, Math.min( rim( far ) - 1.6, off ) ); who.x = end * Math.max( lip( who.z ) + 0.55, Math.min( 46, far ) ); }
		else if ( far > 48.9 ) { if ( far < 53 ) who.z = side * Math.min( 3.3, off ); }
		else if ( far > RAMP[ 0 ] - 0.8 ) who.z = side * ( off < 4.6 ? Math.min( 3.9, off ) : Math.max( 5.1, off ) );

	},
	// (How far to a side of the hall's middle there's room to step, there.)
	wide: ( x, z ) => Math.abs( x ) > RAMP[ 0 ] - 0.8 && Math.abs( z ) < 4.6 ? 3.9 : 99,
	ends: [
		...[ - 1, 1 ].map( e => ( { share: 3, way: q => [ [ e * 60, ( q < 0.5 ? - 1 : 1 ) * ( 9 + 14 * q ) ], [ e * 55, span( - 2.8, 2.8, q ) ], [ e * 40, span( - 3.3, 3.3, q ) ], [ e * 14, span( - 3.3, 3.3, q ) ], [ e * 9, span( - 4.5, 4.5, q ) ] ] } ) ),
		...[ - 1, 1 ].flatMap( e => [ - 1, 1 ].map( s => ( { share: 1.5, way: q => [ [ e * 43.6, s * span( 8, 11.2, q ) ], [ e * 36, s * span( 6.6, 9, q ) ], [ e * 12.5, s * span( 6, 9.5, q ) ] ] } ) ) ),
		// (Between two of the leaning posts, which are 2.59 m apart.)
		...[ - 12, - 8, - 3, 2, 7, 11 ].flatMap( post => [ - 1, 1 ].map( s => ( { share: 0.4, way: q => { const x = 2.59 * ( post + 0.5 ) - 50.5 + 2.59 * 19, in_ = rim( x ); return [ [ x + span( - 0.4, 0.4, q ), s * ( in_ + 2.3 ) ], [ x, s * ( in_ - 0.6 ) ], [ x, s * ( in_ - 4.4 ) ], [ Math.sign( x ) * Math.min( 12, Math.abs( x ) ), s * span( 6, 9.4, q ) ] ]; } } ) ) ),
	],
	stops: [
		{ at: [ 0, 5 ], about: [ 10, 4 ], look: [ 1, 0.1 ], long: 60 }, { at: [ 0, - 5 ], about: [ 10, 4 ], look: [ - 1, 0.15 ], long: 60 }, { at: [ 0, 0 ], about: [ 6, 6 ], look: [ - 1, 0 ], long: 45 },
		{ at: [ 6, 9 ], about: [ 5, 2.5 ], look: [ 0.4, 1 ], long: 40 }, { at: [ - 7, - 9 ], about: [ 5, 2.5 ], look: [ - 0.3, - 1 ], long: 40 },
	],
	// Some who only stand and look, along the balconies' rails.
	watch: { share: 0.13, up: STREET, at: q => { const e = q < 0.5 ? - 1 : 1, r = q * 2 % 1, z = ( r < 0.5 ? - 1 : 1 ) * span( 5.2, rim( 36 ) - 1.9, r * 2 % 1 ); return { x: e * ( lip( z ) + 0.6 ), z, look: [ - e, - z * 0.03 ] }; } },
};
// The train hall in the old post office: in from 33rd and 31st Streets, down the moving stairs to the trains, in and out of the shops.
const WAY = 6.2, WELLS = [ - 25.4, - 8.1, 9.1, 26.4 ].flatMap( x => [ - 6.6, 19.2 ].map( z => ( { x, z, way: x < 0.5 ? 1 : - 1 } ) ) );
const wellAt = ( x, z, spare = 0 ) => WELLS.find( w => Math.abs( x - w.x ) < 4.8 + spare && Math.abs( z - w.z ) < 1.35 + spare );
const TRAINS = {
	count: 170,
	round: [ 0, WAY, 0 ],
	rise: ( x, z ) => { const w = wellAt( x, z ); return w ? - Math.max( 0, ( x - w.x ) * w.way + 3.7 ) * 0.58 : 0; },
	// Down the stairs between their rails, and round those, not over them.
	hold: who => { const w = wellAt( who.x, who.z, 0.4 ); if ( w ) { const off = who.z - w.z, side = off < 0 ? - 1 : 1; who.z = w.z + side * ( Math.abs( off ) < 1.25 ? Math.min( 1.05, Math.abs( off ) ) : 1.75 ); } },
	ends: [
		...[ - 1, 1 ].map( e => ( { share: 3, way: q => [ [ e * 65, WAY + ( q < 0.5 ? - 1 : 1 ) * ( 9 + 14 * q ) ], [ e * 60, WAY + span( - 3.4, 3.4, q ) ], [ e * 37, WAY + span( - 3.4, 3.4, q ) ], [ e * 28, WAY + span( - 5, 5, q ) ] ] } ) ),
		...WELLS.map( w => ( { share: 0.8, way: q => { const o = q < 0.5 ? - 0.66 : 0.66; return [ [ w.x + w.way * 2.4, w.z + o ], [ w.x - w.way * 4.4, w.z + o ], [ w.x - w.way * 6.1, w.z + span( - 0.7, 0.7, q ) ], [ w.x - w.way * span( 5.8, 7.4, q ), w.z < WAY ? - 2.6 : 15 ] ]; } } ) ),
		// (The shops, by the gaps between the stairs.)
		...[ - 12.44, 4.8, 22 ].flatMap( ( x, i ) => [ - 1, 1 ].map( s => ( { share: 0.45, way: q => { const wall = s < 0 ? - 17.5 : 30, gap = [ - 16.75, 0.5, 17.75 ][ i ] + span( - 1.4, 1.4, q ); return [ [ x, wall + s * 2.4 ], [ x + span( - 1.6, 1.6, q ), wall - s * 2.6 ], [ gap, wall - s * span( 2.6, 5, q ) ], [ gap, WAY + s * 8 ] ]; } } ) ) ),
	],
	stops: [
		{ at: [ 0, WAY ], about: [ 24, 5 ], look: [ 0.2, - 1 ], long: 70 }, { at: [ - 16.75, 0 ], about: [ 1.6, 5 ], look: [ 1, 0 ], long: 60 }, { at: [ 17.75, 12 ], about: [ 1.6, 5 ], look: [ - 1, 0.1 ], long: 60 }, { at: [ 0.5, WAY ], about: [ 5, 5 ], look: [ - 0.4, 1 ], long: 50 },
	],
};
// The natural history museum ( scripts/blender/new_york_museum.py ): up its front steps, round the bones and past the elephants, then out
// by the planets or down under the whale; and those who've only come for the whale, in and out on 77th Street.
const MID = - 14.5, WHALE = [ - 32, 16, 26, 60 ], ease = t => t * t * ( 3 - 2 * t ), part = ( x, a, b ) => Math.max( 0, Math.min( 1, ( x - a ) / ( b - a ) ) );
const across = q => q < 0.5 ? - 1 : 1, own = q => q * 2 % 1;
// Along a gallery's rail: round the inside of a rectangle, `off` from it.
const railing = ( [ x0, z0, x1, z1 ], q ) => {

	const w = x1 - x0, d = z1 - z0;
	let at = q * 2 * ( w + d );
	if ( at < w ) return { x: x0 + at, z: z0, look: [ 0.1, 1 ] };
	if ( ( at -= w ) < d ) return { x: x1, z: z0 + at, look: [ - 1, 0.1 ] };
	if ( ( at -= d ) < w ) return { x: x1 - at, z: z1, look: [ - 0.1, - 1 ] };
	return { x: x0, z: z1 - ( at - w ), look: [ 1, - 0.1 ] };

};
const BONES = {
	count: 120, from: [ 50, 12 ], reach: 135,
	// Round the island the bones stand on, and round the elephants' stand.
	round: [ 79.6, MID, 13, 4.9 ], more: [ [ 35.3, MID, 13.9, 5.6 ] ],
	rise: ( x, z ) => x > 103.3 ? - 2.4 * part( x, 103.3, 113.4 ) - 0.3 * part( x, 114, 121 ) : z < - 30 ? - 1.8 * ease( part( z, - 30, - 54.2 ) ) - 0.6 * part( z, - 90, - 97 ) : z > 1 ? - 2.34 * ease( part( z, 1, 16 ) ) : 0,
	ends: [
		...[ - 1, 1 ].map( e => ( { share: 2, way: q => [ [ 123, MID + e * span( 10, 26, q ) ], [ 115.5, MID + e * span( 1, 9, q ) ], [ 104, MID + e * span( 0.8, 3.6, q ) ], [ 96.4, MID + e * span( 0.8, 3.6, q ) ], [ 92.6, MID + e * span( 5.8, 8, q ) ], [ 68, MID + e * span( 5.8, 8, q ) ], [ 63.6, MID + e * span( 1, 3.4, q ) ], [ 56, MID + e * span( 1, 3.4, q ) ], [ 51.5, MID + e * span( 2, 5, q ) ] ] } ) ),
		// ( Under the ball and the planets, out on 81st Street. )
		{ share: 2, way: q => { const x = 40 + span( - 2.8, 2.8, q ); return [ [ x + across( q ) * 5, - 112 ], [ x, - 97 ], [ x, - 58 ], [ x, - 31 ], [ x, - 25.6 ], [ span( 47.5, 49.5, q ), span( - 21, - 18.5, q ) ] ]; } },
		{ share: 3, way: q => { const x = 20 + span( - 3.2, 3.2, q ); return [ [ - 6.5 + across( q ) * span( 9, 20, own( q ) ), 113 ], [ - 6.5 + span( - 3.4, 3.4, q ), 103 ], [ - 6.5 + span( - 3.4, 3.4, q ), 62 ], [ span( - 6, 2, q ), 49 ], [ span( 6, 11, q ), 30 ], [ x, 20 ], [ x, 15 ], [ x, 0 ], [ x, - 4.4 ], [ 33, span( - 7.6, - 3.6, q ) ], [ 48.6, span( - 9.6, - 4, q ) ] ]; } },
	],
	idle: 0.6,
	stops: [
		{ at: [ 79.6, MID - 7 ], about: [ 8, 1 ], look: [ 0, 1 ], long: 50 }, { at: [ 79.6, MID + 7 ], about: [ 8, 1 ], look: [ 0, - 1 ], long: 50 },
		{ at: [ 35, MID - 7.4 ], about: [ 11, 0.9 ], look: [ 0, 1 ], long: 40 }, { at: [ 35, MID + 7.4 ], about: [ 11, 0.9 ], look: [ 0, - 1 ], long: 40 },
		{ at: [ 28, - 28.6 ], about: [ 6, 0.5 ], look: [ 0, - 1 ], long: 40 }, { at: [ 41, - 0.5 ], about: [ 12, 0.5 ], look: [ 0, 1 ], long: 40 },
	],
	watch: { share: 0.14, up: 5.6, at: q => railing( [ 17.3, - 26.7, 53.7, - 2.3 ], q ) },
};
const UNDER_WHALE = {
	count: 60, from: [ - 3, 45 ], reach: 75,
	round: [ - 3, 38, 0 ], rise: () => 0, idle: 1,
	ends: [ - 1, 1 ].flatMap( e => [ 0, 1 ].map( far => ( { share: 1, way: q => [ [ - 6.5 + e * span( 9, 22, q ), 113 ], [ - 6.5 + e * span( 0.4, 3.6, q ), 103 ], [ - 6.5 + e * span( 0.4, 3.6, q ), 61 ], [ - 5 + e * span( 5, 12, q ), far ? 47 : 52 ] ] } ) ) ),
	stops: [
		{ at: [ - 3, 38 ], about: [ 14, 9 ], look: [ 0.6, - 1 ], long: 70 }, { at: [ - 3, 38 ], about: [ 16, 10 ], look: [ - 1, 0.2 ], long: 70 }, { at: [ - 30, 38 ], about: [ 1, 14 ], look: [ - 1, 0 ], long: 45 }, { at: [ 24, 40 ], about: [ 1, 13 ], look: [ 1, 0 ], long: 45 }, { at: [ - 14, 18.2 ], about: [ 11, 0.9 ], look: [ 0, - 1 ], long: 45 },
	],
	watch: { share: 0.3, up: 5.6, at: q => railing( [ WHALE[ 0 ] + 4.1, WHALE[ 1 ] + 4.1, WHALE[ 2 ] - 4.1, WHALE[ 3 ] - 4.1 ], q ) },
};
// The round arena ( scripts/blender/new_york_arena.py ): in through the lobby or from either side street, down the ways under the stands and
// round the court, never over it; some by the ticket windows, some stood behind the seats along the lines. The twelve thousand in the stands
// aren't these: hall-arena.js draws them.
const COURTSIDE = {
	count: 110, from: [ 0, - 8 ], reach: 100,
	round: [ 0, 0, 11.2, 17.4 ], rise: () => 0, idle: 0.75,
	hold: who => {

		const { x, z } = who, far = Math.abs( x ), side = Math.abs( z );
		if ( z < - 57 ) { if ( z > - 76 ) who.x = Math.sign( x ) * Math.min( far, z > - 58.6 ? 4 : 13.4 ); }
		else if ( z < - 23 && far < 7 ) who.x = Math.sign( x ) * Math.min( far, 4 );
		else if ( far > 17.4 && side < 7 ) who.z = Math.sign( z ) * Math.min( side, 4 );
		// ( Inside the boards. )
		else { const bx = Math.max( - 5, Math.min( 5, x ) ), bz = Math.max( - 11, Math.min( 11, z ) ), d = Math.hypot( x - bx, z - bz ); if ( d > 12.4 ) { who.x = bx + ( x - bx ) / d * 12.4; who.z = bz + ( z - bz ) / d * 12.4; } }
		// ( Round the ramps, one on the right of each side's way in. )
		const u = who.x < 0 ? - who.x : who.x, w = who.x < 0 ? who.z : - who.z;
		if ( u > 11 && u < 17.7 && w > 0.3 && w < 4.7 ) who.z = ( who.x < 0 ? 1 : - 1 ) * ( w < 1.6 ? 0.3 : 4.7 );

	},
	ends: [
		{ share: 3, way: q => { const e = across( q ), r = own( q ); return [ [ e * span( 10, 24, r ), - 83 ], [ e * span( 0.8, 3.8, r ), - 77.5 ], [ e * span( 0.8, 3.8, r ), - 60 ], [ e * span( 0.6, 3.4, r ), - 40 ], [ e * span( 0.6, 3.4, r ), - 22.8 ], [ e * span( 9, 12, r ), - span( 15.5, 18.5, r ) ] ]; } },
		...[ - 1, 1 ].map( e => ( { share: 1.6, way: q => [ [ e * 68, ( q < 0.5 ? - 1 : 1 ) * span( 7, 18, own( q ) ) ], [ e * 64.6, e * span( 0.8, 3.4, q ) ], [ e * 40, e * span( 0.8, 3.4, q ) ], [ e * 18.4, e * span( 1, 3.4, q ) ], [ e * span( 12, 15, q ), e * span( 7, 11, q ) ] ] } ) ),
	],
	stops: [
		...[ - 1, 1 ].flatMap( e => [ - 1, 1 ].map( s => ( { at: [ e * 13.2, s * 13 ], about: [ 1.6, 3.4 ], look: [ - e, - s * 0.7 ], long: 70 } ) ) ),
		...[ - 1, 1 ].map( e => ( { at: [ e * 12.2, - 67 ], about: [ 0.7, 5.6 ], look: [ e, 0 ], long: 40 } ) ), { at: [ 0, - 67 ], about: [ 7, 5 ], look: [ 0.3, 1 ], long: 30 },
	],
	watch: { share: 0.3, up: 0, at: q => { const e = across( q ), r = own( q ); return { x: e * span( 10.4, 11.8, r * 7 % 1 ), z: ( r < 0.5 ? - 1 : 1 ) * span( 6.2, 13, r * 2 % 1 ), look: [ - e, r < 0.5 ? 0.3 : - 0.3 ] }; } },
};
// The Metropolitan Museum's great hall ( scripts/blender/new_york_met.py ): up the front steps, round the desk and its flowers, up the grand
// staircase, off to the Romans on one side and to Egypt on the other. Some sit about on the steps outside, some look down from the balconies.
const DESK = - 11.6, gate = ( who, half, middle = DESK ) => { who.x = middle + Math.max( - half, Math.min( half, who.x - middle ) ); };
const GALLERIES = {
	count: 150, from: [ - 10, 5 ], reach: 85,
	round: [ DESK, 0, 3.3 ],
	rise: ( x, z ) => x > 7.4 ? - 4 * part( x, 7.4, 16.6 ) : x < - 24.4 && Math.abs( z ) < 4.7 ? 3.6 * ( part( x, - 24.4, - 33 ) + part( x, - 34.8, - 43.4 ) ) : x < - 43.4 ? 7.2 : 0,
	// Through the doors and the ways between the rooms, not through the walls beside them; and between the stairs' own.
	hold: who => {

		const { x, z } = who, side = Math.sign( z ) || 1, off = Math.abs( z );
		if ( x > - 2.6 && x < 7.4 || x < - 21.6 && x > - 43.6 && off < 9 ) who.z = side * Math.min( off, 3.9 );
		else if ( off > 20.8 && off < 28.4 ) gate( who, 2.4 );
		else if ( z > 28.4 ) gate( who, 3.7 );

	},
	ends: [
		...[ - 1, 1 ].map( e => ( { share: 2.4, way: q => [ [ 24, e * span( 9, 32, q ) ], [ 17.6, e * span( 2, 13, q ) ], [ 7.8, e * span( 0.8, 3.6, q ) ], [ - 2.8, e * span( 0.8, 3.6, q ) ], [ - 6.4, e * span( 1, 5, q ) ] ] } ) ),
		...[ - 1, 1 ].map( e => ( { share: 1.5, way: q => [ [ - 52, e * span( 5.6, 7.6, q ) ], [ - 45.6, e * span( 1, 3.6, q ) ], [ - 23.4, e * span( 1, 3.6, q ) ], [ - 19, e * span( 1.4, 5, q ) ] ] } ) ),
		{ share: 2, way: q => { const x = DESK + across( q ) * span( 0.5, 2.2, own( q ) ); return [ [ x * 1.0 + across( q ), 60.4 ], [ x, 29 ], [ x, 20 ] ]; } },
		{ share: 2.4, way: q => { const x = DESK + across( q ) * span( 0.5, 2.2, own( q ) ); return [ [ - 15.5, - 43 ], [ x, - 41 ], [ x, - 27 ], [ x, - 20 ] ]; } },
	],
	idle: 0.5,
	stops: [
		{ ring: 3.7, long: 40 }, { ring: 4.4, long: 40 },
		...[ - 1, 1 ].map( e => ( { at: [ 12, e * 8.6 ], about: [ 3.6, 4.6 ], look: [ 1, e * 0.15 ], long: 90, by: [ [ - 2.8, e * 2.6 ], [ 7.8, e * 3 ] ] } ) ),
		{ at: [ - 7.4, - 14.2 ], about: [ 1.2, 3 ], look: [ 1, 0 ], long: 45 }, { at: [ - 7.4, 14.2 ], about: [ 1.2, 3 ], look: [ 1, 0 ], long: 45 }, { at: [ - 14.6, 14 ], about: [ 2, 4 ], look: [ - 1, 0 ], long: 45 }, { at: [ - 14.6, - 14 ], about: [ 2, 4 ], look: [ - 1, 0 ], long: 45 },
		...[ - 1, 1 ].map( e => ( { at: [ DESK + e * 1.9, 45 ], about: [ 0.7, 15 ], look: [ e, 0 ], long: 40, by: [ [ DESK + e, 20.4 ], [ DESK + e, 29 ] ] } ) ),
		...[ - 1, 1 ].map( e => ( { at: [ - 50, e * 2.6 ], about: [ 1.6, 1.8 ], look: [ - 1, 0 ], long: 50, by: [ [ - 20.4, e * 2.4 ], [ - 45, e * 2.4 ] ] } ) ),
	],
	watch: { share: 0.16, at: q => { const e = across( q ), r = own( q ), t = r * 3 % 1; return r < 1 / 3 ? { x: DESK + span( - 4.9, 4.9, t ), z: e * 22, look: [ 0, - e ], up: 6.5 } : r < 2 / 3 ? { x: - 19.4, z: e * ( 14.2 + span( - 4.7, 4.7, t ) ), look: [ 1, 0 ], up: 6.5 } : { x: span( - 26.8, - 42, t ), z: e * 6.5, look: [ 0, - e ], up: 7.2 }; } },
};
// Its rooms of Egypt, and the temple by the water: in from the great hall, past the tomb and between the kings, and along the pool; some go up
// the steps and round the temple, some come and go by the way out through the glass.
const TEMPLE = [ [ - 47, - 104.6 ], [ - 78, - 104.6 ], [ - 86, - 107 ], [ - 86, - 114 ] ];
const BY_WATER = {
	count: 120, from: [ - 45, - 95 ], reach: 100,
	round: [ DESK, - 82, 0 ],
	rise: ( x, z ) => z < - 154 ? - 0.1 : x > - 92 && x < - 53 && z > - 143 && z < - 113 ? 1 : x >= - 53 && x < - 47.4 && Math.abs( z + 127 ) < 2.6 ? 1 - 1.4 * part( x, - 53, - 47.4 ) : x > - 92 && x < - 80 && z <= - 110 && z > - 143 ? part( z, - 110, - 113 ) : 0,
	hold: who => {

		const { x, z } = who;
		if ( z > - 29 || z < - 61 && z > - 65 || z < - 99 && z > - 103 && x > - 19.5 ) gate( who, 2.5 );
		else if ( x > - 37 && x < - 33 ) { if ( x > - 36 ? z > - 119 : z > - 111 ) who.z = Math.max( - 108.2, Math.min( - 104.4, z ) ); else who.x = - 37; }
		else if ( z < - 145.6 && z > - 153 ) gate( who, 1.9, - 40 );
		// ( Not into the water. )
		else if ( x > - 79.6 && x < - 43.6 && z < - 107.4 && z > - 112.6 ) who.z = z > - 110 ? - 107.4 : - 113.6;
		else if ( x > - 52.6 && x < - 43.4 && z < - 112.6 && z > - 143 ) who.x = - 43.4;

	},
	ends: [
		{ share: 3, way: q => { const x = DESK + across( q ) * span( 0.5, 2.3, own( q ) ); return [ [ - 15.5, - 43.4 ], [ x, - 46 ], [ x, - 66 ], [ x, - 101 ], [ x - 1.6, - 105 ], [ - 33, - 106.3 + across( q ) * 1.4 ], [ - 38.4, - 106.3 + across( q ) * 1.2 ], [ - 44, span( - 103.4, - 106, q ) ] ]; } },
		{ share: 1.6, way: q => [ [ - 40 + across( q ) * 14, - 166 ], [ - 40 + across( q ) * 2, - 154.6 ], [ - 40 + across( q ) * span( 0.5, 1.7, own( q ) ), - 144 ], [ span( - 42, - 38, q ), - 112 ], [ - 44, span( - 103.4, - 106, q ) ] ] },
		{ share: 1.6, way: q => [ [ - 95.4, - 144 ], [ - 94.4, - 112 ], [ - 90, span( - 103, - 106, q ) ], [ - 60, span( - 103.2, - 106, q ) ] ] },
	],
	idle: 0.75,
	stops: [
		{ at: [ - 62, - 105 ], about: [ 13, 1.6 ], look: [ - 0.2, - 1 ], long: 80, by: [] }, { at: [ - 66, - 119.4 ], about: [ 5, 1.6 ], look: [ - 0.6, - 0.5 ], long: 70, by: [ ...TEMPLE, [ - 76, - 118.6 ] ] },
		{ at: [ - 65.6, - 127 ], about: [ 1.6, 3.4 ], look: [ - 1, 0 ], long: 60, by: [ ...TEMPLE, [ - 76, - 118.6 ], [ - 66, - 119.4 ] ] }, { at: [ - 87, - 127 ], about: [ 2.4, 8 ], look: [ 1, 0.1 ], long: 40, by: TEMPLE },
		...[ - 1, 1 ].map( e => ( { at: [ DESK + e * 2.6, - 53 ], about: [ 0.7, 7 ], look: [ e, 0 ], long: 45, by: [ [ DESK, - 104 ], [ DESK, - 64 ] ] } ) ),
		...[ - 1, 1 ].map( e => ( { at: [ DESK + e * 3.2, - 84 ], about: [ 0.8, 8 ], look: [ e, 0 ], long: 50, by: [ [ DESK, - 104 ], [ DESK, - 98 ] ] } ) ),
		{ at: [ - 20, - 114.6 ], about: [ 8, 1 ], look: [ 0, - 1 ], long: 45, by: [] },
	],
	watch: { share: 0.14, up: 0, at: q => ( { x: span( - 77, - 47, q ), z: - 106.9, look: [ - 0.25, - 1 ] } ) },
};

const CROWDS = { 'grand-central-hall': GRAND_CENTRAL, 'oculus-hall': OCULUS, 'moynihan-hall': TRAINS, 'garden-hall': COURTSIDE, 'dinosaur-hall': BONES, 'whale-hall': UNDER_WHALE, 'met-hall': GALLERIES, 'dendur-hall': BY_WATER };

/** The people of a hall. step( dt, car ) moves them on; car: { x, z, dx, dz (the way it points), long, wide (half its size), speed } or null. For the tests too: no drawing. */
export function commuters( id, count, dice = Math.random ) {

	const { ends, stops, round: [ cx, cz ], rise, hold, wide, watch, idle = 0.3 } = CROWDS[ id ], all = ends.reduce( ( sum, end ) => sum + end.share, 0 );
	// What stands in the middle, to go round: ovals ( x, z, half its size each way ).
	const blocks = [ CROWDS[ id ].round, ...CROWDS[ id ].more ?? [] ].filter( block => block[ 2 ] > 0 ).map( ( [ x, z, a, b = a ] ) => ( { x, z, a, b, thin: Math.min( a, b ) } ) );
	const pick = not => { for ( ;; ) { let q = dice() * all; const i = ends.findIndex( end => ( q -= end.share ) < 0 ); if ( i >= 0 && i !== not ) return i; } };
	const trip = ( who, first = false ) => {

		// (One who only stands there goes back to the same spot.)
		if ( who.fixed ) { const spot = { ...who.fixed, stay: 1e9 }; who.way = [ spot ]; return first ? Object.assign( who, { x: spot.x, z: spot.z, next: 0, stay: 0, pace: 1.2, speed: 0, turn: Math.atan2( spot.look[ 1 ], spot.look[ 0 ] ) } ) : Object.assign( who, { next: 0 } ); }
		const from = pick(), to = pick( from ), out = ends[ from ].way( dice() ), back = ends[ to ].way( dice() ).reverse(), way = out.map( ( [ x, z ] ) => ( { x, z } ) );
		// Some stop somewhere on the way.
		if ( dice() < idle ) {

			const stop = stops[ Math.floor( dice() * stops.length ) ], a = dice() * Math.PI * 2, stay = 6 + dice() * stop.long;
			// (A board behind the stairs: round them, there and back.)
			// ( `by`: its own way there from the middle, and back. )
			const round = stop.by?.map( ( [ x, z ] ) => ( { x, z } ) ) ?? ( stop.at && Math.abs( stop.at[ 1 ] ) > 23 ? [ { x: stop.at[ 0 ], z: Math.sign( stop.at[ 1 ] ) * 21.8 } ] : [] );
			way.push( ...round );
			way.push( stop.ring ? { x: cx + Math.cos( a ) * stop.ring, z: cz + Math.sin( a ) * stop.ring, stay, look: [ - Math.cos( a ), - Math.sin( a ) ] }
				: { x: stop.at[ 0 ] + ( dice() * 2 - 1 ) * stop.about[ 0 ], z: stop.at[ 1 ] + ( dice() * 2 - 1 ) * stop.about[ 1 ], stay, look: stop.look } );
			way.push( ...round.map( q => ( { ...q } ) ).reverse() );

		}

		way.push( ...back.map( ( [ x, z ] ) => ( { x, z } ) ) );
		// (Round the desk, not over it: whichever side's the shorter. An oval is measured in its own widths, so it's a circle.)
		for ( const block of blocks ) for ( let i = 0; i + 1 < way.length; i ++ ) {

			const ax = ( way[ i ].x - block.x ) / block.a, az = ( way[ i ].z - block.z ) / block.b, dx = ( way[ i + 1 ].x - block.x ) / block.a - ax, dz = ( way[ i + 1 ].z - block.z ) / block.b - az, l2 = dx * dx + dz * dz || 1, t = - ( ax * dx + az * dz ) / l2;
			if ( t <= 0.02 || t >= 0.98 ) continue;
			const px = ax + dx * t, pz = az + dz * t;
			if ( Math.hypot( px, pz ) >= 1 ) continue;
			const long = Math.sqrt( l2 ), side = px * dz - pz * dx >= 0 ? 1 : - 1, wide = 1 + ( 0.7 + dice() * 1.6 ) / block.thin;
			way.splice( i + 1, 0, { x: block.x + dz / long * side * wide * block.a, z: block.z - dx / long * side * wide * block.b } );
			i ++;

		}

		who.way = way;
		// (At the start they're everywhere along their ways, not all at the doors.)
		const at = first ? Math.floor( dice() * ( way.length - 1 ) ) : 0, t = first ? dice() : 0, a = way[ at ], b = way[ at + 1 ];
		Object.assign( who, { x: a.x + ( b.x - a.x ) * t, z: a.z + ( b.z - a.z ) * t, next: at + 1, stay: 0, pace: 1.05 + dice() * 0.75, speed: 0, turn: Math.atan2( b.z - a.z, b.x - a.x ) } );
		who.up = rise( who.x, who.z );
		return who;

	};
	const folk = Array.from( { length: count }, ( _, id ) => trip( { id, phase: dice(), stir: 1, up: 0, ...watch && dice() < watch.share && ( fixed => ( { fixed, up: fixed.up ?? watch.up } ) )( watch.at( dice() ) ) }, true ) );

	return {
		folk,
		step( dt, car = null ) {

			for ( const who of folk ) {

				const goal = who.way[ who.next ];
				let vx = 0, vz = 0;
				if ( who.stay > 0 ) who.stay -= dt;
				else {

					const dx = goal.x - who.x, dz = goal.z - who.z, d = Math.hypot( dx, dz );
					if ( d < ( goal.stay ? 0.3 : 0.7 ) ) {

						who.stay = goal.stay ?? 0;
						who.look = goal.look;
						if ( ++ who.next >= who.way.length ) { trip( who ); continue; }

					} else { vx = dx / d * who.pace; vz = dz / d * who.pace; }

				}

				// Not through each other.
				for ( const other of folk ) {

					const x = who.x - other.x, z = who.z - other.z;
					if ( x > CLOSE || x < - CLOSE || z > CLOSE || z < - CLOSE || other === who ) continue;
					const d = Math.hypot( x, z );
					if ( d > CLOSE || d < 1e-3 ) continue;
					vx += x / d * ( CLOSE - d ) * 3;
					vz += z / d * ( CLOSE - d ) * 3;

				}

				// Out of the car's way: aside, and quick about it the faster it comes.
				if ( car && Math.abs( who.up - ( car.up ?? 0 ) ) < 2.4 ) {

					const x = who.x - car.x, z = who.z - car.z, u = x * car.dx + z * car.dz, w = z * car.dx - x * car.dz;
					let side = w >= 0 ? 1 : - 1;
					// (To its other side, where there's no room on this one.)
					if ( wide ) { const room = wide( who.x, who.z ), at = s => Math.abs( car.z + car.dx * s * ( car.wide + 0.45 ) ); if ( at( side ) > room && at( - side ) <= room ) side = - side; }
					const ahead = Math.max( 0, car.speed ) * 1.3, behind = Math.max( 0, - car.speed ) * 1.3;
					const room = car.wide + 1.1 - w * side;
					if ( u > - car.long - 0.9 - behind && u < car.long + 1.1 + ahead && room > 0 ) {

						const fast = Math.min( 6.5, 2 + Math.abs( car.speed ) * 0.35 );
						vx = - car.dz * side * fast;
						vz = car.dx * side * fast;
						who.stay = Math.min( who.stay, 0 );
						// (Never through it.)
						if ( Math.abs( u ) < car.long + 0.3 ) { const in_ = car.wide + 0.35 - w * side; if ( in_ > 0 ) { who.x += - car.dz * side * in_; who.z += car.dx * side * in_; } }

					}

				}

				who.x += vx * dt;
				who.z += vz * dt;
				// (Along the desk, not over it.)
				if ( ! who.fixed ) for ( const { x, z, a, b, thin } of blocks ) { const ox = ( who.x - x ) / a, oz = ( who.z - z ) / b, off = Math.hypot( ox, oz ), edge = 1 - 0.5 / thin; if ( off < edge && off > 1e-3 ) { who.x = x + ox / off * edge * a; who.z = z + oz / off * edge * b; } }
				hold?.( who );
				if ( ! who.fixed ) who.up = rise( who.x, who.z );
				who.speed = Math.hypot( vx, vz );
				const to = who.speed > 0.35 ? Math.atan2( vz, vx ) : who.stay > 0 && who.look ? Math.atan2( who.look[ 1 ], who.look[ 0 ] ) : who.turn;
				who.turn += Math.atan2( Math.sin( to - who.turn ), Math.cos( to - who.turn ) ) * Math.min( 1, dt * 6 );
				who.phase = ( who.phase + who.speed * dt / ( who.speed > 2.5 ? STRIDE * 1.5 : STRIDE ) ) % 1;
				who.stir += ( ( who.speed > 0.35 ? 1 : 0 ) - who.stir ) * Math.min( 1, dt * 7 );

			}

		},
	};

}

export const hasCommuters = id => id in CROWDS;

/**
 * A hall's people, drawn.
 * @param landmark { east, north, heading (radians), floor (its floor's height, m) }
 */
export function commutersOn( id, { east, north, heading, floor } ) {

	const group = new Group(), { count, from: [ fx, fz ] = [ 0, 0 ], reach = 90 } = CROWDS[ id ];
	group.name = 'commuters';
	const crowded = commuters( id, TOUCH ? Math.round( count / 3 ) : count ), { folk } = crowded, sin = Math.sin( heading ), cos = Math.cos( heading );
	const middle = new Vector3( - ( east + fx * sin + fz * cos ), floor, north + fx * cos - fz * sin ), meshes = [], m = new Matrix4(), q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), up = new Vector3( 0, 1, 0 );
	let under = null, last = null;

	const make = crowd => {

		// (Lit by the hall's own lamps, day and night.)
		const { material } = paint ??= crowdPaint( crowd, { value: 0.8 } );
		for ( let kind = 0; kind < Math.min( KINDS, crowd.kinds.length ); kind ++ ) {

			const total = folk.filter( who => who.id % KINDS === kind ).length, from = crowd.kinds[ kind ], geometry = new BufferGeometry();
			for ( const [ name, attribute ] of Object.entries( from.attributes ) ) geometry.setAttribute( name, attribute );
			geometry.setIndex( from.index );
			geometry.setAttribute( 'walk', new InstancedBufferAttribute( new Float32Array( total * 4 ), 4 ).setUsage( DynamicDrawUsage ) );
			geometry.boundingSphere = new Sphere( new Vector3(), 2 );
			// (The walkers' own points, shared: let go of before these are thrown away.)
			geometry.dispose = function () {

				for ( const name of Object.keys( this.attributes ) ) if ( name !== 'walk' ) this.deleteAttribute( name );
				this.setIndex( null );
				BufferGeometry.prototype.dispose.call( this );

			};
			const mesh = new InstancedMesh( geometry, material, total );
			mesh.boundingSphere = new Sphere( middle.clone(), reach );
			mesh.receiveShadow = true;
			mesh.userData = { kind, clear: true };
			meshes.push( mesh );
			group.add( mesh );

		}

		// (No sun in here to give them one: a soft dark spot where each stands.)
		const side = 32, data = new Uint8Array( side * side * 4 );
		for ( let i = 0; i < side * side; i ++ ) { const d = Math.hypot( i % side - 15.5, Math.floor( i / side ) - 15.5 ) / 15.5; data[ i * 4 + 3 ] = 255 * Math.max( 0, 1 - d ) ** 1.6; }
		const spot = new DataTexture( data, side, side );
		spot.magFilter = spot.minFilter = LinearFilter;
		spot.needsUpdate = true;
		under = new InstancedMesh( new CircleGeometry( 0.62, 12 ).rotateX( - Math.PI / 2 ), new MeshBasicMaterial( { map: spot, color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, fog: false } ), folk.length );
		under.boundingSphere = new Sphere( middle.clone(), reach );
		under.renderOrder = 1;
		under.userData.clear = true;
		group.add( under );

	};

	let asked = false;
	runs( group, ( dt, camera ) => {

		const near = ! camera || camera.position.distanceTo( middle ) < FAR + reach - 90;
		group.visible = near;
		if ( ! near ) { last = null; return; }
		if ( ! asked ) { asked = true; loadCrowd().then( make, () => {} ); }
		if ( ! meshes.length ) return;
		// The ride, in the hall's own axes.
		const { at: { value: at }, way: { value: way } } = hallRide, e = - at.x - east, n = at.z - north, dn = way.y, de = - way.x;
		let car = null;
		if ( at.y > floor - 4 && at.y < floor + 12 && Math.hypot( e, n ) < 160 ) {

			car = { x: e * sin + n * cos, z: e * cos - n * sin, dx: de * sin + dn * cos, dz: de * cos - dn * sin, long: way.z, wide: way.w, up: at.y - floor, speed: 0 };
			if ( last && dt > 1e-4 ) car.speed = Math.max( - 60, Math.min( 60, ( ( car.x - last.x ) * car.dx + ( car.z - last.z ) * car.dz ) / dt ) );

		}

		last = car;
		crowded.step( Math.min( dt, 0.1 ), car );
		for ( const mesh of meshes ) mesh.count = 0;
		for ( const who of folk ) {

			const mesh = meshes[ who.id % KINDS ], i = mesh.count ++, y = floor + who.up;
			v.set( - ( east + who.x * sin + who.z * cos ), y, north + who.x * cos - who.z * sin );
			const c = Math.cos( who.turn ), s = Math.sin( who.turn );
			mesh.setMatrixAt( i, m.compose( v, q.setFromAxisAngle( up, - Math.atan2( c * sin + s * cos, c * cos - s * sin ) ), one ) );
			mesh.geometry.attributes.walk.setXYZW( i, mesh.userData.kind * FRAMES, who.phase, who.stir, who.id * 0.618 % 1 );
			v.y += 0.02;
			under.setMatrixAt( who.id, m.makeTranslation( v ) );

		}

		under.instanceMatrix.needsUpdate = true;
		for ( const mesh of meshes ) mesh.instanceMatrix.needsUpdate = mesh.geometry.attributes.walk.needsUpdate = true;

	} );
	return group;

}

let paint = null;
