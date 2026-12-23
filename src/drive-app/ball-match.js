// The ball arena's match (since 2026-12-21; ball-roll.js runs it, ball-arena.js has the physics):
// you against a rival car that drives itself, three minutes on a clock, a countdown before every
// kickoff, level at the end the next goal wins. Tom (Dec 21): the Ceres game should be "better
// and more playable"; before this the arena was a ball and two empty goals with nothing to win.
// Our own design. Pure: no three.js, so node tests it (scripts/test-drive-ball-match.mjs).
import { BALL, CAR, LINE, newCar, stepCar, vec } from './ball-arena.js';

// `length` of a match (s); `ready` s counted down before its first kickoff, `again` before the
// kickoffs after a goal; `over` s its result stays up before the next match starts; a win's worth
// `win` points (paid as goals).
export const MATCH = { length: 180, ready: 3, again: 1.5, over: 7, win: 3000 };

// The rival: `pace` of the car's top speed (it never boosts), a little more for every goal it's
// behind and less for every goal ahead (`give`), and `harder` for every match in a row you've won
// (since 2026-12-23: a first match a new player wins about half the time, then a better rival), between `least` and `most`: a new player can win,
// and a good one is pushed. `back`: how far from the ball it starts (m); `stuck` s hardly moving
// and it's put back on its spot.
export const RIVAL = { pace: 0.7, give: 0.1, harder: 0.07, least: 0.55, most: 0.98, back: 40, stuck: 3, reach: 2.1, bounce: 0.35 };

// Your aim, helped a little (ball-arena.js's hit; since 2026-12-23): a new player's hits went
// anywhere but the goal, and a match ended with one goal each. The rival has no help.
export const ASSIST = { within: 1.05, pull: 0.6 };

// Where the two cars start: you behind the ball facing ahead (+y), the rival beyond it facing you.
export const SPOTS = { you: [ 0, - RIVAL.back, 0 ], rival: [ 0, RIVAL.back, 0 ] };

// A match: its `phase` ('ready': counting down `t` s, the cars held; 'play'; 'over': the result up
// for `t` s), the clock `left` (s), the score, and `extra` (level at time: the next goal wins).
// `streak`: the matches in a row you've won before this one.
export function newMatch( streak = 0 ) {

	return { streak, phase: 'ready', t: MATCH.ready, left: MATCH.length, you: 0, rival: 0, extra: false, winner: null };

}

// `dt` on (not while a goal's being celebrated: ball-roll.js doesn't call it then). Returns what
// just happened: 'go' (the countdown's done), 'extra' (time's up, level), 'over' (time's up, a
// winner), 'again' (the result's had its time: a new match is due), or null.
export function tickMatch( match, dt ) {

	if ( match.phase === 'ready' ) {

		match.t -= dt;
		if ( match.t > 0 ) return null;
		match.phase = 'play';
		return 'go';

	}
	if ( match.phase === 'over' ) {

		match.t -= dt;
		return match.t <= 0 ? 'again' : null;

	}
	if ( match.extra ) return null;
	match.left = Math.max( 0, match.left - dt );
	if ( match.left > 0 ) return null;
	if ( match.you === match.rival ) {

		match.extra = true;
		return 'extra';

	}
	return finish( match );

}

function finish( match ) {

	match.phase = 'over';
	match.t = MATCH.over;
	match.winner = match.you > match.rival ? 'you' : 'rival';
	return 'over';

}

// A goal at `end` (1: the goal ahead, yours to score in; -1: the one behind, the rival's).
// Returns { by ('you' or 'rival'), over (it ended the match: the next goal after time) }.
export function matchGoal( match, end ) {

	const by = end > 0 ? 'you' : 'rival';
	match[ by ] ++;
	const over = match.extra;
	if ( over ) finish( match );
	return { by, over };

}

// After a goal: the countdown to the next kickoff.
export function matchKickoff( match ) {

	if ( match.phase !== 'play' ) return;
	match.phase = 'ready';
	match.t = MATCH.again;

}

// The clock as it's shown: "2:05", or "Next goal wins".
export function clockOf( match ) {

	if ( match.extra ) return 'Next goal wins';
	const left = Math.ceil( match.left );
	return `${ Math.floor( left / 60 ) }:${ String( left % 60 ).padStart( 2, '0' ) }`;

}

// --- the rival ---------------------------------------------------------------------------------

export function newRival() {

	const rival = newCar( SPOTS.rival, Math.PI );
	rival.still = 0;
	return rival;

}

