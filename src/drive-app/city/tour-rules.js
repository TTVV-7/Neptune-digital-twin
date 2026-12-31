// The Stunt Tour: thirty stages in City Drive, each a short job against the clock, in whatever city
// you're in, each harder than the one before. The first chapter is free; the rest come with the
// Supporter Pass. A stage cleared opens the next, and earns one to three stars by the time left over.
// Plain rules here, no drawing and no page, so the tests run them in node: tour.js shows them.

export const PER_CHAPTER = 6;
// The stages anyone can play: the first chapter.
export const FREE_STAGES = PER_CHAPTER;
export const CHAPTERS = [ 'Warm-up', 'Downtown', 'Airtime', 'Wanted', 'Legend' ];
// How near (m) a gate counts as driven through, and how far apart they're put.
export const GATE = { near: 22, least: 140, most: 340 };
// Points for a stage, the first time it's cleared (none again, or the board could be farmed).
export const payFor = n => 200 + n * 100;

const s = n => n === 1 ? '' : 's';

// Each kind: what it says, and what counts toward it (add: how much an event adds; or best: the most
// in one go). needs: what the city must have (you.js's has).
export const KINDS = {
	gates: { text: n => `Drive through ${ n } gates` },
	things: { text: n => `Knock over ${ n } things`, add: e => e.kind === 'hit' && ! /^(Wall|Window|Through)/.test( e.name ) ? 1 : 0, needs: 'things' },
	parked: { text: n => `Smash ${ n } parked car${ s( n ) }`, add: e => e.kind === 'hit' && ( e.name === 'Parked car' || e.name === 'Parked truck' ) ? 1 : 0, needs: 'parked' },
	speed: { text: n => `Hit ${ n } km/h`, best: e => e.kind === 'speed' ? e.kmh : 0, unit: 'km/h' },
	air: { text: n => `Stay in the air for ${ n } seconds in one jump`, best: e => e.kind === 'air' ? e.seconds : 0, unit: 's' },
	flips: { text: n => `Land ${ n } flip${ s( n ) } or roll${ s( n ) }`, add: e => e.kind === 'trick' && /flip|barrel roll/i.test( e.name ) ? Number( e.name.match( /×(\d+)/ )?.[ 1 ] ?? 1 ) : 0 },
	lose: { text: n => `Get chased to ${ '★'.repeat( n ) }, then lose the police`, best: e => e.kind === 'lost' ? e.level : 0, needs: 'police' },
};

// [ kind, how much, seconds ]. A run of gates has no seconds of its own: it gets `pace` seconds for
// each metre between them (as the crow flies; streets go round).
const gates = ( n, pace ) => [ 'gates', n, pace ];
const LIST = [
	// Warm-up
	gates( 3, 0.11 ), [ 'things', 8, 60 ], [ 'speed', 90, 45 ], [ 'parked', 3, 60 ], [ 'air', 1.2, 60 ], gates( 5, 0.1 ),
	// Downtown
	[ 'things', 25, 75 ], gates( 6, 0.09 ), [ 'parked', 10, 75 ], [ 'speed', 130, 40 ], [ 'flips', 1, 60 ], gates( 8, 0.085 ),
	// Airtime
	[ 'air', 2.5, 60 ], [ 'flips', 3, 75 ], [ 'things', 45, 75 ], gates( 8, 0.078 ), [ 'air', 3, 60 ], [ 'flips', 5, 90 ],
	// Wanted
	[ 'lose', 1, 90 ], [ 'parked', 18, 90 ], gates( 9, 0.072 ), [ 'lose', 2, 120 ], [ 'speed', 170, 35 ], gates( 10, 0.068 ),
	// Legend
	[ 'things', 90, 120 ], [ 'air', 4, 60 ], [ 'flips', 8, 120 ], [ 'lose', 3, 180 ], [ 'speed', 190, 35 ], gates( 14, 0.062 ),
];

export const STAGES = LIST.map( ( [ kind, target, time ], i ) => ( {
	n: i + 1, kind, target,
	...( kind === 'gates' ? { pace: time } : { seconds: time } ),
	chapter: Math.floor( i / PER_CHAPTER ),
	text: KINDS[ kind ].text( target ),
	free: i < FREE_STAGES,
} ) );

export const stage = n => STAGES[ n - 1 ] ?? null;

// Three stars with half the time still left, two with a quarter, else one.
export const starsFor = ( left, seconds ) => left >= seconds / 2 ? 3 : left >= seconds / 4 ? 2 : 1;

