import { box } from '../shape.mjs';

// Silver Towers: three thirty-storey towers alike in sand-coloured concrete, set round a lawn like the arms of a pinwheel. Each side
// is a grid of deep windows and, set back a step, one blank wall. x ahead: uptown; z right: Mercer Street.
const grid = { style: 'eggcrate', wall: '#dccbab', glass: 'smoke', floor: 2.83, bay: 3.4 }, blank = { finish: 'stone', wall: '#cdb995' };
// One tower with its long sides along x, or (`turned`) along z.
const plan = [ [ - 15.2, - 10.4 ], [ 9.1, - 10.4 ], [ 9.1, - 8.9 ], [ 16.7, - 8.9 ], [ 16.7, 2.8 ], [ 14.6, 2.8 ], [ 14.6, 10.6 ], [ - 9.1, 10.6 ], [ - 9.1, 8.8 ], [ - 16.7, 8.8 ], [ - 16.7, - 3 ], [ - 15.2, - 3 ] ];
const walls = [ box( 9.4, - 9.2, 17, - 6 ), box( 11.5, 3.1, 14.9, 10.9 ), box( - 17, 6, - 9.4, 9.1 ), box( - 15.5, - 10.7, - 12, - 3.3 ) ];

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;
const tower = ( id, at, turned ) => {

	const way = ring => turned ? ring.map( ( [ x, z ] ) => [ - z, x ] ) : ring;
	return { id, at, heading: 32.8, pieces: [
		{ ring: way( plan ), y: [ 0, 85 ], ...grid },
		...walls.map( ring => ( { ring: way( ring ), y: [ 0, 85.6 ], ...blank } ) ),
		{ ring: way( box( - 10.9, - 3.8, 8, 3.7 ) ), y: [ 85, 90 ], ...blank },
	].map( outward ) };

};

export default [ tower( 'silver-tower-1', [ 40.726944, - 73.997949 ], false ), tower( 'silver-tower-2', [ 40.726712, - 73.998598 ], true ), tower( 'silver-tower-3', [ 40.727177, - 73.998984 ], true ) ];