// How fast the rival lets itself go (m/s), by the score and by how many matches in a row you've won.
export const rivalTop = match => CAR.top * Math.max( RIVAL.least, Math.min( RIVAL.most, RIVAL.pace + RIVAL.harder * ( match.streak ?? 0 ) + RIVAL.give * ( match.you - match.rival ) ) );

const flat = v => [ v[ 0 ], v[ 1 ], 0 ];

// What the rival presses this moment (stepCar's input): it gets round behind the ball, on the
// line from the goal it's after (the one behind you) through the ball, and drives through it; a
// ball in the air over it, it jumps at. Once you've beaten it (match.streak), it boosts too, on a
// straight run at a ball that's far off.
export function rivalInput( rival, ball, match ) {

	const goal = [ 0, - LINE - 6, 0 ];
	const way = vec.unit( flat( vec.sub( goal, ball.p ) ), [ 0, - 1, 0 ] );
	// (Where the ball will be in a moment, not where it is.)
	const lead = Math.min( 0.6, vec.length( flat( vec.sub( ball.p, rival.p ) ) ) / 45 );
	const at = vec.add( ball.p, vec.scale( flat( ball.v ), lead ) );
	const off = flat( vec.sub( at, rival.p ) );
	// How far it is behind the ball along the way to the goal (under 0: on the wrong side of it).
	const behind = vec.dot( off, way );
	const across = vec.cross( way, [ 0, 0, 1 ] );
	const aside = vec.dot( off, across );
	let target;
	if ( behind > 1 && Math.abs( aside ) < behind * 0.9 + 2 ) target = vec.add( at, vec.scale( way, - 1 ) );
	else if ( behind < 3 ) {

		// On the wrong side of the ball: wide round the side of it that it's on.
		target = vec.add( vec.add( at, vec.scale( way, - 6 ) ), vec.scale( across, ( aside <= 0 ? 1 : - 1 ) * 11 ) );

	} else target = vec.add( at, vec.scale( way, - 13 ) );
	const to = vec.sub( target, rival.p );
	const ahead = vec.dot( to, rival.f );
	const right = vec.dot( to, vec.cross( rival.f, rival.u ) );
	const angle = Math.atan2( right, ahead );
	const speed = vec.dot( rival.v, rival.f );
	const near = vec.length( off );
	return {
		throttle: speed < rivalTop( match ) ? 1 : 0,
		steer: Math.max( - 1, Math.min( 1, angle * 1.8 ) ),
		slide: Math.abs( angle ) > 1.3 && speed > 14,
		jump: rival.grounded && near < 9 && ball.p[ 2 ] - BALL.radius > 2.2 && ball.p[ 2 ] < 12 && behind > 0,
		boost: match.streak > 0 && Math.abs( angle ) < 0.25 && near > 30,
	};

}

// One step of the rival: held on its spot through a countdown and a result, driving itself in
// play; hardly moving for RIVAL.stuck s, it's put back on its spot.
export function stepRival( rival, ball, match, h ) {

	if ( match.phase !== 'play' ) {

		stepCar( rival, {}, h );
		return;

	}
	stepCar( rival, rivalInput( rival, ball, match ), h );
	rival.still = vec.length( rival.v ) < 1.5 ? ( rival.still ?? 0 ) + h : 0;
	if ( rival.still > RIVAL.stuck ) Object.assign( rival, newRival() );

}

// Two cars meeting: pushed apart, and what they were closing at shared out between them (equal
// weights, a little bounce). Returns the speed they met at (m/s), or 0.
export function bump( a, b ) {

	const reach = RIVAL.reach * 2;
	const ma = vec.add( a.p, vec.scale( a.u, CAR.middle ) );
	const mb = vec.add( b.p, vec.scale( b.u, CAR.middle ) );
	const off = vec.sub( mb, ma );
	const gap = vec.length( off );
	if ( gap >= reach ) return 0;
	const n = vec.unit( off, [ 0, 1, 0 ] );
	const push = ( reach - gap ) / 2;
	a.p = vec.sub( a.p, vec.scale( n, push ) );
	b.p = vec.add( b.p, vec.scale( n, push ) );
	const closing = vec.dot( vec.sub( a.v, b.v ), n );
	if ( closing <= 0 ) return 0;
	const share = closing * ( 1 + RIVAL.bounce ) / 2;
	a.v = vec.sub( a.v, vec.scale( n, share ) );
	b.v = vec.add( b.v, vec.scale( n, share ) );
	return closing;

}
