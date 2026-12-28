// Container docks, wherever the world map has one: its ground stacked with containers (district.js), and along the quay the ship-to-shore cranes
// and ships made for Vancouver's docks (scripts/blender/portkit.py). Only the ground is on the map: the quay is found from it, where one side of it runs
// straight along deep enough water, and how many cranes stand on it, and where, is made up from its length.

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
const area2 = ring => { let sum = 0; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) sum += ring[ j ][ 0 ] * ring[ i ][ 1 ] - ring[ i ][ 0 ] * ring[ j ][ 1 ]; return sum / 2; };
const hash = text => { let h = 2166136261; for ( const c of String( text ) ) h = Math.imul( h ^ c.charCodeAt( 0 ), 16777619 ); return h >>> 0; };
const inside = ( ring, x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const a = ring[ i ], b = ring[ j ]; if ( ( a[ 1 ] > y ) !== ( b[ 1 ] > y ) && x < ( b[ 0 ] - a[ 0 ] ) * ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] ) + a[ 0 ] ) hit = ! hit; } return hit; };

// The firms that run container docks, for the ones the map says no more of than their name.
const FIRMS = /\b(DP World|APMT?|Eurogate|HHLA|ECT|MPET|TraPac|Hutchison|Hutchinson|SICTL|Everport)\b/i;

/** Whether a piece of the map's ground is a dock for containers (and not a yard inland where empty ones are kept). */
export function isContainerDock( p ) {

	if ( ! /^(industrial|port)$/.test( p.class ) ) return false;
	const tags = tagsOf( p ), name = `${ p[ '@name' ] ?? '' } ${ tags.name ?? '' } ${ tags.official_name ?? '' }`;
	if ( tags.industrial === 'depot' || tags.depot || /\b(depot|depots)\b/i.test( name ) ) return false;
	return tags.man_made === 'container_terminal' || /container/.test( `${ tags.cargo ?? '' } ${ tags[ 'seamark:harbour:category' ] ?? '' }` ) || tags[ 'cargo:container' ] === 'yes' || /container/i.test( name ) && /terminal|port|dock|hafen|berth|kai|quay/i.test( name + tags.industrial ) || FIRMS.test( name + ' ' + ( tags.operator ?? '' ) ) && /port|terminal/.test( `${ tags.industrial ?? '' } ${ name.toLowerCase() }` );

}

const SHIP = { long: 264, beam: 33 }, STEP = 15, MOST = 24;
const LIVERY = [ [ 'port-crane', 'port-crane-up' ], [ 'port-crane-white', 'port-crane-white-up' ], [ 'port-crane-blue', 'port-crane-blue' ] ];
const SHIPS = [ 'port-ship-pale', 'port-ship-black', 'port-ship-blue' ];

