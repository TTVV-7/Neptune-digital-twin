// The ball arena's rules (src/drive-app/ball-arena.js): its surfaces, the car driving on all of
// them, the ball in it and the car's hits.   npm run test:drive-arena
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, BALL, BLAST, blast, headedFor, landing, CAM, CAR, GOAL, LINE, PAD, PADS, newPads, stepPads, clearOf, depth, flipped, newCamera, stepCamera, goalIn, hit, inward, kickoff, newBall, newCar, stepBall, stepCar, vec } from '../src/drive-app/ball-arena.js';

const FRAME = 1 / 60;
const run = ( car, input, seconds, each = () => {} ) => {
	for ( let t = 0; t < seconds; t += FRAME ) {
		stepCar( car, typeof input === 'function' ? input( t ) : input, FRAME );
		each( car, t );
	}
};
const sane = car => {
	assert.ok( car.p.every( Number.isFinite ) && car.v.every( Number.isFinite ), 'numbers' );
	assert.ok( depth( car.p ) > - 0.05, `inside (${ car.p.map( v => v.toFixed( 1 ) ) })` );
};

describe( 'the arena', () => {

	test( 'a flat floor, curving up into walls and a ceiling, a goal in each end', () => {
		assert.ok( Math.abs( depth( [ 0, 0, 0 ] ) ) < 1e-9 && Math.abs( depth( [ 50, 80, 3 ] ) - 3 ) < 1e-9 );
		assert.deepEqual( inward( [ 0, 0, 0 ] ).map( v => Math.round( v * 1000 ) / 1000 ), [ 0, 0, 1 ] );
		// The walls and ceiling.
		assert.ok( Math.abs( depth( [ ARENA.width / 2 - 1, 0, 30 ] ) - 1 ) < 1e-9 );
		assert.ok( Math.abs( depth( [ 0, 0, ARENA.height - 2 ] ) - 2 ) < 1e-9 );
		assert.ok( depth( [ ARENA.width / 2 + 1, 0, 30 ] ) < 0 );
		// Up the bend from the floor into the side wall: the way in turns from up to across.
		const bend = inward( [ ARENA.width / 2 - ARENA.curve + ARENA.curve * Math.sin( 0.7 ), 0, ARENA.curve - ARENA.curve * Math.cos( 0.7 ) ] );
		assert.ok( Math.abs( Math.atan2( - bend[ 0 ], bend[ 2 ] ) - 0.7 ) < 0.01 );
		// A goal: its box beyond the end wall, its floor level with the hall's.
		assert.ok( depth( [ 0, LINE + 10, 1 ] ) > 0.9 && depth( [ 0, - LINE - 10, 1 ] ) > 0.9 );
		assert.ok( depth( [ GOAL.width / 2 + 5, LINE + 10, 1 ] ) < 0 && depth( [ 0, LINE + 10, GOAL.high + 1 ] ) < 0 );
		assert.ok( Math.abs( depth( [ 0, LINE + 2, 0 ] ) ) < 1e-9, 'its floor flat into the goal' );
	} );

} );

