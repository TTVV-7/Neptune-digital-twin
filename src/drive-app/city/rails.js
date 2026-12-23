import { along, lightOf, track } from './roadnet.js';

// How the city's trains and streetcars run (trains.js draws them): a train to and fro along its
// line, closing the level crossings ahead of it; streetcars along theirs with the traffic, by the
// same lights, behind whatever's in front of them. All of them stop for whoever's on the track.
// No drawing here, so it can be run and checked by itself (scripts/test-city-traffic.mjs).

const FAST = { rail: 11, tram: 9 }, PICK_UP = 0.8, BRAKE = 1.3;
// How near its track (m) something has to be to stop for.
const HALF = { rail: 2.3, tram: 2 };
// How long before a train a level crossing closes (s).
const WARN = 8;

const between = ( a, b ) => Math.abs( Math.atan2( Math.sin( b - a ), Math.cos( b - a ) ) );

/**
 * Which pieces of track run along in a street: a streetcar's, whatever the map calls them.
 * @param lines tracks, roads the city's ([ line, width, kind ]): [ east, north, ... ] in dm
 */
export function inStreet( lines, roads ) {

	const cells = new Map(), C = 80, at = {};
	const each = ( line, step, see ) => { const t = track( Float32Array.from( line ) ); for ( let d = step / 2; d < t.length; d += step ) { along( t, d, at ); see( at.e, at.n, at.ue, at.un ); } };
	if ( lines.length ) for ( const [ line, width, kind ] of roads ) if ( kind !== 'path' && line.length >= 4 ) each( line, 40, ( e, n, ue, un ) => {

		const k = `${ Math.floor( e / C ) },${ Math.floor( n / C ) }`;
		if ( ! cells.has( k ) ) cells.set( k, [] );
		cells.get( k ).push( [ e, n, ue, un, width * 5 ] );

	} );
	return lines.map( line => {

		let on = 0, all = 0;
		each( line, 50, ( e, n, ue, un ) => {

			all ++;
			for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const o of cells.get( `${ Math.floor( e / C ) + dx },${ Math.floor( n / C ) + dy }` ) ?? [] ) {

				const de = o[ 0 ] - e, dn = o[ 1 ] - n;
				if ( Math.abs( ue * o[ 2 ] + un * o[ 3 ] ) > 0.95 && Math.abs( de * o[ 3 ] - dn * o[ 2 ] ) < o[ 4 ] - 5 && Math.abs( de * o[ 2 ] + dn * o[ 3 ] ) < 25 ) { on ++; return; }

			}

		} );
		return all > 0 && on / all > 0.4;

	} );

}

/**
 * A map's pieces of track joined up into lines as long as they run on straight from each other.
 * @param lines [ east, north, ... ] in dm; oneway: joined only the way they're drawn (streetcars')
 */
