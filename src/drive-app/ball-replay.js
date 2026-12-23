// A goal of yours, seen again (ball-roll.js runs it): the last few seconds before it, from beside
// the goal it went in, a little slower than it happened. What's kept is only where things were; no
// picture. Pure: no drawing, no page (scripts/test-drive-ball-match.mjs).

// How long (s) is kept, how long after the goal it starts, how fast it plays, how long the goal's
// burst has after it, and the least worth showing.
export const REPLAY = { keep: 3, after: 1.3, pace: 0.8, burst: 0.9, least: 1.2 };

const still = it => it && { ...it, p: [ ...it.p ], v: [ ...it.v ], f: [ ...it.f ], u: [ ...it.u ] };

export function createReplay() {

	let kept = [];
	return {
		// A frame of play, `at` s (a clock that only goes on).
		keep( at, { ball, car, rival = null } ) {

			kept.push( { at, ball: { ...ball, p: [ ...ball.p ], v: [ ...ball.v ] }, car: still( car ), rival: still( rival ) } );
			while ( kept.length > 2 && at - kept[ 0 ].at > REPLAY.keep ) kept.shift();

		},
		clear() {

			kept = [];

		},
		get long() {

			return kept.length > 1 ? kept[ kept.length - 1 ].at - kept[ 0 ].at : 0;

		},
		// Whether there's enough to be worth it.
		get worth() {

			return this.long >= REPLAY.least;

		},
		// How long after a goal it's all over (its start, itself, its burst).
		get until() {

			return REPLAY.after + this.long / REPLAY.pace + REPLAY.burst;

		},
		// `since` s after the goal: the frame to show, `done` once the ball's in again; null before.
		at( since ) {

			const t = ( since - REPLAY.after ) * REPLAY.pace;
			if ( t < 0 || kept.length < 2 ) return null;
			const last = kept[ kept.length - 1 ];
			const when = kept[ 0 ].at + t;
			if ( when >= last.at ) return { ...last, done: true };
			let i = 0;
			while ( kept[ i + 1 ].at <= when ) i ++;
			const a = kept[ i ];
			const b = kept[ i + 1 ];
			const k = ( when - a.at ) / Math.max( 1e-6, b.at - a.at );
			const between = ( from, to ) => from.map( ( n, j ) => n + ( to[ j ] - n ) * k );
			// (Turns as the nearer frame has them: the model eases between.)
			const move = ( from, to ) => from && to && { ...( k < 0.5 ? from : to ), p: between( from.p, to.p ), v: between( from.v, to.v ) };
			return { at: when, ball: move( a.ball, b.ball ), car: move( a.car, b.car ), rival: move( a.rival, b.rival ), done: false };

		},
	};

}
