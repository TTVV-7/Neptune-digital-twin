// Planet courses (docs/world-drive.md, "Planet courses"): fixed courses on other worlds scored on
// style rather than time, each with an all-time board of best scores (worker/drive/arenas.js). Tom
// asked for them on 2026-12-15 ("make racing courses out of Mars or one of the other planets, like a
// drift course or a jump course; we can change the physics for each world"), as the challenges were
// all clocks through markers (sprints on the Earth, hoop runs everywhere else). So:
// - a drift course: a marked loop where points come from sliding, faster and wider scoring more,
//   chained slides multiplying them; a cone hit or running off the track loses the slide's points;
// - a jump course: a line of ramps, each with a bullseye to land on, scored by air time, the
//   bullseye's ring and the stunts landed (drive.js's own trick points).
// Each course has its own physics while a run's on (`surface`: the tyres' grip and how the tail
// swings, drive-surface.js's; the world's own gravity always), the same for everyone, and nothing
// of the level track's upgrades or a planet buff (main.js), as in the challenges.
//
// Plain functions and lists, nothing of three.js, so the Worker and the tests can read them.

// A course's ground is laid out in metres east (x) and north (y) of its anchor before it's turned
// `turn` degrees (clockwise from north, as a heading) round it. Tracks are smoothed through their
// points (Catmull-Rom), sampled every STEP m.
export const STEP = 4;
// Gates (checkpoints) every GATE_EVERY m along the track, to be passed in order (skipping one ends
// the run), and the run ends when the car is OFF_COURSE m from the track's middle.
export const GATE_EVERY = 160;
export const OFF_COURSE = 120;
// How near (m, along the track) the car must come to a gate for it to count as passed.
export const GATE_REACH = 30;
// The longest a run may take (s): about three times a slow lap.
export const MAX_SECONDS = 360;

// The drift score (drift courses): each second sliding on the ground at SPEED_MIN m/s or more, with
// the car pointing MIN_ANGLE° or more off the way it goes, earns RATE points for each m/s of speed,
// all of it from FULL_ANGLE° (a share of it between). Past SPIN_ANGLE° it's spun out: the slide's
// points are lost. A slide ends once it's under MIN_ANGLE° for END s; then its points (times the
// multiplier it reached) are banked. Each CHAIN s of one slide puts its multiplier up by one, to
// MULT_MAX. A cone hit costs CONE points and the slide's points; off the track's edge (EDGE m
// past it), the slide's points.
export const DRIFT = { speedMin: 8, minAngle: 12, fullAngle: 40, spinAngle: 115, rate: 10, end: 0.6, chain: 2, multMax: 5, cone: 200, edge: 3 };

// The jump score (jump courses), each ramp's jump: AIR points a second in the air, the bullseye's
// rings (m round its middle: the score for landing within each, the first that holds) and the
// stunts landed on it (drive.js's points, times STUNTS). A wipeout scores nothing for that jump.
export const JUMP = { air: 100, rings: [ [ 8, 1500 ], [ 18, 800 ], [ 32, 300 ] ], stunts: 1 };

