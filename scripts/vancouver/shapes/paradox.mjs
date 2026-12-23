import { box } from '../../new-york/shape.mjs';

// The Paradox (2016): a tall three-sided tower with round corners that turns 45 degrees on its way up.
const look = { style: 'tower_rails', wall: '#cbd6d9', glass: 'steel', floor: 3.05, bay: 2.9 }, middle = [ 3, 20.5 ];
// (Its ring turned by `turn` degrees: three corners, each rounded with five points.)
const ring = turn => [ 0, 120, 240 ].flatMap( side => [ - 32, - 15, 0, 15, 32 ].map( k => { const a = ( turn + side + k ) * Math.PI / 180, r = 18.4 - 0.0036 * k * k; return [ middle[ 0 ] + Math.cos( a ) * r, middle[ 1 ] + Math.sin( a ) * r ]; } ) );
const steps = 9, floor = i => 17 + ( 182 - 17 ) * i / steps, turned = i => 175 - 45 + 45 * i / steps;
export default {
	id: 'paradox', at: [ 49.286878, - 123.124253 ], heading: 44.2, pieces: [
		{ ring: box( - 19.6, - 24, 20.2, 37 ), y: [ 0, 17 ], style: 'glass_banded', wall: '#c4cbcd', glass: 'steel', floor: 4.25, bay: 3 },
		...Array.from( { length: steps }, ( _, i ) => ( { ring: ring( turned( i ) ), y: [ floor( i ), floor( i + 1 ) ], top: ring( turned( i + 1 ) ), ...look } ) ),
		{ ring: ring( 175 ).map( ( [ x, z ] ) => [ middle[ 0 ] + ( x - middle[ 0 ] ) * 0.85, middle[ 1 ] + ( z - middle[ 1 ] ) * 0.85 ] ), y: [ 182, 188.5 ], style: 'glass_fins', wall: '#d3dcdf', glass: 'silver', floor: 6.5, bay: 2 },
	],
};