// The straight quays round some ground: { x, y (one end), dir, long }, the water on the left of `dir`.
export function quaysOf( pieces, { wet, half } ) {

	const shore = [];
	for ( const ring of pieces ) {

		const turn = area2( ring ) > 0 ? 1 : - 1;
		for ( let i = 0; i < ring.length; i ++ ) {

			// (Round the ground against the clock, its outside is on the right: so the other way, for it to be on the left.)
			const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			if ( l < 4 ) continue;
			const dx = - turn * ( b[ 0 ] - a[ 0 ] ) / l, dy = - turn * ( b[ 1 ] - a[ 1 ] ) / l, nx = - dy, ny = dx;
			for ( let d = Math.min( STEP, l ) / 2; d < l; d += STEP ) {

				const x = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * d / l, y = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * d / l;
				if ( Math.abs( x ) > half || Math.abs( y ) > half ) continue;
				for ( let s = - 40; s < 60; s += 3 ) if ( ! wet( x + nx * s, y + ny * s ) && wet( x + nx * ( s + 3 ), y + ny * ( s + 3 ) ) ) {

					// (Water wide enough for a ship to lie in.)
					if ( [ 12, 24, 36, 50 ].every( more => wet( x + nx * ( s + more ), y + ny * ( s + more ) ) ) ) shore.push( { x: x + nx * ( s + 1.5 ), y: y + ny * ( s + 1.5 ), dx, dy, l } );
					break;

				}

			}

		}

	}

	const quays = [];
	let left = shore;
	for ( let round = 0; round < 8 && left.length > 8; round ++ ) {

		// The straight line the most of the shore lies on, from a spot of it and the way the ground's edge runs there.
		let best = null;
		for ( let k = 0; k < left.length; k += Math.max( 1, Math.floor( left.length / 60 ) ) ) {

			const o = left[ k ], on = left.filter( q => q.dx * o.dx + q.dy * o.dy > 0.97 && Math.abs( ( q.x - o.x ) * - o.dy + ( q.y - o.y ) * o.dx ) < 9 );
			if ( ! best || on.length > best.on.length ) best = { o, on };

		}

		const { o, on } = best, along = on.map( q => ( { q, u: ( q.x - o.x ) * o.dx + ( q.y - o.y ) * o.dy, v: ( q.x - o.x ) * - o.dy + ( q.y - o.y ) * o.dx } ) ).sort( ( a, b ) => a.u - b.u );
		left = left.filter( q => ! on.includes( q ) );
		for ( let i = 0, from = 0; i < along.length; i ++ ) {

			if ( i + 1 < along.length && along[ i + 1 ].u - along[ i ].u < STEP * 4 ) continue;
			const run = along.slice( from, i + 1 ), long = run.at( - 1 ).u - run[ 0 ].u;
			from = i + 1;
			if ( long < 170 || run.length < long / STEP * 0.6 ) continue;
			// (Straightened by its own two halves.)
			const mean = list => [ list.reduce( ( s, q ) => s + q.u, 0 ) / list.length, list.reduce( ( s, q ) => s + q.v, 0 ) / list.length ], cut = run.length >> 1, [ u0, v0 ] = mean( run.slice( 0, cut ) ), [ u1, v1 ] = mean( run.slice( cut ) );
			const slope = ( v1 - v0 ) / ( u1 - u0 ), size = Math.hypot( 1, slope ), dir = [ ( o.dx - slope * o.dy ) / size, ( o.dy + slope * o.dx ) / size ], start = v0 + ( run[ 0 ].u - u0 ) * slope;
			quays.push( { x: o.x + o.dx * run[ 0 ].u - o.dy * start, y: o.y + o.dy * run[ 0 ].u + o.dx * start, dir, long } );

		}

	}

	return quays;

}

/**
 * @param uses the map's land_use: [ kind of shape, ring (m), properties ]
 * @param half the square's half side (m); wet( east, north ); free( east, north ): whether nothing of a landmark's own is there
 * @return { grounds: [ each dock's rings (m) ], industrial: [ [ ring (dm), 'containers', the way its rows run (rad) ] ], cranes: [ the cranes' rails, a ring (dm) ], docks: [ { id, at, heading, size, parts } ] (as landmarks.js takes them) }
 */
