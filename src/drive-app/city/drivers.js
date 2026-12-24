import { along, CYCLE, lightOf } from './roadnet.js';

// How the city's traffic drives (traffic.js draws it): each car keeps to its lane, keeps its
// distance from the one ahead, stops at a red light or a stop sign, gives way as the rules have it,
// signals and slows for its turns, and waits for people crossing and for the player. A car goes
// round something left standing in its lane once nothing's coming the other way.
// No drawing here, so it can be run and checked by itself (scripts/test-city-traffic.mjs).

// Speeding up and braking (m/s²), the gap kept at a standstill (m) and on the move (s).
const PICK_UP = 1.9, BRAKE = 2.4, HARD = 8, GAP = 2.2, HEADWAY = 1.25;
// How far ahead (m) a car looks for what's in its way.
const LOOK = 55;
// Where other things' edges are felt for: half a car's width and a bit (m).
const HALF = 1.15;

const wrap = a => {

	a %= Math.PI * 2;
	return a > Math.PI ? a - Math.PI * 2 : a < - Math.PI ? a + Math.PI * 2 : a;

};

/**
 * @param net roadnet.js's buildNet()
 * @param kinds the vehicles: [ { name, length, width, big (keeps to wider streets), bus } ], one each
 * @param reach how far (m) from the camera they're kept
 */