export function joinTracks( lines, oneway = false ) {

	const pieces = lines.map( line => Array.from( line, v => v / 10 ) ).filter( p => p.length >= 4 && Math.hypot( p[ p.length - 2 ] - p[ 0 ], p[ p.length - 1 ] - p[ 1 ] ) > 1 );
	const cells = new Map(), key = ( e, n ) => `${ Math.floor( e / 4 ) },${ Math.floor( n / 4 ) }`;
	pieces.forEach( ( p, id ) => { for ( const end of [ 0, 1 ] ) {

		const k = key( p[ end ? p.length - 2 : 0 ], p[ end ? p.length - 1 : 1 ] );
		if ( ! cells.has( k ) ) cells.set( k, [] );
		cells.get( k ).push( [ id, end ] );

	} } );
	const used = new Set(), size = p => { let sum = 0; for ( let i = 2; i < p.length; i += 2 ) sum += Math.hypot( p[ i ] - p[ i - 2 ], p[ i + 1 ] - p[ i - 1 ] ); return sum; };
	// The way a line runs at its end, or back out of its start.
	const outward = ( p, end ) => {

		const e = p[ end ? p.length - 2 : 0 ], n = p[ end ? p.length - 1 : 1 ];
		for ( let i = end ? p.length - 4 : 2; i >= 0 && i < p.length; i += end ? - 2 : 2 ) if ( Math.hypot( e - p[ i ], n - p[ i + 1 ] ) > 4 || i === 0 || i === p.length - 2 ) return Math.atan2( e - p[ i ], n - p[ i + 1 ] );
		return 0;

	};

	const turned = p => { const out = []; for ( let i = p.length - 2; i >= 0; i -= 2 ) out.push( p[ i ], p[ i + 1 ] ); return out; };
	const next = ( p, end ) => {

		const e = p[ end ? p.length - 2 : 0 ], n = p[ end ? p.length - 1 : 1 ], way = outward( p, end );
		let best = null, least = 0.5;
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const [ id, other ] of cells.get( key( e + dx * 4, n + dy * 4 ) ) ?? [] ) {

			if ( used.has( id ) || oneway && other === end ) continue;
			const q = pieces[ id ], far = Math.hypot( q[ other ? q.length - 2 : 0 ] - e, q[ other ? q.length - 1 : 1 ] - n );
			if ( far > 2.5 ) continue;
			const bend = between( way, outward( q, other ) + Math.PI ) + far * 0.05;
			if ( bend < least ) least = bend, best = [ id, other ];

		}

		return best;

	};

	const out = [];
	for ( const id of pieces.keys() ) {

		if ( used.has( id ) ) continue;
		used.add( id );
		let line = pieces[ id ];
		for ( const end of [ 1, 0 ] ) for ( let found; ( found = next( line, end ) ); ) {

			used.add( found[ 0 ] );
			let more = pieces[ found[ 0 ] ];
			if ( found[ 1 ] === end ) more = turned( more );
			line = end ? [ ...line, ...more.slice( 2 ) ] : [ ...more.slice( 0, - 2 ), ...line ];

		}

		out.push( line );

	}

	return out.map( line => [ size( line ), line ] ).sort( ( a, b ) => b[ 0 ] - a[ 0 ] ).map( ( [ , line ] ) => line );

}

/**
 * @param net roadnet.js's streets
 * @param rails, trams the city's tracks ([ east, north, ... ] in dm)
 * @param sets { rail, tram }: the cars of a train and of a streetcar, front to back: [ { name, length } ]
 * @param own what else runs on some of the streetcars' lines (streetcars.js): { kindAt( e, n ) => name or null, run: { name: { fast, every } } },
 *            its cars in `sets` by that name
 * @param blocked( e, n ) whether a train can't be there (a building)
 */
