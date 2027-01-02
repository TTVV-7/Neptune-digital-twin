import { KINDS, pickOne } from './wild-kinds.js';

// How City Drive's animals live, round wherever the player is: shoals that swim and scatter, dolphins
// that leap and come along beside a boat, whales that come up to breathe, gulls over the shore,
// pigeons that go up when a car comes, herds that graze and run. Kept only near the player, let go of
// as they're left behind, new ones made further on. Nothing's ever hit: they're quicker than any car,
// and one that's cornered springs clear. No drawing here (wildlife.js does that), so
// scripts/test-city-wildlife.mjs can run it by itself.

const TAU = Math.PI * 2;
// A town's own animals are herds too, but kept nearer and counted by themselves.
const sortOf = kind => kind.town ? 'town' : kind.does;
const wrap = a => a - Math.round( a / TAU ) * TAU;
const clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) );
// Towards a value by a share a second.
const ease = ( from, to, rate, dt ) => from + ( to - from ) * ( 1 - Math.exp( - rate * dt ) );
const turnTo = ( from, to, most ) => from + clamp( wrap( to - from ), - most, most );

// What there is at most, by what it does: groups, how much of a group's `many`, and how far off (m)
// it's kept; from: how near a new one may be made once the drive's under way.
const LIMITS = {
	full: { shoal: { groups: 5, share: 1, reach: 100, from: 45 }, pod: { groups: 3, share: 1, reach: 420, from: 90 }, soar: { groups: 2, share: 1, reach: 260, from: 130 }, flock: { groups: 4, share: 1, reach: 150, from: 60 }, skein: { groups: 1, share: 1, reach: 420, from: 330 }, herd: { groups: 5, share: 1, reach: 240, from: 110 }, town: { groups: 5, share: 1, reach: 130, from: 45 } },
	small: { shoal: { groups: 2, share: 0.6, reach: 70, from: 35 }, pod: { groups: 2, share: 0.8, reach: 300, from: 80 }, soar: { groups: 1, share: 0.7, reach: 200, from: 110 }, flock: { groups: 2, share: 0.6, reach: 100, from: 50 }, skein: { groups: 1, share: 0.8, reach: 350, from: 300 }, herd: { groups: 2, share: 0.7, reach: 200, from: 90 }, town: { groups: 3, share: 0.7, reach: 100, from: 40 } },
};

/**
 * @param lives wild-kinds.js's livesAt()
 * @param land the place: { waterAt( e, n ) 'sea', 'lake' or null, kindAt( e, n ) its ground's name, heightAt( e, n ),
 *   blocked( e, n, room ) a building there, roadAt( e, n, room ), pens( e, n, reach ) the middles of the dog parks near,
 *   zoo( e, n, reach ) the pens of a zoo near: [ { who, name: its ground's, e, n, area } ] }
 */
