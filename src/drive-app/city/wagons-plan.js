import { joinTracks } from './rails.js';
import { along, track } from './roadnet.js';

// The freight cars that stand about in rail yards: wherever the map has several tracks side by side, strings of them on
// those no train runs on, clear of the switches and the crossings. Plain sums: wagons.js draws them.

// How long each is (m, at a North American railway's size), and how often a string is of it ( [ there, anywhere else ] ).
export const WAGONS = {
	box: { long: 15.6, odds: [ 22, 24 ] }, tank: { long: 16.4, odds: [ 20, 24 ] }, grain: { long: 17.6, odds: [ 22, 12 ] }, open: { long: 15.8, odds: [ 12, 14 ] },
	stack: { long: 20.4, odds: [ 16, 26 ] }, timber: { long: 22.2, odds: [ 10, 0 ] }, autos: { long: 27.4, odds: [ 9, 0 ] }, shunter: { long: 17.4, odds: [ 0, 0 ] },
};
export const PAINTS = {
	box: [ 0x7a3527, 0x6b2f24, 0x2f5a3e, 0x2a4a72, 0xb08a2c, 0x8a8f90, 0x8a4a22 ], tank: [ 0x26282a, 0x2b2d2f, 0xd9d8d2, 0x26282a, 0x8f9497 ], grain: [ 0xa3a7a5, 0xb59a5c, 0x8f3a2c, 0xbdbfba, 0x6f7c86 ],
	open: [ 0x5a4038, 0x3a3c3e, 0x7a3a2a, 0x8f9497 ], stack: [ 0x8f3226, 0x2f5f92, 0x2d6a4a, 0xc26a24, 0xc9c8c2, 0x3d4650, 0x1c6f86 ], timber: [ 0xa97a26, 0x8a2f24, 0x2f5a3e ], autos: [ 0xb4b8b9, 0xa2a7a8, 0xc2b98a ], shunter: [ 0xb3301f, 0x24476e, 0xd0a21e, 0x2f5a3e ],
};
const GAP = 0.9, CELL = 12;
// How many more tracks there are beside one for it to be a yard, and how near (m).
const MORE = 3, BESIDE = 24;

/**
 * @param rails the city's tracks ([ east, north, ... ] in dm)
 * @param busy the lines trains run on ([ { way } ]: rails.js)
 * @param free( e, n ) whether a car can stand there; american whether the railways are North America's; near the spots to begin from ([ [ e, n ] ])
 * @return [ { kind, e, n, heading, pitch: 0, hex, sort, scale: [ across, up, along ] } ]
 */