// Each course. anchor: where its track's (0, 0) is; turn: its layout's heading; points: [ x, y ] m
// before turning; closed: a loop (its start is its finish) or a line; width: the track's (m);
// surface: its physics in a run (grip: a share of the Earth's; oversteer: how the tail swings out);
// ramps (jump courses): { at: m along the track, rise: m, length: m, speed: km/h for the bullseye }.
// Never move a live course: a new layout is a new id (its board is its own). Each anchor and turn
// was picked (a search over 6 km round the place, every 30°) where its track's ground is flattest,
// along and across, on the game's own heights (body-height.js): no stretch steeper than 3°.
export const ARENAS = [
	{
		id: 'mars-drift',
		world: 'mars',
		kind: 'drift',
		name: 'Jezero Drift',
		place: 'Jezero crater',
		blurb: 'A loop of hairpins and sweepers on the old lake bed, near where Perseverance landed. Slide it: wider and faster scores more, and chained slides multiply.',
		anchor: { lat: 18.4457, lon: 77.5828 },
		turn: 270,
		closed: true,
		width: 26,
		surface: { grip: 0.42, oversteer: 1, trackLife: 90 },
		points: [ [ 0, - 170 ], [ 0, 120 ], [ 30, 240 ], [ 130, 300 ], [ 250, 260 ], [ 300, 160 ], [ 255, 70 ], [ 190, 30 ], [ 215, - 55 ], [ 310, - 110 ], [ 330, - 230 ], [ 250, - 310 ], [ 130, - 300 ], [ 40, - 260 ] ],
		pass: false,
	},
	{
		id: 'moon-jump',
		world: 'moon',
		kind: 'jump',
		name: 'Tranquility Jumps',
		place: 'Sea of Tranquility',
		blurb: 'Six ramps across the mare north of Apollo 11. In a sixth of the Earth\'s gravity every jump is seconds of air: hit the bullseyes, and land your flips and spins.',
		anchor: { lat: 1.017, lon: 23.5005 },
		turn: 150,
		closed: false,
		width: 40,
		surface: null,
		points: [ [ 0, 0 ], [ 0, 380 ], [ 30, 760 ], [ 0, 1140 ], [ - 30, 1520 ], [ 0, 1900 ], [ 0, 2300 ], [ 0, 2420 ] ],
		ramps: [
			{ at: 200, rise: 3, length: 12, speed: 80 },
			{ at: 560, rise: 4, length: 13, speed: 90 },
			{ at: 940, rise: 3.5, length: 12, speed: 100 },
			{ at: 1320, rise: 5, length: 14, speed: 110 },
			{ at: 1700, rise: 4, length: 12, speed: 120 },
			{ at: 2080, rise: 6, length: 15, speed: 120 },
		],
		pass: false,
	},
	{
		id: 'enceladus-ice',
		world: 'enceladus',
		kind: 'drift',
		name: 'Sarandib Ice Drift',
		place: 'Sarandib Planitia',
		blurb: 'A tight, twisty loop on the smoothest ice in the Solar System. Almost no grip: the slides go on forever, and so do the spins.',
		anchor: { lat: 4.4, lon: 62.2285 },
		turn: 60,
		closed: true,
		width: 22,
		surface: { grip: 0.12, oversteer: 1.3, trackLife: 900 },
		points: [ [ 0, - 110 ], [ 0, 100 ], [ 45, 175 ], [ 130, 170 ], [ 165, 95 ], [ 120, 35 ], [ 165, - 30 ], [ 210, - 105 ], [ 165, - 180 ], [ 80, - 200 ], [ 25, - 170 ] ],
		pass: false,
	},
];

export const ARENA_IDS = ARENAS.map( arena => arena.id );

export function arenaOf( id ) {

	return ARENAS.find( arena => arena.id === id ) ?? null;

}

// --- the track ---

// The course's track: { samples: [ { x, y, s } ] every STEP m (x, y metres east and north of the
// anchor, turned; s along the track), length (m), gates: [ s ], ramps: [ { ...ramp, x, y, heading
// (its middle's), lip (s of its top edge), reach, pad: { s, x, y } } ] }. Worked out once per course.
const tracks = new Map();
export function trackOf( arena ) {

	if ( tracks.has( arena.id ) ) return tracks.get( arena.id );
	const turned = arena.points.map( ( [ x, y ] ) => turn( x, y, arena.turn ) );
	const dense = spline( turned, arena.closed );
	const samples = resample( dense, STEP, arena.closed );
	const length = samples[ samples.length - 1 ].s + ( arena.closed ? Math.hypot( samples[ 0 ].x - samples[ samples.length - 1 ].x, samples[ 0 ].y - samples[ samples.length - 1 ].y ) : 0 );
	// Gates: evenly along it, the last one before the finish (the finish is a gate of its own).
	const count = Math.max( 2, Math.round( length / GATE_EVERY ) );
	const gates = Array.from( { length: count - 1 }, ( _, i ) => ( i + 1 ) * length / count );
	const ramps = ( arena.ramps ?? [] ).map( ramp => {

		const at = pointAt( samples, ramp.at );
		const lip = ramp.at + ramp.length / 2;
		const reach = jumpReach( ramp, arena.world );
		// (Straight on from the ramp, the way it's flown, wherever the track bends.)
		const r = at.heading * Math.PI / 180;
		const out = ramp.length / 2 + reach;
		const pad = { x: at.x + Math.sin( r ) * out, y: at.y + Math.cos( r ) * out };
		return { ...ramp, ...at, lip, reach, pad: { s: lip + reach, ...pad } };

	} );
	const track = { samples, length, gates, ramps, closed: arena.closed };
	tracks.set( arena.id, track );
	return track;

}