describe( 'the car', () => {

	test( 'drives on the floor up to its top speed, and boosts past it', () => {
		const car = newCar( [ 0, - 120, 0 ], 0 );
		run( car, { throttle: 1 }, 4, sane );
		assert.ok( Math.abs( vec.dot( car.v, car.f ) - CAR.top ) < 0.5 && car.grounded && Math.abs( car.p[ 2 ] ) < 0.01 );
		run( car, { throttle: 1, boost: true }, 1, sane );
		assert.ok( vec.dot( car.v, car.f ) > CAR.top + 15 );
	} );

	test( 'drives up the curve onto a wall, along it and back down, never through it', () => {
		for ( const [ name, at, heading ] of [ [ 'side', [ 40, 0, 0 ], Math.PI / 2 ], [ 'end', [ 70, 40, 0 ], 0 ], [ 'corner', [ 60, 80, 0 ], Math.PI / 4 ] ] ) {
			const car = newCar( at, heading );
			let high = 0;
			let onWall = false;
			run( car, { throttle: 1 }, 5, c => {
				sane( c );
				high = Math.max( high, c.p[ 2 ] );
				if ( c.grounded && Math.abs( c.u[ 2 ] ) < 0.2 ) onWall = true;
			} );
			assert.ok( onWall, `${ name }: on the wall` );
			assert.ok( high > ARENA.curve + 5, `${ name }: up it (${ high.toFixed( 1 ) } m)` );
		}
	} );

	test( 'on the wall it holds while driving along it; slow, it slides back down; it never sticks fast', () => {
		// Driven along the side wall, 20 m up.
		const car = newCar( [ ARENA.width / 2, 0, 20 ], 0 );
		car.u = [ - 1, 0, 0 ];
		car.f = [ 0, 1, 0 ];
		car.v = [ 0, 30, 0 ];
		run( car, { throttle: 1 }, 1.5, sane );
		assert.ok( car.grounded && car.p[ 2 ] > 12, `held (${ car.p[ 2 ].toFixed( 1 ) } m up)` );
		// Stopped there, nothing pressed: down to the floor.
		const slow = newCar( [ ARENA.width / 2, 0, 20 ], 0 );
		slow.u = [ - 1, 0, 0 ];
		slow.f = [ 0, 1, 0 ];
		run( slow, {}, 6, sane );
		assert.ok( slow.p[ 2 ] < 1 && slow.grounded && slow.u[ 2 ] > 0.95, 'back on the floor, upright' );
	} );

	test( 'up a wall and over onto the ceiling, it holds on while it\'s going', () => {
		const car = newCar( [ 40, 0, 0 ], 0 );
		car.f = [ 1, 0, 0 ];
		car.v = [ 40, 0, 0 ];
		let top = 0;
		let over = 0;
		run( car, { throttle: 1, boost: true }, 4, c => {
			top = Math.max( top, c.p[ 2 ] );
			if ( c.grounded && c.u[ 2 ] < - 0.9 ) over ++;
		} );
		assert.ok( top > ARENA.height - 1 && over > 30, `on the ceiling (${ over } steps, ${ top.toFixed( 1 ) } m up)` );
	} );

	test( 'on the ceiling it falls, and lands on its wheels', () => {
		const car = newCar( [ 0, 0, ARENA.height ], 0 );
		car.u = [ 0, 0, - 1 ];
		run( car, {}, 5, sane );
		assert.ok( car.grounded && car.p[ 2 ] < 0.5 && car.u[ 2 ] > 0.95 );
	} );

	test( 'jumps, jumps again, dodges', () => {
		const car = newCar( [ 0, 0, 0 ], 0 );
		let top = 0;
		// A tap: a small pop. Held: lifted on, higher.
		run( car, t => ( { jump: t < 0.03 } ), 3, c => { top = Math.max( top, c.p[ 2 ] ); } );
		assert.ok( Math.abs( top - CAR.jump ** 2 / 2 / ARENA.gravity ) < 0.8, `a tap jumped ${ top.toFixed( 1 ) } m` );
		const held = newCar( [ 0, 0, 0 ], 0 );
		let high = 0;
		run( held, t => ( { jump: t < 0.5 } ), 3, c => { high = Math.max( high, c.p[ 2 ] ); } );
		assert.ok( high > top + 2.5 && high < 10, `held, higher (${ high.toFixed( 1 ) } m)` );
		const twice = newCar( [ 0, 0, 0 ], 0 );
		let top2 = 0;
		const pops = [];
		run( twice, t => ( { jump: t < 0.1 || ( t > 0.3 && t < 0.4 ) } ), 3, c => {
			top2 = Math.max( top2, c.p[ 2 ] );
			if ( c.pop ) pops.push( c.pop );
			c.pop = 0;
		} );
		assert.ok( top2 > top + 3, `a double jump goes higher (${ top2.toFixed( 1 ) } m)` );
		assert.deepEqual( pops, [ 1, 2 ], 'two pops' );
		// The second pop kicks even on the way down: up again at its full speed.
		const late = newCar( [ 0, 0, 0 ], 0 );
		let after = null;
		run( late, t => ( { jump: t < 0.05 || ( t > 0.65 && t < 0.75 ) } ), 0.75, ( c, t ) => { if ( c.jumps === 2 && after === null ) after = c.v[ 2 ]; } );
		assert.ok( after > CAR.doubleJump - 1, `popped up at ${ after?.toFixed( 1 ) } m/s while falling` );
		const dodge = newCar( [ 0, 0, 0 ], 0 );
		run( dodge, t => ( { jump: t < 0.1 || ( t > 0.3 && t < 0.4 ), throttle: t > 0.3 ? 1 : 0 } ), 0.6 );
		assert.ok( vec.dot( dodge.v, [ 0, 1, 0 ] ) > CAR.dodge - 1, 'a dodge forward' );
		// It flips over the way it dodged: forward, nose down first, upside down half way, and
		// round to how it was; its own nose and up (what drives it) untouched.
		const flip = newCar( [ 0, 0, 0 ], 0 );
		const seen = [];
		run( flip, t => ( { jump: t < 0.05 || ( t > 0.3 && t < 0.35 ), throttle: t > 0.25 ? 1 : 0 } ), 0.3 + CAR.flip + 0.1, c => {
			if ( c.dodge ) seen.push( flipped( c ) );
			assert.ok( Math.abs( c.u[ 2 ] - 1 ) < 1e-6, 'its own up is unturned' );
		} );
		assert.ok( seen.length > 20 && seen[ 4 ].f[ 2 ] < - 0.05, 'nose down first' );
		assert.ok( Math.min( ...seen.map( at => at.u[ 2 ] ) ) < - 0.95, 'upside down half way' );
		assert.ok( flip.dodge === null && flipped( flip ).u[ 2 ] > 0.999, 'and round' );
		// To the right: rolled over to the right.
		const roll = newCar( [ 0, 0, 0 ], 0 );
		const rolled = [];
		run( roll, t => ( { jump: t < 0.05 || ( t > 0.3 && t < 0.35 ), steer: t > 0.25 ? 1 : 0 } ), 0.5, c => { if ( c.dodge ) rolled.push( flipped( c ) ); } );
		assert.ok( roll.v[ 0 ] > CAR.dodge - 1 && rolled[ 4 ].u[ 0 ] > 0.05 && rolled[ 4 ].f[ 1 ] > 0.95, 'a side dodge rolls it to the right' );
	} );

	test( 'a boost tank: burnt while it boosts, out when it is empty, not filling itself', () => {
		const car = newCar( [ 0, - 100, 0 ], 0 );
		let ran = 0;
		run( car, { throttle: 1, boost: true }, 6, c => { if ( c.boosting ) ran += FRAME; } );
		assert.ok( Math.abs( ran - CAR.tank / CAR.burn ) < 0.1, `boosted ${ ran.toFixed( 2 ) } s` );
		assert.ok( car.tank === 0 && ! car.boosting, 'empty, and off while it is still held' );
		run( car, {}, 10 );
		assert.equal( car.tank, 0, 'only the pads fill it' );
	} );

	test( 'boost pads: a small one gives a little, a big one fills it, each is back after a while', () => {
		assert.equal( PADS.filter( pad => pad.big ).length, 6 );
		assert.ok( PADS.every( pad => Math.abs( pad.x ) < ARENA.width / 2 - ARENA.curve && Math.abs( pad.y ) < LINE - ARENA.curve ), 'all on the flat floor' );
		assert.ok( PADS.every( pad => PADS.some( other => other.x === - pad.x && other.y === - pad.y && other.big === pad.big ) ), 'the same for both ends' );
		const pads = newPads();
		const small = pads.find( pad => ! pad.big );
		const car = newCar( [ small.x, small.y, 0 ], 0 );
		car.tank = 50;
		assert.equal( stepPads( pads, car, FRAME ), small );
		assert.equal( car.tank, 50 + PAD.small );
		assert.equal( stepPads( pads, car, FRAME ), null, 'gone for now' );
		for ( let t = 0; t < PAD.smallWait + 0.1; t += FRAME ) stepPads( pads, null, FRAME );
		assert.equal( stepPads( pads, car, FRAME ), small, 'back' );
		const big = pads.find( pad => pad.big );
		Object.assign( car, { p: [ big.x + 3, big.y, 0 ], tank: 0 } );
		stepPads( pads, car, FRAME );
		assert.equal( car.tank, CAR.tank );
		// A full tank leaves a pad where it is; so does a car high over it.
		for ( let t = 0; t < PAD.bigWait + 0.1; t += FRAME ) stepPads( pads, null, FRAME );
		assert.equal( stepPads( pads, car, FRAME ), null );
		Object.assign( car, { p: [ big.x, big.y, PAD.high + 2 ], tank: 0 } );
		assert.equal( stepPads( pads, car, FRAME ), null );
	} );

	test( 'a flip cancel: the other way held stops the flip where it is, its push kept', () => {
		const car = newCar( [ 0, - 60, 0 ], 0 );
		car.v = [ 0, 20, 0 ];
		// A front flip, and from 0.2 s into it, back held.
		run( car, t => ( { jump: t < 0.05 || ( t > 0.3 && t < 0.35 ), throttle: t > 0.25 && t < 0.5 ? 1 : t >= 0.5 ? - 1 : 0, pitch: 0 } ), 0.56 );
		assert.equal( car.dodge, null, 'the flip is over early' );
		assert.ok( car.cancelled && ! car.grounded );
		assert.ok( car.f[ 2 ] < - 0.3 || car.u[ 2 ] < 0.6, `left part way over (${ car.f.map( n => n.toFixed( 2 ) ) } / ${ car.u.map( n => n.toFixed( 2 ) ) })` );
		assert.ok( car.v[ 1 ] > 20 + CAR.dodge - 2, 'still going as the dodge sent it' );
		// And a flip left alone runs its whole second.
		const whole = newCar( [ 0, - 60, 0 ], 0 );
		run( whole, t => ( { jump: t < 0.05 || ( t > 0.3 && t < 0.35 ), throttle: t > 0.25 ? 1 : 0 } ), 0.7 );
		assert.ok( whole.dodge, 'not cancelled by the way it flipped' );
	} );

	test( 'its steering eases in and out', () => {
		const car = newCar( [ 0, - 100, 0 ], 0 );
		car.v = [ 0, 20, 0 ];
		stepCar( car, { throttle: 1, steer: 1 }, FRAME );
		assert.ok( car.steer > 0.1 && car.steer < 0.4, `a frame in: ${ car.steer.toFixed( 2 ) }` );
		run( car, { throttle: 1, steer: 1 }, 0.5 );
		assert.ok( car.steer > 0.98 );
		run( car, { throttle: 1 }, 0.5 );
		assert.ok( Math.abs( car.steer ) < 0.02 );
	} );

	test( 'a power slide: the nose comes round faster while it keeps going the way it was', () => {
		const go = slide => {
			const car = newCar( [ 0, - 100, 0 ], 0 );
			car.v = [ 0, 35, 0 ];
			run( car, { throttle: 1, steer: 1, slide }, 0.7 );
			return car;
		};
		const [ plain, slid ] = [ go( false ), go( true ) ];
		const nose = car => Math.atan2( car.f[ 0 ], car.f[ 1 ] );
		const way = car => Math.atan2( car.v[ 0 ], car.v[ 1 ] );
		assert.ok( nose( slid ) > nose( plain ) * 1.15, `its nose round further (${ nose( slid ).toFixed( 2 ) } against ${ nose( plain ).toFixed( 2 ) } rad)` );
		assert.ok( nose( slid ) - way( slid ) > 0.3, `going sideways (${ ( nose( slid ) - way( slid ) ).toFixed( 2 ) } rad off its nose)` );
		assert.ok( Math.abs( nose( plain ) - way( plain ) ) < 0.1, 'not without it' );
		assert.ok( slid.sliding && ! plain.sliding && vec.length( slid.v ) > 25, 'and it keeps its speed' );
		// Let go: the grip's back, and it goes the way it points.
		run( slid, { throttle: 1 }, 1 );
		assert.ok( Math.abs( nose( slid ) - way( slid ) ) < 0.05 && ! slid.sliding );
		assert.ok( vec.length( slid.v ) > 28, `out of it at pace (${ vec.length( slid.v ).toFixed( 1 ) } m/s)` );
	} );

	test( 'it turns by its speed: not standing still, tightly slow, wide fast', () => {
		const still = newCar( [ 0, 0, 0 ], 0 );
		run( still, { steer: 1 }, 1 );
		assert.ok( Math.abs( still.f[ 0 ] ) < 1e-6, 'standing still it does not turn' );
		const rate = speed => {
			const car = newCar( [ 0, - 100, 0 ], 0 );
			car.v = [ 0, speed, 0 ];
			car.steer = 1;
			const before = Math.atan2( car.f[ 0 ], car.f[ 1 ] );
			stepCar( car, { throttle: speed < 40 ? 0 : 1, steer: 1 }, FRAME );
			return ( Math.atan2( car.f[ 0 ], car.f[ 1 ] ) - before ) / FRAME;
		};
		// (Rad/s, and the circle it makes: under 10 m across slow, over 50 m fast.)
		assert.ok( rate( 5 ) > 0.9 && rate( 5 ) < 1.3 && rate( 28 ) > 2 && rate( 28 ) < 2.6 && rate( 60 ) > 1.7 && rate( 60 ) < 2.3, `${ [ 5, 28, 60 ].map( v => rate( v ).toFixed( 2 ) ) }` );
	} );

	test( 'it pulls away hard and eases up to its top speed', () => {
		const car = newCar( [ 0, - 140, 0 ], 0 );
		const at = {};
		run( car, { throttle: 1 }, 3.5, ( c, t ) => { for ( const when of [ 0.5, 1, 3.4 ] ) if ( at[ when ] == null && t >= when ) at[ when ] = c.v[ 1 ]; } );
		assert.ok( at[ 0.5 ] > 15 && at[ 1 ] > 24 && at[ 1 ] < 34 && Math.abs( at[ 3.4 ] - CAR.top ) < 0.5, JSON.stringify( at ) );
		// Off the gas on the floor it slows down by itself.
		run( car, {}, 1 );
		assert.ok( car.v[ 1 ] < CAR.top - 10 && car.v[ 1 ] > 15 );
	} );

	test( 'in the air it turns with some weight: spun up, and dying away let go', () => {
		const car = newCar( [ 0, 0, 30 ], 0 );
		car.grounded = false;
		stepCar( car, { roll: 1 }, FRAME );
		assert.ok( car.spin[ 2 ] > 0.2 && car.spin[ 2 ] < 1, `a frame in: ${ car.spin[ 2 ].toFixed( 2 ) } rad/s` );
		run( car, { roll: 1 }, 0.4 );
		assert.ok( Math.abs( car.spin[ 2 ] - CAR.airRoll ) < 0.01 );
		stepCar( car, {}, FRAME );
		assert.ok( car.spin[ 2 ] > CAR.airRoll * 0.8, 'still turning the frame it is let go' );
		run( car, {}, 0.8 );
		assert.ok( Math.abs( car.spin[ 2 ] ) < 0.05 );
	} );

	test( 'a dodge is a lunge: flipping at once at a steady rate, neither climbing nor dropping much', () => {
		const car = newCar( [ 0, 0, 0 ], 0 );
		const turned = [];
		const high = [];
		run( car, t => ( { jump: t < 0.2 || ( t > 0.3 && t < 0.35 ), throttle: t > 0.25 ? 1 : 0 } ), 0.3 + 0.62, c => {
			if ( ! c.dodge ) return;
			const { u } = flipped( c );
			turned.push( Math.atan2( - u[ 1 ], u[ 2 ] ) );
			high.push( c.p[ 2 ] );
		} );
		// (Its turn each frame: from the first, about the same all the way.)
		const steps = turned.slice( 1, 30 ).map( ( angle, i ) => Math.abs( ( ( angle - turned[ i ] + Math.PI * 3 ) % ( Math.PI * 2 ) ) - Math.PI ) );
		assert.ok( Math.min( ...steps ) > 0.08 && Math.max( ...steps ) < 0.16 && steps[ 0 ] > 0.1, `turning ${ Math.min( ...steps ).toFixed( 3 ) } to ${ Math.max( ...steps ).toFixed( 3 ) } rad a frame` );
		const part = high.slice( 12, 34 );
		assert.ok( Math.max( ...part ) - Math.min( ...part ) < 1.2, `held level through the flip (${ ( Math.max( ...part ) - Math.min( ...part ) ).toFixed( 2 ) } m)` );
	} );

	test( 'two minutes of anything (fuzz): never out, never stuck', () => {
		let seed = 7;
		const rand = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
		for ( let round = 0; round < 6; round ++ ) {
			const car = newCar( [ ( rand() - 0.5 ) * 150, ( rand() - 0.5 ) * 200, 0 ], rand() * 6 );
			let input = {};
			let moved = 0;
			let last = [ ...car.p ];
			run( car, t => {
				if ( rand() < 0.02 ) input = { throttle: rand() < 0.75 ? 1 : - 1, steer: Math.round( rand() * 2 - 1 ), boost: rand() < 0.3, jump: rand() < 0.15, slide: rand() < 0.1, pitch: Math.round( rand() * 2 - 1 ), roll: 0 };
				return input;
			}, 120, c => {
				sane( c );
				moved += vec.length( vec.sub( c.p, last ) );
				last = [ ...c.p ];
			} );
			assert.ok( moved > 1500, `round ${ round }: got about (${ Math.round( moved ) } m)` );
		}
	} );

} );