export function planWagons( rails, { busy = [], free = () => true, american = true, near = [ [ 0, 0 ] ], most = 1100 } = {} ) {

	const size = american ? [ 1, 1, 1 ] : [ 0.93, 0.88, 0.8 ], spot = {}, cells = new Map(), key = ( x, y ) => Math.floor( x / CELL ) * 65536 + Math.floor( y / CELL );
	const put = ( e, n, ue, un, own ) => { const k = key( e, n ); ( cells.get( k ) ?? cells.set( k, [] ).get( k ) ).push( [ e, n, ue, un, own ] ); };
	const lines = joinTracks( rails ).map( p => track( Float32Array.from( p ) ) );
	lines.forEach( ( way, own ) => { for ( let d = 0; d <= way.length; d += 3 ) { along( way, d, spot ); put( spot.e, spot.n, spot.ue, spot.un, own ); } } );
	const running = new Set();
	for ( const { way } of busy ) for ( let d = 0; d <= way.length; d += 3 ) { along( way, d, spot ); running.add( `${ Math.round( spot.e / 2 ) },${ Math.round( spot.n / 2 ) }` ); }
	const runs = ( e, n ) => { const x = Math.round( e / 2 ), y = Math.round( n / 2 ); for ( let i = - 1; i <= 1; i ++ ) for ( let k = - 1; k <= 1; k ++ ) if ( running.has( `${ x + i },${ y + k }` ) ) return true; return false; };
	const around = function* ( e, n, r ) { for ( let x = Math.floor( ( e - r ) / CELL ); x <= Math.floor( ( e + r ) / CELL ); x ++ ) for ( let y = Math.floor( ( n - r ) / CELL ); y <= Math.floor( ( n + r ) / CELL ); y ++ ) yield* cells.get( x * 65536 + y ) ?? []; };
	// Whether there are tracks enough side by side; whether another is so near a car there would foul it.
	const yard = ( { e, n, ue, un }, own ) => { const seen = new Set(); for ( const [ x, y, vx, vy, other ] of around( e, n, BESIDE ) ) { if ( other === own || Math.abs( ue * vx + un * vy ) < 0.97 ) continue; const dx = x - e, dy = y - n, off = dx * un - dy * ue; if ( Math.abs( dx * ue + dy * un ) < 4 && Math.abs( off ) > 3 && Math.abs( off ) < BESIDE ) seen.add( Math.round( off / 3.4 ) ); } return seen.size >= MORE; };
	const fouled = ( e, n, own ) => { for ( const [ x, y, , , other ] of around( e, n, 3.4 ) ) if ( other !== own && ( x - e ) ** 2 + ( y - n ) ** 2 < 3.4 * 3.4 ) return true; return false; };

	const rank = lines.map( ( way, own ) => { along( way, way.length / 2, spot ); return [ Math.min( ...near.map( ( [ x, y ] ) => Math.hypot( spot.e - x, spot.n - y ) ) ), own ]; } ).filter( ( [ , own ] ) => lines[ own ].length > 70 ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
	const kinds = Object.entries( WAGONS ), all = kinds.reduce( ( sum, [ , { odds } ] ) => sum + odds[ american ? 0 : 1 ], 0 ), list = [];
	for ( const [ , own ] of rank ) {

		const way = lines[ own ];
		along( way, 0, spot );
		let seed = ( Math.round( spot.e * 7 ) * 73856093 ^ Math.round( spot.n * 7 ) * 19349663 ) >>> 0;
		const random = () => ( ( seed = ( Math.imul( seed, 1664525 ) + 1013904223 ) >>> 0 ) / 4294967296 ), any = some => some[ Math.floor( random() * some.length ) ];
		const draw = () => { let r = random() * all; for ( const [ kind, { odds } ] of kinds ) if ( ( r -= odds[ american ? 0 : 1 ] ) < 0 ) return kind; return 'box'; };
		random(); random();
		// (Some tracks are empty. The rest: a string, a gap, the next.)
		if ( random() < 0.16 ) continue;
		let d = 14 + random() * 26, left = 0, kind = 'box', mixed = false, hex = 0, first = false;
		while ( d < way.length - 20 && list.length < most ) {

			if ( left <= 0 ) { left = 4 + Math.floor( random() * 13 ); kind = draw(); mixed = ! [ 'grain', 'autos', 'stack', 'open' ].includes( kind ) && random() < 0.5; hex = any( PAINTS[ kind ] ); first = random() < 0.14; }
			const what = first ? 'shunter' : mixed ? draw() : kind, long = WAGONS[ what ].long * size[ 2 ];
			if ( d + long > way.length - 12 ) break;
			let clear = true; const spots = [];
			for ( let k = 0; k <= 4 && clear; k ++ ) { along( way, d + long * k / 4, spot ); spots.push( [ spot.e, spot.n ] ); clear = free( spot.e, spot.n ) && ! runs( spot.e, spot.n ) && ! fouled( spot.e, spot.n, own ) && ( k !== 2 || yard( spot, own ) ); }
			// (Something in the way: the string ends, and the next begins further on.)
			if ( ! clear ) { left = 0; d += 7; continue; }
			const [ a, , mid, , b ] = spots, flip = what === 'shunter' && random() < 0.5 ? Math.PI : 0;
			list.push( { kind: what, e: ( a[ 0 ] + b[ 0 ] ) / 4 + mid[ 0 ] / 2, n: ( a[ 1 ] + b[ 1 ] ) / 4 + mid[ 1 ] / 2, heading: Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) + flip, long, hex: what === kind && what !== 'stack' && random() < 0.75 ? hex : any( PAINTS[ what ] ), sort: Math.floor( random() * 4 ), scale: size } );
			first = false;
			d += long + GAP;
			if ( -- left <= 0 ) d += 18 + random() * 50;

		}

	}
	return list;

}
