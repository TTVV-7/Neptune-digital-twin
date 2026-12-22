// The Flatiron Building: a wedge between Fifth Avenue and Broadway with a rounded prow only a window wide, cream
// limestone and terracotta cut in bands, shallow bays swelling out of its long sides, arches at the top and a
// heavy cornice all round. x ahead: uptown, the way the prow points; z right: Broadway.
const F = 3.9;
const walls = { style: 'granite', wall: '#f4e6c8', glass: 'smoke', floor: F, bay: 2.7 }, stone = { finish: 'stone', wall: '#ddd0b3' };
// The prow: a round of r m between the Broadway side (z 11.4) and the Fifth Avenue side.
const r = 2.7, cx = 40.9, cz = 8.7, turn = 66 * Math.PI / 180;
const nose = Array.from( { length: 7 }, ( _, i ) => { const a = Math.PI / 2 - i / 6 * ( Math.PI / 2 + turn ); return [ cx + Math.cos( a ) * r, cz + Math.sin( a ) * r ]; } );
const foot = [ [ - 16.2, 11.4 ], ...nose, [ - 6.2, - 14.9 ], [ - 8.4, - 14 ], [ - 17.6, 8.2 ], [ - 17.4, 10.6 ] ];
// A ring with every side moved d m out.
const out = ( ring, d ) => ring.map( ( q, i ) => {

	const a = ring.at( i - 1 ), b = ring[ ( i + 1 ) % ring.length ], n = ( p, s ) => { const l = Math.hypot( s[ 0 ] - p[ 0 ], s[ 1 ] - p[ 1 ] ); return [ ( s[ 1 ] - p[ 1 ] ) / l, - ( s[ 0 ] - p[ 0 ] ) / l ]; };
	const [ u, v ] = n( a, q ), [ s, t ] = n( q, b ), k = d / ( 1 + u * s + v * t );
	return [ q[ 0 ] - ( u + s ) * k, q[ 1 ] - ( v + t ) * k ];

} );
const band = ( y0, y1, d, d1 = d ) => ( { ring: out( foot, d ), y: [ y0, y1 ], ...d1 !== d && { top: out( foot, d1 ) }, ...stone } );
// One of the swelling bays on a long side, from `along` m on it, w m wide.
const bay = ( [ ax, az ], [ bx, bz ], along, w ) => {

	const l = Math.hypot( bx - ax, bz - az ), u = ( bx - ax ) / l, v = ( bz - az ) / l, side = az > 0 ? 1 : - 1, nx = - v * side, nz = u * side;
	const p = ( s, o ) => [ ax + u * s + nx * o, az + v * s + nz * o ];
	return { ring: [ p( along, - 1.6 ), p( along, 0.1 ), p( along + 1.6, 0.9 ), p( along + w - 1.6, 0.9 ), p( along + w, 0.1 ), p( along + w, - 1.6 ) ], y: [ 5 * F + 0.8, 17 * F - 0.7 ], ...walls };

};
const fifth = [ [ - 6.2, - 14.9 ], nose[ 6 ] ], broadway = [ [ - 16.2, 11.4 ], nose[ 0 ] ];
// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'flatiron', at: [ 40.74093, - 73.989688 ], heading: 6.2, pieces: [
		{ ring: foot, y: [ 0, 5 * F ], ...walls, wall: '#fbf0d8', floor: F, bay: 3.6 },
		band( F - 0.4, F + 0.3, 0.35 ),
		{ ring: foot, y: [ 5 * F, 17 * F ], ...walls },
		band( 5 * F - 0.3, 5 * F + 0.8, 0.6 ),
		...[ 5.5, 20.5, 35.5 ].map( s => bay( ...fifth, s, 10 ) ), ...[ 7, 23, 39 ].map( s => bay( ...broadway, s, 10.5 ) ),
		{ ring: foot, y: [ 17 * F, 21 * F ], ...walls, style: 'cast_iron', wall: '#f6e9cd', bay: 3.4 },
		band( 17 * F - 0.7, 17 * F + 0.4, 0.5, 1 ),
		// The cornice, and the balustrade over it.
		band( 20.6 * F, 21.2 * F, 0.3, 1.7 ),
		band( 21.2 * F, 21.6 * F, 1.9 ),
		band( 21.6 * F, 87, 0.7 ),
		{ ring: [ [ - 13, 8 ], [ 12, 8 ], [ 12, - 3 ], [ - 6, - 10 ] ], y: [ 87, 91.5 ], ...stone },
	].map( outward ),
};