describe( 'the ball', () => {

	test( 'dropped from the top it bounces and settles on the floor, in about 2.5 s first', () => {
		const ball = newBall( [ 0, 0, ARENA.height - BALL.radius ] );
		let first = null;
		for ( let t = 0; t < 20; t += FRAME ) {
			stepBall( ball, FRAME );
			// (Its first bounce: going up again, low down.)
			if ( first === null && ball.v[ 2 ] > 0 && ball.p[ 2 ] < 10 ) first = t;
			assert.ok( depth( ball.p ) >= BALL.radius - 0.01 );
		}
		assert.ok( first > 2.1 && first < 2.7, `fell in ${ first.toFixed( 2 ) } s` );
		assert.ok( ball.p[ 2 ] < BALL.radius + 0.05 && vec.length( ball.v ) < 0.5 );
	} );

	test( 'kicked anywhere, it stays in; down the middle it goes in that end\'s goal', () => {
		let seed = 3;
		const rand = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
		for ( let i = 0; i < 40; i ++ ) {
			const ball = newBall( [ 0, 0, BALL.radius ] );
			ball.v = [ ( rand() - 0.5 ) * 120, ( rand() - 0.5 ) * 120, rand() * 50 ];
			for ( let t = 0; t < 15; t += FRAME ) {
				stepBall( ball, FRAME );
				assert.ok( depth( ball.p ) >= BALL.radius - 0.05 && ball.p.every( Number.isFinite ) );
			}
		}
		for ( const end of [ 1, - 1 ] ) {
			const ball = newBall( [ 3, 0, BALL.radius ] );
			ball.v = [ 0, end * 45, 3 ];
			let scored = 0;
			for ( let t = 0; t < 10 && ! scored; t += FRAME ) {
				stepBall( ball, FRAME );
				scored = goalIn( ball );
			}
			assert.equal( scored, end );
		}
		// Wide of the goal: off the wall.
		const wide = newBall( [ GOAL.width / 2 + 8, 0, BALL.radius ] );
		wide.v = [ 0, 45, 0 ];
		for ( let t = 0; t < 10; t += FRAME ) {
			stepBall( wide, FRAME );
			assert.equal( goalIn( wide ), 0 );
		}
	} );

} );

