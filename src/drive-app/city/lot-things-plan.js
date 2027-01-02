import { DEEP, STALL } from './car-parks.js';

// What stands in an open-air car park besides its cars: raised beds at the ends of its rows with a shrub and a young tree, bays by
// the door for drivers with a wheelchair, a supermarket's cart corrals, a pair of donation bins, and concrete wheel stops. Plain
// sums, from the rows of stalls car-parks.js lays (`bays`): nothing of three.js.

const hash = ( x, y ) => { const v = Math.sin( x * 12.9898 + y * 78.233 ) * 43758.5453; return v - Math.floor( v ); };
const TREES = [ 'maple', 'maple', 'cherry', 'birch', 'oak' ];

/**
 * @param rows data.bays
 * @param built( e, n ) whether a building's there; taken( e, n ) whether something else has the spot (a dealer's cars, a sign); soft( e, n ) whether it's grass or gravel
 * @param markets [ [ e, n ] ] where the supermarkets are; wide whether it's a country of beds and trees in car parks (North America, Australia)
 * @returns { list: [ { kind, at: [ e, n ], heading, seed } ], trees: [ kind, e, n, heading, height ], on( e, n ) whether one has the stall there }
 */
export function planLotThings( rows, { built = () => false, taken = () => false, soft = () => false, markets = [], wide = true, half = Infinity, most = 6000 } = {} ) {

	const list = [], trees = [], held = new Map(), near = new Map(), CELL = 8;
	const once = ( kind, e, n, apart ) => { const all = near.get( kind ) ?? near.set( kind, [] ).get( kind ); if ( all.some( ( [ x, y ] ) => Math.hypot( x - e, y - n ) < apart ) ) return false; all.push( [ e, n ] ); return true; };
	for ( let k = 0; k + 3 < ( rows?.length ?? 0 ) && list.length < most; k += 4 ) {

		const x = rows[ k ] / 10, y = rows[ k + 1 ] / 10, turn = rows[ k + 2 ] / 50 * Math.PI / 180, ix = Math.sin( turn ), iy = Math.cos( turn ), many = rows[ k + 3 ];
		if ( many < 6 || Math.max( Math.abs( x ), Math.abs( y ) ) > half ) continue;
		const spot = ( i, d ) => [ x + iy * ( i + 0.5 ) * STALL + ix * d, y - ix * ( i + 0.5 ) * STALL + iy * d ], used = new Set();
		if ( soft( ...spot( 1, 2.5 ) ) ) continue;
		const free = i => i >= 0 && i < many && ! used.has( i ) && [ 0.8, DEEP / 2, DEEP - 0.6 ].every( d => ! taken( ...spot( i, d ) ) );
		const put = ( kind, i, d = DEEP / 2, keep = true ) => {

			const at = spot( i, d );
			list.push( { kind, at, heading: turn, seed: hash( ...at ) } );
			if ( ! keep ) return;
			used.add( i );
			const [ e, n ] = spot( i, DEEP / 2 ), key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
			if ( held.has( key ) ) held.get( key ).push( [ e, n, ix, iy ] ); else held.set( key, [ [ e, n, ix, iy ] ] );

		};
		const middle = Math.floor( many / 2 ), nose = [ 1, 3, 5, 7, 9 ].some( d => built( ...spot( middle, DEEP + d ) ) );
		if ( nose && free( middle ) && free( middle - 1 ) && once( 'access', ...spot( middle, 2.5 ), 45 ) ) { put( 'access', middle - 1 ); put( 'access', middle ); }
		if ( wide ) for ( const i of new Set( [ 0, many - 1, ...Array.from( { length: Math.floor( many / 15 ) }, ( _, j ) => ( j + 1 ) * 15 ).filter( i => i < many - 6 ) ] ) ) {

			if ( many < 9 && i || ! free( i ) ) continue;
			put( 'bed', i );
			const [ e, n ] = spot( i, DEEP / 2 ), luck = hash( n, e );
			if ( luck < 0.72 ) trees.push( [ TREES[ Math.floor( hash( Math.round( x / 90 ), Math.round( y / 90 ) ) * TREES.length ) ], e, n, luck * 6, 4.2 + luck * 2.6 ] );

		}
		if ( many >= 9 ) {

			const at = Math.floor( many / 3 ), [ e, n ] = spot( at, 2.5 );
			if ( free( at ) && markets.some( ( [ a, b ] ) => Math.hypot( a - e, b - n ) < 110 ) && once( 'corral', e, n, 24 ) ) put( 'corral', at );
			if ( wide && free( many - 2 ) && hash( Math.round( x / 40 ), Math.round( y / 40 ) ) < 0.4 && once( 'donate', ...spot( many - 2, 2.5 ), 170 ) ) put( 'donate', many - 2 );

		}
		// (Wheel stops all over one car park, or none in it.)
		if ( hash( Math.floor( x / 120 ), Math.floor( y / 120 ) ) < 0.45 ) for ( let i = 0; i < many; i ++ ) if ( ! used.has( i ) || list.some( one => one.kind === 'access' && Math.hypot( one.at[ 0 ] - spot( i, 2.5 )[ 0 ], one.at[ 1 ] - spot( i, 2.5 )[ 1 ] ) < 0.1 ) ) if ( ! taken( ...spot( i, DEEP - 0.6 ) ) ) put( 'stop', i, DEEP - 0.55, false );

	}
	const on = ( e, n ) => {

		for ( let a = - 1; a <= 1; a ++ ) for ( let b = - 1; b <= 1; b ++ ) for ( const [ x, y, ix, iy ] of held.get( `${ Math.floor( e / CELL ) + a },${ Math.floor( n / CELL ) + b }` ) ?? [] ) if ( Math.abs( ( e - x ) * ix + ( n - y ) * iy ) < DEEP / 2 && Math.abs( ( e - x ) * iy - ( n - y ) * ix ) < STALL / 2 - 0.1 ) return true;
		return false;

	};
	return { list, trees, on };

}

// Where the supermarkets' doors are, of trade-plan.js's businesses.
export const marketsOf = trades => ( trades?.list ?? [] ).filter( one => one.kind === 'market' ).map( one => one.at );
