import { along, beside, greenLeft, track } from './roadnet.js';

// How the city's cyclists ride (cyclists.js draws them): along the bike lanes and the cycleways, and at the edge of an ordinary street from one to
// the next; round junctions, stopping for a red light, and keeping off each other's wheels. Whoever's in the player's way is out of it before they
// get there: they're quicker than any car, so nobody's ever run over.
// No drawing here, so it can be run and checked by itself (scripts/test-city-lanes.mjs).

const PACE = 5;	// m/s
const CLEAR = 1.15, JUMP = 9;	// kept clear of the player's car (m, past half its size), and how fast they swerve (m/s)
const TRACKS = 32;	// city.lanes' flag of a path that's a cycleway
// Metres of each to a cyclist, where it's busiest.
const APART = { lane: 60, path: 70, street: 700 };

const wrap = a => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < - Math.PI ? a + Math.PI * 2 : a; };

/** The city's cycleways as lines to ride: [ track ]. */
export function cyclewaysOf( city ) {

	const out = [];
	for ( const [ line, , kind, heights, , , tunnel ] of city.roads ) if ( kind === 'path' && line.length >= 4 && ! tunnel && ( city.lanes?.[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ]?.[ 3 ] ?? 0 ) & TRACKS ) out.push( track( Float32Array.from( line, v => v / 10 ), heights ? heights.map( v => v / 10 ) : null ) );
	return out;

}

/**
 * @param net roadnet.js's buildNet()
 * @param paths cyclewaysOf()'s
 * @param count how many at most, reach how far (m) from the camera they're kept
 * @param blocked( e, n ) whether a spot's in a building
 */