describe( 'the car\'s hits', () => {

	test( 'a hit sends the ball on along the car\'s way, a little up', () => {
		for ( const speed of [ 10, 25, 40 ] ) {
			const { ball } = kickoff();
			ball.p = [ 0, 5, BALL.radius ];
			const car = newCar( [ 0, 0, 0 ], 0 );
			car.v = [ 0, speed, 0 ];
			let got = null;
			for ( let t = 0; t < 2 && ! got?.speed; t += FRAME ) {
				stepCar( car, { throttle: 1 }, FRAME );
				got = hit( ball, car );
			}
			assert.ok( got?.speed > 0, `hit at ${ speed }` );
			const upAngle = Math.atan2( ball.v[ 2 ], Math.hypot( ball.v[ 0 ], ball.v[ 1 ] ) ) * 180 / Math.PI;
			assert.ok( ball.v[ 1 ] > speed && upAngle > 5 && upAngle < 30, `at ${ speed } m/s: ${ ball.v[ 1 ].toFixed( 1 ) } m/s on, ${ upAngle.toFixed( 0 ) }° up` );
		}
	} );

	test( 'driven into on the floor, the ball goes on along it with a small hop, not up', () => {
		const car = newCar( [ 0, - 30, 0 ], 0 );
		car.size = { middle: 0.7, half: 0.5, radius: 0.7 };
		car.v = [ 0, 30, 0 ];
		const ball = newBall( [ 0, 0, BALL.radius ] );
		let got = null;
		let top = 0;
		for ( let t = 0; t < 1.5; t += FRAME ) {
			stepCar( car, { throttle: 1 }, FRAME );
			stepBall( ball, FRAME );
			const met = hit( ball, car );
			if ( met?.speed > 1 && ! got ) got = [ ...ball.v ];
			top = Math.max( top, ball.p[ 2 ] - BALL.radius );
		}
		assert.ok( got && got[ 1 ] > 40 && got[ 2 ] > 0 && got[ 2 ] < got[ 1 ] * 0.15, `sent on at ${ got?.map( v => v.toFixed( 1 ) ) }` );
		assert.ok( top < 1.5, `hopped ${ top.toFixed( 1 ) } m` );
		// From the air, it still lifts it.
		const air = newCar( [ 0, - 3.5, 0.5 ], 0 );
		air.grounded = false;
		air.v = [ 0, 30, 0 ];
		const lifted = newBall( [ 0, 0, BALL.radius ] );
		hit( lifted, air );
		assert.ok( lifted.v[ 2 ] > 10, `from the air: up at ${ lifted.v[ 2 ].toFixed( 1 ) } m/s` );
	} );

	test( 'a car\'s model turned any way is moved clear of the surface', () => {
		// Nose down into the floor, as in the middle of a low flip: its corners are brought up out of it.
		const move = clearOf( [ 0, 0, 0.5 ], [ 0, 0.6, - 0.8 ], [ 0, 0.8, 0.6 ] );
		assert.ok( move[ 2 ] > 0.5 && move[ 2 ] < 3 );
		// On its wheels on the floor, or flat on a wall: nothing to do.
		assert.deepEqual( clearOf( [ 0, 0, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ] ), [ 0, 0, 0 ] );
		assert.ok( vec.length( clearOf( [ ARENA.width / 2, 0, 30 ], [ 0, 1, 0 ], [ - 1, 0, 0 ] ) ) < 1e-6 );
		// In the bend, its ends would just be through it: moved in a little.
		const bend = [ ARENA.width / 2 - ARENA.curve + ARENA.curve * Math.SQRT1_2, 0, ARENA.curve - ARENA.curve * Math.SQRT1_2 ];
		const up = inward( bend );
		const moved = clearOf( bend, [ up[ 2 ], 0, - up[ 0 ] ], up );
		assert.ok( vec.length( moved ) > 0.05 && vec.length( moved ) < 0.6 );
	} );

	test( 'hit from the wall, it goes out across the hall', () => {
		const car = newCar( [ ARENA.width / 2, 0, 20 ], 0 );
		car.u = [ - 1, 0, 0 ];
		car.f = [ 0, 1, 0 ];
		car.v = [ 0, 25, 0 ];
		const ball = newBall( [ ARENA.width / 2 - BALL.radius - 0.2, 4, 20 ] );
		let got = null;
		for ( let t = 0; t < 1 && ! got?.speed; t += FRAME ) {
			stepCar( car, { throttle: 1 }, FRAME );
			got = hit( ball, car );
		}
		assert.ok( got?.speed > 0 && ball.v[ 1 ] > 20 && ball.v[ 0 ] <= 0.5 );
	} );

} );