export function createRails( net, { rails = [], trams = [], sets, own = null, blocked = () => false, random = Math.random } ) {

	const lines = [], taken = new Map(), at = {}, back = {};
	const cell = ( e, n ) => `${ Math.floor( e / 3 ) },${ Math.floor( n / 3 ) }`;
	const lengthOf = cars => cars.reduce( ( sum, car ) => sum + car.length, 0 );
	// A streetcar's lines come in pairs. Where the other way's track is on the right they drive on the
	// left there, and the traffic here drives on the right: they run the other way along it (or, where it
	// drives on the left, where the other way's track is on the left).
	let left = 0, right = 0;
	if ( trams.length ) {

		const spots = new Map();
		const steps = line => { const t = track( Float32Array.from( line, v => v / 10 ) ), out = []; for ( let d = 2; d < t.length; d += 6 ) { along( t, d, at ); out.push( [ at.e, at.n, at.ue, at.un ] ); } return out; };
		const all = trams.map( steps );
		for ( const list of all ) for ( const s of list ) { const k = `${ Math.floor( s[ 0 ] / 6 ) },${ Math.floor( s[ 1 ] / 6 ) }`; if ( ! spots.has( k ) ) spots.set( k, [] ); spots.get( k ).push( s ); }
		for ( const list of all ) for ( const [ e, n, ue, un ] of list ) for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const o of spots.get( `${ Math.floor( e / 6 ) + dx },${ Math.floor( n / 6 ) + dy }` ) ?? [] ) {

			const de = o[ 0 ] - e, dn = o[ 1 ] - n, across = de * un - dn * ue;
			if ( ue * o[ 2 ] + un * o[ 3 ] > - 0.9 || Math.abs( de * ue + dn * un ) > 3 || Math.abs( across ) < 2 || Math.abs( across ) > 6 ) continue;
			if ( across > 0 ) right ++; else left ++;

		}

	}

	const flip = ( net.hand ?? 1 ) > 0 ? right > left * 1.5 : left > right * 1.5;
	for ( const kind of [ 'rail', 'tram' ] ) {

		const source = kind === 'rail' ? rails : flip ? trams.map( line => { const out = []; for ( let i = line.length - 2; i >= 0; i -= 2 ) out.push( line[ i ], line[ i + 1 ] ); return out; } ) : trams;
		for ( const p of joinTracks( source, kind === 'tram' ) ) {

			const way = track( Float32Array.from( p ) );
			// (What runs on most of it.)
			let make = kind;
			if ( own && kind === 'tram' ) {

				const count = {};
				for ( let d = 0; d < way.length; d += 15 ) { along( way, d, at ); const name = own.kindAt( at.e, at.n ) ?? kind; count[ name ] = ( count[ name ] ?? 0 ) + 1; }
				make = Object.keys( count ).sort( ( a, b ) => count[ b ] - count[ a ] )[ 0 ] ?? kind;

			}

			const long = lengthOf( sets[ make ] );
			if ( way.length < long + ( kind === 'rail' ? 140 : 90 ) ) continue;
			// (Trains only where no other runs: two lines through the same switches are one's.)
			let clear = true;
			const cells = new Set();
			for ( let d = 0; d < way.length && clear; d += 3 ) {

				along( way, d, at );
				if ( kind === 'rail' && taken.has( cell( at.e, at.n ) ) ) clear = false;
				cells.add( cell( at.e, at.n ) );

			}

			if ( ! clear ) continue;
			let hidden = 0;
			for ( let d = 0; d < way.length; d += 20 ) { along( way, d, at ); if ( blocked( at.e, at.n ) ) hidden ++; }
			if ( hidden * 20 > way.length * 0.15 && kind === 'rail' ) continue;
			if ( kind === 'rail' ) for ( const k of cells ) taken.set( k, true );
			const line = { kind, make, way, crossings: [], lights: [], box: [ Infinity, Infinity, - Infinity, - Infinity ], near: false };
			for ( let i = 0; i < way.p.length; i += 2 ) line.box = [ Math.min( line.box[ 0 ], way.p[ i ] ), Math.min( line.box[ 1 ], way.p[ i + 1 ] ), Math.max( line.box[ 2 ], way.p[ i ] ), Math.max( line.box[ 3 ], way.p[ i + 1 ] ) ];
			if ( kind === 'rail' ) {

				// Where streets cross it: the spots on the track within the street, a run at a time.
				let last = null;
				for ( let d = 0; d < way.length; d += 2 ) {

					along( way, d, at );
					const spot = net.nearest( at.e, at.n, 12, edge => ! edge.bridge && ! edge.tunnel );
					if ( ! spot || Math.abs( spot.off ) > spot.edge.width / 2 + 2.6 ) continue;
					if ( ! last || d - last.to > 6 ) line.crossings.push( last = { from: d, to: d, spots: [], shut: false } );
					last.to = d;
					last.spots.push( at.e, at.n );

				}

			} else {

				// The lights it comes to.
				let was = null;
				for ( let d = 0; d < way.length; d += 3 ) {

					along( way, d, at );
					let found = null;
					for ( const junction of net.junctions ) if ( junction.control === 'signal' && Math.abs( junction.e - at.e ) < 30 && Math.hypot( junction.e - at.e, junction.n - at.n ) < junction.width / 2 + 5 ) { found = junction; break; }
					if ( found && found !== was ) line.lights.push( { d: d - 1.5, junction: found, group: Math.abs( Math.cos( Math.atan2( at.ue, at.un ) - found.axis ) ) > 0.707 ? 0 : 1 } );
					was = found ?? ( was && Math.hypot( was.e - at.e, was.n - at.n ) < was.width / 2 + 14 ? was : null );

				}

			}

			lines.push( line );

		}

	}

	const trains = [];
	let running = 0;
	for ( const line of lines ) {

		// (Of a yard's many tracks a few have a train standing on them, the long lines one that runs.)
		const standing = line.kind === 'rail' && ( line.way.length < 320 || running ++ >= 12 );
		if ( standing && random() > 0.22 ) continue;
		const cars = sets[ line.make ], long = lengthOf( cars ), every = own?.run[ line.make ]?.every ?? 420;
		const many = line.kind === 'rail' ? 1 : Math.max( 1, Math.min( 5, Math.floor( line.way.length / every ) ) );
		for ( let k = 0; k < many; k ++ ) {

			const room = line.way.length - long;
			trains.push( { id: trains.length, line, kind: line.kind, make: line.make, fast: own?.run[ line.make ]?.fast ?? FAST[ line.kind ], standing, long, d: long + room * ( ( k + 0.2 + random() * 0.6 ) / many ), dir: 1, speed: 0, wait: 0, held: 0, near: false, cars: cars.map( car => ( { ...car, e: 0, n: 0, y: 0, heading: 0, pitch: 0 } ) ) } );

		}

	}

	const near = [], bars = [], heads = [];
	return {
		lines, trains,
		// Streetcars, for the traffic to keep behind; shut level crossings; and what's coming, for
		// people crossing.
		near, bars, heads,
		barred: ( e, n ) => bars.some( bar => Math.hypot( bar.e - e, bar.n - n ) < bar.r ),
		update( dt, { east, north, reach = 500, clock = 0, cars = [], player = null, folk = [] } ) {

			near.length = bars.length = heads.length = 0;
			for ( const line of lines ) {

				const [ x0, y0, x1, y1 ] = line.box;
				line.near = east > x0 - reach && east < x1 + reach && north > y0 - reach && north < y1 + reach;
				for ( const crossing of line.crossings ) crossing.shut = false;

			}

			for ( const train of trains ) {

				const { line, kind, long } = train, { way } = line;
				train.near = line.near;
				if ( ! line.near ) continue;
				const half = HALF[ kind ], front = train.dir > 0 ? train.d : train.d - long;
				// How far it can go: its line's end, a red light, whoever's on the track.
				let room = train.dir > 0 ? way.length - front - 1 : front - 1;
				if ( kind === 'tram' ) for ( const light of line.lights ) {

					const gap = light.d - train.d;
					if ( gap > - 1.5 && gap < 60 && lightOf( light.junction, light.group, clock ) !== 'green' && ( gap > train.speed * train.speed / ( 2 * 2.2 ) || train.speed < 1 ) ) room = Math.min( room, Math.max( 0, gap - 0.5 ) );

				}

				const see = train.speed * train.speed / ( 2 * BRAKE ) + 9;
				along( way, Math.max( 0, Math.min( way.length, front ) ), at );
				const he = at.e, hn = at.n;
				if ( Math.hypot( he - east, hn - north ) < 320 ) {

					const things = [];
					const add = ( e, n, r ) => { if ( Math.abs( e - he ) < see + 14 && Math.abs( n - hn ) < see + 14 ) things.push( e, n, r ); };
					if ( player ) add( player.east, player.north, 1.4 );
					for ( const car of cars ) if ( car.on ) for ( const s of car.length > 6 ? [ - 1, 0, 1 ] : [ - 0.6, 0.6 ] ) add( car.e + Math.sin( car.heading ) * s * ( car.length / 2 - 0.8 ), car.n + Math.cos( car.heading ) * s * ( car.length / 2 - 0.8 ), 0.7 );
					for ( const walker of folk ) add( walker.e, walker.n, 0.4 );
					for ( const other of trains ) if ( other !== train && other.near ) for ( const car of other.cars ) for ( const s of [ - 0.45, 0, 0.45 ] ) add( car.e + Math.sin( car.heading ) * s * car.length, car.n + Math.cos( car.heading ) * s * car.length, 1 );
					if ( things.length ) scan: for ( let d = 0.8; d < Math.min( see, room ); d += 1.6 ) {

						const s = front + train.dir * d;
						if ( s < 0 || s > way.length ) break;
						along( way, s, at );
						for ( let i = 0; i < things.length; i += 3 ) if ( Math.hypot( things[ i ] - at.e, things[ i + 1 ] - at.n ) < half - 0.6 + things[ i + 2 ] ) { room = Math.min( room, Math.max( 0, d - 3 ) ); break scan; }

					}

				}

				const end = train.dir > 0 ? way.length - front < 2 : front < 2;
				const want = Math.min( train.fast, Math.sqrt( 2 * BRAKE * Math.max( 0, room - 0.4 ) ) );
				if ( train.standing ) train.speed = 0;
				else if ( want >= train.speed ) train.speed = Math.min( want, train.speed + PICK_UP * dt );
				else train.speed = Math.max( want, train.speed - ( BRAKE * 1.6 + ( room < 4 ? 4 : 0 ) ) * dt );
				if ( room < 0.4 ) train.speed = 0;
				train.d += train.dir * train.speed * dt;
				train.held = train.speed < 0.1 && ! end ? train.held + dt : 0;
				// At the end: a train waits and goes back; a streetcar comes round again from the start,
				// once neither end's in sight.
				if ( end && ! train.standing ) {

					train.wait += dt;
					if ( kind === 'rail' ) { if ( train.wait > 14 ) train.wait = 0, train.dir *= - 1; }
					else if ( train.wait > 4 ) {

						along( way, long / 2, back );
						const away = Math.hypot( he - east, hn - north ), there = Math.hypot( back.e - east, back.n - north );
						if ( away > 130 && there > 130 && ! trains.some( other => other !== train && other.line === line && other.d < long * 2 + 10 ) ) train.d = long + 1, train.wait = 0, train.speed = 0;

					}

				}

				// Its cars, each standing on the track by its two bogies.
				let s = train.d;
				for ( const car of train.cars ) {

					const sit = car.length * 0.33;
					along( way, Math.max( 0, s - car.length / 2 + sit ), at );
					along( way, Math.max( 0, s - car.length / 2 - sit ), back );
					car.e = ( at.e + back.e ) / 2;
					car.n = ( at.n + back.n ) / 2;
					car.heading = Math.atan2( at.e - back.e, at.n - back.n );
					car.fe = at.e; car.fn = at.n; car.be = back.e; car.bn = back.n;
					s -= car.length;

				}

				if ( kind === 'tram' ) {

					for ( const car of train.cars ) for ( const t of [ - 0.4, - 0.13, 0.13, 0.4 ] ) near.push( { e: car.e + Math.sin( car.heading ) * t * car.length, n: car.n + Math.cos( car.heading ) * t * car.length, r: 1.25 } );
					heads.push( { on: true, e: he, n: hn, heading: train.cars[ 0 ].heading, speed: train.speed } );

				} else if ( ! train.standing ) for ( const crossing of line.crossings ) {

					const lead = train.speed * WARN + 8, low = train.d - long - ( train.dir < 0 ? lead : 5 ), high = train.d + ( train.dir > 0 ? lead : 5 );
					if ( crossing.to < low || crossing.from > high || crossing.shut ) continue;
					crossing.shut = true;
					for ( let i = 0; i < crossing.spots.length; i += 2 ) bars.push( { e: crossing.spots[ i ], n: crossing.spots[ i + 1 ], r: 3, bar: true } );

				}

			}

		},
	};

}