// Where on the track `s` m along it is: { x, y, heading }.
export function pointAt( samples, s ) {

	const i = Math.max( 0, Math.min( samples.length - 2, Math.floor( s / STEP ) ) );
	const a = samples[ i ], b = samples[ i + 1 ];
	const t = Math.max( 0, Math.min( 1, ( s - a.s ) / ( b.s - a.s ) ) );
	return { x: a.x + ( b.x - a.x ) * t, y: a.y + ( b.y - a.y ) * t, heading: headingOf( b.x - a.x, b.y - a.y ) };

}

// The nearest the track comes to ( x, y ): { s, offset (m from its middle, + to its right), index },
// looked for within `around` samples of `hint` (an index) if given, else everywhere.
export function nearest( track, x, y, hint = null, around = 60 ) {

	const { samples } = track;
	const n = samples.length;
	let best = null;
	const look = i => {

		const a = samples[ i ];
		const b = samples[ ( i + 1 ) % n ];
		if ( ! track.closed && i === n - 1 ) return;
		const dx = b.x - a.x, dy = b.y - a.y;
		const len2 = dx * dx + dy * dy || 1;
		const t = Math.max( 0, Math.min( 1, ( ( x - a.x ) * dx + ( y - a.y ) * dy ) / len2 ) );
		const px = a.x + dx * t, py = a.y + dy * t;
		const d = Math.hypot( x - px, y - py );
		if ( best && d >= best.d ) return;
		// (Right of the way it goes: its cross product with the way to the car is negative.)
		const side = dx * ( y - py ) - dy * ( x - px ) < 0 ? 1 : - 1;
		best = { d, s: a.s + Math.sqrt( len2 ) * t, offset: d * side, index: i };

	};
	if ( hint === null ) for ( let i = 0; i < n; i ++ ) look( i );
	else for ( let k = - around; k <= around; k ++ ) {

		const i = track.closed ? ( ( hint + k ) % n + n ) % n : hint + k;
		if ( i >= 0 && i < n ) look( i );

	}
	return best && { s: best.s, offset: best.offset, index: best.index };

}

// The cones along both edges: [ { x, y, side } ], every `every` m, kept clear of the ramps.
export function conesOf( arena, every = 10 ) {

	const track = trackOf( arena );
	const half = arena.width / 2;
	const out = [];
	for ( let s = 0; s < track.length - ( track.closed ? every / 2 : 0 ); s += every ) {

		// (A jump course's edges are open across each landing and ramp.)
		if ( track.ramps.some( ramp => s > ramp.at - 20 && s < ramp.pad.s + 40 ) ) continue;
		const { x, y, heading } = pointAt( track.samples, s );
		const r = heading * Math.PI / 180;
		const [ rx, ry ] = [ Math.cos( r ), - Math.sin( r ) ];
		for ( const side of [ - 1, 1 ] ) out.push( { x: x + rx * half * side, y: y + ry * half * side, side, s } );

	}
	return out;

}

// A ramp's jump on `world`: how far (m) past its lip the car lands, taken at its `speed` (km/h),
// over level ground. As drive.js flies it: the climb it leaves with is the speed times the ramp's
// slope, times leap (the square root of the gravity, as a share of the Earth's) and held under
// LAUNCH_MAX times leap; it falls at the world's gravity from the lip's height; the speed along
// the ground goes on as it was.
export const GRAVITY = { mars: 3.71, moon: 1.62, enceladus: 0.113, earth: 9.81 };
const LAUNCH_MAX = 13;
export function jumpReach( ramp, world ) {

	const g = GRAVITY[ world ] ?? 9.81;
	const leap = Math.sqrt( g / 9.81 );
	const v = ramp.speed / 3.6;
	const vy = Math.min( v * ramp.rise / ramp.length * leap, LAUNCH_MAX * leap );
	const t = ( vy + Math.sqrt( vy * vy + 2 * g * ramp.rise ) ) / g;
	return v * t;

}