describe( 'what a hit leads to', () => {

	test( 'a ball on its way into a goal is known before it is in', () => {
		const ball = newBall( [ 0, LINE - 40, BALL.radius ] );
		assert.equal( headedFor( ball ), 0 );
		ball.v = [ 0, 40, 0 ];
		assert.equal( headedFor( ball ), 1 );
		assert.equal( ball.p[ 1 ], LINE - 40, 'the ball itself is left alone' );
		ball.v = [ 0, - 60, 0 ];
		assert.equal( headedFor( ball ), 0, 'too far off' );
		assert.equal( headedFor( { p: [ 60, LINE - 40, BALL.radius ], v: [ 0, 40, 0 ] } ), 0, 'wide' );
	} );

	test( 'where a ball in the air lands', () => {
		assert.equal( landing( newBall( [ 0, 0, BALL.radius ] ) ), null );
		const ball = newBall( [ 0, 0, BALL.radius ] );
		ball.v = [ 10, 5, 18 ];
		const { x, y, wait } = landing( ball );
		for ( let t = 0; t < wait - 0.05; t += 1 / 60 ) stepBall( ball, 1 / 60 );
		assert.ok( Math.hypot( ball.p[ 0 ] - x, ball.p[ 1 ] - y ) < 2 && ball.p[ 2 ] < BALL.radius + 2 );
	} );

	test( 'a goal throws the cars near it back, and they land on their wheels', () => {
		const near = newCar( [ 0, LINE - 15, 0 ], 0 );
		const far = newCar( [ 0, LINE - BLAST.reach - 30, 0 ], 0 );
		blast( near, [ 0, LINE + 3, 3 ] );
		blast( far, [ 0, LINE + 3, 3 ] );
		assert.ok( near.v[ 1 ] < - 15 && near.v[ 2 ] > 5 && ! near.grounded );
		assert.deepEqual( far.v, [ 0, 0, 0 ] );
		for ( let t = 0; t < 3; t += 1 / 120 ) stepCar( near, {}, 1 / 120 );
		assert.ok( near.grounded && near.u[ 2 ] > 0.9 && depth( near.p ) > - 0.1 );
	} );

} );