export function createWild( { lives, land, small = false, random = Math.random } ) {

	const limits = small ? LIMITS.small : LIMITS.full, groups = [], events = [];
	const { waterAt, kindAt, heightAt, blocked, roadAt, pens = null, zoo = null } = land, PEN = [ 'dogpark' ];
	const between = ( a, b ) => a + ( b - a ) * random();
	let asked = 0, first = 8, skeinIn = 12, clock = 0;

	// Water all round a spot, out to r.
	const open = ( e, n, r ) => {

		if ( ! waterAt( e, n ) ) return false;
		for ( let k = 0; k < 8; k ++ ) if ( ! waterAt( e + Math.cos( k * TAU / 8 ) * r, n + Math.sin( k * TAU / 8 ) * r ) ) return false;
		return true;

	};

	const ROOM = { shoal: 7, pod: 22 };
	const roomOf = kind => kind.does === 'pod' ? Math.max( 9, ROOM.pod * Math.min( 1.6, kind.length / 6 ) ) : ROOM.shoal;
	const dry = ( e, n, room = 1.5 ) => ! waterAt( e, n ) && ! blocked( e, n, room );
	const stands = ( on, e, n, room = 1.5 ) => on.includes( kindAt( e, n ) ) && dry( e, n, room ) && ! roadAt( e, n, room );

	function join( id, e, n, more = {} ) {

		const kind = KINDS[ id ], many = Math.max( 1, Math.round( ( kind.many > 2 ? kind.many * between( 0.7, 1 ) : 1 + Math.floor( random() * kind.many ) ) * limits[ sortOf( kind ) ].share ) );
		const group = { id, kind, does: kind.does, sort: sortOf( kind ), e, n, heading: random() * TAU, age: 0, wait: 0, folk: [], ...more };
		for ( let i = 0; i < many; i ++ ) group.folk.push( { id, kind, i, e, n, y: 0, heading: group.heading, pitch: 0, roll: 0, size: between( 0.88, 1.12 ), phase: random(), phase2: 0, over: 0, shown: 0, speed: 0, seed: random() } );
		groups.push( group );
		return group;

	}

	// --- the makers: each gives a new group at a spot, or null if it won't do ------------------
	const make = {
		shoal( e, n ) {

			const water = waterAt( e, n );
			if ( ! water || ! open( e, n, ROOM.shoal ) ) return null;
			const one = pickOne( lives[ water ].shoals, random() );
			if ( ! one ) return null;
			const group = join( one.id, e, n ), wide = Math.sqrt( group.folk.length ) * group.kind.length * 1.25;
			for ( const fish of group.folk ) {

				const a = random() * TAU, r = Math.sqrt( random() ) * wide;
				Object.assign( fish, { ahead: Math.cos( a ) * r * 1.5, aside: Math.sin( a ) * r * 0.8, deep: group.kind.deep * between( 0.55, 1.7 ), ve: 0, vn: 0, vy: 0, leap: false } );
				place( fish, group );

			}

			return group;

		},
		pod( e, n ) {

			const water = waterAt( e, n );
			if ( ! water || ! lives[ water ].pods.length ) return null;
			const one = pickOne( lives[ water ].pods.filter( ( { id } ) => ! groups.some( group => group.id === id ) ), random() );
			if ( ! one || ! open( e, n, roomOf( KINDS[ one.id ] ) ) ) return null;
			const group = join( one.id, e, n ), { kind } = group;
			for ( const [ i, one ] of group.folk.entries() ) {

				// (The rest of a pod in two loose lines behind the first.)
				Object.assign( one, { ahead: - Math.ceil( i / 2 ) * kind.length * between( 0.7, 1.1 ), aside: ( i % 2 ? 1 : - 1 ) * Math.ceil( i / 2 ) * kind.length * between( 0.5, 0.8 ), y: - kind.deep, wait: i * 0.35 + random() * ( kind.breath?.[ 0 ] ?? 1 ), rise: null } );
				place( one, group );

			}

			return group;

		},
		soar( e, n ) {

			const water = waterAt( e, n ), here = water ?? kindAt( e, n ), one = pickOne( lives.sky.filter( ( { id, on } ) => KINDS[ id ].does === 'soar' && on.includes( here ) ), random() );
			if ( ! one ) return null;
			const group = join( one.id, e, n );
			for ( const bird of group.folk ) Object.assign( bird, { shown: 1, high: between( ...group.kind.high ), wide: between( 9, 34 ), round: random() * TAU, way: random() < 0.75 ? 1 : - 1 } );
			return group;

		},
		flock( e, n ) {

			const all = lives.sky.filter( ( { id, on } ) => KINDS[ id ].does === 'flock' && ( on.includes( waterAt( e, n ) ) || on.includes( kindAt( e, n ) ) ) );
			const one = pickOne( all, random() );
			if ( ! one || ! perch( KINDS[ one.id ], one.on, e, n ) ) return null;
			const group = join( one.id, e, n, { on: one.on, state: 'down' } );
			for ( const bird of group.folk ) Object.assign( bird, { shown: 1, ...near( group, 1.2 + Math.sqrt( group.folk.length ) * group.kind.length * 1.1 ), heading: random() * TAU, wait: random() * 3, off: 0, lift: 0 } );
			return group;

		},
		skein( e, n, player ) {

			const one = lives.sky.find( ( { id } ) => KINDS[ id ].does === 'skein' );
			if ( ! one ) return null;
			const group = join( one.id, e, n, { high: between( ...KINDS[ one.id ].high ) } );
			// (Across the sky somewhere near overhead.)
			group.heading = Math.atan2( player.east - e + between( - 60, 60 ), player.north - n + between( - 60, 60 ) );
			for ( const [ i, bird ] of group.folk.entries() ) Object.assign( bird, { shown: 1, ahead: - Math.ceil( i / 2 ) * 1.9, aside: ( i % 2 ? 1 : - 1 ) * Math.ceil( i / 2 ) * 1.7 } );
			return group;

		},
		herd( e, n ) {

			const here = kindAt( e, n ), one = pickOne( lives.land.filter( ( { id, on } ) => ! KINDS[ id ].town && on.includes( here ) ), random() );
			return one && stands( one.on, e, n, 5 ) ? herdOf( one, e, n ) : null;

		},
		town( e, n ) {

			const here = kindAt( e, n ), one = pickOne( lives.land.filter( ( { id, on } ) => KINDS[ id ].town && on.includes( here ) ), random() );
			return one && street( e, n ) && stands( one.on, e, n, Math.max( 1, KINDS[ one.id ].length * 0.6 ) ) ? herdOf( one, e, n ) : null;

		},
	};

	// (Among buildings they keep by a street, where there's a sidewalk to be on.)
	const street = ( e, n ) => kindAt( e, n ) !== 'land' || roadAt( e, n, 7 );
	function herdOf( one, e, n ) {

		const group = join( one.id, e, n, { on: one.on } ), wide = Math.sqrt( group.folk.length ) * group.kind.length * 1.3;
		for ( const beast of group.folk ) {

			const spot = settle( group, wide );
			Object.assign( beast, { shown: 1, e: spot.e, n: spot.n, to: null, heading: random() * TAU, clip: 'graze', state: 'graze', wait: random() * 8, scared: 0 } );

		}

		return group;

	}

	// A spot within r of a group's middle.
	const near = ( group, r ) => { const a = random() * TAU, d = Math.sqrt( random() ) * r; return { e: group.e + Math.cos( a ) * d, n: group.n + Math.sin( a ) * d }; };
	// One a herd's animal can stand on, clear of the others; its middle if there's none.
	const settle = ( group, r ) => {

		for ( let t = 0; t < 14; t ++ ) {

			const spot = near( group, r * ( 1 + t * 0.06 ) );
			if ( stands( group.on, spot.e, spot.n, group.kind.length * 0.6 ) && ( ! group.kind.town || street( spot.e, spot.n ) ) && group.folk.every( other => Math.hypot( ( other.to?.e ?? other.e ) - spot.e, ( other.to?.n ?? other.n ) - spot.n ) > group.kind.length * 0.95 ) ) return spot;

		}

		return { e: group.e, n: group.n };

	};
	// Whether a flock can come down at a spot: all of it on the same sort of ground, or on water.
	const perch = ( kind, on, e, n ) => ( ! kind.wades || ! waterAt( e, n ) || [ 0, 1, 2, 3, 4, 5, 6, 7 ].some( k => ! waterAt( e + Math.cos( k * TAU / 8 ) * 9, n + Math.sin( k * TAU / 8 ) * 9 ) ) ) && [ [ 0, 0 ], [ 3, 0 ], [ - 3, 0 ], [ 0, 3 ], [ 0, - 3 ] ].every( ( [ a, b ] ) => {

		const water = waterAt( e + a, n + b );
		return water ? ( kind.floats || kind.wades ) && on.includes( water ) : on.includes( kindAt( e + a, n + b ) ) && ! blocked( e + a, n + b, 1 ) && ! roadAt( e + a, n + b, 0.5 );

	} );
	const place = ( one, group ) => {

		const s = Math.sin( group.heading ), c = Math.cos( group.heading );
		one.e = group.e + s * one.ahead + c * one.aside;
		one.n = group.n + c * one.ahead - s * one.aside;

	};

	// A group's way through the water: wandering, and round before it meets the shore.
	function wander( group, dt, pace, turn, look ) {

		group.wait -= dt;
		if ( group.wait <= 0 ) group.wait = between( 3, 8 ), group.bend = between( - 0.16, 0.16 );
		const clear = h => { for ( const far of [ look * 0.5, look ] ) if ( ! waterAt( group.e + Math.sin( h ) * far, group.n + Math.cos( h ) * far ) ) return false; return true; };
		if ( ! clear( group.heading ) ) {

			// (The nearest way that's open, kept to till it's round.)
			let to = group.heading + Math.PI;
			for ( let k = 1; k < 8; k ++ ) { const side = group.side ??= random() < 0.5 ? 1 : - 1, a = group.heading + side * k * 0.4, b = group.heading - side * k * 0.4; if ( clear( a ) ) { to = a; break; } if ( clear( b ) ) { to = b; break; } }
			group.heading = turnTo( group.heading, to, dt * turn * 2.5 );
			pace *= 0.6;

		} else group.side = undefined, group.heading += ( group.bend ?? 0 ) * dt * turn * 2;
		const e = group.e + Math.sin( group.heading ) * pace * dt, n = group.n + Math.cos( group.heading ) * pace * dt;
		if ( waterAt( e, n ) ) group.e = e, group.n = n;
		else group.heading += dt * turn * 4;

	}

	const go = {
		shoal( group, dt, player ) {

			const { kind } = group;
			wander( group, dt, kind.pace, 0.7, 9 );
			const s = Math.sin( group.heading ), c = Math.cos( group.heading );
			// Now and then one jumps.
			group.jump = ( group.jump ?? between( 2, 9 ) ) - dt;
			let jumper = null;
			if ( group.jump <= 0 ) group.jump = between( 2.5, 10 ), jumper = group.folk[ Math.floor( random() * group.folk.length ) ];
			for ( const fish of group.folk ) {

				const sway = clock * 0.6 + fish.seed * 40;
				const ahead = fish.ahead + Math.sin( sway ) * 0.5, aside = fish.aside + Math.cos( sway * 0.8 ) * 0.4;
				let we = ( group.e + s * ahead + c * aside - fish.e ) * 1.1 + s * kind.pace, wn = ( group.n + c * ahead - s * aside - fish.n ) * 1.1 + c * kind.pace;
				let deep = - fish.deep, quick = 2.2;
				// From a boat (or a car in the shallows) they burst away, and down.
				const de = fish.e - player.east, dn = fish.n - player.north, off = Math.hypot( de, dn ), afraid = 5 + Math.abs( player.speed ) * 0.18;
				if ( player.low && off < afraid ) {

					const push = ( 1 - off / afraid ) * 7 + 2;
					we += de / ( off || 1 ) * push; wn += dn / ( off || 1 ) * push;
					deep -= 0.7; quick = 7;
					if ( ! fish.leap && random() < dt * 0.35 ) jumper = fish;

				}

				const most = kind.pace * ( quick > 3 ? 4.5 : 2 ) + 0.6, fast = Math.hypot( we, wn );
				if ( fast > most ) we *= most / fast, wn *= most / fast;
				if ( ! fish.leap ) {

					fish.ve = ease( fish.ve, we, quick, dt ); fish.vn = ease( fish.vn, wn, quick, dt );
					fish.y = ease( fish.y, deep, 1.4, dt );
					fish.vy = 0;
					if ( fish === jumper && waterAt( fish.e + fish.ve * 1.2, fish.n + fish.vn * 1.2 ) ) fish.leap = true, fish.vy = between( 3, 4.1 ), fish.y = - 0.1, splash( fish, 0.35 );

				} else {

					fish.vy -= 9.8 * dt;
					fish.y += fish.vy * dt;
					if ( fish.y < - 0.15 && fish.vy < 0 ) fish.leap = false, splash( fish, 0.45 );

				}

				const e = fish.e + fish.ve * dt, n = fish.n + fish.vn * dt;
				if ( waterAt( e, n ) ) fish.e = e, fish.n = n; else fish.ve *= - 0.5, fish.vn *= - 0.5;
				const speed = Math.hypot( fish.ve, fish.vn );
				if ( speed > 0.05 ) fish.heading = turnTo( fish.heading, Math.atan2( fish.ve, fish.vn ), dt * 9 );
				fish.pitch = ease( fish.pitch, fish.leap ? Math.atan2( fish.vy, Math.max( speed, 0.8 ) ) : 0, 14, dt );
				fish.phase = ( fish.phase + dt * ( 0.5 + speed * 0.5 / Math.sqrt( kind.length ) ) ) % 1;

			}

		},

		pod( group, dt, player ) {

			const { kind } = group, off = Math.hypot( player.east - group.e, player.north - group.n );
			let pace = kind.pace;
			// Dolphins come to a boat, and keep up beside it for a while; the rest carry on.
			group.keen = ( group.keen ?? 30 ) + ( group.along ? - dt : dt * 0.3 );
			group.along = kind.friendly && player.afloat && off < 130 && group.keen > ( group.along ? 0 : 12 );
			if ( group.along ) {

				const h = player.heading, side = group.by ??= random() < 0.5 ? 1 : - 1;
				const e = player.east + Math.sin( h ) * 7 + Math.cos( h ) * side * 6.5, n = player.north + Math.cos( h ) * 7 - Math.sin( h ) * side * 6.5, far = Math.hypot( e - group.e, n - group.n );
				if ( far > 2.5 ) group.heading = turnTo( group.heading, Math.atan2( e - group.e, n - group.n ), dt * 1.8 );
				else group.heading = turnTo( group.heading, h, dt * 1.8 );
				pace = clamp( Math.abs( player.speed ) + ( far - 3 ) * 0.6, 2.5, 17 );
				const to = [ group.e + Math.sin( group.heading ) * pace * dt, group.n + Math.cos( group.heading ) * pace * dt ];
				if ( open( to[ 0 ], to[ 1 ], 4 ) ) [ group.e, group.n ] = to; else wander( group, dt, pace, 0.5, 14 );

			} else {

				group.by = undefined;
				if ( kind.circles ) group.heading += dt * 0.16 * Math.sin( clock * 0.05 + group.folk[ 0 ].seed * 9 );
				wander( group, dt, pace, 0.3, roomOf( kind ) * 0.8 );

			}

			group.pace = ease( group.pace ?? pace, pace, 2, dt );
			const s = Math.sin( group.heading ), c = Math.cos( group.heading );
			for ( const one of group.folk ) {

				const te = group.e + s * one.ahead + c * one.aside, tn = group.n + c * one.ahead - s * one.aside, de = te - one.e, dn = tn - one.n;
				const want = de * s + dn * c, speed = clamp( group.pace + want * 0.5, group.pace * 0.5, group.pace * 1.7 + 1 );
				one.speed = ease( one.speed || group.pace, speed, 1.5, dt );
				const heading = turnTo( one.heading, group.heading + clamp( ( de * c - dn * s ) * 0.12, - 0.6, 0.6 ), dt * 1.4 ), bank = wrap( heading - one.heading ) / Math.max( dt, 1e-3 );
				one.heading = heading;
				const e = one.e + Math.sin( heading ) * one.speed * dt, n = one.n + Math.cos( heading ) * one.speed * dt;
				if ( waterAt( e, n ) ) one.e = e, one.n = n; else one.heading += dt * 2;
				// Clear of the boat itself.
				if ( player.low ) spring( one, player, kind.length * 0.35 + 0.6, 6, dt, waterAt );
				const before = one.y;
				breathe( one, kind, dt, group.along );
				const climb = ( one.y - before ) / Math.max( dt, 1e-3 );
				one.pitch = ease( one.pitch, Math.atan2( climb, Math.max( one.speed, kind.length * 0.35 ) ) + ( kind.nose && one.rise ? kind.nose : 0 ), one.rise?.leap ? 16 : 5, dt );
				one.roll = ease( one.roll, clamp( bank * 0.5, - 0.5, 0.5 ) + ( one.rise?.leap && kind.length > 4 ? Math.sin( one.rise.t / one.rise.lasts * Math.PI ) * 0.9 : 0 ), 3, dt );
				one.phase = ( one.phase + dt * ( kind.beat ? group.pace / kind.pace * rate( kind ) : 0.35 + one.speed * 0.9 / kind.length ) ) % 1;
				one.phase2 = one.phase;
				// (Past the surface either way, the water shows it.)
				const reach = kind.length * 0.12;
				if ( ( before < - reach ) !== ( one.y < - reach ) && one.rise ) splash( one, one.rise.leap ? kind.length * 0.55 : kind.length * 0.16 );

			}

		},

		soar( group, dt, player ) {

			// The flock drifts about the shore near the player.
			group.wait -= dt;
			if ( group.wait <= 0 ) group.wait = between( 6, 14 ), group.goal = Math.hypot( group.e - player.east, group.n - player.north ) > 90 ? { e: player.east + between( - 40, 40 ), n: player.north + between( - 40, 40 ) } : { e: group.e + between( - 40, 40 ), n: group.n + between( - 40, 40 ) };
			const de = group.goal.e - group.e, dn = group.goal.n - group.n, far = Math.hypot( de, dn ) || 1, pace = Math.min( 3.5, far * 0.3 );
			group.e += de / far * pace * dt; group.n += dn / far * pace * dt;
			for ( const bird of group.folk ) {

				bird.wide = clamp( bird.wide + Math.sin( clock * 0.21 + bird.seed * 30 ) * dt * 1.6, 7, 40 );
				bird.round += bird.way * group.kind.pace / bird.wide * dt;
				const e = group.e + Math.cos( bird.round ) * bird.wide, n = group.n + Math.sin( bird.round ) * bird.wide;
				const ground = Math.max( 0, heightAt( e, n ) ), high = ground + bird.high + Math.sin( clock * 0.33 + bird.seed * 50 ) * 2.5;
				const was = bird.y;
				if ( bird.flown ) bird.y = ease( bird.y, high, 0.8, dt ); else bird.y = high, bird.flown = true;
				bird.heading = Math.atan2( - Math.sin( bird.round ) * bird.way, Math.cos( bird.round ) * bird.way );
				bird.e = e; bird.n = n;
				bird.roll = ease( bird.roll, - bird.way * clamp( 9 / bird.wide, 0.12, 0.7 ), 2, dt );
				bird.pitch = clamp( ( bird.y - was ) / Math.max( dt, 1e-3 ) / group.kind.pace, - 0.4, 0.4 );
				// (A bird of prey beats its wings a few times, then holds them out.)
				const held = group.kind.glide, resting = held !== undefined && Math.sin( clock * 0.5 + bird.seed * 40 ) > - 0.75, next = bird.phase + dt * rate( group.kind );
				bird.phase = resting && Math.abs( bird.phase - held ) < 0.02 ? held : resting && bird.phase < held && next >= held ? held : next % 1;

			}

		},

		skein( group, dt ) {

			group.e += Math.sin( group.heading ) * group.kind.pace * dt;
			group.n += Math.cos( group.heading ) * group.kind.pace * dt;
			group.y = ease( group.y ?? Math.max( 0, heightAt( group.e, group.n ) ) + group.high, Math.max( 0, heightAt( group.e, group.n ) ) + group.high, 0.3, dt );
			for ( const bird of group.folk ) {

				place( bird, group );
				bird.heading = group.heading;
				bird.y = group.y + Math.sin( clock * 0.7 + bird.seed * 20 ) * 0.5;
				bird.phase = ( bird.phase + dt * rate( group.kind ) ) % 1;

			}

		},

		flock( group, dt, player ) {

			const { kind } = group, off = Math.hypot( player.east - group.e, player.north - group.n );
			const near = player.low && off < kind.wary + Math.abs( player.speed ) * 0.45;
			if ( group.state === 'down' && near ) {

				group.state = 'up';
				group.away = Math.atan2( group.e - player.east, group.n - player.north );
				group.air = between( 7, 12 );
				events.push( { what: 'wings', e: group.e, n: group.n, id: group.id } );

			}

			if ( group.state === 'up' ) {

				group.air -= dt;
				group.e += Math.sin( group.away ) * kind.pace * 0.75 * dt;
				group.n += Math.cos( group.away ) * kind.pace * 0.75 * dt;
				group.away += dt * 0.35;
				// Down again somewhere quiet, once it's been round a while.
				if ( group.air <= 0 && ! near ) {

					for ( let t = 0; t < 6 && group.state === 'up'; t ++ ) {

						const spot = { e: group.e + between( - 25, 25 ), n: group.n + between( - 25, 25 ) };
						if ( Math.hypot( spot.e - player.east, spot.n - player.north ) > kind.wary * 2.2 && perch( kind, group.on, spot.e, spot.n ) ) Object.assign( group, spot, { state: 'down' } );

					}

				}

			}

			// (One still low when the car's there darts clear of it.)
			if ( player.low ) for ( const bird of group.folk ) if ( bird.lift < 3 ) spring( bird, player, kind.length * 0.4 + 0.4, 13, dt, () => true );
			for ( const bird of group.folk ) {

				const up = group.state === 'up';
				if ( up && ! bird.off ) bird.off = 1, bird.to = null, bird.hold = bird.seed * 0.45, bird.speed = 0;
				if ( bird.off ) {

					if ( ( bird.hold -= dt ) > 0 ) continue;
					// (In the air: round with the flock, each on its own line; or in to its own spot.)
					let te = group.e + Math.cos( bird.seed * 60 + clock * 0.9 ) * 4.5, tn = group.n + Math.sin( bird.seed * 60 + clock * 0.9 ) * 4.5, ground = Math.max( waterAt( bird.e, bird.n ) ? 0 : heightAt( bird.e, bird.n ), 0 );
					let high = 6 + bird.seed * 5;
					if ( ! up ) {

						bird.to ??= { e: group.e + between( - 3, 3 ), n: group.n + between( - 3, 3 ) };
						te = bird.to.e; tn = bird.to.n;
						high = Math.min( high, Math.hypot( te - bird.e, tn - bird.n ) * 0.45 );

					}

					const far = Math.hypot( te - bird.e, tn - bird.n ), pace = up ? kind.pace : Math.min( kind.pace, 1.2 + far * 1.1 );
					bird.speed = ease( bird.speed, pace, 3, dt );
					bird.heading = turnTo( bird.heading, up && bird.lift < 2 ? group.away : Math.atan2( te - bird.e, tn - bird.n ), dt * ( up ? 3.2 : 5 ) );
					bird.e += Math.sin( bird.heading ) * bird.speed * dt;
					bird.n += Math.cos( bird.heading ) * bird.speed * dt;
					const was = bird.lift;
					bird.lift += clamp( high - bird.lift, - 3.5 * dt, 4.6 * dt );
					bird.y = ground + bird.lift;
					bird.pitch = ease( bird.pitch, clamp( ( bird.lift - was ) / Math.max( dt, 1e-3 ) * 0.09, - 0.3, 0.5 ), 5, dt );
					bird.phase = ( bird.phase + dt * rate( kind, 'fly' ) ) % 1;
					bird.clip = 'fly'; bird.over = 0;
					if ( ! up && far < 0.6 && bird.lift < 0.35 ) bird.off = 0, bird.lift = 0, bird.pitch = 0, bird.wait = between( 0.5, 3 );
					continue;

				}

				// On the ground: a few steps and a peck; on the water: drifting along.
				const water = waterAt( bird.e, bird.n );
				bird.y = water ? - ( kind.sits ?? kind.length * 0.16 ) : heightAt( bird.e, bird.n );
				bird.wait -= dt;
				if ( bird.wait <= 0 ) {

					bird.wait = between( 1, water ? 8 : 4 );
					const out = Math.hypot( bird.e - group.e, bird.n - group.n );
					bird.aim = out > 4 ? Math.atan2( group.e - bird.e, group.n - bird.n ) : bird.heading + between( - 1.6, 1.6 );
					bird.speed = random() < 0.5 && ! water ? 0 : water ? between( 0.15, 0.5 ) : 0.35;
					bird.peck = ( ! water && ! kind.floats || kind.wades ) && random() < 0.6 ? 1 : 0;

				}

				bird.heading = turnTo( bird.heading, bird.aim ?? bird.heading, dt * ( water ? 0.6 : 2.4 ) );
				const e = bird.e + Math.sin( bird.heading ) * bird.speed * dt, n = bird.n + Math.cos( bird.heading ) * bird.speed * dt;
				if ( water ? waterAt( e, n ) : ! waterAt( e, n ) && ! blocked( e, n, 0.3 ) && ! roadAt( e, n, 0 ) ) bird.e = e, bird.n = n; else bird.aim = bird.heading + 2;
				// (One with movements of its own for it walks, and puts its beak down.)
				if ( kind.both ) {

					const want = bird.speed > 0.05 && ! ( water && kind.floats ) ? 'walk' : bird.peck ? 'graze' : null;
					bird.clip = 'stand';
					if ( bird.clip2 !== want && bird.over < 0.03 ) bird.clip2 = want, bird.phase2 = 0;
					bird.over = clamp( ( bird.over ?? 0 ) + ( want && bird.clip2 === want ? 1 : - 1 ) * dt * 2.6, 0, 1 );
					bird.phase2 = ( bird.phase2 + dt * rate( kind, bird.clip2 ?? 'stand' ) ) % 1;

				}

				bird.pitch = ease( bird.pitch, bird.peck && ! kind.both && bird.speed === 0 ? - 0.55 * Math.max( 0, Math.sin( clock * 7 + bird.seed * 9 ) ) : 0, 12, dt );
				bird.phase = ( bird.phase + dt * ( kind.both ? rate( kind, 'stand' ) : 0.3 ) ) % 1;

			}

		},

		herd( group, dt, player ) {

			const { kind } = group, may = group.zoo ? ( e, n, room ) => kindAt( e, n ) === group.zoo && dry( e, n, room ) : dry;
			// Moving on to fresh grass now and then.
			group.wait -= dt;
			if ( group.wait <= 0 ) {

				group.wait = between( 18, 45 );
				if ( kind.walk && group.age > 5 ) {

					const spot = near( group, 26 );
					if ( stands( group.on, spot.e, spot.n, 4 ) ) group.e = spot.e, group.n = spot.n;

				}

			}

			for ( const beast of group.folk ) {

				const de = beast.e - player.east, dn = beast.n - player.north, off = Math.hypot( de, dn );
				// (Startled by a fast car from further off; the rest of the herd by the first of it.)
				const wary = kind.wary + Math.abs( player.speed ) * 0.7;
				if ( player.low && off < wary * ( group.scared > 0 ? 1.35 : 1 ) ) beast.scared = between( 1.8, 3 ), group.scared = 3;
				beast.scared -= dt;
				let to = 0, clip = beast.clip;
				if ( beast.scared > 0 && kind.run ) {

					to = kind.run;
					clip = 'run';
					// Away from the car, off to the side of its way, round whatever's there.
					const across = wrap( Math.atan2( de, dn ) - player.heading ) > 0 ? 0.5 : - 0.5;
					let away = Math.atan2( de, dn ) + ( Math.abs( player.speed ) > 4 ? across : 0 );
					for ( let k = 0; k < 9; k ++ ) {

						const h = away + ( k % 2 ? 1 : - 1 ) * Math.ceil( k / 2 ) * 0.42;
						if ( ( group.zoo || may( beast.e + Math.sin( h ) * 7, beast.n + Math.cos( h ) * 7, 0.8 ) ) && may( beast.e + Math.sin( h ) * 3, beast.n + Math.cos( h ) * 3, 0.8 ) ) { away = h; break; }

					}

					beast.heading = turnTo( beast.heading, away, dt * 4 );
					beast.to = null;
					beast.state = 'graze';
					beast.wait = between( 1, 4 );
					group.moved = true;

				} else if ( beast.to ) {

					const far = Math.hypot( beast.to.e - beast.e, beast.to.n - beast.n );
					if ( far < 0.6 || ( beast.wait -= dt ) < - 25 ) beast.to = null, beast.wait = between( 5, 16 ), beast.clip = clip = random() < 0.75 ? 'graze' : 'stand';
					else {

						beast.heading = turnTo( beast.heading, Math.atan2( beast.to.e - beast.e, beast.to.n - beast.n ), dt * 1.3 );
						to = kind.walk || ( kind.run ? 2.2 : 0 );
						clip = kind.walk ? 'walk' : 'run';

					}

				} else if ( ( beast.wait -= dt ) <= 0 ) {

					// (After a fright the herd gathers where it's got to.)
					if ( group.moved && group.folk.every( other => other.scared <= 0 ) ) {

						group.moved = false;
						const e = group.folk.reduce( ( sum, o ) => sum + o.e, 0 ) / group.folk.length, n = group.folk.reduce( ( sum, o ) => sum + o.n, 0 ) / group.folk.length;
						if ( stands( group.on, e, n, 2 ) ) group.e = e, group.n = n;

					}

					beast.wait = between( 4, 14 );
					if ( ( kind.walk || kind.run ) && random() < 0.55 ) beast.to = settle( group, Math.sqrt( group.folk.length ) * kind.length * 1.6 ), beast.wait = 0;
					else clip = random() < 0.7 ? 'graze' : 'stand';

				}

				beast.speed = ease( beast.speed, to, to > beast.speed ? 3 : 4, dt );
				const e = beast.e + Math.sin( beast.heading ) * beast.speed * dt, n = beast.n + Math.cos( beast.heading ) * beast.speed * dt;
				if ( beast.speed > 0.02 ) {

					if ( may( e, n, 0.4 ) && ( beast.scared > 0 || ! roadAt( e, n, 0.5 ) || roadAt( beast.e, beast.n, 0.5 ) ) ) beast.e = e, beast.n = n;
					else beast.to = null, beast.speed *= 0.5;

				}

				// Cornered, or not one for running (a cow): it springs clear of the car.
				if ( player.low ) spring( beast, player, kind.length * 0.42 + 0.5, 13, dt, ( a, b ) => may( a, b, 0.3 ) );
				const ground = heightAt( beast.e, beast.n );
				const under = beast.under = beast.under === undefined ? ground : ease( beast.under, ground, 12, dt );
				// (In bounds, one that goes that way.)
				let bound = 0;
				if ( kind.hops && beast.speed > 0.15 ) beast.bound = ( ( beast.bound ?? 0 ) + dt * ( 1.4 + beast.speed / kind.length / 5 ) ) % 1, bound = Math.sin( beast.bound * TAU );
				beast.y = under + ( kind.hops ? Math.max( 0, bound ) * kind.hops * Math.min( 1, beast.speed / 2 ) : 0 );
				// (Along the slope it's on.)
				const l = kind.length * 0.35, s = Math.sin( beast.heading ) * l, c = Math.cos( beast.heading ) * l;
				beast.pitch = ease( beast.pitch, ( kind.hops ? ( beast.speed > 0.15 ? Math.cos( ( beast.bound ?? 0 ) * TAU ) * 0.3 - 0.12 : 0 ) : 0 ) + clamp( Math.atan2( heightAt( beast.e + s, beast.n + c ) - heightAt( beast.e - s, beast.n - c ), l * 2 ), - 0.5, 0.5 ), kind.hops ? 14 : 6, dt );
				moveTo( beast, clip, dt );

			}

			group.scared = ( group.scared ?? 0 ) - dt;

		},
	};

	// From what it's doing to `clip`, over a third of a second, its steps at the pace it's going.
	function moveTo( beast, clip, dt ) {

		if ( clip !== beast.clip && ! beast.clip2 ) beast.clip2 = clip, beast.phase2 = clip === 'graze' || clip === 'stand' ? 0 : beast.phase, beast.over = 0;
		const { kind } = beast, known = seconds.get( kind );
		const step = name => ! known?.[ name ] && ( name === 'graze' || name === 'stand' ) && ! known?.stand ? 0 // (no such movement: it stands still)
			: name === 'run' && known && ! known.run && known.walk ? rate( kind, 'walk' ) * clamp( beast.speed / ( kind.walk || 1 ), 0.35, 3.6 )
				: name === 'walk' || name === 'run' ? rate( kind, name ) * clamp( beast.speed / ( kind[ name ] || 1 ), 0.35, 1.3 ) : rate( kind, name );
		beast.phase = ( beast.phase + dt * step( beast.clip ) ) % 1;
		if ( ! beast.clip2 ) return void ( beast.over = 0 );
		beast.phase2 = ( beast.phase2 + dt * step( beast.clip2 ) ) % 1;
		beast.over = Math.min( 1, beast.over + dt * 3.2 );
		if ( beast.over >= 1 ) beast.clip = beast.clip2, beast.phase = beast.phase2, beast.clip2 = null, beast.over = 0;

	}

	// Rounds a second of a movement: its own length, once its model's in (wildlife.js says).
	const seconds = new Map();
	const rate = ( kind, name ) => 1 / ( seconds.get( kind )?.[ name ] ?? ( name === 'graze' ? seconds.get( kind )?.stand : undefined ) ?? Object.values( seconds.get( kind ) ?? {} )[ 0 ] ?? 2 );

	// Kept out of the car (m past its own half length and width), as fast as it can go.
	function spring( one, player, room, quick, dt, fits ) {

		const s = Math.sin( player.heading ), c = Math.cos( player.heading ), de = one.e - player.east, dn = one.n - player.north;
		const along = de * s + dn * c, across = de * c - dn * s, reach = player.long / 2 + room + Math.abs( player.speed ) * 0.12;
		if ( Math.abs( along ) > reach || Math.abs( across ) > player.wide / 2 + room ) return;
		const side = across >= 0 ? 1 : - 1, by = Math.min( player.wide / 2 + room - Math.abs( across ), Math.max( quick, Math.abs( player.speed ) * 0.8 ) * dt );
		for ( const way of [ side, - side ] ) {

			const e = one.e + c * way * by, n = one.n - s * way * by;
			if ( fits( e, n ) ) { one.e = e; one.n = n; return; }

		}

	}

	// Up to breathe and down again; and, for some, clear out of the water.
	function breathe( one, kind, dt, playing ) {

		if ( ! kind.breath ) return void ( one.y = ease( one.y, - kind.deep + Math.sin( clock * 0.4 + one.seed * 20 ) * 0.1, 0.8, dt ) );
		if ( ! one.rise ) {

			one.y = ease( one.y, - kind.deep, 1.2, dt );
			if ( ( one.wait -= dt * ( playing ? 1.8 : 1 ) ) > 0 ) return;
			const leap = kind.leap && random() < kind.leap[ 0 ] + ( playing ? 0.25 : 0 );
			one.rise = { t: 0, from: one.y, lasts: ( leap ? kind.leap[ 1 ] : kind.breath[ 1 ] ) * between( 0.9, 1.1 ), top: leap ? kind.leap[ 2 ] * between( 0.7, 1.15 ) : kind.breath[ 2 ], leap: !! leap, blown: false };

		}

		const { rise } = one;
		rise.t += dt;
		const share = Math.min( 1, rise.t / rise.lasts ), arc = rise.leap ? Math.sin( share * Math.PI ) : clamp( Math.sin( share * Math.PI ) * 1.6, 0, 1 );
		one.y = rise.from + ( rise.top - rise.from ) * arc;
		if ( kind.spout && ! rise.blown && share > 0.32 && ! rise.leap ) {

			rise.blown = true;
			events.push( { what: 'spout', e: one.e + Math.sin( one.heading ) * kind.length * 0.26, n: one.n + Math.cos( one.heading ) * kind.length * 0.26, size: kind.spout } );

		}

		if ( share >= 1 ) one.rise = null, one.wait = kind.breath[ 0 ] * between( 0.6, 1.4 );

	}

	const splash = ( one, size ) => events.push( { what: 'splash', e: one.e, n: one.n, size, heading: one.heading, speed: one.speed || Math.hypot( one.ve ?? 0, one.vn ?? 0 ) } );

	return {
		groups, events,
		know( id, clips ) { seconds.set( KINDS[ id ], clips ); },
		// For looking at one kind: a group of it, made at a spot if it will go there.
		put( id, e, n, player = { east: e, north: n } ) {

			const kind = KINDS[ id ], was = { ...lives };
			const one = [ { id, share: 1, on: [ kindAt( e, n ), waterAt( e, n ) ] } ];
			lives = { sea: { shoals: one, pods: one }, lake: { shoals: one, pods: one }, land: one, sky: one };
			const made = make[ sortOf( kind ) ]( e, n, player );
			lives = was;
			return made;

		},
		/**
		 * @param player { east, north, heading (radians), speed, long, wide, low: near the ground or the water,
		 *   afloat, active }: the car, or where the camera is when there's none
		 */
		update( dt, player ) {

			clock += dt;
			events.length = 0;
			for ( let i = groups.length - 1; i >= 0; i -- ) {

				const group = groups[ i ], reach = limits[ group.sort ].reach * ( group.zoo ? 1.6 : 1 );
				group.age += dt;
				go[ group.does ]( group, dt, player );
				const off = Math.hypot( group.e - player.east, group.n - player.north ), leaving = off > reach * 1.12;
				// (Swimmers fade in and out; the rest are only let go of far off.)
				let shown = 0;
				for ( const one of group.folk ) shown = Math.max( shown, one.shown = clamp( one.shown + ( leaving ? - 1 : 1 ) * dt * 1.2, 0, 1 ) );
				if ( leaving && shown <= 0 ) groups.splice( i, 1 );

			}

			// A new group or two, a few tries a second; all round at first, then only further off.
			asked -= dt;
			skeinIn -= dt;
			if ( asked > 0 ) return;
			asked = first > 0 ? 0.05 : 0.3;
			// (Behind the wire of a dog park, anywhere: dogs, and nothing else.)
			for ( const [ e, n ] of pens?.( player.east, player.north, limits.town.reach ) ?? [] ) {

				if ( groups.some( group => group.pen && Math.hypot( group.e - e, group.n - n ) < 30 ) || groups.filter( group => group.pen ).length > 1 || ! stands( PEN, e, n, 0.6 ) ) continue;
				herdOf( { id: 'dog', on: PEN }, e, n ).pen = true;
				break;

			}

			// (A zoo's own in their pens, as many as there's room for.)
			for ( const pen of zoo?.( player.east, player.north, limits.town.reach * 1.6 ) ?? [] ) {

				if ( groups.some( group => group.zoo === pen.name ) || groups.filter( group => group.zoo ).length >= ( small ? 3 : 7 ) || ! stands( [ pen.name ], pen.e, pen.n, 0.4 ) ) continue;
				const group = herdOf( { id: pen.who, on: [ pen.name ] }, pen.e, pen.n );
				Object.assign( group, { zoo: pen.name, sort: 'town' } );
				group.folk.length = Math.max( 1, Math.min( group.folk.length, Math.floor( pen.area / ( 14 + group.kind.length ** 2 * 7 ) ) ) );
				break;

			}

			for ( const does of Object.keys( make ) ) {

				const limit = limits[ does ];
				if ( does === 'skein' && skeinIn > 0 || groups.filter( group => group.sort === does && ! group.zoo ).length >= limit.groups ) continue;
				const from = first > 0 && does !== 'skein' ? Math.min( limit.from, does === 'herd' ? 35 : does === 'town' ? 14 : 22 ) : limit.from;
				for ( let t = 0; t < 6; t ++ ) {

					const a = random() * TAU, d = from + ( limit.reach - from ) * random();
					const e = player.east + Math.sin( a ) * d, n = player.north + Math.cos( a ) * d;
					// (Not on top of another.)
					if ( groups.some( group => group.sort === does && Math.hypot( group.e - e, group.n - n ) < ( does === 'shoal' ? 16 : does === 'town' ? 25 : 45 ) ) ) continue;
					if ( make[ does ]( e, n, player ) ) {

						if ( does === 'skein' ) skeinIn = between( 45, 110 );
						break;

					}

				}

			}

			first --;

		},
	};

}