// Degrees from north, clockwise, of a step ( dx east, dy north ).
export function headingOf( dx, dy ) {

	return ( Math.atan2( dx, dy ) * 180 / Math.PI + 360 ) % 360;

}

// ( x, y ) on the course's ground as a place: [ lat, lon ], on a world of `radius` m. (The courses
// are a couple of km across: flat enough.)
export function latLonOf( arena, radius, x, y ) {

	const lat = arena.anchor.lat + y / radius * 180 / Math.PI;
	const lon = arena.anchor.lon + x / ( radius * Math.cos( arena.anchor.lat * Math.PI / 180 ) ) * 180 / Math.PI;
	return [ lat, lon ];

}

// ( lat, lon ) as metres east and north of the course's anchor.
export function localOf( arena, radius, lat, lon ) {

	return {
		x: ( lon - arena.anchor.lon ) * Math.PI / 180 * radius * Math.cos( arena.anchor.lat * Math.PI / 180 ),
		y: ( lat - arena.anchor.lat ) * Math.PI / 180 * radius,
	};

}

// The course's start: where the car's put to run it (a little before the start line, facing along
// the track), as { x, y, heading }.
export function startOf( arena, back = 40 ) {

	const track = trackOf( arena );
	const first = pointAt( track.samples, 0 );
	const r = first.heading * Math.PI / 180;
	return { x: first.x - Math.sin( r ) * back, y: first.y - Math.cos( r ) * back, heading: first.heading };

}

function turn( x, y, degrees ) {

	const r = degrees * Math.PI / 180;
	return [ x * Math.cos( r ) + y * Math.sin( r ), - x * Math.sin( r ) + y * Math.cos( r ) ];

}

// Catmull-Rom through the points, 16 steps a span.
function spline( points, closed ) {

	const n = points.length;
	const at = i => closed ? points[ ( i % n + n ) % n ] : points[ Math.max( 0, Math.min( n - 1, i ) ) ];
	const out = [];
	const spans = closed ? n : n - 1;
	for ( let i = 0; i < spans; i ++ ) {

		const [ p0, p1, p2, p3 ] = [ at( i - 1 ), at( i ), at( i + 1 ), at( i + 2 ) ];
		for ( let k = 0; k < 16; k ++ ) {

			const t = k / 16, t2 = t * t, t3 = t2 * t;
			out.push( [ 0, 1 ].map( c => 0.5 * ( 2 * p1[ c ] + ( - p0[ c ] + p2[ c ] ) * t + ( 2 * p0[ c ] - 5 * p1[ c ] + 4 * p2[ c ] - p3[ c ] ) * t2 + ( - p0[ c ] + 3 * p1[ c ] - 3 * p2[ c ] + p3[ c ] ) * t3 ) ) );

		}

	}
	if ( ! closed ) out.push( points[ n - 1 ] );
	return out;

}

function resample( line, step, closed ) {

	const samples = [ { x: line[ 0 ][ 0 ], y: line[ 0 ][ 1 ], s: 0 } ];
	let s = 0, next = step;
	const path = closed ? [ ...line, line[ 0 ] ] : line;
	for ( let i = 1; i < path.length; i ++ ) {

		const [ ax, ay ] = path[ i - 1 ], [ bx, by ] = path[ i ];
		const len = Math.hypot( bx - ax, by - ay );
		while ( s + len >= next ) {

			const t = ( next - s ) / len;
			samples.push( { x: ax + ( bx - ax ) * t, y: ay + ( by - ay ) * t, s: next } );
			next += step;

		}
		s += len;

	}
	// (A loop's last sample stops short of its first: the step between them closes it.)
	if ( ! closed && samples[ samples.length - 1 ].s < s - 0.01 ) samples.push( { x: path[ path.length - 1 ][ 0 ], y: path[ path.length - 1 ][ 1 ], s } );
	return samples;

}

// --- scoring ---

