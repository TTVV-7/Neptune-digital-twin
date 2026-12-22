import { box } from '../shape.mjs';

// VIA 57 West: a pyramid with one corner pulled up. A block round a green court whose roof is one warped sheet,
// low on three corners and 142 m high over the north-east one, so it sails up from the river.
const X0 = - 29.4, X1 = 29.3, Z0 = - 74.8, Z1 = 75.3, LOW = 14, HIGH = 128, U = [ 0.31, 0.68 ], V = [ 0.127, 0.87 ];	// (the court's sides, as shares across and along)
const steel = { style: 'eggcrate', wall: '#bdc4c7', glass: 'grey', floor: 3.55, bay: 3.6 };
const at = ( [ u, v ] ) => [ X0 + ( X1 - X0 ) * u, Z0 + ( Z1 - Z0 ) * v ], y = t => LOW + HIGH * t;
// (The sheet is LOW + HIGH u v metres up: at share t of its rise a wing is what's left of it where u v is over t.)
const wing = ( u0, u1, v0, v1 ) => {

	const cut = t => { const u = v => Math.min( u1, Math.max( u0, t / v ) ), v = w => Math.min( v1, Math.max( v0, t / w ) ); const a = [ u( v1 ), v( u( v1 ) || 1e-6 ) ], b = [ u( v( u1 ) || 1e-6 ), v( u1 ) ], m = Math.sqrt( Math.max( 0, t ) ), mu = Math.min( b[ 0 ], Math.max( a[ 0 ], ( a[ 0 ] + b[ 0 ] ) / 2 ) );
		void m;
		return [ [ a[ 0 ], v1 ], [ u1, v1 ], [ u1, v1 ], [ u1, b[ 1 ] ], b, [ mu, v( mu || 1e-6 ) ], a ].map( at ); };
	const end = u1 * v1, start = u0 * v0, marks = [ start, ...[ u0 * v1, u1 * v0 ].filter( t => t > start + 0.01 && t < end - 0.01 ), ...[ 0.33, 0.66 ].map( k => start + ( end - start ) * k ), end ].sort( ( p, q ) => p - q ).filter( ( t, i, l ) => ! i || t - l[ i - 1 ] > 0.012 );
	const base = { ring: [ [ u0, v0 ], [ u1, v0 ], [ u1, v1 ], [ u0, v1 ] ].map( at ), y: [ 0, y( start ) ], ...steel };
	return [ base, ...marks.slice( 1 ).map( ( t, i ) => ( { ring: cut( marks[ i ] + 1e-6 ), y: [ y( marks[ i ] ), y( t ) ], top: cut( t - 1e-6 ), ...steel } ) ) ];

};
export default {
	id: 'via-57-west', at: [ 40.771467, - 73.99303 ], heading: 29.4, pieces: [
		// The court's garden, two floors up.
		{ ring: box( - 14, - 60, 14, 60 ), y: [ 0, 8 ], finish: 'stone', wall: '#6d8a4a' },
		...wing( U[ 1 ], 1, 0, V[ 1 ] ), ...wing( 0, 1, V[ 1 ], 1 ), ...wing( 0, U[ 0 ], V[ 0 ], V[ 1 ] ), ...wing( 0, U[ 1 ], 0, V[ 0 ] ),
	],
};