export function createDrivers( net, kinds, reach, random = Math.random ) {

	// (Which side they drive on: 1 the right, -1 the left.)
	const { hand = 1 } = net;
	const cars = kinds.map( ( kind, id ) => ( {
		...kind, id, on: false, route: [], trail: [], piece: null, d: 0, speed: 0, accel: 0, e: 0, n: 0, y: 0, heading: 0, pitch: 0,
		pace: 0.88 + random() * 0.24, brake: false, signal: 0, roll: 0, steer: 0, shift: 0, shiftTo: 0, wait: 0, stood: 0, stuck: 0, since: 0,
		junction: null, approach: null, path: null, inside: null, passed: null, stopFor: 0, stopped: null, knocked: null, yieldTo: null,
	} ) );
	let clock = random() * CYCLE;
	const p = {}, q = {};

	// The pieces ahead of a car, filled as far as it can see, and over any junction to the lane beyond.
	const extend = car => {

		let far = - car.d, k = 0;
		for ( const piece of car.route ) far += piece.length, k ++;
		while ( ( far < LOOK + 10 || ! car.route[ k - 1 ].edge || inner( car.route[ k - 1 ] ) ) && k < 24 ) {

			const last = car.route[ k - 1 ], ways = net.onward( last );
			if ( ! ways.length ) return;
			let total = 0;
			for ( const way of ways ) total += way.weight * ( car.big && way.to.edge.width < 7.4 ? 0.002 : 1 );
			let pick = random() * total, choice = ways[ 0 ];
			for ( const way of ways ) if ( ( pick -= way.weight * ( car.big && way.to.edge.width < 7.4 ? 0.002 : 1 ) ) <= 0 ) { choice = way; break; }
			// (A bus keeps to the buses' own lane, where there is one.)
			const to = car.bus && net.busLane( choice.to ) || choice.to, turn = net.turnOf( last, to );
			car.route.push( turn, to );
			far += turn.length + to.length;
			k += 2;

		}

	};

	// (A stretch between two nodes of the one junction.)
	const inner = piece => {

		const { a, b } = piece.edge;
		return a.junction !== null && a.junction === b.junction;

	};

	const leave = car => {

		if ( car.inside ) car.inside.inside.delete( car ), car.inside = null;
		if ( car.approach ) car.approach.junction.coming.delete( car ), car.approach = null;
		car.path = null;

	};

	// The next junction on its way, and the way round it.
	const approach = car => {

		if ( car.approach || car.inside ) return;
		let far = - car.d;
		for ( let k = 0; k < car.route.length; k ++ ) {

			const piece = car.route[ k ];
			far += piece.length;
			if ( ! piece.edge ) continue;
			const next = piece.edge.ways[ piece.way ];
			if ( ! next || inner( piece ) ) continue;
			if ( far > 70 ) return;
			const path = [];
			for ( let j = k + 1; j < car.route.length; j ++ ) {

				path.push( car.route[ j ] );
				if ( car.route[ j ].edge && ! inner( car.route[ j ] ) ) break;

			}

			if ( ! path.length ) return;
			const exit = path[ path.length - 1 ];
			if ( ! exit.edge ) return;
			path.pop();
			car.approach = next;
			car.path = path;
			car.path.exit = exit;
			car.path.entry = piece;
			car.path.turn = path.reduce( ( sum, piece ) => sum + ( piece.turn ?? 0 ), 0 );
			car.path.long = path.reduce( ( sum, piece ) => sum + piece.length, 0 );
			car.stopped = null;
			next.junction.coming.add( car );
			return;

		}

	};

	const lineAhead = car => {

		// To the stop line, from its front bumper.
		let far = - car.d;
		for ( const piece of car.route ) {

			far += piece.length;
			if ( piece === car.path.entry ) return far - car.length / 2;

		}

		return Infinity;

	};

	// Whether it may go on into its junction now. `d`: how far it is from the line (m).
	const mayGo = ( car, d, player, people ) => {

		const { junction, rule, group } = car.approach, left = car.path.turn * hand < - 0.6;
		if ( rule === 'signal' ) {

			const light = lightOf( junction, group, clock );
			if ( light === 'red' && ! ( left && car.stopped !== null && clock - car.since < 60 && lightOf( junction, group, clock - 1.5 ) !== 'red' ) ) return false;
			// (On amber it stops, unless it's too near to.)
			if ( light === 'amber' && ! left && d > car.speed * car.speed / ( 2 * 3.2 ) ) return false;

		} else if ( rule === 'stop' ) {

			if ( car.stopped === null ) {

				if ( d < 2.2 && car.speed < 0.35 ) car.stopped = clock;
				return false;

			}

			if ( clock - car.stopped < 0.8 ) return false;

		}

		if ( d > Math.max( 7, car.speed * 1.6 ) ) return rule !== 'free';
		// Someone on the crossing it's coming to, or on the one it would leave by.
		if ( people?.( car.approach.edge, car.approach.way ? 0 : 1 ) || people?.( car.path.exit.edge, car.path.exit.way ? 1 : 0 ) ) return false;
		// Its way through, clear of whoever's in there.
		const patient = clock - car.since < 25;
		for ( const other of junction.inside ) if ( other !== car && ( ! other.path || net.clash( car.path, other.path ) ) && ! ( other.speed < 0.2 && ! patient ) ) return false;
		// Room for it on the far side: nobody stops across a junction.
		for ( const other of car.path.exit.cars ) if ( other !== car && other.d - other.length / 2 < car.length + 2 && other.speed < 2.5 ) return false;
		for ( const other of junction.inside ) if ( other !== car && other.path?.exit === car.path.exit && other.path.entry !== car.path.entry && other.speed < 2 && patient ) return false;
		if ( player && patient && net.crossesPlayer( car.path, player ) ) return false;
		// And whoever's coming that goes first.
		const mine = rank( car );
		for ( const other of junction.coming ) {

			if ( other === car || other.inside || ! other.path || other.approach === car.approach ) continue;
			const theirs = rank( other );
			if ( theirs < mine || ! net.clash( car.path, other.path ) ) continue;
			const line = lineAhead( other );
			if ( theirs > mine ) {

				// (Red for them, or still far off: they're no matter. Nor one waiting for room.)
				if ( other.approach.rule === 'signal' && lightOf( junction, other.approach.group, clock ) !== 'green' && line > 2 ) continue;
				if ( other.speed < 0.5 && ( line > 6 || other.wait > 3 ) ) continue;
				if ( line / Math.max( other.speed, 4 ) < car.path.long / 6 + 1.6 && patient ) return false;

			} else if ( rule === 'stop' ? other.stopped !== null && ( other.stopped < car.stopped || other.stopped === car.stopped && other.id < car.id ) : line < d - 0.5 || Math.abs( line - d ) <= 0.5 && other.id < car.id ) {

				if ( patient && ! ( rule === 'signal' ) ) return false;

			}

		}

		return true;

	};

	// Who goes first: on through a green light or along the bigger street, over one turning left
	// across it, over one at a stop sign.
	const rank = car => ( car.approach.rule === 'stop' ? 0 : 2 ) + ( car.path.turn * hand < - 0.6 ? 0 : 1 ) * ( car.approach.rule === 'free' ? 0 : 1 );

	// Its axles' spots along its way: `d` from its middle.
	const spotAt = ( car, d, out ) => {

		let at = car.d + d, k = 0;
		if ( at < 0 ) {

			for ( const piece of car.trail ) if ( ( at += piece.length ) >= 0 ) return onPiece( piece, at, out );
			if ( car.trail.length ) return onPiece( car.trail[ car.trail.length - 1 ], 0, out );
			// (Just put there: straight back from the lane's start.)
			onPiece( car.piece, 0, out );
			out.e += out.ue * at;
			out.n += out.un * at;
			return out;

		}

		while ( at > car.route[ k ].length && k < car.route.length - 1 ) at -= car.route[ k ++ ].length;
		return onPiece( car.route[ k ], Math.min( at, car.route[ k ].length ), out );

	};

	const onPiece = ( piece, d, out ) => {

		along( piece.track, d, out );
		if ( piece.track.ends ) {

			// (Between a deck and the ground: from the one's height to the other's.)
			const [ from, to ] = piece.track.ends;
			out.y = null;
			if ( from !== null && to !== null ) out.y = from + ( to - from ) * d / ( piece.length || 1 );

		}

		out.lift = piece.lift;
		return out;

	};

	let ground = () => 0;
	const place = ( car, settle = 1 ) => {

		const half = car.length * 0.3;
		spotAt( car, - half, p );
		spotAt( car, half, q );
		const yb = ( p.y ?? ground( p.e, p.n ) ) + p.lift, yf = ( q.y ?? ground( q.e, q.n ) ) + q.lift;
		const heading = Math.atan2( q.e - p.e, q.n - p.n ), turn = wrap( heading - car.heading );
		const aim = Math.atan2( q.ue, q.un );
		car.heading = heading;
		car.steer += ( Math.max( - 0.6, Math.min( 0.6, wrap( aim - heading ) * 1.6 ) ) - car.steer ) * Math.min( 1, settle );
		// (Out to one side of its lane, going round something.)
		car.e = ( p.e + q.e ) / 2 + Math.cos( heading ) * car.shift;
		car.n = ( p.n + q.n ) / 2 - Math.sin( heading ) * car.shift;
		car.y += ( ( yb + yf ) / 2 - car.y ) * Math.min( 1, settle );
		car.pitch += ( Math.atan2( yf - yb, half * 2 ) - car.pitch ) * Math.min( 1, settle );
		return turn;

	};

	// Onto a street `from` m or more from (east, north).
	const spawn = ( car, east, north, from, player ) => {

		for ( let tries = 0; tries < 14; tries ++ ) {

			const angle = random() * Math.PI * 2, far = from + Math.sqrt( random() ) * ( reach - 15 - from );
			const spot = net.nearest( east + Math.sin( angle ) * far, north + Math.cos( angle ) * far, 45, edge => edge.length > 16 && ! edge.dead[ 0 ] && ! edge.dead[ 1 ] );
			if ( ! spot ) continue;
			const { edge } = spot;
			// (Most on the bigger streets.)
			if ( random() > ( edge.kind === 'major' ? 1 : edge.width >= 9 ? 0.6 : 0.3 ) || car.big && edge.width < 7.4 ) continue;
			const ways = [ 0, 1 ].filter( way => edge.lanes[ way ].length );
			const way = ways[ Math.floor( random() * ways.length ) ];
			const lane = net.laneOf( edge, way, Math.floor( random() * edge.lanes[ way ].length ) ), piece = car.bus && net.busLane( lane ) || lane;
			const d = Math.max( 0.5, Math.min( piece.length - car.length / 2 - 3, ( way ? edge.length - spot.d : spot.d ) - edge.trim[ way ] ) );
			if ( d < 1 ) continue;
			onPiece( piece, d, p );
			const away = Math.hypot( p.e - east, p.n - north );
			if ( away < from || away > reach - 8 ) continue;
			if ( player && Math.hypot( p.e - player.east, p.n - player.north ) < 25 ) continue;
			if ( cars.some( other => other.on && Math.hypot( other.e - p.e, other.n - p.n ) < ( other.piece === piece ? 9 : 4 ) + ( other.length + car.length ) / 2 ) ) continue;
			leave( car );
			Object.assign( car, { on: true, route: [ piece ], trail: [], piece, d, speed: Math.min( piece.limit * 0.7, 3 + ( piece.length - d ) * 0.15 ), accel: 0, shift: 0, shiftTo: 0, wait: 0, stood: 0, stuck: 0, since: clock, passed: null, stopFor: 0, stopped: null, knocked: null, signal: 0, brake: false } );
			extend( car );
			car.y = ( p.y ?? ground( p.e, p.n ) ) + p.lift;
			place( car );
			return true;

		}

		car.on = false;
		return false;

	};

	// (The pieces with cars on them, to clear before they're counted again.)
	const obstacles = [], filled = new Set();
	// How far ahead (m, from its front bumper) something not in the lanes' order stands in its way:
	// the player, a wreck, a car beside it at a junction, a person.
	const blocked = ( car, far, shift, solid ) => {

		const list = obstacles.filter( o => o.car !== car && ( ! solid || o.still ) && Math.abs( o.e - car.e ) < far + 9 && Math.abs( o.n - car.n ) < far + 9 );
		if ( ! list.length ) return null;
		// (Already on a level crossing as it shuts: on over it.)
		if ( list.some( o => o.bar ) ) {

			spotAt( car, car.length / 2, p );
			for ( let i = list.length - 1; i >= 0; i -- ) if ( list[ i ].bar && Math.hypot( list[ i ].e - p.e, list[ i ].n - p.n ) < list[ i ].r + HALF + 0.3 ) { list.length = 0; break; }
			if ( ! list.length ) return null;

		}

		for ( let d = car.length / 2 + 0.4; d < far + car.length / 2; d += 1.3 ) {

			spotAt( car, d, p );
			const e = p.e + p.un * shift, n = p.n - p.ue * shift;
			for ( const o of list ) if ( ( ! o.car || d < 14 && car.stuck < 18 && ( car.inside || car.approach && lineAhead( car ) < 6 ) && ! sameWay( o.car, car ) && ! ( o.car.yieldTo === car && car.id < o.car.id ) ) && Math.hypot( o.e - e, o.n - n ) < o.r + HALF ) return { d: Math.max( 0, d - car.length / 2 ), o };

		}

		return null;

	};

	// (Cars on the same pieces of road are kept apart along them.)
	const sameWay = ( a, b ) => a.piece === b.piece || b.route.includes( a.piece ) || a.route.includes( b.piece );

	const round = ( o, e, n, heading, length, width, extra ) => {

		// A long thing as circles along it.
		const r = width / 2, count = Math.max( 1, Math.ceil( length / width ) );
		for ( let k = 0; k < count; k ++ ) {

			const d = count === 1 ? 0 : ( k / ( count - 1 ) - 0.5 ) * ( length - width );
			o.push( { e: e + Math.sin( heading ) * d, n: n + Math.cos( heading ) * d, r, ...extra } );

		}

	};

	let started = false, was = [ 0, 0 ], most = cars.length, budget = 0;
	const api = {
		cars,
		get clock() { return clock; },
		leave,
		// None about (switched off): the streets empty, only the lights' clock going on. Back on, they're
		// all round at once, as at the start.
		rest( dt ) {

			clock += dt;
			for ( const car of cars ) if ( car.on ) leave( car ), car.on = false, car.knocked = null;
			started = false;
			budget = 0;

		},
		// { ground( e, n ), east, north (what the traffic's kept round), player: { active, east, north,
		// heading (deg), speed, front, rear, width }, people( edge, end ) whether anyone's on the
		// crossing at a stretch's start (0) or end (1), folk: [ { e, n } ] by the road,
		// rails: createRails()'s, standing: the buses in at their stops (models.js) }
		update( dt, { ground: at, east, north, player = null, people = null, folk = null, rails = null, standing = [] } ) {

			clock += dt;
			ground = at;
			for ( const piece of filled ) piece.cars.length = 0;
			filled.clear();
			for ( const car of cars ) if ( car.on && ! car.knocked ) car.piece.cars.push( car ), filled.add( car.piece );
			obstacles.length = 0;
			if ( player && ! Number.isFinite( player.east + player.north ) ) player = null;
			if ( player ) round( obstacles, player.east, player.north, ( player.heading ?? 0 ) * Math.PI / 180, 4.4, 1.9, { still: Math.abs( player.speed ?? 0 ) < 0.8, player: true } );
			for ( const car of cars ) if ( car.on && ( car.knocked || car.inside ) ) {

				const e = car.knocked ? - car.knocked.position.x : car.e, n = car.knocked ? car.knocked.position.z : car.n;
				round( obstacles, e, n, car.heading, car.length, car.width, { still: !! car.knocked, car: car.knocked ? null : car } );

			}

			if ( folk ) for ( const { e, n } of folk ) obstacles.push( { e, n, r: 0.5, still: false } );
			for ( const bus of standing ) if ( Math.abs( bus.e - east ) < reach && Math.abs( bus.n - north ) < reach ) round( obstacles, bus.e, bus.n, bus.heading, bus.length, bus.width, { still: true } );
			// (Streetcars, and the level crossings shut for a train: `bar`.)
			if ( rails ) for ( const list of [ rails.near, rails.bars ] ) for ( const { e, n, r, bar } of list ) obstacles.push( { e, n, r, bar, still: false } );

			// (Put down somewhere else: traffic all round at once, as at the start.)
			if ( Math.hypot( east - was[ 0 ], north - was[ 1 ] ) > 50 ) started = false, budget = 0;
			was = [ east, north ];
			// How many the streets here take: one to so many metres of lane.
			if ( ( budget -= dt ) <= 0 ) {

				budget = 2;
				let room = 0;
				for ( const edge of net.near( east, north, reach ) ) {

					const e = ( edge.a.e + edge.b.e ) / 2 - east, n = ( edge.a.n + edge.b.n ) / 2 - north;
					if ( Math.hypot( e, n ) < reach ) room += edge.length * ( edge.lanes[ 0 ].length + edge.lanes[ 1 ].length ) * ( edge.kind === 'major' ? 1 : edge.width >= 9 ? 0.6 : 0.3 );

				}

				most = Math.min( cars.length, Math.round( room / 34 ) );

			}

			let live = 0, fresh = started ? 3 : cars.length;
			for ( const car of cars ) {

				if ( car.on && car.knocked ) { live ++; continue; }
				const away = car.on ? Math.hypot( car.e - east, car.n - north ) : Infinity;
				if ( ! car.on || away > reach || car.stuck > ( away > 70 ? 32 : 50 ) && away > 40 ) {

					if ( car.on ) leave( car ), car.on = false;
					if ( live >= most || fresh <= 0 ) continue;
					fresh --;
					if ( ! spawn( car, east, north, started ? reach * 0.6 : 14, player ) ) continue;

				}

				live ++;
				drive( car, dt, player, people );

			}

			started = true;

		},
	};

	function drive( car, dt, player, people ) {

		extend( car );
		approach( car );

		// The speed it would like: the street's, less for bends and turns coming.
		let want = car.piece.limit * car.pace, far = - car.d;
		for ( const piece of car.route ) {

			if ( far > 45 ) break;
			if ( far > 0 && piece.limit < want ) want = Math.min( want, Math.sqrt( piece.limit * piece.limit + 2 * 1.7 * Math.max( 0, far - car.length * 0.3 ) ) );
			for ( const [ d, speed ] of piece.slow ) if ( far + d > - 3 ) want = Math.min( want, Math.sqrt( speed * speed + 2 * 1.7 * Math.max( 0, far + d ) ) );
			far += piece.length;

		}

		if ( car.shiftTo ) want = Math.min( want, 4 );
		const v = car.speed;
		let accel = v < want ? PICK_UP * ( 1 - ( v / want ) ** 4 ) : Math.max( - BRAKE, ( want - v ) * 1.5 );
		// Keeping `gap` m behind something going `speed`, coming to rest `rest` m short of it.
		const keep = ( gap, speed, rest = GAP ) => {

			const wish = rest + Math.max( 0, v * HEADWAY + v * ( v - speed ) / ( 2 * Math.sqrt( PICK_UP * BRAKE ) ) );
			const pull = gap < 0.3 ? - HARD : PICK_UP * ( 1 - ( v / Math.max( want, 0.5 ) ) ** 4 - ( wish / gap ) ** 2 );
			accel = Math.min( accel, pull );

		};

		// The one ahead along its lanes.
		let held = false;
		far = - car.d;
		for ( const piece of car.route ) {

			let next = null;
			for ( const other of piece.cars ) if ( other !== car && ( piece !== car.piece || other.d > car.d || other.d === car.d && other.id > car.id ) && ( ! next || other.d < next.d ) && ! ( car.shiftTo && other.speed < 0.3 ) ) next = other;
			if ( next ) {

				const gap = far + next.d - ( car.length + next.length ) / 2;
				keep( gap, next.speed );
				held = gap < 6;
				break;

			}

			far += piece.length;
			if ( far > LOOK ) break;

		}

		// The junction ahead.
		if ( car.approach ) {

			const d = lineAhead( car );
			if ( ! mayGo( car, d, player, people ) ) {

				// (Too near to stop comfortably, already rolling past the line: it goes on.)
				if ( d > - 1.5 || v < 1 ) keep( Math.max( d + 0.4, 0.05 ), 0, 0.7 );
				if ( v < 0.4 && d < 3 ) car.wait += dt; else if ( v > 1 ) car.wait = 0;
				if ( v > 2 ) car.since = clock;

			} else if ( d < Math.max( 1.5, v * 0.5 ) ) {

				const { junction } = car.approach;
				junction.coming.delete( car );
				junction.inside.add( car );
				car.inside = junction;
				car.approach = null;
				car.wait = 0;

			}

		}

		// Whatever else is in its way.
		const sight = Math.min( 32, 5 + v * 1.2 + v * v / ( 2 * 2.6 ) );
		const ahead = blocked( car, sight, car.shift );
		// (Of two waiting for each other at a junction, one goes.)
		car.yieldTo = ahead?.o.car ?? null;
		if ( ahead ) {

			keep( ahead.d + 0.6, 0, ahead.o.player || ahead.o.still ? 3.2 : 1.6 );
			if ( ahead.d < 7 ) held = held || true;

		}

		// Round it, if it's staying there: out over the middle once nothing's coming, and back in after.
		car.stood = ahead?.o.still && v < 0.6 ? car.stood + dt : ahead ? car.stood : 0;
		if ( car.stood > 2.5 && ! car.shiftTo && car.piece.edge && ! car.inside ) {

			const out = - hand * ( ahead.o.r + car.width / 2 + 1.7 );
			if ( ! blocked( car, ahead.d + 8, out, true ) && clearBeside( car, out ) ) car.shiftTo = out;

		} else if ( car.shiftTo && ! blocked( car, 9, 0, true ) && ! behind( car ) ) car.shiftTo = 0;
		car.shift += Math.max( - 1.6 * dt * Math.min( 1, v ), Math.min( 1.6 * dt * Math.min( 1, v ), car.shiftTo - car.shift ) );

		// A bus at its stops.
		if ( car.bus && car.piece.edge ) for ( const at of car.piece.edge.stops[ car.piece.way ] ) {

			const d = at - car.piece.edge.trim[ car.piece.way ] - car.d;
			if ( car.passed === at || d < - 1 || d > 40 || car.piece.lane < car.piece.edge.lanes[ car.piece.way ].length - 1 ) continue;
			keep( Math.max( 0.05, d + 0.4 ), 0, 0.5 );
			if ( d < 1.6 && v < 0.3 && ( car.stopFor += dt ) > 6 ) car.passed = at, car.stopFor = 0;

		}

		accel = Math.max( - HARD, accel );
		car.accel += ( accel - car.accel ) * Math.min( 1, dt * 9 );
		car.speed = Math.max( 0, v + accel * dt );
		if ( car.speed < 0.04 && accel < 0.05 ) car.speed = 0;
		car.brake = car.accel < - 0.5 || car.speed < 0.15;
		car.stuck = car.speed < 0.2 ? car.stuck + dt : 0;

		// Its indicators: from 40 m before a turn till it's round it.
		car.signal = 0;
		far = - car.d;
		for ( const piece of car.route ) {

			if ( far > 40 ) break;
			if ( piece.turn !== null && Math.abs( piece.turn ) > 0.6 ) { car.signal = Math.sign( piece.turn ); break; }
			far += piece.length;

		}

		if ( car.shiftTo ) car.signal = - hand;

		// On its way.
		const step = car.speed * dt;
		car.d += step;
		car.roll = ( car.roll + step / car.radius ) % ( Math.PI * 2 );
		while ( car.d >= car.piece.length && car.route.length > 1 ) {

			car.d -= car.piece.length;
			car.trail.unshift( car.route.shift() );
			if ( car.trail.length > 4 ) car.trail.pop();
			car.piece = car.route[ 0 ];
			car.passed = null;

		}

		if ( car.route.length === 1 && car.d > car.piece.length ) { car.d = car.piece.length; car.speed = 0; }
		// Clear of the junction once its tail's past the line on the far side.
		if ( car.inside && car.path && ( car.piece === car.path.exit ? car.d > car.length / 2 + 0.5 : car.trail.includes( car.path.exit ) ) ) {

			car.inside.inside.delete( car );
			car.inside = null;
			car.path = null;
			car.since = clock;

		}

		place( car, dt * 9 );

	}

	// Nothing coming the other way (or up from behind) where it would go out over the middle.
	function clearBeside( car, out ) {

		const ue = Math.sin( car.heading ), un = Math.cos( car.heading );
		for ( const other of cars ) {

			if ( other === car || ! other.on || other.knocked ) continue;
			const de = other.e - car.e, dn = other.n - car.n, front = de * ue + dn * un, right = de * un - dn * ue;
			if ( front < - 7 || front > 45 || Math.abs( right - out ) > 2.6 ) continue;
			if ( front < 14 || Math.cos( other.heading - car.heading ) < 0 && other.speed > 0.5 ) return false;

		}

		return true;

	}

	// Something still beside it, that it hasn't got past.
	function behind( car ) {

		const ue = Math.sin( car.heading ), un = Math.cos( car.heading );
		return obstacles.some( o => {

			if ( ! o.still ) return false;
			const de = o.e - car.e, dn = o.n - car.n, front = de * ue + dn * un;
			return front > - car.length / 2 - 2.5 && front < car.length / 2 + 4 && Math.hypot( de, dn ) < 9;

		} );

	}

	// Whether the player's in, or about to be in, a way through a junction.
	net.crossesPlayer = ( path, player ) => {

		const spots = path.spots;
		if ( ! spots ) return false;
		const h = ( player.heading ?? 0 ) * Math.PI / 180, v = player.speed ?? 0;
		for ( const t of [ 0, 0.7, 1.4 ] ) {

			const e = player.east + Math.sin( h ) * v * t, n = player.north + Math.cos( h ) * v * t;
			for ( let i = 0; i < spots.length; i += 2 ) if ( ( spots[ i ] - e ) ** 2 + ( spots[ i + 1 ] - n ) ** 2 < 6 ) return true;

		}

		return false;

	};

	return api;

}