// What's kept: { "<stage>": { stars, time } }, the best of each. Anything else in it is dropped.
export function readSaved( saved ) {

	const best = {};
	for ( const { n } of STAGES ) {

		const { stars, time } = saved?.[ n ] ?? {};
		if ( [ 1, 2, 3 ].includes( stars ) && time >= 0 ) best[ n ] = { stars, time };

	}

	return best;

}

// Where a stage stands: 'done', 'open', 'pass' (the pass's) or 'locked' (the one before isn't
// cleared). Stages already cleared stay open, pass or no pass.
export function stateOf( n, best, pass ) {

	if ( best[ n ] ) return 'done';
	if ( ! stage( n ).free && ! pass ) return 'pass';
	return n === 1 || best[ n - 1 ] ? 'open' : 'locked';

}

// The next stage to play: the first not cleared that's open, or null.
export function nextStage( best, pass ) {

	return STAGES.find( ( { n } ) => stateOf( n, best, pass ) === 'open' )?.n ?? null;

}

// Gates for a run, from the streets (runs of [ east, north, heading ]), each GATE.least to
// GATE.most from the one before and as near straight on as there is: [ { east, north } ] and the
// metres between them all, or null with too few streets.
export function layGates( count, points, from, random = Math.random ) {

	const gates = [];
	let at = from, way = null, length = 0;
	const total = Math.floor( ( points?.length ?? 0 ) / 3 );
	for ( let i = 0; i < count; i ++ ) {

		let best = null, bestScore = - Infinity;
		for ( let tries = 0, found = 0; tries < 2000 && found < 12 && total; tries ++ ) {

			const k = Math.floor( random() * total ) * 3;
			const east = points[ k ], north = points[ k + 1 ];
			const away = Math.hypot( east - at.east, north - at.north );
			if ( away < GATE.least || away > GATE.most ) continue;
			if ( gates.some( g => Math.hypot( g.east - east, g.north - north ) < GATE.least / 2 ) ) continue;
			found ++;
			const ahead = way ? ( ( east - at.east ) * way.east + ( north - at.north ) * way.north ) / away : 0;
			const score = ahead + random() * 0.4;
			if ( score > bestScore ) best = { east, north, away }, bestScore = score;

		}

		if ( ! best ) return null;
		way = { east: ( best.east - at.east ) / best.away, north: ( best.north - at.north ) / best.away };
		length += best.away;
		at = best;
		gates.push( { east: best.east, north: best.north } );

	}

	return { gates, length };

}

// One go at a stage. course: layGates' answer for a run of gates. The clock starts when told to
// (go: the first time the car moves). drive( dt, at ) and tell( event ) answer { done: { stars,
// time } }, { failed: true } or { gate: n } (that many through), or null.
export function createRun( n, course = null ) {

	const of = stage( n ), kind = KINDS[ of.kind ];
	const seconds = of.kind === 'gates' ? Math.round( 8 + course.length * of.pace ) : of.seconds;
	const run = { stage: of, seconds, left: seconds, count: 0, going: false, over: false, course };

	function progress() {

		if ( run.count < of.target ) return null;
		run.count = of.target;
		run.over = true;
		return { done: { stars: starsFor( run.left, seconds ), time: Math.round( ( seconds - run.left ) * 10 ) / 10 } };

	}

	// The gate to make for, or null.
	Object.defineProperty( run, 'gate', { get: () => of.kind === 'gates' && ! run.over ? course.gates[ run.count ] : null } );
	return Object.assign( run, {
		tell( event ) {

			if ( run.over || ! run.going || of.kind === 'gates' ) return null;
			if ( kind.add ) run.count += kind.add( event );
			else run.count = Math.max( run.count, kind.best( event ) );
			return progress();

		},
		drive( dt, { east, north } ) {

			if ( run.over || ! run.going ) return null;
			const gate = run.gate;
			if ( gate && Math.hypot( gate.east - east, gate.north - north ) < GATE.near ) {

				run.count ++;
				return progress() ?? { gate: run.count };

			}

			run.left = Math.max( 0, run.left - dt );
			if ( run.left > 0 ) return null;
			run.over = true;
			return { failed: true };

		},
		go() {

			run.going = true;

		},
	} );

}

// What's been got of it, in words.
export function runText( run ) {

	const { target, kind } = run.stage, { unit } = KINDS[ kind ];
	const got = unit === 's' ? run.count.toFixed( 1 ) : Math.floor( run.count );
	const of = unit ? `${ got } / ${ target } ${ unit }` : `${ got } / ${ target }`;
	return `${ of } · ${ run.going ? `${ Math.ceil( run.left ) } s` : `${ run.seconds } s` }`;

}