describe( 'the camera', () => {

	// A lap up the side wall, over the ceiling and down the other side, the ball in the middle.
	const lap = ( target, each ) => {
		const car = newCar( [ 60, 0, 0 ], Math.PI / 2 );
		car.v = [ 40, 0, 0 ];
		const view = newCamera();
		let onCeiling = false;
		for ( let t = 0; t < 12; t += FRAME ) {
			stepCar( car, { throttle: 1, boost: car.u[ 2 ] < 0.5 }, FRAME );
			const before = view.at && { eye: [ ...view.eye ], yaw: view.yaw, at: [ ...view.at ] };
			stepCamera( view, car, target, FRAME );
			if ( car.grounded && car.u[ 2 ] < - 0.9 ) onCeiling = true;
			each( view, car, before );
		}
		return onCeiling;
	};

	for ( const [ name, target ] of [ [ 'the ball cam', [ 0, 0, BALL.radius ] ], [ 'the car cam', null ] ] ) {

		test( `${ name }: the right way up on the walls and the ceiling, inside, never jumping`, () => {
			let most = 0;
			let swing = 0;
			const off = [];
			const reached = lap( target, ( view, car, before ) => {
				assert.deepEqual( view.up, [ 0, 0, 1 ], 'its up is the arena\'s, whatever the car is on' );
				assert.ok( depth( view.eye ) > CAM.room - 0.05, `inside (${ view.eye.map( v => v.toFixed( 1 ) ) })` );
				const gap = vec.length( vec.sub( view.eye, view.at ) );
				assert.ok( gap > 4 && gap < CAM.back + 5, `${ gap.toFixed( 1 ) } m off the car` );
				assert.ok( view.eye.every( Number.isFinite ) && view.look.every( Number.isFinite ) );
				// The car's in the view: within 30 degrees of where the camera looks (mostly far less).
				const seen = vec.dot( vec.unit( vec.sub( view.look, view.eye ) ), vec.unit( vec.sub( vec.add( car.p, vec.scale( car.u, 0.8 ) ), view.eye ) ) );
				off.push( Math.acos( Math.min( 1, seen ) ) * 180 / Math.PI );
				assert.ok( seen > Math.cos( 30 * Math.PI / 180 ), `the car ${ ( Math.acos( seen ) * 180 / Math.PI ).toFixed( 0 ) } degrees off the middle of the view` );
				if ( ! before ) return;
				// How far it moved this frame beyond what the car did, and how far it swung.
				const moved = vec.length( vec.sub( vec.sub( view.eye, before.eye ), vec.sub( view.at, before.at ) ) );
				most = Math.max( most, moved );
				swing = Math.max( swing, Math.abs( view.yaw - before.yaw ) );
			} );
			assert.ok( reached, 'the lap went over the ceiling' );
			const usual = off.reduce( ( sum, v ) => sum + v, 0 ) / off.length;
			assert.ok( usual < 12, `the car usually near the middle of the view (${ usual.toFixed( 1 ) } degrees off)` );
			assert.ok( most < 1.2, `no jolt (${ most.toFixed( 2 ) } m in a frame)` );
			assert.ok( swing < 0.1, `no snap round (${ swing.toFixed( 2 ) } rad in a frame)` );
		} );

	}

	test( 'uneven frames do not shake the car in the view', () => {
		// The same straight drive in even frames and in a mix of short and long ones: the camera
		// sits the same way off the car in both, every frame.
		const offs = frames => {
			const car = newCar( [ 0, - 130, 0 ], 0 );
			car.v = [ 0, 40, 0 ];
			const view = newCamera();
			const out = [];
			for ( const dt of frames ) {
				stepCar( car, { throttle: 1 }, dt );
				stepCamera( view, car, null, dt );
				out.push( vec.sub( view.eye, car.p ) );
			}
			return out;
		};
		const uneven = offs( Array.from( { length: 240 }, ( _, i ) => ( i % 5 === 0 ? 1 / 30 : i % 3 === 0 ? 1 / 120 : 1 / 60 ) ) ).slice( 60 );
		const spread = Math.max( ...uneven.map( off => vec.length( vec.sub( off, uneven[ 0 ] ) ) ) );
		assert.ok( spread < 0.01, `${ spread.toFixed( 3 ) } m` );
	} );

	test( 'the ball passing overhead swings it round, never flips it', () => {
		const car = newCar( [ 0, 0, 0 ], 0 );
		const view = newCamera();
		let swing = 0;
		for ( let t = 0; t < 3; t += FRAME ) {
			const before = view.yaw;
			// The ball from ahead, right over the car, to behind.
			stepCamera( view, car, [ 0.5, 30 - t * 30, 12 ], FRAME );
			assert.deepEqual( view.up, [ 0, 0, 1 ] );
			if ( before != null ) swing = Math.max( swing, Math.abs( view.yaw - before ) );
		}
		assert.ok( swing < 0.1, `${ swing.toFixed( 2 ) } rad in a frame` );
		assert.ok( Math.cos( view.yaw ) < - 0.9, 'facing the ball behind now' );
	} );

} );
