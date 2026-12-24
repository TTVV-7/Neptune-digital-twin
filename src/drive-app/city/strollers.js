import { along, greenLeft } from './roadnet.js';

// How the city's people walk (walkers.js draws them): along the sidewalks, round the corners, and
// over the street at its junctions: with the lights where there are any, else once nothing's
// coming, the cars waiting for them. Anyone in the player's way jumps clear: they're quicker than
// any car, so nobody's ever run over.
// No drawing here, so it can be run and checked by itself (scripts/test-city-traffic.mjs).

const PACE = 1.35;
// How far out from the kerb (m) they walk, the two ways apart.
const OUT = [ 1.25, 2.05 ];
// Kept clear of the player's car (m, past half its width and length), and how fast they jump (m/s).
const CLEAR = 1.1, JUMP = 7;

const wrap = a => {

	a %= Math.PI * 2;
	return a > Math.PI ? a - Math.PI * 2 : a < - Math.PI ? a + Math.PI * 2 : a;

};

/**
 * @param net roadnet.js's buildNet()
 * @param count how many people at most, reach how far (m) from the camera they're kept
 * @param blocked( e, n ) whether a spot's taken: a building, a road
 * @param apart so many metres of sidewalk a person, where it's at its busiest
 * @param past( e, n ) how far out from the kerb (m) they have to keep to get by what stands there (new-york-kerb.js), 0 for nothing
 * @param stands spots where people stand about ([ e, n, heading ]: plazas.js's; and how high over the sea, for one up on something: sky-parks.js's), and how many of them at once at most
 */
