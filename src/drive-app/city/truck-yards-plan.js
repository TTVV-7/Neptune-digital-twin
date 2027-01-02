// What's kept in the open on the works' own ground (the map's industrial land), between its sheds: trailers in rows, empty
// containers, stacks of lumber where there are mills, pipe, steel and concrete blocks. The ground's cut in plots, square to its
// longest side; each plot keeps one sort of thing, in rows with a way for a truck between them. Plain sums: nothing of three.js.

const PLOT = 62, hash = ( x, y ) => { const v = Math.sin( x * 12.9898 + y * 78.233 ) * 43758.5453; return v - Math.floor( v ); };
// Each: how far apart side by side, how deep a place is, the way between two rows back to back, how many a row at the least,
// how much of the time a place is full, and how tall it may be piled.
export const GOODS = {
	trailer: { apart: 3.7, deep: 15.4, way: 17, least: 4, full: 0.72 },
	box: { apart: 2.75, deep: 12.7, way: 12, least: 4, full: 0.9, pile: 3 },
	lumber: { apart: 3.3, deep: 5.8, way: 8, least: 5, full: 0.84, pile: 4 },
	pipe: { apart: 4.4, deep: 9.4, way: 9, least: 3, full: 0.75 },
	steel: { apart: 3.8, deep: 10, way: 9, least: 3, full: 0.72 },
	block: { apart: 2.1, deep: 4.2, way: 7, least: 6, full: 0.86, pile: 3 },
};
// (How much there is of each: lumber by the plot in the Pacific Northwest, the Nordic countries and Russia; little where there are no mills.)
const MIX = { mills: { trailer: 0.3, box: 0.17, lumber: 0.27, pipe: 0.08, steel: 0.08, block: 0.1 }, plain: { trailer: 0.42, box: 0.24, lumber: 0.06, pipe: 0.1, steel: 0.1, block: 0.08 } };
export const millsAt = ( lat, lon ) => lat > 41.5 && lat < 62 && lon > - 135 && lon < - 110 || lat > 56 && lat < 69 && lon > 5 && lon < 42;

/**
 * @param rings the ground, each a flat list of tenths of a metre, as data.hard has it
 * @param free( e, n ) whether nothing stands or runs there; lie( e, n ) the ground's height; lat, lon where it is
 * @returns (a part at a time) [ { kind, at: [ e, n ], heading, y, pile, seed } ], the heading along the thing
 */
export function* planTruckYards( rings, { free, lie = () => 0, lat = 49, lon = - 123, half = Infinity, most = Infinity } ) {

	const list = [], mix = Object.entries( MIX[ millsAt( lat, lon ) ? 'mills' : 'plain' ] ), held = new Set();
	const grounds = rings.map( line => Array.from( { length: line.length / 2 }, ( _, i ) => [ line[ 2 * i ] / 10, line[ 2 * i + 1 ] / 10 ] ) ).map( ring => ( { ring, area: Math.abs( ring.reduce( ( t, p, i ) => { const q = ring[ ( i + 1 ) % ring.length ]; return t + p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; }, 0 ) / 2 ) } ) ).filter( g => g.area > 2500 ).sort( ( a, b ) => a.area - b.area );
	for ( const { ring } of grounds ) {

		let long = 0, ux = 1, uy = 0;
		for ( let i = 0; i < ring.length; i ++ ) { const a = ring[ i ], b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ); if ( l > long ) { long = l; ux = ( b[ 0 ] - a[ 0 ] ) / l; uy = ( b[ 1 ] - a[ 1 ] ) / l; } }
		const us = ring.map( ( [ x, y ] ) => x * ux + y * uy ), vs = ring.map( ( [ x, y ] ) => y * ux - x * uy ), u0 = Math.min( ...us ), v0 = Math.min( ...vs ), u1 = Math.max( ...us ), v1 = Math.max( ...vs );
		const spot = ( u, v ) => [ u * ux - v * uy, u * uy + v * ux ];
		const within = ( x, y ) => { let hit = false; for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) if ( ( ring[ i ][ 1 ] > y ) !== ( ring[ j ][ 1 ] > y ) && x < ( ring[ j ][ 0 ] - ring[ i ][ 0 ] ) * ( y - ring[ i ][ 1 ] ) / ( ring[ j ][ 1 ] - ring[ i ][ 1 ] ) + ring[ i ][ 0 ] ) hit = ! hit; return hit; };
		for ( let pv = v0 + 3; pv < v1 - 8; pv += PLOT ) for ( let pu = u0 + 3; pu < u1 - 8; pu += PLOT ) {

			if ( list.length >= most ) return list;
			const [ mx, my ] = spot( pu + PLOT / 2, pv + PLOT / 2 ), luck = hash( Math.round( mx ), Math.round( my ) );
			if ( Math.max( Math.abs( mx ), Math.abs( my ) ) > half + PLOT || luck < 0.24 ) continue;
			yield;
			let pick = hash( Math.round( my ), Math.round( mx ) ), kind = mix[ 0 ][ 0 ];
			for ( const [ name, share ] of mix ) { kind = name; if ( ( pick -= share ) < 0 ) break; }
			const { apart, deep, way, least, full, pile = 1 } = GOODS[ kind ];
			// (Two rows back to back, then a way; the plot's own last 5 m is left for the next one's trucks.)
			for ( let v = pv, row = 0; v + deep < pv + PLOT - 5; v += deep + ( row ++ % 2 ? way : 0.8 ) ) {

				let run = [];
				const close = () => { if ( run.length >= least ) for ( const one of run ) { if ( hash( one.at[ 0 ] * 3.1, one.at[ 1 ] ) > full ) continue; held.add( one.key ); list.push( one ); } run = []; };
				for ( let u = pu; u + apart < pu + PLOT - 5; u += apart ) {

					const at = spot( u + apart / 2, v + deep / 2 ), key = `${ Math.round( at[ 0 ] / 2 ) },${ Math.round( at[ 1 ] / 2 ) }`, lies = [];
					let ok = Math.max( Math.abs( at[ 0 ] ), Math.abs( at[ 1 ] ) ) < half && ! held.has( key );
					for ( let j = 0, n = Math.ceil( deep / 3 ); ok && j <= n; j ++ ) for ( const i of [ 0, 1 ] ) { const [ e, m ] = spot( u + apart * i, v + deep * j / n ); if ( ! within( e, m ) || ! free( e, m ) ) { ok = false; break; } lies.push( lie( e, m ) ); }
					if ( ! ok || Math.max( ...lies ) - Math.min( ...lies ) > 0.7 || Math.min( ...lies ) < 0.8 ) { close(); continue; }
					const seed = hash( at[ 0 ], at[ 1 ] );
					// (A trailer's nose is to the way, where its tractor comes for it. Piled highest in the middle of a plot, lower at its ends.)
					run.push( { kind, key, at, heading: Math.atan2( - uy, ux ) + ( row % 2 ? 0 : Math.PI ), y: lies.reduce( ( t, h ) => t + h, 0 ) / lies.length, pile: pile > 1 ? 1 + Math.floor( Math.min( 0.99, 0.35 + luck * 0.5 + seed * 0.35 ) * pile ) : 1, seed } );

				}
				close();

			}

		}

	}
	return list;

}
