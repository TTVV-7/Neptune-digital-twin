// What's under a city, worked out from the open map (place.js for a place built in the browser,
// scripts/make-under.mjs for a listed city): how deep its road tunnels and its subway run, the ramps
// down to them on the streets that lead in, the stations, and a way down into each from the street.
//
// The map says only which stretches are tunnels, never how deep. Here a tunnel lies under whatever
// is over it with room for its roof, or straight through a hill from mouth to mouth, whichever is
// lower, and never steeper than a road or a railway is. Where there's no hill at its mouth the ramp
// down is made on the street before it, in an open cut (tunnels.js), back to the first junction.
// Plain JS, positions in metres, so it's tested in node (scripts/test-city-underground.mjs).

export const HIGH = { road: 5.4, path: 2.9, rail: 5, stair: 3.1, hall: 5.8 };	// m from the floor to the roof
export const SLAB = 0.5;	// the least ground over a roof
const GRADES = { road: [ 0.07, 0.1, 0.14 ], path: [ 0.12, 0.2 ], rail: [ 0.05, 0.09, 0.13 ] };
const APPROACH = { road: 150, path: 40, rail: 160 };	// how far back from a mouth its ramp may begin
const RAIL_DEPTH = { 1: 9.6, 2: 15.9, 3: 22.2, 4: 28.5 };	// by the map's level under the ground (a station's fits between two)
const STEP = 5;
export const PLATFORM = 0.95, TRACK = 1.75;	// a platform's height, and how near a track's middle it comes
const HALL = 44, SIDE = 4.4;	// half a station's length, and each platform's width
export const STAIR = 5;

const C = 32;
const cellOf = ( x, y ) => ( Math.floor( x / C ) + 32768 ) * 65536 + Math.floor( y / C ) + 32768;

function dense( line, step ) {

	const out = [ line[ 0 ] ];
	for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], n = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / step ) );
		for ( let k = 1; k < n; k ++ ) out.push( [ ax + ( bx - ax ) * k / n, ay + ( by - ay ) * k / n ] );
		out.push( line[ i ] );

	}

	return out;

}

// The nearest first (a binary heap of [ cost, node ]).
class Heap {

	constructor() { this.a = []; }
	get size() { return this.a.length; }
	push( v ) {

		const a = this.a;
		let i = a.push( v ) - 1;
		while ( i ) { const p = i - 1 >> 1; if ( a[ p ][ 0 ] <= v[ 0 ] ) break; a[ i ] = a[ p ]; i = p; }
		a[ i ] = v;

	}
	pop() {

		const a = this.a, top = a[ 0 ], v = a.pop();
		if ( ! a.length ) return top;
		let i = 0;
		for ( ;; ) { let c = i * 2 + 1; if ( c >= a.length ) break; if ( c + 1 < a.length && a[ c + 1 ][ 0 ] < a[ c ][ 0 ] ) c ++; if ( a[ c ][ 0 ] >= v[ 0 ] ) break; a[ i ] = a[ c ]; i = c; }
		a[ i ] = v;
		return top;

	}

}

// Whether a spot's on a street or in a building.
function finder( streets, buildings ) {

	const near = new Map(), rings = new Map();
	const put = ( map, k, v ) => { const list = map.get( k ); if ( ! list ) map.set( k, [ v ] ); else if ( list[ list.length - 1 ] !== v ) list.push( v ); };
	streets.forEach( ( { line, width, path, rail, deck }, id ) => {

		if ( path || deck ) return;
		for ( let i = 1; i < line.length; i ++ ) {

			const s = { id, a: line[ i - 1 ], b: line[ i ], half: rail ? 2 : width / 2 };
			for ( let x = Math.floor( ( Math.min( s.a[ 0 ], s.b[ 0 ] ) - 14 ) / C ); x <= Math.floor( ( Math.max( s.a[ 0 ], s.b[ 0 ] ) + 14 ) / C ); x ++ ) for ( let y = Math.floor( ( Math.min( s.a[ 1 ], s.b[ 1 ] ) - 14 ) / C ); y <= Math.floor( ( Math.max( s.a[ 1 ], s.b[ 1 ] ) + 14 ) / C ); y ++ ) put( near, cellOf( x * C + 1, y * C + 1 ), s );

		}

	} );
	for ( const [ ring, base ] of buildings ) {

		if ( base > 30 ) continue;	// (only an upper part of one)

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let i = 0; i + 1 < ring.length; i += 2 ) { x0 = Math.min( x0, ring[ i ] ); x1 = Math.max( x1, ring[ i ] ); y0 = Math.min( y0, ring[ i + 1 ] ); y1 = Math.max( y1, ring[ i + 1 ] ); }
		for ( let x = Math.floor( x0 / 10 / C ); x <= Math.floor( x1 / 10 / C ); x ++ ) for ( let y = Math.floor( y0 / 10 / C ); y <= Math.floor( y1 / 10 / C ); y ++ ) put( rings, cellOf( x * C + 1, y * C + 1 ), ring );

	}

	return {
		// m from ( x, y ) out to the nearest street's edge (less than 0: on it), up to 14 m; its id.
		street( x, y, skip = null ) {

			let best = 14, id = - 1;
			for ( const s of near.get( cellOf( x, y ) ) ?? [] ) {

				if ( skip?.has( s.id ) ) continue;
				const ex = s.b[ 0 ] - s.a[ 0 ], ey = s.b[ 1 ] - s.a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - s.a[ 0 ] ) * ex + ( y - s.a[ 1 ] ) * ey ) / ( ex * ex + ey * ey || 1 ) ) );
				const d = Math.hypot( s.a[ 0 ] + ex * t - x, s.a[ 1 ] + ey * t - y ) - s.half;
				if ( d < best ) { best = d; id = s.id; }

			}

			return { edge: best, id };

		},
		built( x, y ) {

			const X = x * 10, Y = y * 10;
			for ( const ring of rings.get( cellOf( x, y ) ) ?? [] ) {

				let hit = false;
				for ( let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2 ) if ( ( ring[ i + 1 ] > Y ) !== ( ring[ j + 1 ] > Y ) && X < ( ring[ j ] - ring[ i ] ) * ( Y - ring[ i + 1 ] ) / ( ring[ j + 1 ] - ring[ i + 1 ] ) + ring[ i ] ) hit = ! hit;
				if ( hit ) return true;

			}

			return false;

		},
	};

}

