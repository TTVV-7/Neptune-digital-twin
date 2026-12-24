import { hash } from './new-york-plan.js';

// Where Tokyo's own street things go (tokyo-kit.js is what they look like, new-york-kerb.js stands them there): a row of
// concrete poles down one side of every narrow street with the wires strung along them and on to the next street's, none on
// the avenues (where they're under the ground); a mirror and a stop sign where two narrow streets cross; banners outside
// the shops and bicycles along the walls; garden walls, hedges and pots of plants along the lanes.

const APART = 27, WALL = 3;	// m from pole to pole, and a length of garden wall (tokyo-kit.js)

/**
 * @param at new-york-plan.js's own: { net, corners, rules, put, clear, taken, roomFrom, road, small }
 * @returns { spans }: the wires, [ e, n, the pole's heading, e, n, heading ] each
 */
export function* planTokyo( { net, corners, rules, put, stand, clear, taken, roomFrom, road, small } ) {

	const runs = [];
	let turn = 0;
	for ( const edge of net.edges ) {

		if ( edge.bridge || edge.tunnel || edge.length < 18 || edge.width < 3 ) continue;
		if ( ++ turn % 24 === 0 ) yield;
		const p = edge.middle.p, seed = edge.id * 7.31 + Math.round( p[ 0 ] ) * 3 + Math.round( p[ 1 ] ), wide = edge.width / 2, narrow = edge.width < ( rules.narrow ?? 9 );
		const spot = ( d, side, off ) => {

			for ( let i = 2; i < p.length; i += 2 ) {

				const dx = p[ i ] - p[ i - 2 ], dy = p[ i + 1 ] - p[ i - 1 ], long = Math.hypot( dx, dy );
				if ( d > long && i + 2 < p.length ) { d -= long; continue; }
				const ux = dx / long, uy = dy / long, out = [ uy * side, - ux * side ];
				return [ p[ i - 2 ] + ux * d + out[ 0 ] * ( wide + off ), p[ i - 1 ] + uy * d + out[ 1 ] * ( wide + off ), Math.atan2( - out[ 0 ], - out[ 1 ] ), out, [ ux, uy ] ];

			}

		};

		const first = ( edge.trim?.[ 0 ] ?? 3 ) + 1.6, last = edge.length - ( edge.trim?.[ 1 ] ?? 3 ) - 1.6;
		if ( narrow && last > first && hash( seed, 1 ) < rules.poles ) {

			const side = hash( seed, 2 ) < 0.5 ? 1 : - 1, many = Math.max( 1, Math.round( ( last - first ) / APART ) + 1 ), run = [];
			for ( let k = 0; k < many; k ++ ) {

				const d = many === 1 ? ( first + last ) / 2 : first + ( last - first ) * k / ( many - 1 );
				// (Moved along a little if something's in the way, or left out and the wire goes on past.)
				for ( const by of [ 0, 1.5, - 1.5, 3.2, - 3.2 ] ) {

					const at = spot( Math.min( last, Math.max( first, d + by ) ), side, 0.36 ), [ x, y, , out, u ] = at;
					if ( ! clear( x, y, 0.3 ) || ! taken.free( x, y, 0.35 ) || road( x, y, 0.16 ) || roomFrom( x, y, out ) > 5.5 ) continue;
					const heading = Math.atan2( u[ 0 ], u[ 1 ] ), roll = seed + k * 3.3;
					// (Its adverts are Japanese: elsewhere the pole's bare.)
					put( `${ rules.pole ?? 'denchu' }${ ( rules.adverts === false ? 2 : Math.floor( hash( roll, 3 ) * 3 ) ) + ( hash( roll, 4 ) < 0.42 ? 3 : 0 ) }`, x, y, heading, 0.35 );
					run.push( { e: x, n: y, heading, run: runs.length } );
					break;

				}

			}

			if ( run.length ) runs.push( run );

		}

		// The gardens' walls, a plot's at a time, with a gap for the way in: where the houses stand back a little.
		if ( edge.width < 7 && hash( seed, 11 ) < rules.walls ) for ( const side of [ 1, - 1 ] ) {

			let plot = - 1, sort = 0;
			for ( let d = first + WALL / 2 + 0.5; d + WALL / 2 < last; d += WALL ) {

				const here = Math.floor( d / 12.5 ), roll = seed + here * 9.1 + side;
				if ( here !== plot ) { plot = here; sort = hash( roll, 12 ) < 0.24 ? - 1 : Math.floor( hash( roll, 13 ) * 3 ); continue; }
				const [ x, y, heading, out, u ] = spot( d, side, 0.8 ), ends = [ - 1.4, 0, 1.4 ].map( k => [ x + u[ 0 ] * k, y + u[ 1 ] * k ] );
				if ( ! ends.every( ( [ a, b ] ) => clear( a, b, 0.2 ) && taken.free( a, b, 0.25 ) && ! road( a, b, 0.3 ) ) ) continue;
				const room = roomFrom( x, y, out );
				if ( sort >= 0 && room > 1 && room < 6 && ( ! small || sort < 2 ) ) { put( `hei${ sort }`, x, y, heading, 0, { hit: [ x, y, 0.2, WALL / 2 - 0.1 ], along: true } ); for ( const [ a, b ] of ends ) taken.add( a, b, 0.2 ); }
				else if ( ! small && room <= 1 && hash( roll + d, 14 ) < 0.35 ) put( 'hachi', x, y, heading, 0.8 );

			}

		}

		// Banners in twos and threes at the edge of the sidewalk, bicycles against what's behind them.
		for ( const side of [ 1, - 1 ] ) for ( let d = first + 5; d < last - 3; d += 17 ) {

			const roll = seed + d * 3.7 + side, which = hash( roll, 5 );
			if ( which > rules.banners + rules.cycles || small && hash( roll, 6 ) < 0.4 ) continue;
			const banner = which < rules.banners, many = banner ? 1 + Math.floor( hash( roll, 7 ) * 3 ) : 1 + Math.floor( hash( roll, 7 ) * ( edge.width > 9 ? 3 : 1.4 ) ), kind = Math.floor( hash( roll, 8 ) * 5 );
			for ( let k = 0; k < many; k ++ ) {

				const [ x, y, heading, out ] = spot( Math.min( last, d + k * ( banner ? 1.5 : 1.95 ) ), side, banner ? 0.62 : 1.05 ), room = roomFrom( x, y, out );
				if ( room > 4.5 || room < ( banner ? 0.5 : 1 ) || ! clear( x, y, 0.4 ) || ! taken.free( x, y, banner ? 0.4 : 0.9 ) || road( x, y, 0.35 ) ) continue;
				if ( banner ) put( `nobori${ kind }`, x, y, heading + Math.PI / 2, 0.4 );
				else put( hash( roll + k, 9 ) < 0.6 ? 'chari' : 'charib', x, y, heading, 0.95 );

			}

		}

	}

	yield;
	for ( const corner of corners ) {

		const [ one, two ] = corner.sides, r = k => hash( corner.seed, k );
		if ( corner.junction.control === 'signal' || Math.min( one.edge.width, two.edge.width ) > 8 ) continue;
		const least = one.edge.width <= two.edge.width ? one : two;
		if ( r( 2 ) < rules.stops ) stand( 'tomare', corner, least, [ 2.6, 3.6, 5 ], 0.45, 0.25, { room: 0.6, turn: Math.PI / 2 } );
		else if ( r( 3 ) < rules.mirrors ) stand( 'mirror', corner, r( 4 ) < 0.5 ? one : two, [ 1.4, 2.2, 3.2 ], 0.42, 0.25, { room: 0.6 } );

	}

	yield;
	// The wires: along each run, and from its ends to the nearest pole of another's (a web over every crossing, as there is).
	const spans = [], cells = new Map(), CELL = 34, key = ( x, y ) => `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`, all = runs.flat(), tied = new Set();
	const string = ( a, b ) => spans.push( [ a.e, a.n, a.heading, b.e, b.n, b.heading ] );
	for ( const run of runs ) for ( let i = 0; i + 1 < run.length; i ++ ) if ( Math.hypot( run[ i ].e - run[ i + 1 ].e, run[ i ].n - run[ i + 1 ].n ) < 62 ) string( run[ i ], run[ i + 1 ] );
	for ( const [ i, pole ] of all.entries() ) { pole.i = i; const k = key( pole.e, pole.n ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( pole ); }
	for ( const run of runs ) for ( const end of run.length > 1 ? [ run[ 0 ], run.at( - 1 ) ] : [ run[ 0 ], run[ 0 ] ] ) {

		let best = null, least = CELL;
		for ( let dx = - 1; dx <= 1; dx ++ ) for ( let dy = - 1; dy <= 1; dy ++ ) for ( const other of cells.get( key( end.e + dx * CELL, end.n + dy * CELL ) ) ?? [] ) {

			const d = Math.hypot( other.e - end.e, other.n - end.n );
			if ( other.run !== end.run && d < least && d > 2 && ! tied.has( `${ Math.min( other.i, end.i ) },${ Math.max( other.i, end.i ) }` ) ) best = other, least = d;

		}

		if ( ! best ) continue;
		tied.add( `${ Math.min( best.i, end.i ) },${ Math.max( best.i, end.i ) }` );
		string( end, best );

	}

	return { spans };

}