export function planDocks( uses, { half, wet, free = () => true } ) {

	const whole = new Map();
	for ( const [ type, ring, p ] of uses ?? [] ) {

		if ( type !== 3 || ring.length < 3 || ! isContainerDock( p ) ) continue;
		const key = p.id ?? `${ ring[ 0 ] }`, one = whole.get( key );
		if ( one ) one.pieces.push( ring ); else whole.set( key, { key, pieces: [ ring ] } );

	}

	// (A port's ground round the docks' own, each mapped by itself: the docks'.)
	const all = [ ...whole.values() ].map( one => ( { ...one, area: one.pieces.reduce( ( sum, ring ) => sum + Math.abs( area2( ring ) ), 0 ) } ) ).sort( ( a, b ) => a.area - b.area ), kept = [];
	const middle = ring => [ ring.reduce( ( s, q ) => s + q[ 0 ], 0 ) / ring.length, ring.reduce( ( s, q ) => s + q[ 1 ], 0 ) / ring.length ];
	for ( const one of all ) if ( one.area > 15000 && ! kept.some( other => one.pieces.some( ring => inside( ring, ...middle( other.pieces[ 0 ] ) ) ) ) ) kept.push( one );
	const industrial = [], cranes = [], docks = [], taken = [], along = [];
	for ( const { key, pieces } of kept ) {

		const pick = hash( key ), quays = quaysOf( pieces, { wet, half } ).sort( ( a, b ) => b.long - a.long );
		// The rows run along the longest quay; with none (or none in this square), along the longest side.
		let way = quays.length ? Math.atan2( quays[ 0 ].dir[ 1 ], quays[ 0 ].dir[ 0 ] ) : null;
		if ( way === null ) { let most = 0; for ( const ring of pieces ) for ( let i = 0; i < ring.length; i ++ ) { const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); if ( l > most ) { most = l; way = Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ); } } }
		for ( const ring of pieces ) if ( ring.some( ( [ x, y ] ) => Math.abs( x ) < half && Math.abs( y ) < half ) ) industrial.push( [ ring.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] ), 'containers', Math.round( way * 1e4 ) / 1e4 ] );
		// (A short end of a dock with a real quay has nothing alongside.)
		along.push( ...quays.filter( quay => quay.long > 280 || quay === quays[ 0 ] ).map( quay => ( { ...quay, pick } ) ) );

	}

	// The longest quays first: there are only so many cranes to a square.
	const wanted = long => Math.min( 8, Math.max( 2, Math.round( long / 125 ) ) ), share = Math.min( 1, MOST / along.reduce( ( sum, quay ) => sum + wanted( quay.long ), 0 ) );
	let standing = 0;
	for ( const [ n, { x, y, dir: [ dx, dy ], long, pick } ] of along.sort( ( a, b ) => b.long - a.long ).entries() ) {

		// ( u along the quay, v out over the water )
		const spot = ( u, v ) => [ x + dx * u - dy * v, y + dy * u + dx * v ];
		if ( ! [ 0.1, 0.5, 0.9 ].every( t => free( ...spot( long * t, - 20 ) ) && free( ...spot( long * t, 20 ) ) ) ) continue;
		const parts = [], berths = [], room = Math.min( 3, Math.floor( ( long + 60 ) / ( SHIP.long + 30 ) ) );
		for ( let k = 0; k < room; k ++ ) {

			const u = long * ( k + 0.5 ) / room;
			if ( ( pick + n * 3 + k ) % 4 === 3 && berths.length ) continue;
			// (Clear water under all of her, and no other ship.)
			const at = spot( u, SHIP.beam / 2 + 3 );
			if ( ! [ - 0.52, - 0.3, 0, 0.3, 0.52 ].every( t => [ 8, SHIP.beam + 8 ].every( v => wet( ...spot( u + SHIP.long * t, v ) ) ) ) || taken.some( q => Math.hypot( q[ 0 ] - at[ 0 ], q[ 1 ] - at[ 1 ] ) < SHIP.long ) ) continue;
			taken.push( at );
			berths.push( u );
			parts.push( [ SHIPS[ ( pick + n + k ) % 3 ], Math.round( u - long / 2 ), - Math.round( SHIP.beam / 2 + 3 ), 0, 0 ] );

		}

		// Cranes: at work over a ship, their arms up elsewhere.
		const count = Math.min( MOST - standing, Math.max( 2, Math.round( wanted( long ) * share ) ) ), [ down, up ] = LIVERY[ pick % 3 ];
		for ( let k = 0; k < count; k ++ ) {

			const u = 25 + ( long - 50 ) * ( k + 0.5 ) / count + ( ( pick >> k * 3 & 7 ) - 3.5 ) * Math.max( 0, Math.min( 5, ( long / count - 32 ) / 8 ) );
			if ( wet( ...spot( u, - 17 ) ) ) continue;
			parts.push( [ berths.some( b => Math.abs( b - u ) < SHIP.long * 0.4 ) ? down : up, Math.round( u - long / 2 ), 17, - 90 ] );
			standing ++;

		}

		cranes.push( [ [ - 5, - 2 ], [ long + 5, - 2 ], [ long + 5, - 40 ], [ - 5, - 40 ] ].flatMap( q => spot( ...q ).map( v => Math.round( v * 10 ) ) ) );
		if ( parts.length ) docks.push( { id: 'dock', code: true, at: spot( long / 2, 0 ).map( v => Math.round( v * 10 ) / 10 ), heading: Math.round( ( Math.atan2( dx, dy ) * 180 / Math.PI + 360 ) % 360 * 100 ) / 100, size: [ 60, Math.round( long ) ], parts } );

	}

	return { industrial, cranes, docks, grounds: kept.map( one => one.pieces ) };

}

