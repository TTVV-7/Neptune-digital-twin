import { MathUtils, Quaternion, Vector3 } from 'three';

// How your own character walks, runs and stands (figure.js's walker): moves caught from real people
// (Microsoft's Rocketbox avatars, MIT), fitted to the figure by scripts/blender/figure-moves.py. Five
// paces from a stroll to a sprint, mixed by how fast it goes, every stride as long as the ground it
// covers so the feet don't slide; and standing: breathing, and now and then a look round or a shake of a leg.
//
// A move's moments say how far each bone's turned from how the figure was made, in its body's frame.

const TAU = Math.PI * 2;
const { clamp, smoothstep } = MathUtils;
// How long (s) it stands before it looks round or shakes a leg, and between two of those.
const REST = { first: 7, least: 9, more: 8 };
// How much of a stride it takes turning on the spot.
const SHUFFLE = { rate: 1.15, most: 0.6 };

const numbers = ( text, by ) => {

	const bytes = Uint8Array.from( atob( text ), c => c.charCodeAt( 0 ) );
	return Float32Array.from( new Int16Array( bytes.buffer ), n => n / by );

};

const read = ( { turns, hips, ...rest } ) => ( { ...rest, turns: numbers( turns, 32767 ), hips: numbers( hips, 16384 ) } );

// The file's moves, ready to play.
export function movesOf( told ) {

	const gaits = told.gaits.map( read ).map( gait => ( { ...gait, speed: gait.goes / gait.takes } ) );
	return { bones: told.bones, gaits, stands: Object.fromEntries( Object.entries( told.stands ).map( ( [ name, stand ] ) => [ name, read( stand ) ] ) ) };

}

let loading = null;
// Loaded once: null if they can't be had (the figure then walks by figure.js's sums).
export function loadMoves() {

	loading ??= fetch( '/rides/figure-moves.json' ).then( r => r.ok ? r.json() : Promise.reject( new Error( `${ r.status }` ) ) ).then( movesOf ).catch( error => {

		console.warn( 'No walking moves for the figure', error );
		loading = null;
		return null;

	} );
	return loading;

}

// Which two paces make up going at `speed` (m/s), how much of the second; how much it's walking at
// all rather than standing; and how far (m) a whole stride, both feet, takes it.
export function paceAt( { gaits }, speed ) {

	let i = 0;
	while ( i < gaits.length - 2 && speed > gaits[ i + 1 ].speed ) i ++;
	const a = gaits[ i ], b = gaits[ i + 1 ], mix = clamp( ( speed - a.speed ) / ( b.speed - a.speed ), 0, 1 );
	const walking = smoothstep( speed, 0.05, 0.75 );
	return { a, b, mix, walking, goes: ( a.goes + ( b.goes - a.goes ) * mix ) * Math.max( 0.25, walking ) };

}

// Strides (both feet) a second at `speed`.
export const strideRate = ( moves, speed ) => speed > 0.02 ? speed / paceAt( moves, speed ).goes : 0;

const _q = new Quaternion(), _p = new Quaternion(), _v = new Vector3();

// A pose: each bone's turn, and where the hips are.
export const blank = count => ( { turns: new Float32Array( count * 4 ).map( ( _, i ) => i % 4 === 3 ? 1 : 0 ), hips: new Float32Array( 3 ) } );

// `pose` moved `share` of the way to a move at `at` (0 to 1 through it).
export function toward( pose, move, at, share, round = true ) {

	if ( share <= 0 ) return pose;
	const { steps, turns, hips } = move, count = turns.length / steps, x = round ? ( at % 1 + 1 ) % 1 * steps : clamp( at, 0, 1 ) * ( steps - 1 );
	const i = Math.floor( x ) % steps, j = round ? ( i + 1 ) % steps : Math.min( i + 1, steps - 1 ), t = x - Math.floor( x );
	for ( let k = 0; k < count; k += 4 ) {

		const a = i * count + k, b = j * count + k;
		// (Near enough the same turn that a straight line between them does, kept to the near side.)
		const near = turns[ a ] * turns[ b ] + turns[ a + 1 ] * turns[ b + 1 ] + turns[ a + 2 ] * turns[ b + 2 ] + turns[ a + 3 ] * turns[ b + 3 ] < 0 ? - t : t;
		_q.set( turns[ a ] * ( 1 - t ) + turns[ b ] * near, turns[ a + 1 ] * ( 1 - t ) + turns[ b + 1 ] * near, turns[ a + 2 ] * ( 1 - t ) + turns[ b + 2 ] * near, turns[ a + 3 ] * ( 1 - t ) + turns[ b + 3 ] * near ).normalize();
		if ( share < 1 ) _q.copy( _p.fromArray( pose.turns, k ).slerp( _q, share ) );
		_q.toArray( pose.turns, k );

	}

	for ( let k = 0; k < 3; k ++ ) {

		const h = hips[ i * 3 + k ] * ( 1 - t ) + hips[ j * 3 + k ] * t;
		pose.hips[ k ] += ( h - pose.hips[ k ] ) * share;

	}

	return pose;

}

