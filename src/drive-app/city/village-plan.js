// What a village street has all along it and the open map hardly ever says: the fence before every garden, each owner's own, with a gate in it,
// and the wooden poles that carry the power from house to house. For the regions that ask for them (regions.js's `fenced` and `wired`).
// Plain sums: district.js draws the fences, poles.js the poles.
import { SEAT } from './plots-plan.js';

const hash = ( a, b ) => ( Math.sin( a * 12.9898 + b * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;
const STEP = 2.4, MOST = 9000;
// How far behind the kerb the gardens begin: past the walk of a street, or past a lane's verge.
const WALK = 3.3, VERGE = 1.5;
// What they're made of (fences.js's styles): how many of a hundred, how high (m), the colours.
export const KINDS = [
	{ style: 'board', share: 38, high: 1.55, hexes: [ 0x8a7a68, 0x77695a, 0x6e5a44, 0x9a8c7a, 0x5f5a52 ] },
	{ style: 'picket', share: 18, high: 1.15, hexes: [ 0xf2efe6, 0xe9e6dc, 0xdcd8cb ] },
	{ style: 'iron', share: 20, high: 1.45, hexes: [ 0x2b2b2e, 0x3a4a3e, 0x5a3a2c ] },
	{ style: 'wall', share: 12, high: 1.2, hexes: [ 0xc4bfb2, 0xb7ad98, 0xd6cfbe ] },
	{ style: 'slat', share: 12, high: 1.35, hexes: [ 0x9a6b45, 0x4a4d50, 0x7a4a34 ] },
];
export const STYLES = KINDS.map( k => k.style );

const driven = road => ! ( road[ 3 ] || road[ 7 ] || /path|service|track|pedestrian/.test( road[ 2 ] ) );

/** A road's stations every `step` m: [ { x, y, ux, uy, long } ] (m). */
export function stationsOf( line, step ) {

	const out = [];
	for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, bx = line[ i + 2 ] / 10, by = line[ i + 3 ] / 10, d = Math.hypot( bx - ax, by - ay );
		if ( d < 0.3 ) continue;
		const n = Math.max( 1, Math.round( d / step ) );
		for ( let k = 0; k < n; k ++ ) out.push( { x: ax + ( bx - ax ) * ( k + 0.5 ) / n, y: ay + ( by - ay ) * ( k + 0.5 ) / n, ux: ( bx - ax ) / d, uy: ( by - ay ) / d, long: d / n } );

	}
	return out;

}

/**
 * The fences before the gardens.
 * @param roads place.js's: [ line (dm, flat), width, kind, how high its deck is or null, ... ]
 * @param homes the middles of the houses, m: [ x, y ]
 * @param free( x, y ) whether a fence can stand there: off the streets and paths, out of the buildings and the water, on nobody's square
 * @returns { fences: [ style, how high (cm), x, y (dm), turn (hundredths, from north, clockwise), how long (dm), colour, ... ],
 *   seats: the benches some have by the gate, as planPlots()'s things }
 */
export function planYardFences( roads, homes, { half = Infinity, free = () => true } = {} ) {

	const C = 30, near = new Map(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C ), r = Math.round, out = [], seats = [], seen = new Set();
	homes.forEach( ( [ x, y ], i ) => { const k = key( x, y ), list = near.get( k ); if ( list ) list.push( i ); else near.set( k, [ i ] ); } );
	for ( const road of roads ) {

		if ( ! driven( road ) || road[ 1 ] < 3 ) continue;
		const off = road[ 1 ] / 2 + ( road[ 1 ] > 5.5 ? WALK : VERGE ), stations = stationsOf( road[ 0 ], STEP );
		for ( const side of [ - 1, 1 ] ) {

			// Whose garden it is: the nearest house on that side, no further back than a garden's deep.
			const whose = stations.map( s => {

				let best = - 1, least = 30, along = 0;
				for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const i of near.get( key( s.x + s.uy * side * 22 + a * C, s.y - s.ux * side * 22 + b * C ) ) ?? [] ) {

					const dx = homes[ i ][ 0 ] - s.x, dy = homes[ i ][ 1 ] - s.y, back = ( dx * s.uy - dy * s.ux ) * side - off, l = dx * s.ux + dy * s.uy, far = Math.abs( l ) + Math.max( 0, back - 12 ) * 0.4;
					if ( back > 1 && back < 45 && Math.abs( l ) < 26 && far < least ) { least = far; best = i; along = l; }

				}
				return [ best, along ];

			} );
			stations.forEach( ( s, k ) => {

				const [ i, along ] = whose[ k ];
				if ( i < 0 || out.length / 7 >= MOST ) return;
				const x = s.x + s.uy * side * off, y = s.y - s.ux * side * off, spot = `${ r( x / 1.2 ) },${ r( y / 1.2 ) }`;
				if ( Math.abs( x ) > half || Math.abs( y ) > half || seen.has( spot ) || ! free( x, y ) || ! free( x + s.ux * 1.1, y + s.uy * 1.1 ) || ! free( x - s.ux * 1.1, y - s.uy * 1.1 ) ) return;
				seen.add( spot );
				const [ hx, hy ] = homes[ i ].map( v => r( v ) );
				let roll = hash( hx, hy ) * 100, style = 0;
				while ( style < KINDS.length - 1 && roll >= KINDS[ style ].share ) roll -= KINDS[ style ++ ].share;
				const kind = KINDS[ style ], hex = kind.hexes[ Math.floor( hash( hy, hx + 3 ) * kind.hexes.length ) ];
				// (The gate, to one side of the house: iron, a little higher.)
				const gate = Math.abs( along - ( hash( hx, hy + 7 ) < 0.5 ? - 6 : 6 ) ) < s.long / 2 && kind.style !== 'iron';
				if ( gate && road[ 1 ] > 5.5 && hash( hx + 11, hy ) < 0.45 ) {

					// (Its back to the fence, a step from the gate.)
					const e = x + s.ux * 2.6 - s.uy * side * 0.5, n = y + s.uy * 2.6 + s.ux * side * 0.5;
					if ( free( e, n ) ) seats.push( SEAT, r( e * 10 ), r( n * 10 ), r( ( Math.atan2( s.ux, s.uy ) + ( side < 0 ? Math.PI : 0 ) ) * 100 ), 9, 9 );

				}
				out.push( gate ? STYLES.indexOf( 'iron' ) : style, r( ( gate ? Math.max( 1.5, kind.high + 0.1 ) : kind.high * ( 0.92 + hash( hx + 5, hy ) * 0.16 ) ) * 100 ), r( x * 10 ), r( y * 10 ), r( Math.atan2( s.ux, s.uy ) * 100 ), r( ( s.long + 0.05 ) * 10 ), gate ? KINDS[ 2 ].hexes[ ( hx & 1 ) + 1 ] : hex );

			} );

		}

	}
	return { fences: out, seats };

}

