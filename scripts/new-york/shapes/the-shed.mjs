import { box } from '../shape.mjs';

// The Shed: a glass and steel building beside 15 Hudson Yards with a silver shell over it that rolls out
// on big wheels to make a hall: puffed-up silver quilts in a net of steel.
const steel = { finish: 'metal', wall: '#8f979c' }, quilt = { finish: 'metal', wall: '#dfe4e7' };
// The shell: x across, z along the way it rolls; its foot open below LIFT.
const X0 = - 17.2, X1 = 25.2, Z0 = 11, Z1 = 57.8, LIFT = 7, TOP = 37, pieces = [
	{ ring: box( - 35, - 24.4, - 17.9, 15.3 ), y: [ 0, 5.5 ], style: 'glass_fins', wall: '#a9b0b5', glass: 'grey', floor: 5.5, bay: 3 },
	{ ring: box( - 17.2, - 23.4, 25.2, 14 ), y: [ 0, 34 ], style: 'glass_fins', wall: '#8c959b', glass: 'grey', floor: 5.7, bay: 3 },
	// The rails it rolls along, and its sill to the plaza.
	...[ X0 - 1.3, X1 - 0.2 ].map( x => ( { ring: box( x, - 23, x + 1.5, Z1 + 1 ), y: [ 0, 0.12 ], ...steel } ) ),
	{ ring: box( X0, Z1 - 1, X1, Z1 + 1 ), y: [ 0, 0.1 ], ...steel },
	// The hall's glass foot, and the silver above.
	{ ring: box( X0 + 1.4, Z0 + 1, X1 - 1.4, Z1 - 1.4 ), y: [ 0, LIFT ], style: 'glass_fins', wall: '#7c858b', glass: 'black', floor: 7, bay: 4 },
	{ ring: box( X0, Z0, X1, Z1 ), y: [ LIFT, TOP - 4 ], ...quilt },
	{ ring: box( X0, Z0, X1, Z1 ), y: [ TOP - 4, TOP ], top: box( X0 + 4, Z0, X1 - 4, Z1 - 4 ), ...quilt },
	{ ring: box( X0 - 0.4, Z0 - 0.4, X1 + 0.4, Z1 + 0.4 ), y: [ LIFT - 1.6, LIFT + 0.4 ], ...steel },
];
// The net: two crossing bars in every square of it.
const bar = ( a, b, y0, y1, side ) => { const w = 0.55, at = ( p, d ) => side.z === undefined ? [ side.x, p ] && [ [ side.x - 0.2 * side.out, p - d ], [ side.x + 0.45 * side.out, p - d ], [ side.x + 0.45 * side.out, p + d ], [ side.x - 0.2 * side.out, p + d ] ] : [ [ p - d, side.z - 0.2 * side.out ], [ p - d, side.z + 0.45 * side.out ], [ p + d, side.z + 0.45 * side.out ], [ p + d, side.z - 0.2 * side.out ] ]; pieces.push( { ring: at( a, w ), y: [ y0, y1 ], top: at( b, w ), ...steel, wall: '#8b949a' } ); };
const net = ( from, to, n, side ) => { const w = ( to - from ) / n, h = ( TOP - 4 - LIFT ) / 2; for ( let i = 0; i < n; i ++ ) for ( let j = 0; j < 2; j ++ ) { const a = from + 0.7 + i * ( w - 1.4 / n ), b = a + w - 1.4 / n, y = LIFT + 0.3 + j * h; bar( a, b, y, y + h - 0.3, side ); bar( b, a, y, y + h - 0.3, { ...side } ); } };
net( Z0, Z1, 4, { x: X0, out: - 1 } ); net( Z0, Z1, 4, { x: X1, out: 1 } ); net( X0, X1, 4, { z: Z1, out: 1 } );
// The wheels, two to a side on their rails, each an eight-sided disc in a steel frame.
for ( const x of [ X0 - 0.5, X1 + 0.5 ] ) for ( const z of [ 26, 54 ] ) {

	const d = h => box( x - 0.35, z - h, x + 0.35, z + h );
	pieces.push( { ring: d( 0.4 ), y: [ 0, 0.55 ], top: d( 0.95 ), ...steel, wall: '#4a4f53' }, { ring: d( 0.95 ), y: [ 0.55, 1.35 ], ...steel, wall: '#4a4f53' }, { ring: d( 0.95 ), y: [ 1.35, 1.9 ], top: d( 0.4 ), ...steel, wall: '#4a4f53' } );
	pieces.push( { ring: box( x - 0.55, z - 2.6, x + 0.55, z + 2.6 ), y: [ 1.9, LIFT - 1.6 ], top: box( x - 0.4, z - 0.7, x + 0.4, z + 0.7 ), ...steel } );

}

export default { id: 'the-shed', at: [ 40.753321, - 74.002867 ], heading: 28.5, pieces };