/**
 * @param tunnels [ { line: [ [ x, y ], ... ], kind: 'road', 'path' or 'rail', level (1: the first under the ground), half (its half width, walls and all) } ]
 * @param streets what's on the ground and over it: [ { line, width, path, rail, deck, raised: ( x, y ) => m over the ground } ]
 * @param stations [ { x, y, name } ]
 * @param buildings [ [ ring in dm, ... ] ]
 * @param ground ( x, y ) => m; wet ( x, y ) => is it water
 * @param inside ( x, y ) => is that in the area the map was read for (a tunnel that leaves it just goes on)
 * @returns { tunnels: [ per tunnel: { line, y, capped: [ start, end ] } or null (no room for it) ],
 *   ramps: [ { street, line, y } ] the stretches of street that go down to one,
 *   halls: [ { line, y, half, tracks: [ offsets ], name } ], stairs: [ { line, y, name } ], count }
 */
export function planUnderground( { tunnels, streets = [], stations = [], buildings = [], ground, wet = () => false, inside = () => true } ) {

	// The least ground within `reach` m: a roof has to be under all of it.
	const lowest = ( x, y, reach ) => Math.min( ground( x, y ), ground( x + reach, y ), ground( x - reach, y ), ground( x, y + reach ), ground( x, y - reach ) );
	const count = { road: 0, path: 0, rail: 0, shallow: 0, sealed: 0, mouths: 0 };
	const out = tunnels.map( () => null ), ramps = [];
	const find = finder( streets, buildings );

	// Streets' own points, to find the one that leads on from a tunnel's mouth.
	const corners = new Map(), cornerKey = ( x, y ) => Math.round( x * 2 ) * 4194304 + Math.round( y * 2 );
	const wanted = new Set();
	for ( const { line } of tunnels ) for ( const [ x, y ] of [ line[ 0 ], line[ line.length - 1 ] ] ) wanted.add( cellOf( x, y ) );
	streets.forEach( ( { line }, id ) => line.forEach( ( [ x, y ], i ) => { const k = cornerKey( x, y ); if ( ! corners.has( k ) ) corners.set( k, [] ); corners.get( k ).push( [ id, i ] ); } ) );
	const at = ( x, y ) => {

		const found = [], cx = Math.round( x * 2 ), cy = Math.round( y * 2 );
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const c of corners.get( ( cx + i ) * 4194304 + cy + j ) ?? [] ) { const p = streets[ c[ 0 ] ].line[ c[ 1 ] ]; if ( Math.hypot( p[ 0 ] - x, p[ 1 ] - y ) < 0.45 ) found.push( c ); }
		return found;

	};

	// The street on from ( x, y ), going the way ( ux, uy ): its points back to its first junction, as
	// far as a ramp may go. (none: there's a junction, or nothing, right at the mouth.)
	const leadIn = ( x, y, ux, uy, kind ) => {

		const points = [], used = new Set(), most = APPROACH[ kind ];
		let far = 0, here = [ x, y ], blocked = false;
		for ( let hop = 0; hop < 12 && far < most; hop ++ ) {

			const all = at( ...here ).filter( ( [ id ] ) => ! used.has( id ) ), same = all.filter( ( [ id ] ) => !! streets[ id ].rail === ( kind === 'rail' ) );
			// (Points of the tunnel itself aren't here: only what's on the ground.)
			if ( all.length !== 1 || same.length !== 1 ) { blocked = all.length > 0 || hop === 0; break; }
			const [ id, i ] = same[ 0 ], way = streets[ id ], last = way.line.length - 1;
			if ( i !== 0 && i !== last || way.deck || kind === 'road' && way.path ) { blocked = true; break; }
			const step = i ? - 1 : 1, first = way.line[ i + step ], l = Math.hypot( first[ 0 ] - here[ 0 ], first[ 1 ] - here[ 1 ] ) || 1;
			if ( ( ( first[ 0 ] - here[ 0 ] ) * ux + ( first[ 1 ] - here[ 1 ] ) * uy ) / l < 0.6 ) { blocked = true; break; }
			used.add( id );
			let stop = false;
			for ( let k = i + step; k >= 0 && k <= last && ! stop; k += step ) {

				const p = way.line[ k ], n = Math.max( 1, Math.ceil( Math.hypot( p[ 0 ] - here[ 0 ], p[ 1 ] - here[ 1 ] ) / STEP ) ), from = here;
				for ( let s = 1; s <= n; s ++ ) {

					const q = [ from[ 0 ] + ( p[ 0 ] - from[ 0 ] ) * s / n, from[ 1 ] + ( p[ 1 ] - from[ 1 ] ) * s / n ];
					if ( ! inside( ...q ) || wet( ...q ) || ( way.raised?.( ...q ) ?? 0 ) > 0.3 ) { stop = blocked = true; break; }
					far += Math.hypot( p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ] ) / n;
					points.push( { x: q[ 0 ], y: q[ 1 ], street: id } );
					if ( far >= most ) { stop = true; break; }

				}

				ux = ( p[ 0 ] - from[ 0 ] ) / ( Math.hypot( p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ] ) || 1 ); uy = ( p[ 1 ] - from[ 1 ] ) / ( Math.hypot( p[ 0 ] - from[ 0 ], p[ 1 ] - from[ 1 ] ) || 1 );
				here = p;
				if ( ! stop && k !== 0 && k !== last && at( ...p ).some( ( [ o ] ) => o !== id ) ) stop = blocked = true;

			}

			if ( stop ) break;

		}

		return { points, blocked, used };

	};

	// Two tracks side by side are one line's two ways, whatever level the map gives each: both at the
	// deeper one's. (One right over the other is as it says.)
	{

		const cells = new Map(), side = new Map(), level = t => Math.min( 4, Math.max( 1, t.level || 1 ) );
		tunnels.forEach( ( t, id ) => {

			if ( t.kind !== 'rail' || t.line.length < 2 ) return;
			const points = dense( t.line, STEP * 2 );
			points.forEach( ( [ x, y ], i ) => { const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( points.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, k = cellOf( x, y ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( { id, x, y, ux: ( b[ 0 ] - a[ 0 ] ) / l, uy: ( b[ 1 ] - a[ 1 ] ) / l } ); } );
			side.set( id, new Map( [ [ - 1, points.length ] ] ) );

		} );
		for ( const list of cells.values() ) for ( const p of list ) {

			const seen = new Set();
			for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const q of cells.get( cellOf( p.x + i * C, p.y + j * C ) ) ?? [] ) {

				if ( q.id === p.id || seen.has( q.id ) || Math.abs( p.ux * q.ux + p.uy * q.uy ) < 0.94 ) continue;
				const across = Math.abs( ( q.x - p.x ) * p.uy - ( q.y - p.y ) * p.ux ), ahead = Math.abs( ( q.x - p.x ) * p.ux + ( q.y - p.y ) * p.uy );
				if ( ahead < STEP * 1.2 && across > 2.8 && across < 16 ) seen.add( q.id );

			}

			for ( const id of seen ) side.get( p.id ).set( id, ( side.get( p.id ).get( id ) ?? 0 ) + 1 );

		}

		for ( let round = 0, more = true; more && round < 6; round ++ ) {

			more = false;
			for ( const [ id, by ] of side ) for ( const [ other, n ] of by ) if ( other >= 0 && n > by.get( - 1 ) * 0.6 && level( tunnels[ other ] ) > level( tunnels[ id ] ) ) { tunnels[ id ].level = level( tunnels[ other ] ); more = true; }

		}

	}

	for ( const kind of [ 'road', 'path', 'rail' ] ) {

		// --- the tunnels as one net: a node every STEP m, joined where the map joins them ----------
		const X = [], Y = [], G = [], want = [], links = [], tunnel = [], ends = [], spots = new Map();
		// (`end`: it's where a way ends. Two railways that only pass a point halfway along both are one over
		// the other, not joined.)
		const node = ( x, y, join, end = true ) => {

			const cx = Math.round( x * 2 ), cy = Math.round( y * 2 );
			if ( join ) for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) { const n = spots.get( ( cx + i ) * 4194304 + cy + j ); if ( n !== undefined && Math.hypot( X[ n ] - x, Y[ n ] - y ) < 0.45 && ( kind !== 'rail' || end || ends[ n ] ) ) { ends[ n ] ||= end; return n; } }
			const n = X.push( x ) - 1;
			Y.push( y ); G.push( ground( x, y ) ); want.push( Infinity ); links.push( [] ); tunnel.push( false ); ends.push( end );
			if ( join ) spots.set( cx * 4194304 + cy, n );
			return n;

		};

		const link = ( a, b ) => { if ( a === b ) return; const l = Math.hypot( X[ a ] - X[ b ], Y[ a ] - Y[ b ] ); links[ a ].push( [ b, l ] ); links[ b ].push( [ a, l ] ); };
		const chains = [];
		tunnels.forEach( ( t, id ) => {

			if ( t.kind !== kind || t.line.length < 2 ) return;
			const own = new Set( t.line ), nodes = [];
			for ( const p of dense( t.line, STEP ) ) { const n = node( ...p, own.has( p ), p === t.line[ 0 ] || p === t.line[ t.line.length - 1 ] ); if ( nodes[ nodes.length - 1 ] !== n ) nodes.push( n ); }
			if ( nodes.length < 2 ) return;
			for ( let i = 1; i < nodes.length; i ++ ) link( nodes[ i - 1 ], nodes[ i ] );
			for ( const n of nodes ) { tunnel[ n ] = true; t.under = kind === 'rail' ? RAIL_DEPTH[ Math.min( 4, Math.max( 1, t.level ?? 1 ) ) ] : HIGH[ kind ] + SLAB + 0.45; want[ n ] = Math.min( want[ n ], lowest( X[ n ], Y[ n ], t.half ?? 2 ) - t.under - ( kind !== 'rail' && find.built( X[ n ], Y[ n ] ) ? 1.3 : 0 ) ); }
			// (Lower under a building, whose walls go a way down into the ground.)
			chains.push( { id, nodes } );

		} );
		if ( ! chains.length ) continue;

		// --- each run of them ---------------------------------------------------------------------
		const run = new Int32Array( X.length ).fill( - 1 ), runs = [];
		for ( let n = 0; n < X.length; n ++ ) {

			if ( run[ n ] >= 0 ) continue;
			const list = [ n ];
			run[ n ] = runs.length;
			for ( let i = 0; i < list.length; i ++ ) for ( const [ m ] of links[ list[ i ] ] ) if ( run[ m ] < 0 ) { run[ m ] = runs.length; list.push( m ); }
			runs.push( { nodes: list, mouths: [], chains: [] } );

		}

		for ( const c of chains ) runs[ run[ c.nodes[ 0 ] ] ].chains.push( c );

		// How far every node is from ( from: [ [ node, cost ] ] ), over the net.
		const spread = ( from, cost = 1 ) => {

			const best = new Map(), heap = new Heap();
			for ( const [ n, c ] of from ) if ( c < ( best.get( n ) ?? Infinity ) ) { best.set( n, c ); heap.push( [ c, n ] ); }
			while ( heap.size ) {

				const [ c, n ] = heap.pop();
				if ( c > best.get( n ) ) continue;
				for ( const [ m, l ] of links[ n ] ) { const d = c + l * cost; if ( d < ( best.get( m ) ?? Infinity ) ) { best.set( m, d ); heap.push( [ d, m ] ); } }

			}

			return best;

		};

		for ( const { nodes, chains: mine } of runs ) {

			// Its mouths: ends no other piece of it meets, with what leads up to each.
			const mouths = [];
			for ( const n of nodes ) {

				if ( ! tunnel[ n ] || links[ n ].length !== 1 ) continue;
				const x = X[ n ], y = Y[ n ], [ m ] = links[ n ][ 0 ], l = Math.hypot( x - X[ m ], y - Y[ m ] ) || 1, ux = ( x - X[ m ] ) / l, uy = ( y - Y[ m ] ) / l;
				if ( ! inside( x + ux * 3, y + uy * 3 ) || wet( x, y ) ) continue;
				const lead = leadIn( x, y, ux, uy, kind );
				// (A subway that just ends: the end of the line.)
				if ( kind === 'rail' && ! at( x, y ).length ) continue;
				mouths.push( { n, lead, ramp: [], open: true } );

			}

			const tooHigh = HIGH[ kind ] + SLAB;
			// (The ramps' own nodes.)
			for ( const mouth of mouths ) {

				let last = mouth.n;
				for ( const p of mouth.lead.points ) { const n = node( p.x, p.y, false ); link( last, n ); mouth.ramp.push( n ); last = n; }

			}

			const skip = new Set( mouths.flatMap( m => [ ...m.lead.used ] ) );
			let made = null;
			const solve = grade => {

				const open = mouths.filter( m => m.open );
				// (The same whatever the grade is, so found once.)
				const reach = open.map( m => m.reach ??= spread( [ [ m.n, 0 ] ] ) );
				const y = new Map(), goal = [];
				for ( const n of nodes ) {

					// Straight through a hill, from mouth to mouth.
					let line = Infinity;
					if ( open.length > 1 ) {

						let a = Infinity, b = Infinity, ga = 0, gb = 0;
						reach.forEach( ( r, i ) => { const d = r.get( n ) ?? Infinity, g = G[ open[ i ].n ]; if ( d < a ) { b = a; gb = ga; a = d; ga = g; } else if ( d < b ) { b = d; gb = g; } } );
						if ( b < Infinity ) line = a + b > 0 ? ( ga * b + gb * a ) / ( a + b ) : ga;

					}

					goal.push( [ n, Math.min( want[ n ], line ) ] );

				}

				// (Where the hill rises steeply over a mouth it needs no ramp: its first metres are
				// under too little of it, and then under plenty.)
				open.forEach( ( m, i ) => {

					let hill = false;
					for ( const n of nodes ) { const d = reach[ i ].get( n ); if ( d > 12 && d < 36 && G[ n ] >= G[ m.n ] + tooHigh ) hill = true; }
					m.hill = hill;
					if ( hill ) for ( const g of goal ) if ( ( reach[ i ].get( g[ 0 ] ) ?? Infinity ) < 30 ) g[ 1 ] = Math.max( g[ 1 ], G[ m.n ] );

				} );
				for ( const m of open ) for ( const n of m.ramp ) goal.push( [ n, G[ n ] ] );
				const low = spread( goal, grade );
				// Never lower than it can climb back from to where the street has to be on the ground.
				const held = [];
				for ( const m of open ) { const end = m.ramp.length ? m.ramp[ m.ramp.length - 1 ] : m.n; held.push( [ end, - G[ end ] ] ); }
				const high = held.length ? spread( held, grade ) : new Map();
				for ( const [ n, v ] of low ) y.set( n, Math.max( v, high.has( n ) ? - high.get( n ) : - Infinity ) );
				// Eased where the grade changes.
				const fixed = new Set( held.map( h => h[ 0 ] ) );
				const all = [ ...y.keys() ], place = new Map( all.map( ( n, i ) => [ n, i ] ) );
				const beside = all.map( n => { const l = []; if ( ! fixed.has( n ) ) for ( const [ m ] of links[ n ] ) if ( place.has( m ) ) l.push( place.get( m ) ); return l; } );
				let level = Float64Array.from( y.values() ), next = new Float64Array( all.length );
				for ( let pass = 0; pass < 5; pass ++ ) {

					for ( let i = 0; i < all.length; i ++ ) {

						const l = beside[ i ];
						let s = 0;
						for ( const m of l ) s += level[ m ];
						next[ i ] = l.length < 2 ? level[ i ] : level[ i ] * 0.5 + 0.5 * s / l.length;

					}

					[ level, next ] = [ next, level ];

				}

				all.forEach( ( n, i ) => y.set( n, level[ i ] ) );

				// What's wrong with it: an open cut across somebody else's street.
				const bad = new Set();
				let roofed = 0;
				const nearest = n => { let best = 0, d = Infinity; reach.forEach( ( r, i ) => { const v = r.get( n ) ?? Infinity; if ( v < d ) { d = v; best = i; } } ); return open[ best ]; };
				for ( const n of nodes ) {

					if ( G[ n ] - y.get( n ) >= tooHigh ) { roofed ++; continue; }
					if ( G[ n ] - y.get( n ) < 0.6 || ! open.length ) continue;
					if ( find.street( X[ n ], Y[ n ], skip ).edge < 1.5 ) bad.add( nearest( n ) );

				}

				return { y, bad, roofed, open };

			};

			const grades = GRADES[ kind ];
			for ( let g = 0; g < grades.length; g ++ ) {

				made = solve( grades[ g ] );
				if ( ! made.bad.size && made.roofed * STEP >= 10 ) break;
				if ( kind === 'rail' && g === grades.length - 1 && made.open.length ) {

					// (No room for a railway's ramp: that end of it's closed off, and it stays deep.)
					for ( const m of made.bad.size ? made.bad : made.open ) { m.open = false; count.sealed ++; }
					g = - 1;

				}

			}

			// (Nor one nobody can get into, or a stub of a railway.)
			if ( made.bad.size || made.roofed * STEP < 10 || kind !== 'rail' && ! made.open.length || kind === 'rail' && nodes.length * STEP < 80 ) { count.shallow ++; continue; }
			count[ kind ] ++;
			count.mouths += made.open.length;
			const { y } = made, ends = new Set( made.open.map( m => m.n ) );
			for ( const { id, nodes: list } of mine ) {

				const capped = [ list[ 0 ], list[ list.length - 1 ] ].map( n => links[ n ].length === 1 && ! ends.has( n ) && inside( X[ n ], Y[ n ] ) || links[ n ].length > 1 && ! ends.has( n ) && mouths.some( m => m.n === n && ! m.open ) );
				out[ id ] = { line: list.map( n => [ X[ n ], Y[ n ] ] ), y: list.map( n => y.get( n ) ), capped };

			}

			for ( const m of made.open ) {

				// The ramp, street by street, as far back as it's below the ground.
				let far = - 1;
				m.ramp.forEach( ( n, i ) => { if ( G[ n ] - y.get( n ) > 0.1 ) far = i; } );
				if ( far < 0 ) continue;
				far = Math.min( far + 1, m.ramp.length - 1 );
				let piece = null, before = m.n;
				for ( let i = 0; i <= far; i ++ ) {

					const n = m.ramp[ i ], street = m.lead.points[ i ].street;
					if ( piece?.street !== street ) ramps.push( piece = { street, kind, line: [ [ X[ before ], Y[ before ] ] ], y: [ y.get( before ) ] } );
					piece.line.push( [ X[ n ], Y[ n ] ] );
					piece.y.push( Math.min( y.get( n ), G[ n ] ) );
					before = n;

				}

			}

		}

	}

	// --- the stations -------------------------------------------------------------------------------
	const halls = [], stairs = [];
	const rails = [], railCells = new Map();
	tunnels.forEach( ( t, id ) => {

		if ( t.kind !== 'rail' || ! out[ id ] ) return;
		const { line, y } = out[ id ];
		line.forEach( ( [ px, py ], i ) => {

			const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			const p = { x: px, y: py, h: y[ i ], ux: ( b[ 0 ] - a[ 0 ] ) / l, uy: ( b[ 1 ] - a[ 1 ] ) / l, id };
			rails.push( p );
			const k = cellOf( px, py );
			if ( ! railCells.has( k ) ) railCells.set( k, [] );
			railCells.get( k ).push( p );

		} );

	} );
	const railsBy = ( x, y, reach ) => { const list = []; for ( let i = Math.floor( ( x - reach ) / C ); i <= Math.floor( ( x + reach ) / C ); i ++ ) for ( let j = Math.floor( ( y - reach ) / C ); j <= Math.floor( ( y + reach ) / C ); j ++ ) for ( const p of railCells.get( cellOf( i * C + 1, j * C + 1 ) ) ?? [] ) if ( Math.hypot( p.x - x, p.y - y ) <= reach ) list.push( p ); return list; };
	for ( const { x, y, name } of stations ) {

		let mid = null, least = 120;
		for ( const p of railsBy( x, y, 120 ) ) { const d = Math.hypot( p.x - x, p.y - y ); if ( d < least && ground( p.x, p.y ) - p.h > HIGH.hall + SLAB + 0.6 ) { least = d; mid = p; } }
		if ( ! mid || halls.some( h => Math.hypot( h.x - mid.x, h.y - mid.y ) < 95 && Math.abs( h.h - mid.h ) < 7 ) ) continue;
		// Along the track, and the tracks beside it.
		const nx = - mid.uy, ny = mid.ux, line = [], ys = [];
		let lo = Infinity, hi = - Infinity, ok = true;
		const tracksAt = ( cx, cy, ux, uy, h ) => railsBy( cx, cy, 14 ).filter( p => Math.abs( ( p.x - cx ) * ux + ( p.y - cy ) * uy ) < STEP * 0.6 && Math.abs( p.h - h ) < 2.5 && Math.abs( p.ux * ux + p.uy * uy ) > 0.94 );
		const offsets = [ ...new Map( tracksAt( mid.x, mid.y, mid.ux, mid.uy, mid.h ).map( p => [ Math.round( ( p.x - mid.x ) * nx + ( p.y - mid.y ) * ny ), ( p.x - mid.x ) * nx + ( p.y - mid.y ) * ny ] ) ).values() ].sort( ( a, b ) => a - b );
		const tracks = offsets.filter( ( v, i ) => ! i || v - offsets[ i - 1 ] > 1.5 );
		lo = tracks[ 0 ]; hi = tracks[ tracks.length - 1 ];
		const centre = ( lo + hi ) / 2, half = ( hi - lo ) / 2 + TRACK + SIDE;
		for ( const way of [ - 1, 1 ] ) {

			// (Stepped along the track itself, so a hall on a bend bends with it.)
			let p = mid, dir = way;
			const side = [];
			for ( let d = 0; d < HALL; d += STEP ) {

				const tx = p.x + p.ux * dir * STEP, ty = p.y + p.uy * dir * STEP;
				let next = null, gap = STEP * 0.75;
				for ( const q of railsBy( tx, ty, STEP ) ) { const g = Math.hypot( q.x - tx, q.y - ty ); if ( g < gap && Math.abs( q.h - p.h ) < 1.2 ) { gap = g; next = q; } }
				if ( ! next || next === p ) break;
				dir = ( next.ux * p.ux * dir + next.uy * p.uy * dir ) < 0 ? - 1 : 1;
				// (The normal as at the middle, whichever way this piece was drawn.)
				const s = next.ux * mid.ux + next.uy * mid.uy < 0 ? - 1 : 1;
				side.push( [ next.x - next.uy * s * centre, next.y + next.ux * s * centre, next.h ] );
				p = next;

			}

			if ( way < 0 ) side.reverse();
			else { line.push( [ mid.x + nx * centre, mid.y + ny * centre ] ); ys.push( mid.h ); }
			for ( const q of side ) { line.push( [ q[ 0 ], q[ 1 ] ] ); ys.push( q[ 2 ] ); }

		}

		if ( line.length < 7 || line.some( ( [ px, py ], i ) => ground( px, py ) - ys[ i ] < HIGH.hall + SLAB ) ) ok = false;
		if ( ! ok ) continue;
		const hall = { x: mid.x, y: mid.y, h: mid.h, ux: mid.ux, uy: mid.uy, line, ys, half, centre, tracks: tracks.map( v => + ( v - centre ).toFixed( 2 ) ), name };
		halls.push( hall );
		const stair = wayDown( hall );
		if ( stair ) { stairs.push( { ...stair, name } ); hall.stair = true; }

	}

	// A way down to a station from the street: a straight ramp from a platform up to somewhere with
	// room for its opening: no building, no street, a street near enough to come in from.
	function wayDown( { x, y, h, ux, uy, half, centre } ) {

		const nx = - uy, ny = ux, top = h + PLATFORM, cx = x + nx * centre, cy = y + ny * centre;
		let best = null;
		for ( const slope of [ 0.24, 0.32, 0.4 ] ) {

			for ( const s of [ 0, 14, - 14, 28, - 28, 38, - 38 ] ) for ( const side of [ 1, - 1 ] ) for ( let turn = - 80; turn <= 80; turn += 10 ) {

				const a = Math.atan2( ny * side, nx * side ) + turn * Math.PI / 180, dx = Math.cos( a ), dy = Math.sin( a );
				const sx = cx + ux * s + nx * side * ( half - 1.2 ), sy = cy + uy * s + ny * side * ( half - 1.2 );
				// (Flat for its first steps, out through the platform's wall, then up.)
				const flat = 2.5 / Math.max( 0.25, Math.cos( turn * Math.PI / 180 ) ) + 1.5;
				let far = flat, up = top;
				while ( up < ground( sx + dx * far, sy + dy * far ) + 0.02 && far < 160 ) { far += 1; up += slope; }
				if ( far >= 160 || best && far + Math.abs( turn ) * 0.12 + Math.abs( s ) * 0.2 >= best.cost ) continue;
				const end = ground( sx + dx * far, sy + dy * far );
				let good = true, near = 14;
				for ( let d = flat + 4; d <= far + 9 && good; d += 1.5 ) {

					const px = sx + dx * d, py = sy + dy * d, g = ground( px, py ), v = d < far ? top + ( d - flat ) * slope : end, deep = g - v;
					if ( ! inside( px, py ) || wet( px, py ) ) { good = false; break; }
					if ( deep < HIGH.stair + SLAB + 0.3 ) {

						// Its opening, a metre clear each side of its walls (and something to drive in from).
						for ( const o of [ - STAIR / 2 - 0.8, 0, STAIR / 2 + 0.8 ] ) { const qx = px - dy * o, qy = py + dx * o; if ( find.built( qx, qy ) || d < far + 5 && find.street( qx, qy ).edge < 0.4 ) { good = false; break; } if ( Math.abs( ground( qx, qy ) - g ) > 1.2 ) { good = false; break; } }
						if ( d > far - 4 ) near = Math.min( near, find.street( px, py ).edge );

					} else {

						// (Not through a building's own cellars and car park, nor another tunnel.)
						if ( deep < 4.4 && find.built( px, py ) ) good = false;
						if ( d > flat + 9 && railsBy( px, py, 5.5 ).some( r => v < r.h + HIGH.rail + 0.6 && v + HIGH.stair + 0.6 > r.h ) ) good = false;

					}

				}

				if ( ! good || near > 12 ) continue;
				const cost = far + Math.abs( turn ) * 0.12 + Math.abs( s ) * 0.2 + near * 0.8;
				if ( best && cost >= best.cost ) continue;
				const line = [], ys = [];
				for ( const d of [ 0, flat ] ) { line.push( [ sx + dx * d, sy + dy * d ] ); ys.push( top ); }
				for ( let d = flat + 3; d < far - 1; d += 3 ) { line.push( [ sx + dx * d, sy + dy * d ] ); ys.push( top + ( d - flat ) * slope ); }
				line.push( [ sx + dx * far, sy + dy * far ], [ sx + dx * ( far + 4 ), sy + dy * ( far + 4 ) ] );
				ys.push( end, ground( ...line[ line.length - 1 ] ) );
				best = { cost, line, y: ys };

			}

			if ( best ) break;

		}

		return best;

	}

	return { tunnels: out, ramps, halls: halls.map( ( { line, ys, half, tracks, name, stair } ) => ( { line, y: ys, half, tracks, name, stair: !! stair } ) ), stairs, count: { ...count, ramps: ramps.length, halls: halls.length, stairs: stairs.length } };

}