// One figure's: step( { phase (radians: 2π a stride), speed, turning (°/s) }, dt ) gives the pose it's in.
export function createMotion( moves, dice = Math.random ) {

	const pose = blank( moves.bones.length ), rests = Object.keys( moves.stands ).filter( name => name !== 'idle' );
	let pace = 0, clock = 0, still = 0, next = REST.first, shuffle = 0, shuffled = 0, rest = null, last = null;
	return {
		pose,
		get resting() { return rest?.name ?? null; },
		step( { phase = 0, speed = 0, turning = 0 }, dt = 0 ) {

			// (A moment to get into a run and out of it, however sudden the keys are.)
			pace += ( speed - pace ) * ( dt ? 1 - Math.exp( - dt * 11 ) : 1 );
			if ( pace < 0.01 && speed === 0 ) pace = 0;
			clock += dt;
			// Turning on the spot, it takes little steps.
			const want = speed < 1.2 ? clamp( ( Math.abs( turning ) - 40 ) / 200, 0, 1 ) * SHUFFLE.most * ( 1 - speed / 1.2 ) : 0;
			shuffle += ( want - shuffle ) * ( 1 - Math.exp( - dt * ( want > shuffle ? 18 : 7 ) ) );
			shuffled = ( shuffled + dt * SHUFFLE.rate * clamp( shuffle * 3, 0, 1 ) ) % 1;
			still = speed > 0.05 || shuffle > 0.05 ? 0 : still + dt;
			if ( still > next && ! rest && rests.length ) {

				const name = rests.filter( r => r !== last || rests.length === 1 )[ Math.floor( dice() * ( rests.length - ( last && rests.length > 1 ? 1 : 0 ) ) ) ] ?? rests[ 0 ];
				rest = { name, t: 0, share: 0 };
				last = name;

			}

			const { a, b, mix, walking } = paceAt( moves, pace ), at = phase / TAU + shuffled;
			toward( pose, moves.stands.idle, clock / moves.stands.idle.takes, 1 );
			if ( rest ) {

				const stand = moves.stands[ rest.name ];
				rest.t += dt;
				const left = stand.takes - rest.t;
				rest.share = still > 0 ? Math.min( 1, rest.t / 0.6, Math.max( 0, left / 0.6 ) ) : Math.max( 0, rest.share - dt * 5 );
				toward( pose, stand, rest.t / stand.takes, smoothstep( rest.share, 0, 1 ), false );
				if ( left <= 0 || ( ! still && rest.share <= 0 ) ) {

					rest = null;
					next = still + REST.least + dice() * REST.more;

				}

			}

			if ( ! rest && ! still ) next = REST.first;
			const stepping = Math.max( walking, shuffle );
			if ( stepping > 0 ) {

				// (The two paces mixed first, then as much of that as it's walking.)
				const stride = this.stride ??= blank( moves.bones.length );
				toward( stride, a, at, 1 );
				toward( stride, b, at, mix );
				for ( let k = 0; k < pose.turns.length; k += 4 ) _q.fromArray( pose.turns, k ).slerp( _p.fromArray( stride.turns, k ), stepping ).toArray( pose.turns, k );
				for ( let k = 0; k < 3; k ++ ) pose.hips[ k ] += ( stride.hips[ k ] - pose.hips[ k ] ) * stepping;

			}

			return pose;

		},
	};

}

// Puts a pose on a figure's bones. `bones`: [ { bone, bind (its turn in the body's frame as made), up
// (the index of its parent among them, or -1), frame (what its parent outside them is turned) } ].
export function wear( pose, bones ) {

	for ( let k = 0; k < bones.length; k ++ ) {

		const { bone, bind, up, frame } = bones[ k ];
		_q.fromArray( pose.turns, k * 4 ).multiply( bind );
		if ( up < 0 ) _p.copy( frame );
		else _p.fromArray( pose.turns, up * 4 ).multiply( bones[ up ].bind );
		bone.quaternion.copy( _p.invert() ).multiply( _q );

	}

	return _v.fromArray( pose.hips );

}