/** The poles down one side of each street with houses on it, as the map would have them (planPoles()'s things): spots and the lines through them. */
export function planVillagePoles( roads, homes, { half = Infinity, apart = 38, free = () => true } = {} ) {

	const things = [], stood = [], C = 40, near = new Set(), key = ( x, y ) => Math.floor( x / C ) * 65536 + Math.floor( y / C );
	for ( const [ x, y ] of homes ) for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) near.add( key( x + a * C, y + b * C ) );
	const pole = { class: 'power_pole', source_tags: '{"material":"wood"}' };
	for ( const road of roads ) {

		if ( ! driven( road ) || road[ 1 ] < 4 ) continue;
		const stations = stationsOf( road[ 0 ], 4 ), side = hash( road[ 0 ][ 0 ], road[ 0 ][ 1 ] ) < 0.5 ? - 1 : 1, off = road[ 1 ] / 2 + 1.1;
		let gone = apart - 6, run = [];
		const end = () => { if ( run.length > 1 ) things.push( [ 2, run, { class: 'minor_line' } ] ); run = []; };
		for ( const s of stations ) {

			gone += s.long;
			if ( gone < apart ) continue;
			const x = s.x + s.uy * side * off, y = s.y - s.ux * side * off;
			if ( Math.abs( x ) > half || Math.abs( y ) > half || ! near.has( key( x, y ) ) ) { end(); continue; }
			// (Where it can't stand, by a crossing or a wall, a few metres on.)
			if ( ! free( x, y ) || stood.some( q => Math.hypot( q[ 0 ] - x, q[ 1 ] - y ) < apart * 0.4 ) ) { if ( gone > apart * 1.7 ) end(); continue; }
			stood.push( [ x, y ] ); run.push( [ x, y ] ); things.push( [ 1, [ x, y ], pole ] );
			gone = 0;

		}
		end();

	}
	return things;

}

/** A church the map has twice, from two of its sources, a few metres apart: the same size, lying the same way, one of them without a name. [ [ the one to keep, the other ] ] by their places in the list. */
export function twins( list ) {

	const out = [], used = new Set(), from = f => f.p[ '@geometry_source' ] ?? '', named = f => !! f.p[ '@name' ];
	const about = ring => {

		const m = [ 0, 1 ].map( k => ring.reduce( ( sum, q ) => sum + q[ k ], 0 ) / ring.length );
		let xx = 0, yy = 0, xy = 0;
		for ( const [ x, y ] of ring ) { xx += ( x - m[ 0 ] ) ** 2; yy += ( y - m[ 1 ] ) ** 2; xy += ( x - m[ 0 ] ) * ( y - m[ 1 ] ); }
		return { m, way: Math.atan2( 2 * xy, xx - yy ) / 2, long: Math.max( ...ring.map( q => Math.hypot( q[ 0 ] - m[ 0 ], q[ 1 ] - m[ 1 ] ) ) ) * 2 };

	};
	const is = list.map( f => about( f.ring ) );
	for ( let i = 0; i < list.length; i ++ ) for ( let j = 0; j < list.length; j ++ ) {

		// (The one with the name is the map's own, drawn by hand from an old picture; the other was measured, and later.)
		if ( i === j || used.has( i ) || used.has( j ) || ! named( list[ j ] ) || named( list[ i ] ) || ! from( list[ i ] ) || from( list[ i ] ) === from( list[ j ] ) ) continue;
		const a = is[ i ], b = is[ j ], size = list[ i ].area / list[ j ].area;
		if ( size < 0.7 || size > 1.43 || Math.abs( Math.sin( a.way - b.way ) ) > 0.2 || Math.hypot( a.m[ 0 ] - b.m[ 0 ], a.m[ 1 ] - b.m[ 1 ] ) > Math.min( a.long, b.long ) * 0.7 ) continue;
		used.add( i ); used.add( j ); out.push( [ i, j ] );

	}
	return out;

}
