import { round } from '../shape.mjs';

// Vessel: an open copper-coloured basket of stairs, narrow at the foot and wide at the rim. Eight rings
// of landings, each a half step round from the last, with a flight of stairs up to each side of every one.
const N = 6, LEVELS = 8, RISE = 5.6, copper = { finish: 'metal', wall: '#c98a58' }, dark = { finish: 'metal', wall: '#a56a42' };
const radius = k => 8 + 12.4 * ( k / ( LEVELS - 1 ) ) ** 0.8, y = k => 0.5 + k * RISE;
// (A plate along the ring at an angle: half as long as `half` m each way, `deep` m through.)
const plate = ( a, r, half, deep ) => { const c = Math.cos( a ), s = Math.sin( a ), at = ( out, along ) => [ c * ( r + out ) - s * along, s * ( r + out ) + c * along ]; return [ at( 0, - half ), at( deep, - half ), at( deep, half ), at( 0, half ) ]; };
const angle = ( k, i ) => ( i + ( k % 2 ) / 2 ) / N * 2 * Math.PI, pieces = [ { ring: round( 0, 0, 23.2, 23.2, 20 ), y: [ 0, 0.25 ], finish: 'stone', wall: '#a9a59c' } ];
for ( let k = 0; k < LEVELS; k ++ ) for ( let i = 0; i < N; i ++ ) {

	const a = angle( k, i ), half = 2 + 0.28 * k;
	if ( k ) pieces.push( { ring: plate( a, radius( k ), half, 2.6 ), y: [ y( k ) - 0.8, y( k ) + 1 ], ...copper } );
	if ( k < LEVELS - 1 ) for ( const side of [ - 1, 1 ] ) {

		const b = angle( k + 1, i + ( side > 0 ? k % 2 : k % 2 - 1 ) ), from = a + side * half * 0.6 / radius( k ), to = b - side * ( half + 0.3 ) * 0.6 / radius( k + 1 );
		pieces.push( { ring: plate( from, radius( k ) + 0.2, 1.1, 2.2 ), y: [ Math.max( 0.25, y( k ) - 0.7 ), y( k + 1 ) + 0.9 ], top: plate( to, radius( k + 1 ) + 0.2, 1.1, 2.2 ), ...dark } );

	}

}

export default { id: 'vessel', at: [ 40.753806, - 74.002157 ], heading: 58.6, pieces };