export function createRiders( net, paths, count, reach, blocked = () => false, random = Math.random ) {

	const riders = Array.from( { length: count }, ( _, id ) => ( { id, on: false, leg: null, d: 0, speed: 0, pace: PACE * ( 0.8 + random() * 0.45 ), e: 0, n: 0, y: null, offE: 0, offN: 0, heading: 0, gone: 0, lean: 0, still: 0, road: false } ) );
	const legs = new Map(), p = {};

	// One way along a stretch, or a cycleway: { track, kind: lane, path or street, light: its way into the junction }.
	const leg = ( key, make ) => { let found = legs.get( key ); if ( found === undefined ) legs.set( key, found = make() ); return found; };
	const legOf = ( edge, way ) => leg( `${ edge.id }:${ way }`, () => {

		if ( edge.highway || edge.tunnel || edge.length < 6 ) return null;
		const sign = way ? - 1 : 1, strip = edge.section?.find( strip => strip.kind === 'bike' && ( strip.both || strip.way === sign ) );
		let off, kind = 'lane';
		if ( strip ) off = sign * ( strip.x0 + strip.x1 ) / 2 + ( strip.both ? net.hand * ( strip.x1 - strip.x0 ) / 4 : 0 );
		else {

			// (Outside the middle of the lane at the kerb.)
			const lanes = edge.lanes[ way ];
			if ( ! lanes.length || edge.limit > 13 || edge.width < 6 ) return null;
			off = Math.min( lanes[ lanes.length - 1 ] + 0.9, edge.width / 2 - 0.6 ) * net.hand;
			kind = 'street';

		}

		const line = beside( way ? edge.back : edge.middle, off, edge.trim[ way ], edge.trim[ 1 - way ] );
		return line.length < 2 ? null : { track: line, length: line.length, kind, light: edge.ways[ way ], lift: edge.kind === 'major' ? 0.24 : 0.18 };

	} );
	const lines = paths.map( line => ( { line, back: null } ) );
	const pathLeg = ( i, way ) => leg( `p${ i }:${ way }`, () => {

		const { line } = lines[ i ];
		if ( line.length < 6 ) return null;
		let from = line;
		if ( way ) { const q = []; for ( let k = line.p.length - 2; k >= 0; k -= 2 ) q.push( line.p[ k ], line.p[ k + 1 ] ); from = track( Float32Array.from( q ), line.y ? [ ...line.y ].reverse() : null ); }
		const own = beside( from, 0.65 * net.hand );
		return { track: own, length: own.length, kind: 'path', light: null, lift: 0.14 };

	} );

	// The cycleways by where they are.
	const CELL = 60, cells = new Map();
	lines.forEach( ( { line }, i ) => {

		for ( let d = 0; d < line.length + 20; d += 20 ) {

			along( line, Math.min( d, line.length ), p );
			const key = `${ Math.floor( p.e / CELL ) },${ Math.floor( p.n / CELL ) }`;
			if ( ! cells.has( key ) ) cells.set( key, new Set() );
			cells.get( key ).add( i );

		}

	} );
	const about = ( e, n, r ) => {

		const found = [];
		for ( const edge of net.near( e, n, r ) ) for ( const way of [ 0, 1 ] ) { const one = legOf( edge, way ); if ( one ) found.push( one ); }
		const seen = new Set();
		for ( let x = Math.floor( ( e - r ) / CELL ); x <= Math.floor( ( e + r ) / CELL ); x ++ ) for ( let y = Math.floor( ( n - r ) / CELL ); y <= Math.floor( ( n + r ) / CELL ); y ++ ) for ( const i of cells.get( `${ x },${ y }` ) ?? [] ) if ( ! seen.has( i ) ) {

			seen.add( i );
			for ( const way of [ 0, 1 ] ) { const one = pathLeg( i, way ); if ( one ) found.push( one ); }

		}

		return found;

	};

	// On from the end of a leg: the way round to the start of another that leads on from there.
	const onward = from => {

		const end = along( from.track, from.length, {} ), choices = [];
		for ( const to of about( end.e, end.n, 40 ) ) {

			if ( to === from || to.turn ) continue;
			const start = along( to.track, 0, {} ), de = start.e - end.e, dn = start.n - end.n, far = Math.hypot( de, dn );
			const turn = Math.abs( wrap( Math.atan2( start.ue, start.un ) - Math.atan2( end.ue, end.un ) ) ), ahead = far < 1 ? 1 : ( de * end.ue + dn * end.un ) / far;
			if ( far > 36 || turn > 1.9 || ahead < 0.25 ) continue;
			choices.push( { to, weight: ( to.kind === 'street' ? 0.1 : 1 ) * ( 2.2 - turn ) ** 2 / ( 4 + far ) } );

		}

		let pick = random() * choices.reduce( ( sum, choice ) => sum + choice.weight, 0 );
		const choice = choices.find( ( { weight } ) => ( pick -= weight ) <= 0 ) ?? choices[ 0 ];
		if ( ! choice ) return null;
		const { to } = choice, start = along( to.track, 0, {} ), far = Math.hypot( start.e - end.e, start.n - end.n );
		if ( far < 0.8 ) return to;
		const q = [], pull = far * 0.42, y0 = end.y, y1 = start.y;
		for ( let k = 0; k <= 8; k ++ ) {

			const t = k / 8, a = ( 1 - t ) ** 3, b = 3 * t * ( 1 - t ) ** 2, c = 3 * t * t * ( 1 - t ), d = t ** 3;
			q.push( a * end.e + b * ( end.e + end.ue * pull ) + c * ( start.e - start.ue * pull ) + d * start.e, a * end.n + b * ( end.n + end.un * pull ) + c * ( start.n - start.un * pull ) + d * start.n );

		}

		const round = track( Float32Array.from( q ), y0 !== null && y1 !== null ? Array.from( { length: 9 }, ( _, k ) => y0 + ( y1 - y0 ) * k / 8 ) : null );
		return { track: round, length: round.length, kind: 'turn', turn: true, light: null, lift: ( from.lift + to.lift ) / 2, next: to, bend: Math.abs( wrap( Math.atan2( start.ue, start.un ) - Math.atan2( end.ue, end.un ) ) ) };

	};

	let choices = [], total = 0, room = 0, asked = 0, started = false, was = [ 0, 0 ];
	const measure = ( east, north ) => {

		choices = [];
		total = 0;
		for ( const one of about( east, north, reach ) ) {

			const middle = along( one.track, one.length / 2, {} );
			if ( Math.hypot( middle.e - east, middle.n - north ) > reach + one.length / 2 ) continue;
			total += Math.min( one.length, reach * 2 ) / APART[ one.kind ];
			choices.push( [ total, one ] );

		}

		room = total;

	};

	const place = ( rider, east, north, first ) => {

		const pick = random() * total, one = choices.find( ( [ upTo ] ) => upTo >= pick )?.[ 1 ];
		if ( ! one ) return;
		const d = random() * one.length;
		along( one.track, d, p );
		const far = Math.hypot( p.e - east, p.n - north );
		if ( far > reach * 0.97 || far < ( first ? 6 : reach * 0.6 ) || blocked( p.e, p.n ) || riders.some( other => other.on && Math.hypot( other.e - p.e, other.n - p.n ) < 5 ) ) return;
		Object.assign( rider, { on: true, leg: one, d, speed: rider.pace, e: p.e, n: p.n, pe: p.e, pn: p.n, y: p.y, offE: 0, offN: 0, gone: 0, heading: Math.atan2( p.ue, p.un ), lean: 0, next: null } );

	};

	return {
		riders, about, onward,
		// Those riding where the cars drive, for the cars to mind.
		near: [],
		/** @param busy 0 to 1, how many of them are out */
		update( dt, { east, north, player = null, clock = 0, busy = 1 } ) {

			this.near.length = 0;
			if ( Math.hypot( east - was[ 0 ], north - was[ 1 ] ) > 50 ) started = false, asked = 0;
			was = [ east, north ];
			if ( ( asked -= dt ) <= 0 ) measure( east, north ), asked = 2;
			const wanted = Math.min( count, Math.round( room * busy ) ), first = ! started;
			started = true;
			let pe = 0, pn = 0, ps = 0;
			if ( player ) {

				const turn = player.heading * Math.PI / 180, sign = player.speed < 0 ? - 1 : 1;
				pe = Math.sin( turn ) * sign;
				pn = Math.cos( turn ) * sign;
				ps = Math.abs( player.speed );

			}

			for ( const rider of riders ) {

				if ( ! rider.on ) {

					if ( rider.id < wanted ) for ( let k = first ? 8 : 1; k -- && ! rider.on; ) place( rider, east, north, first );
					if ( ! rider.on ) continue;

				}

				const out = Math.hypot( rider.e - east, rider.n - north );
				if ( out > reach * 1.12 || rider.id >= wanted && out > reach * 0.6 ) { rider.on = false; continue; }

				// --- along its way: slower round a bend, behind another, and to a red light ---
				const { leg: on } = rider, left = on.length - rider.d;
				let most = on.turn && on.bend > 0.6 ? Math.min( rider.pace, 3.4 ) : rider.pace;
				if ( on.light?.junction.control === 'signal' && left < 24 && greenLeft( on.light.junction, on.light.group, clock ) < 0.5 && ( left > 1.2 || rider.speed < 2.4 ) ) most = Math.min( most, left < 0.7 ? 0 : Math.sqrt( 2 * 1.8 * Math.max( 0, left - 0.6 ) ) );
				for ( const other of riders ) if ( other !== rider && other.on ) {

					const de = other.pe - rider.pe, dn = other.pn - rider.pn;
					if ( Math.abs( de ) + Math.abs( dn ) > 9 || Math.cos( other.heading - rider.heading ) < 0.5 ) continue;
					const ahead = de * Math.sin( rider.heading ) + dn * Math.cos( rider.heading ), across = de * Math.cos( rider.heading ) - dn * Math.sin( rider.heading );
					if ( ( ahead > 0.05 || Math.abs( ahead ) <= 0.05 && other.id < rider.id ) && Math.abs( across ) < 0.7 ) most = Math.min( most, Math.max( 0, other.speed + ( ahead - 2.6 ) * 1.2 ) );

				}

				rider.speed += Math.max( - 5 * dt, Math.min( 1.4 * dt, most - rider.speed ) );
				if ( rider.speed < 0.05 && most < 0.05 ) rider.speed = 0;
				rider.still = rider.speed < 0.3 ? rider.still + dt : 0;
				rider.d += rider.speed * dt;
				if ( rider.d >= on.length ) {

					const next = on.next ?? onward( on );
					if ( ! next ) {

						// (Nowhere on from here: back the way it came, unless it's out of sight.)
						if ( out > reach * 0.35 ) { rider.on = false; continue; }
						rider.d = on.length;
						rider.speed = 0;

					} else {

						rider.d -= on.length;
						rider.leg = next;

					}

				}

				along( rider.leg.track, Math.min( rider.d, rider.leg.length ), p );
				const te = p.e, tn = p.n, way = Math.atan2( p.ue, p.un );
				rider.pe = te;
				rider.pn = tn;
				rider.y = p.y;

				// --- clear of the player ---
				let e = te + rider.offE, n = tn + rider.offN, swerving = false;
				if ( player && Math.abs( player.east - e ) < 90 && Math.abs( player.north - n ) < 90 && ( rider.y === null || player.y === undefined || Math.abs( player.y - rider.y ) < 5 ) ) {

					const half = ( player.width || 2 ) / 2 + CLEAR, long = ( player.length || 4.6 ) / 2 + 1.2;
					const de = e - player.east, dn = n - player.north, ahead = de * pe + dn * pn, across = de * pn - dn * pe;
					if ( ps > 1.5 && ahead > - long && ahead < long + ps * 0.9 && Math.abs( across ) < half + 0.4 || Math.abs( ahead ) < long && Math.abs( across ) < half ) {

						if ( ! rider.leap || rider.gone <= 0 ) {

							rider.leap = across >= 0 ? 1 : - 1;
							const to = half + 0.5;
							if ( blocked( player.east + pe * ahead + pn * rider.leap * to, player.north + pn * ahead - pe * rider.leap * to ) && Math.abs( across ) < half * 0.8 && ahead > long + ps * 0.35 ) rider.leap *= - 1;

						}

						rider.gone = 1.1;
						const short = half + 0.5 - across * rider.leap, time = Math.max( 0.02, ( ahead - long ) / Math.max( ps, 1 ) * 0.8 );
						let go = Math.min( short, Math.max( JUMP, short / time ) * dt );
						// (Never inside the car, whatever it does.)
						if ( ahead > - long && ahead < long && short > 0.45 ) go = short;
						if ( short > 0 ) {

							rider.offE += pn * rider.leap * go;
							rider.offN -= pe * rider.leap * go;
							swerving = true;

						}

					}

				}

				if ( rider.gone > 0 ) rider.gone -= dt;
				else if ( rider.offE || rider.offN ) {

					// Back to its way, over a few metres of riding.
					const off = Math.hypot( rider.offE, rider.offN ), keep = off < 0.02 ? 0 : Math.max( 0, off - Math.max( 0.8, rider.speed * 0.35 ) * dt ) / off;
					rider.offE *= keep;
					rider.offN *= keep;

				}

				e = te + rider.offE;
				n = tn + rider.offN;
				const we = e - rider.e, wn = n - rider.n, far = Math.hypot( we, wn );
				// (Turned at most so far off its way: it's a bicycle, not somebody on foot.)
				const face = far > 0.3 * dt ? way + Math.max( - 0.9, Math.min( 0.9, wrap( Math.atan2( we, wn ) - way ) ) ) : way, turn = wrap( face - rider.heading ) * Math.min( 1, dt * ( swerving ? 12 : 7 ) );
				rider.heading = wrap( rider.heading + turn );
				rider.lean += ( Math.max( - 0.4, Math.min( 0.4, dt > 0 ? turn / dt * rider.speed / 9.8 : 0 ) ) - rider.lean ) * Math.min( 1, dt * 5 );
				rider.e = e;
				rider.n = n;
				rider.rolled = Math.min( far, 0.5 );
				if ( rider.leg.kind === 'street' || rider.leg.turn || Math.hypot( rider.offE, rider.offN ) > 1 ) this.near.push( rider );

			}

		},
	};

}