// How high a quay by the sea stands (m), and how far round a dock's ground is level with it, then runs out to what was there.
const QUAY = 3.5, ROOM = 18, EASE = 45;

/** Levels the docks' ground: height maps have the stacks, cranes and ships in it, as hills. Answers how many spots it moved. */
export function levelDocks( grounds, { heights, columns, rows, spacing, half, wet = () => false } ) {

	const share = new Float32Array( heights.length ), level = new Float32Array( heights.length );
	for ( const pieces of grounds ) {

		const own = [], on = [], far = ROOM + EASE;
		for ( const ring of pieces ) {

			let x0 = Infinity, x1 = - Infinity, y0 = Infinity, y1 = - Infinity;
			for ( const [ x, y ] of ring ) { x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
			const c0 = Math.max( 0, Math.floor( ( x0 - far + half ) / spacing ) ), c1 = Math.min( columns - 1, Math.ceil( ( x1 + far + half ) / spacing ) ), r0 = Math.max( 0, Math.floor( ( half - y1 - far ) / spacing ) ), r1 = Math.min( rows - 1, Math.ceil( ( half - y0 + far ) / spacing ) );
			const sides = ring.map( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ]; return [ a[ 0 ], a[ 1 ], dx, dy, dx * dx + dy * dy || 1 ]; } );
			for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) {

				const i = r * columns + c, x = c * spacing - half, y = half - r * spacing;
				if ( wet( i ) ) continue;
				if ( inside( ring, x, y ) ) { on.push( i ); own.push( [ i, 1 ] ); continue; }
				let near = far * far;
				for ( const [ ax, ay, dx, dy, l ] of sides ) { const t = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / l ) ), ex = ax + dx * t - x, ey = ay + dy * t - y; near = Math.min( near, ex * ex + ey * ey ); }
				near = Math.sqrt( near );
				if ( near < far ) own.push( [ i, Math.min( 1, ( far - near ) / EASE ) ] );

			}

		}

		if ( on.length < 6 ) continue;
		const low = on.map( i => heights[ i ] ).sort( ( a, b ) => a - b ), sea = low[ low.length >> 1 ] < 12;
		for ( const [ i, much ] of own ) {

			// (By the sea all docks are one height, so the next square's goes on level; up a river as high as its own low ground, and as it was at the square's edge.)
			const rim = sea ? 1 : Math.max( 0, Math.min( 1, ( half - Math.max( Math.abs( i % columns * spacing - half ), Math.abs( half - Math.floor( i / columns ) * spacing ) ) ) / spacing / 2 ) );
			if ( much * rim > share[ i ] ) { share[ i ] = much * rim; level[ i ] = sea ? QUAY : low[ low.length >> 2 ]; }

		}

	}

	let cells = 0;
	for ( let i = 0; i < share.length; i ++ ) if ( share[ i ] ) { heights[ i ] += ( level[ i ] - heights[ i ] ) * share[ i ]; cells ++; }
	return cells;

}