export function createStrollers( net, count, reach, blocked = () => false, random = Math.random, apart = 11, { stands = [], most = 0, past = null } = {} ) {

	const folk = Array.from( { length: count + Math.min( most, stands.length ) }, ( _, id ) => ( {
		id, on: false, edge: null, side: 1, dir: 1, d: 0, mode: 'walk', from: null, to: null, t: 0, wait: 0, cross: null, inner: 0,
		pace: PACE * ( 0.85 + random() * 0.35 ), stray: ( random() - 0.5 ) * 0.3, e: 0, n: 0, offE: 0, offN: 0, heading: 0, speed: 0, gone: 0, road: false, aside: 0,
	} ) );
	const walks = new Map(), corners = new Map(), crossing = new Map(), near = [];
	const p = {};

	// Whether there's a sidewalk to walk along on one side (1 right, -1 left) of a stretch.
	const walkable = ( edge, side ) => {

		if ( edge.width < 6 || edge.highway || edge.bridge || edge.tunnel || edge.length < 8 ) return false;
		const key = edge.id * 2 + ( side > 0 ? 1 : 0 );
		let ok = walks.get( key );
		if ( ok === undefined ) {

			let bad = 0, all = 0;
			const from = Math.min( edge.trim[ 0 ], edge.length * 0.3 ), to = edge.length - Math.min( edge.trim[ 1 ], edge.length * 0.3 );
			for ( let d = from; d <= to; d += 5 ) {

				along( edge.middle, d, p );
				const off = side * ( edge.width / 2 + 1.7 );
				all ++;
				if ( blocked( p.e + p.un * off, p.n - p.ue * off ) ) bad ++;

			}

			walks.set( key, ok = bad <= all * 0.08 );

		}

		return ok;

	};

	// How far along a stretch its sidewalk starts and ends: where the crossing is, short of the junction.
	const reachOf = ( edge, end ) => Math.min( edge.length * 0.4, Math.max( 0, edge.trim[ end ] - 2.1 ) );

	// A spot on a stretch's sidewalk, into p. `out`: m from the kerb.
	const spot = ( edge, d, side, out ) => {

		along( edge.middle, d, p );
		const off = side * ( edge.width / 2 + out );
		return { e: p.e + p.un * off, n: p.n - p.ue * off };

	};

	// The arms round a node, clockwise.
	const round = node => {

		let sorted = corners.get( node );
		if ( ! sorted ) corners.set( node, sorted = node.arms.map( arm => ( { ...arm, heading: net.headingFrom( arm.edge, arm.way ) } ) ).sort( ( a, b ) => wrap( a.heading ) - wrap( b.heading ) ) );
		return sorted;

	};

	const outOf = walker => OUT[ walker.dir > 0 === walker.side > 0 ? 0 : 1 ] + walker.stray;

	// At a corner: along the next street, or over one. An arm's clockwise side is its right, going out.
	const choose = walker => {

		const { edge, side, dir } = walker, end = dir > 0 ? 1 : 0, node = end ? edge.b : edge.a;
		const arms = round( node ), at = arms.findIndex( arm => arm.edge === edge && arm.way === end );
		if ( arms.length < 2 ) return turnBack( walker );
		// (Its side of the stretch, seen going out from the node.)
		const out = end ? - side : side, next = arms[ ( at + out + arms.length ) % arms.length ];
		const nextSide = next.way ? out : - out;
		if ( arms.length === 2 ) return walkable( next.edge, nextSide ) ? corner( walker, next, nextSide ) : turnBack( walker );
		const roll = random();
		if ( roll < 0.45 && walkable( next.edge, nextSide ) ) return corner( walker, next, nextSide );
		if ( walker.crossed !== node && walkable( edge, - side ) && edge.width < 26 ) return over( walker, end, node );
		if ( walkable( next.edge, nextSide ) ) return corner( walker, next, nextSide );
		return turnBack( walker );

	};

	const turnBack = walker => {

		walker.dir *= - 1;
		walker.crossed = null;

	};

	const move = ( walker, to, then ) => {

		walker.mode = 'over';
		walker.from = { e: walker.pe, n: walker.pn };
		walker.to = to;
		walker.t = 0;
		walker.then = then;

	};

	const corner = ( walker, next, side ) => {

		const { edge, way } = next, dir = way ? - 1 : 1, d = way ? edge.length - reachOf( edge, 1 ) : reachOf( edge, 0 );
		const crossed = walker.crossed;
		move( walker, spot( edge, d, side, OUT[ dir > 0 === side > 0 ? 0 : 1 ] + walker.stray ), () => {

			walker.edge = edge;
			walker.side = side;
			walker.dir = dir;
			walker.d = d;
			walker.crossed = crossed && random() < 0.6 ? null : crossed;

		} );

	};

	// Over the street it's on, at this end of it: from the kerb, once it may.
	const over = ( walker, end, node ) => {

		walker.mode = 'wait';
		walker.wait = 0;
		walker.cross = { edge: walker.edge, end, node };

	};

	const mayCross = ( walker, cars, clock, player, rails ) => {

		const { edge, end, node } = walker.cross, junction = node.junction;
		if ( junction?.control === 'signal' ) {

			const heading = net.headingFrom( edge, end ), group = Math.abs( Math.cos( heading - junction.axis ) ) > 0.707 ? 0 : 1;
			if ( greenLeft( junction, 1 - group, clock ) < Math.min( 9, edge.width / 1.7 ) ) return false;

		}

		const c = spot( edge, walker.d, 1, - edge.width / 2 ), patient = walker.wait > 5;
		const comes = ( e, n, heading, speed ) => {

			const de = c.e - e, dn = c.n - n, far = Math.hypot( de, dn );
			if ( far > 45 || speed < 1 ) return false;
			const ahead = de * Math.sin( heading ) + dn * Math.cos( heading );
			if ( ahead < 0 || Math.abs( de * Math.cos( heading ) - dn * Math.sin( heading ) ) > edge.width / 2 + 2 ) return false;
			// (After a while they step out as soon as whoever's coming can still stop for them.)
			return ahead < ( patient ? speed * speed / 4 + 6 : 8 + speed * ( edge.width / PACE * 0.8 ) );

		};

		for ( const list of [ cars, rails?.heads ] ) if ( list ) for ( const car of list ) if ( car.on && comes( car.e, car.n, car.heading, car.speed ) ) return false;
		return ! ( player && comes( player.east, player.north, player.heading * Math.PI / 180 + ( player.speed < 0 ? Math.PI : 0 ), Math.abs( player.speed ) * 1.2 ) );

	};

	const place = ( walker, east, north, first ) => {

		const angle = random() * Math.PI * 2, far = first ? Math.sqrt( random() ) * reach * 0.95 : reach * ( 0.6 + random() * 0.35 );
		const near = net.nearest( east + Math.sin( angle ) * far, north + Math.cos( angle ) * far, 30, edge => edge.width >= 6 );
		if ( ! near ) return;
		const { edge, d } = near, side = random() < 0.5 ? 1 : - 1;
		if ( d < reachOf( edge, 0 ) + 1 || d > edge.length - reachOf( edge, 1 ) - 1 || ! walkable( edge, side ) ) return;
		Object.assign( walker, { on: true, edge, d, side, dir: random() < 0.5 ? 1 : - 1, mode: 'walk', aside: 0, crossed: null, offE: 0, offN: 0, gone: 0 } );
		let at = spot( edge, d, side, outOf( walker ) );
		walker.aside = Math.max( 0, ( past?.( at.e, at.n ) ?? 0 ) - outOf( walker ) );
		if ( walker.aside ) at = spot( edge, d, side, outOf( walker ) + walker.aside );
		if ( blocked( at.e, at.n ) || Math.hypot( at.e - east, at.n - north ) > reach || ! first && Math.hypot( at.e - east, at.n - north ) < reach * 0.45 || folk.filter( other => other !== walker && other.on && Math.abs( other.e - at.e ) + Math.abs( other.n - at.n ) < 9 ).length > Math.max( 2, 25 / apart ) ) { walker.on = false; return; }
		walker.pe = walker.e = at.e;
		walker.pn = walker.n = at.n;
		walker.heading = Math.atan2( p.ue, p.un ) + ( walker.dir < 0 ? Math.PI : 0 );

	};

	// How many the sidewalks here have room for: one to so many metres.
	// Those who stand about: each at a spot of its own near the camera, while there are any free.
	const taken = new Set();
	let free = [];
	const look = ( east, north ) => { free = stands.filter( spot => ! taken.has( spot ) && Math.hypot( spot[ 0 ] - east, spot[ 1 ] - north ) < reach * 0.98 ); };
	const settle = walker => {

		const stand = free.splice( Math.floor( random() * free.length ), 1 )[ 0 ];
		if ( ! stand ) return;
		taken.add( stand );
		const [ e, n, heading, high ] = stand;
		Object.assign( walker, { on: true, mode: 'stand', stand, cross: null, offE: 0, offN: 0, gone: 0, pe: e, pn: n, e, n, heading, face: heading, high } );

	};

	let started = false, was = [ 0, 0 ], room = count, asked = 0;
	const measure = ( east, north ) => {

		let sum = 0;
		for ( const edge of net.near( east, north, reach ) ) {

			const e = ( edge.a.e + edge.b.e ) / 2 - east, n = ( edge.a.n + edge.b.n ) / 2 - north;
			if ( Math.hypot( e, n ) < reach + edge.length / 2 ) for ( const side of [ - 1, 1 ] ) if ( walkable( edge, side ) ) sum += Math.min( edge.length, reach * 1.6 );

		}

		return sum / apart;

	};

	const strollers = {
		folk, walkable,
		// Whether anyone's on the crossing at a stretch's start (0) or end (1): drivers.js waits for them.
		crossing: ( edge, end ) => ( crossing.get( edge.id * 2 + end ) ?? 0 ) > 0,
		// Those standing in the road for another reason, for the cars to stop for.
		near,
		/**
		 * @param busy 0 to 1, how many of them are out here
		 * @param rails rails.js's: streetcars to look out for, level crossings to wait at
		 */
		update( dt, { east, north, player = null, cars = [], clock = 0, busy = 1, rails = null } ) {

			crossing.clear();
			near.length = 0;
			// (Put down somewhere else: people all round at once, as at the start.)
			if ( Math.hypot( east - was[ 0 ], north - was[ 1 ] ) > 50 ) started = false, asked = 0;
			was = [ east, north ];
			if ( ( asked -= dt ) <= 0 ) room = measure( east, north ), look( east, north ), asked = 2;
			const wanted = Math.round( Math.min( count, room ) * busy ), first = ! started;
			started = true;
			// (The way the player's car is going, for those in front of it.)
			let pe = 0, pn = 0, ps = 0;
			if ( player ) {

				const turn = player.heading * Math.PI / 180, sign = player.speed < 0 ? - 1 : 1;
				pe = Math.sin( turn ) * sign;
				pn = Math.cos( turn ) * sign;
				ps = Math.abs( player.speed );

			}

			for ( const walker of folk ) {

				if ( ! walker.on ) {

					if ( walker.id >= count ) { if ( free.length ) settle( walker ); }
					else if ( walker.id < wanted ) for ( let k = first ? 6 : 1; k -- && ! walker.on; ) place( walker, east, north, first );
					if ( ! walker.on ) continue;

				}

				const gone = Math.hypot( walker.e - east, walker.n - north );
				if ( gone > reach * 1.12 || walker.id >= wanted && walker.id < count && gone > reach * 0.6 ) { walker.on = false; taken.delete( walker.stand ); continue; }

				// --- where it's walking ------------------------------------------------------
				let te = walker.pe, tn = walker.pn, moving = true;
				// (Short of a level crossing that's shut, it stands; already on one, it walks on.)
				if ( walker.mode === 'stand' ) moving = false;
				else if ( rails?.bars.length && walker.mode !== 'wait' && rails.barred( te + Math.sin( walker.heading ) * 1.6, tn + Math.cos( walker.heading ) * 1.6 ) && ! rails.barred( te, tn ) ) moving = false;
				else if ( walker.mode === 'walk' ) {

					const { edge } = walker;
					walker.d += walker.dir * walker.pace * dt;
					const from = reachOf( edge, 0 ), to = edge.length - reachOf( edge, 1 );
					const done = walker.dir > 0 ? walker.d >= to : walker.d <= from;
					if ( done ) walker.d = walker.dir > 0 ? to : from;
					let at = spot( edge, walker.d, walker.side, outOf( walker ) );
					// (Round whatever's in the way, on the side away from the road.)
					if ( past ) {

						const way = Math.max( 0, past( at.e, at.n ) - outOf( walker ) );
						walker.aside += Math.max( - 1.1 * dt, Math.min( 1.1 * dt, way - walker.aside ) );
						if ( walker.aside > 0.01 ) at = spot( edge, walker.d, walker.side, outOf( walker ) + walker.aside );

					}

					te = at.e;
					tn = at.n;
					if ( done ) { walker.pe = te; walker.pn = tn; choose( walker ); }

				} else if ( walker.mode === 'wait' ) {

					// At the kerb, facing over the street.
					walker.wait += dt;
					moving = false;
					const { edge, end } = walker.cross, kerb = spot( edge, walker.d, walker.side, 0.45 ), off = Math.hypot( kerb.e - te, kerb.n - tn );
					if ( off > 0.05 ) { const go = Math.min( 1, walker.pace * dt / off ); te += ( kerb.e - te ) * go; tn += ( kerb.n - tn ) * go; moving = true; }
					else if ( walker.wait > 25 && random() < dt * 0.2 ) { walker.mode = 'walk'; turnBack( walker ); }
					else if ( walker.wait > 0.6 && mayCross( walker, cars, clock, player && ps > 1 ? player : null, rails ) ) {

						const { edge: over, d, cross } = walker, side = - walker.side;
						move( walker, spot( over, d, side, OUT[ 0 ] + walker.stray ), () => {

							walker.side = side;
							walker.crossed = cross.node;
							walker.cross = null;

						} );
						walker.overKey = over.id * 2 + end;

					}

					const face = spot( edge, walker.d, - walker.side, 0 );
					walker.face = Math.atan2( face.e - te, face.n - tn );

				} else {

					const { from, to } = walker, span = Math.hypot( to.e - from.e, to.n - from.n ) || 0.01;
					walker.t += walker.pace * ( walker.cross ? 1.15 : 1 ) * dt / span;
					const t = Math.min( 1, walker.t );
					te = from.e + ( to.e - from.e ) * t;
					tn = from.n + ( to.n - from.n ) * t;
					if ( walker.cross && t < ( span - 1.4 ) / span ) crossing.set( walker.overKey, ( crossing.get( walker.overKey ) ?? 0 ) + 1 );
					if ( t >= 1 ) {

						walker.mode = 'walk';
						walker.aside = 0;
						const { then } = walker;
						walker.pe = te;
						walker.pn = tn;
						then();
						// (Over the street: on round the corner, or back along the other side.)
						if ( walker.crossed && walker.mode === 'walk' && random() < 0.75 ) choose( walker );
						else if ( walker.crossed && walker.mode === 'walk' ) turnBack( walker );

					}

				}

				const se = te - walker.pe, sn = tn - walker.pn, step = Math.hypot( se, sn );
				walker.pe = te;
				walker.pn = tn;

				// --- clear of the player ------------------------------------------------------
				let e = te + walker.offE, n = tn + walker.offN, jumping = false;
				// (Not one up on a deck, for a car in the street beneath.)
				if ( player && ! ( walker.high !== undefined && Math.abs( player.y - walker.high ) > 3 ) && Math.abs( player.east - e ) < 70 && Math.abs( player.north - n ) < 70 ) {

					const half = ( player.width || 2 ) / 2 + CLEAR, long = ( player.length || 4.6 ) / 2 + CLEAR * 0.6;
					const de = e - player.east, dn = n - player.north, ahead = de * pe + dn * pn, across = de * pn - dn * pe;
					if ( ps > 1.5 && ahead > - long && ahead < long + ps * 0.9 && Math.abs( across ) < half + 0.5 || Math.abs( ahead ) < long && Math.abs( across ) < half ) {

						// To the nearer side of its way, or the other if there's a wall there.
						if ( ! walker.leap || walker.gone <= 0 ) {

							walker.leap = across >= 0 ? 1 : - 1;
							const to = half + 0.5;
							if ( blocked( player.east + pe * ahead + pn * walker.leap * to, player.north + pn * ahead - pe * walker.leap * to, true ) && Math.abs( across ) < half * 0.8 && ahead > long + ps * 0.35 ) walker.leap *= - 1;

						}

						walker.gone = 1.4;
						// (As fast as it takes to be out of the way by the time it's there.)
						const short = half + 0.55 - across * walker.leap, time = Math.max( 0.02, ( ahead - long ) / Math.max( ps, 1 ) * 0.8 );
						const go = Math.min( short, Math.max( JUMP, short / time ) * dt );
						if ( short > 0 ) {

							walker.offE += pn * walker.leap * go;
							walker.offN += - pe * walker.leap * go;
							jumping = true;

						}

						// Never inside the car, whatever it does.
						if ( ahead > - long && ahead < long && short > 0.5 ) { walker.offE += pn * walker.leap * ( short - go ); walker.offN -= pe * walker.leap * ( short - go ); }
						e = te + walker.offE;
						n = tn + walker.offN;

					}

				}

				if ( walker.gone > 0 ) walker.gone -= dt;
				else if ( walker.offE || walker.offN ) {

					// Back to where it was going.
					const off = Math.hypot( walker.offE, walker.offN ), left = Math.max( 0, off - 1.2 * dt ) / off;
					walker.offE = off < 0.02 ? 0 : walker.offE * left;
					walker.offN = off < 0.02 ? 0 : walker.offN * left;
					e = te + walker.offE;
					n = tn + walker.offN;

				}

				if ( walker.high === undefined && ( walker.cross && walker.mode === 'over' || Math.hypot( walker.offE, walker.offN ) > 1 ) ) near.push( walker );
				const we = e - walker.e, wn = n - walker.n, far = Math.hypot( we, wn );
				walker.speed = dt > 0 ? Math.min( 6, far / dt ) : 0;
				const face = jumping || far > 0.3 * dt && walker.gone > 0 ? Math.atan2( we, wn ) : moving && step > 1e-5 ? Math.atan2( se, sn ) : walker.face ?? walker.heading;
				walker.heading += wrap( face - walker.heading ) * Math.min( 1, dt * ( jumping ? 16 : 6 ) );
				walker.e = e;
				walker.n = n;
				walker.jumping = jumping;

			}

		},
	};
	return strollers;

}
