import { box } from '../shape.mjs';

// The white marble tower behind the plaza with the glass cube, at Fifth Avenue and 59th Street (1968): fifty floors
// straight up without a step, all piers of white marble with bays of black glass between them.
const TOP = 215, OUT = 0.85, STEP = 3.05;
const marble = { finish: 'stone', wall: '#efece4' }, glass = { style: 'glass_dark', wall: '#3a3d40', glass: 'black', floor: 3.9, bay: 1.5 };
// Its two ends and its middle, which stands three metres further out on both sides.
const PARTS = [ [ - 39.2, - 0.9, - 8.1, 29.3 ], [ - 41.9, 29.3, - 4.95, 65.4 ], [ - 38.5, 65.4, - 8, 89.2 ] ];
const row = ( a, b ) => { const n = Math.round( ( b - a ) / STEP ); return Array.from( { length: n + 1 }, ( _, i ) => a + 0.55 + ( b - a - 1.1 ) * i / n ); };
const pier = ( x0, z0, x1, z1 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ 0, TOP ], ...marble } );
const sides = ( [ x0, z0, x1, z1 ] ) => row( z0, z1 ).flatMap( z => [ pier( x0 - OUT, z - 0.55, x0 + 0.2, z + 0.55 ), pier( x1 - 0.2, z - 0.55, x1 + OUT, z + 0.55 ) ] );
const [ west, , east ] = PARTS;

export default {
	id: '767-fifth', at: [ 40.76395, - 73.97265 ], heading: 29.3, pieces: [
		...PARTS.map( p => ( { ring: box( ...p ), y: [ 0, TOP - 1.5 ], ...glass } ) ),
		...PARTS.map( ( [ x0, z0, x1, z1 ] ) => ( { ring: box( x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3 ), y: [ TOP - 2.6, TOP - 0.2 ], ...marble } ) ),
		{ ring: box( - 34, 12, - 13, 76 ), y: [ TOP - 0.2, TOP + 4 ], finish: 'metal', wall: '#5c5f61' },
		...PARTS.flatMap( sides ),
		...row( west[ 0 ], west[ 2 ] ).map( x => pier( x - 0.55, west[ 1 ] - OUT, x + 0.55, west[ 1 ] + 0.2 ) ), ...row( east[ 0 ], east[ 2 ] ).map( x => pier( x - 0.55, east[ 3 ] - 0.2, x + 0.55, east[ 3 ] + OUT ) ),
	],
};