/**
 * A list of streets ([ line (dm), width, class, heights... ]) with the ramps let into it: each street
 * a ramp runs along cut where the ramp begins and ends, and the ramp's own part at its heights
 * (road[ 6 ] 2: an open cut).
 * @param lanes the streets' lanes, by their first two points: kept for each part
 */
export function lowerStreets( roads, ramps, lanes = {} ) {

	const cells = new Map();
	for ( const ramp of ramps ) for ( let i = 1; i < ramp.line.length; i ++ ) {

		const s = { a: ramp.line[ i - 1 ], b: ramp.line[ i ], ya: ramp.y[ i - 1 ], yb: ramp.y[ i ], ramp };
		const seen = new Set();
		for ( const [ px, py ] of [ s.a, s.b ] ) for ( const dx of [ - 2, 2 ] ) for ( const dy of [ - 2, 2 ] ) seen.add( cellOf( px + dx, py + dy ) );
		for ( const k of seen ) { if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( s ); }

	}

	if ( ! cells.size ) return 0;
	const on = ( x, y, ux, uy, path ) => {

		let best = 0.9, h = null;
		for ( const { a, b, ya, yb, ramp } of cells.get( cellOf( x, y ) ) ?? [] ) {

			const ex = b[ 0 ] - a[ 0 ], ey = b[ 1 ] - a[ 1 ], l = Math.hypot( ex, ey ) || 1, f = ( ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey ) / ( l * l );
			if ( ( ramp.kind === 'path' ) !== path || f < - Math.max( 0.05, 0.6 / l ) || f > 1 + Math.max( 0.05, 0.6 / l ) || Math.abs( ex * ux + ey * uy ) / l < 0.9 ) continue;
			const t = Math.max( 0, Math.min( 1, f ) ), d = Math.hypot( a[ 0 ] + ex * t - x, a[ 1 ] + ey * t - y );
			if ( d < best ) { best = d; h = ya + ( yb - ya ) * t; }

		}

		return h;

	};

	let count = 0;
	for ( let id = roads.length - 1; id >= 0; id -- ) {

		const road = roads[ id ], flat = road[ 0 ];
		if ( road[ 3 ] || road[ 6 ] || flat.length < 4 ) continue;
		const path = road[ 2 ] === 'path';
		let touch = false;
		for ( let i = 0; i < flat.length && ! touch; i += 2 ) touch = cells.has( cellOf( flat[ i ] / 10, flat[ i + 1 ] / 10 ) );
		if ( ! touch ) continue;
		const line = [];
		for ( let i = 0; i < flat.length; i += 2 ) line.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
		const points = dense( line, STEP ), corner = new Set( line );
		const ys = points.map( ( p, i ) => { const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( points.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return on( ...p, ( b[ 0 ] - a[ 0 ] ) / l, ( b[ 1 ] - a[ 1 ] ) / l, path ); } );
		if ( ys.filter( v => v !== null ).length < 2 ) continue;
		const lane = lanes[ flat.slice( 0, 4 ).join() ], parts = [];
		for ( let i = 1; i < points.length; i ++ ) {

			const low = ys[ i - 1 ] !== null && ys[ i ] !== null;
			let part = parts[ parts.length - 1 ];
			if ( ! part || part.low !== low ) parts.push( part = { low, points: [ i - 1 ] } );
			part.points.push( i );

		}

		if ( ! parts.some( p => p.low ) ) continue;
		const made = parts.map( ( { low, points: list } ) => {

			const keep = low ? list : list.filter( ( i, k ) => ! k || k === list.length - 1 || corner.has( points[ i ] ) );
			const dm = keep.flatMap( i => [ Math.round( points[ i ][ 0 ] * 10 ), Math.round( points[ i ][ 1 ] * 10 ) ] );
			const rest = road.slice();
			rest[ 0 ] = dm;
			if ( low ) { rest[ 3 ] = keep.map( i => Math.round( ys[ i ] * 100 ) / 10 ); rest[ 4 ] = null; rest[ 5 ] = 0; rest[ 6 ] = 2; count ++; }
			if ( lane ) lanes[ dm.slice( 0, 4 ).join() ] = lane;
			return rest;

		} );
		roads.splice( id, 1, ...made );

	}

	return count;

}

// A line with a height at each point, clipped to a city's own square: its parts inside, `first` and `last` for
// the ones that have the line's own ends.
function clipHeights( line, y, halfX, halfY ) {

	const parts = [], inside = ( [ x, z ] ) => Math.abs( x ) <= halfX && Math.abs( z ) <= halfY;
	let part = null;
	const edge = ( i, j ) => {

		// (From i, inside, toward j, outside: where it leaves.)
		let lo = 0, hi = 1;
		const mix = t => [ line[ i ][ 0 ] + ( line[ j ][ 0 ] - line[ i ][ 0 ] ) * t, line[ i ][ 1 ] + ( line[ j ][ 1 ] - line[ i ][ 1 ] ) * t ];
		for ( let k = 0; k < 12; k ++ ) { const t = ( lo + hi ) / 2; if ( inside( mix( t ) ) ) lo = t; else hi = t; }
		return [ mix( lo ), y[ i ] + ( y[ j ] - y[ i ] ) * lo ];

	};

	line.forEach( ( p, i ) => {

		if ( ! inside( p ) ) { if ( part ) { const [ q, h ] = edge( i - 1, i ); part.line.push( q ); part.y.push( h ); part = null; } return; }
		if ( ! part ) {

			parts.push( part = { line: [], y: [], first: i === 0, last: false } );
			if ( i ) { const [ q, h ] = edge( i, i - 1 ); part.line.push( q ); part.y.push( h ); }

		}

		part.line.push( p ); part.y.push( y[ i ] );
		if ( i === line.length - 1 ) part.last = true;

	} );
	return parts.filter( p => p.line.length > 1 );

}

const flat = line => line.flatMap( ( [ x, y ] ) => [ Math.round( x * 10 ), Math.round( y * 10 ) ] ), tenths = y => y.map( v => Math.round( v * 10 ) );

/**
 * What planUnderground worked out as plain JSON (dm), cut to a city's square: a listed city keeps it
 * in a file of its own (scripts/make-under.mjs), and place.js puts it straight into its city.
 * @param tunnels as planUnderground had them, with { width, cls, oneway, name, metro }
 * @returns { roads: the tunnels ( road[ 6 ]: 1 ) and the stations' ways down (3), lanes, ramps, tracks,
 *   named, halls, stairs, shut: the tunnels there was no room for }
 */
export function underRecord( plan, tunnels, halfX, halfY ) {

	const roads = [], lanes = {}, named = [], tracks = [], shut = [];
	const inFrame = ( [ x, y ] ) => Math.abs( x ) < halfX && Math.abs( y ) < halfY;
	plan.tunnels.forEach( ( made, id ) => {

		const { kind, width, cls, oneway, name, metro } = tunnels[ id ];
		if ( ! made ) { if ( kind !== 'rail' ) shut.push( id ); return; }
		for ( const { line, y, first, last } of clipHeights( made.line, made.y, halfX, halfY ) ) {

			if ( kind === 'rail' ) { tracks.push( [ flat( line ), tenths( y ), 1, first && made.capped[ 0 ] ? 1 : 0, last && made.capped[ 1 ] ? 1 : 0, metro ? 1 : 0 ] ); continue; }
			if ( oneway < 0 ) { line.reverse(); y.reverse(); }
			const dm = flat( line );
			roads.push( [ dm, width, cls, tenths( y ), null, 0, 1 ] );
			if ( oneway ) lanes[ dm.slice( 0, 4 ).join() ] = [ 0, 0, 0, 16 ];
			if ( name && kind === 'road' ) named.push( [ dm[ 0 ], dm[ 1 ], name ] );

		}

	} );
	const stairs = plan.stairs.filter( s => s.line.every( inFrame ) ).map( s => ( { line: flat( s.line ), y: tenths( s.y ), name: s.name } ) );
	for ( const { line, y } of stairs ) roads.push( [ line, STAIR, 'path', y, null, 0, 3 ] );
	return {
		roads, lanes, named, tracks, shut, stairs,
		halls: plan.halls.filter( h => h.line.every( inFrame ) ).map( h => ( { line: flat( h.line ), y: tenths( h.y ), half: + h.half.toFixed( 2 ), tracks: h.tracks, name: h.name, stair: h.stair } ) ),
		ramps: plan.ramps.map( ( { kind, line, y } ) => ( { kind, line: line.map( p => p.map( v => + v.toFixed( 2 ) ) ), y: y.map( v => + v.toFixed( 2 ) ) } ) ),
	};

}

/**
 * The ramps of such a record let into a city's streets and railways (both changed in place; its own
 * roads are the caller's to add first).
 * @returns the city's `under`, for tunnels.js
 */
export function letUnder( { ramps, tracks, named, halls, stairs }, roads, rails, lanes ) {

	lowerStreets( roads, ramps.filter( r => r.kind !== 'rail' ), lanes );
	// The tracks: a railway's own ramp down is taken off the ones on the ground.
	const all = [ ...tracks ], ground = rails.map( line => [ line, 3, 'rail' ] );
	if ( lowerStreets( ground, ramps.filter( r => r.kind === 'rail' ) ) ) {

		rails.length = 0;
		for ( const [ line, , , y ] of ground ) if ( y ) all.push( [ line, y, 2, 0, 0, 1 ] ); else rails.push( line );

	}

	return { tracks: all, named, halls, stairs };

}