// A drift course's score as it's driven: step it each frame with what the car's doing; it banks
// each slide's points as it ends. { total, slide, mult, angle } for the HUD, and events (`said`):
// 'bank' (points), 'lost' (why), 'chain' (mult).
export function driftScore( rules = DRIFT ) {

	const s = { total: 0, slide: 0, mult: 1, held: 0, calm: 0, angle: 0, best: 0, said: [] };
	const lose = why => {

		if ( s.slide > 0 ) s.said.push( { what: 'lost', why, points: Math.round( s.slide * s.mult ) } );
		s.slide = 0;
		s.mult = 1;
		s.held = 0;

	};
	const bank = () => {

		const points = Math.round( s.slide * s.mult / 10 ) * 10;
		if ( points > 0 ) {

			s.total += points;
			s.best = Math.max( s.best, points );
			s.said.push( { what: 'bank', points, mult: s.mult } );

		}
		s.slide = 0;
		s.mult = 1;
		s.held = 0;

	};
	return {
		get state() {

			return s;

		},
		// dt (s); speed (m/s); angle: how far (°) it points from the way it goes; grounded.
		step( dt, { speed, angle, grounded } ) {

			s.angle = angle;
			if ( angle > rules.spinAngle && s.slide > 0 ) return lose( 'Spun out' );
			const sliding = grounded && Math.abs( speed ) >= rules.speedMin && angle >= rules.minAngle && angle <= rules.spinAngle;
			if ( sliding ) {

				const share = Math.min( 1, ( angle - rules.minAngle ) / ( rules.fullAngle - rules.minAngle ) );
				s.slide += rules.rate * Math.abs( speed ) * share * dt;
				s.held += dt;
				s.calm = 0;
				const mult = Math.min( rules.multMax, 1 + Math.floor( s.held / rules.chain ) );
				if ( mult > s.mult ) {

					s.mult = mult;
					s.said.push( { what: 'chain', mult } );

				}

			} else if ( s.slide > 0 ) {

				s.calm += dt;
				if ( s.calm >= rules.end ) bank();

			}

		},
		cone() {

			s.total = Math.max( 0, s.total - rules.cone );
			lose( 'Cone!' );

		},
		offTrack() {

			lose( 'Off the track' );

		},
		// The run's over: what's sliding still counts.
		finish() {

			if ( s.slide > 0 ) bank();
			return s.total;

		},
	};

}

// A jump's score: air (s), how far from its bullseye's middle it came down (m, or null: off the
// pad's ground altogether), stunt points landed on it, and whether it was a wipeout.
export function jumpPoints( { air, miss, stunts = 0, wipeout = false }, rules = JUMP ) {

	if ( wipeout ) return { points: 0, ring: null };
	const ring = miss === null ? null : rules.rings.findIndex( ( [ within ] ) => miss <= within );
	const bonus = ring === null || ring < 0 ? 0 : rules.rings[ ring ][ 1 ];
	const points = Math.round( ( air * rules.air + bonus + stunts * rules.stunts ) / 10 ) * 10;
	return { points, ring: ring === null || ring < 0 ? null : ring };

}

// --- what the Worker checks ---

// The fastest anything goes along the ground (m/s): the hypercar boosted (challenge-rules.js's
// FASTEST, 430 km/h). A run can't be quicker than its track at that.
export const FASTEST = 215 * 2 / 3.6;
// The most a run can score a second, three times the game's most, for what's missed: a drift
// course's slide at the top multiplier at full speed; a jump course's air, rings and stunts (the
// stunts as the leaderboard bounds them, worker/drive/scores.js's RATE, given by the caller).
export function mostPerSecond( arena, stuntRate = 0 ) {

	if ( arena.kind === 'drift' ) return 3 * DRIFT.rate * FASTEST * DRIFT.multMax;
	return 3 * ( JUMP.air + JUMP.rings[ 0 ][ 1 ] ) + stuntRate * JUMP.stunts;

}

// The least time (s) a run of `arena` can take.
export function leastSeconds( arena ) {

	return trackOf( arena ).length / FASTEST;

}

// A score as the boards show it: "12,340".
export function scoreText( score ) {

	return Math.round( score ).toLocaleString( 'en' );

}
