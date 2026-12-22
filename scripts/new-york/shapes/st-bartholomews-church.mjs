import { box, dome, loft, round, spire } from '../shape.mjs';

// Saint Bartholomew's Church: a wide round-arched church of salmon brick and pale stone, a carved stone porch with
// three arches on Park Avenue, a gable over it, and a low tiled dome where its arms cross.
const brick = { style: 'gothic', wall: '#b89d89', glass: 'bronze', floor: 6.6, bay: 5 }, wall = { finish: 'stone', wall: '#b1967f' }, stone = { finish: 'stone', wall: '#d3c9b6' };
const tiles = { finish: 'ribs', wall: '#8a6957' }, dark = { finish: 'stone', wall: '#3f3129' };
const front = - 43.4, C = 2.1;	// (its middle, across)
// A roof with its ridge along the church (z), or across it (x).
const along = ( x0, z0, x1, z1, from, to, look = tiles ) => { const m = ( x0 + x1 ) / 2; return { ring: box( x0, z0, x1, z1 ), y: [ from, to ], top: [ [ m, z0 ], [ m, z0 ], [ m, z1 ], [ m, z1 ] ], ...look }; };
const over = ( x0, z0, x1, z1, from, to, look = tiles ) => { const m = ( z0 + z1 ) / 2; return { ring: box( x0, z0, x1, z1 ), y: [ from, to ], top: [ [ x0, m ], [ x1, m ], [ x1, m ], [ x0, m ] ], ...look }; };
// Half a round arch: a pier from `edge` out that leans in to the arch's middle, `r` its half width.
const half = ( at, r, side, edge, spring, z0, z1 ) => loft( [ [ 0, r ], [ spring, r ], [ spring + r * 0.6, r * 0.8 ], [ spring + r * 0.92, r * 0.4 ], [ spring + r, 0.01 ] ].map( ( [ y, w ] ) => { const a = at + side * w, b = at + side * edge; return [ box( Math.min( a, b ), z0, Math.max( a, b ), z1 ), y ]; } ), stone );
export default {
	id: 'st-bartholomews-church', at: [ 40.757257, - 73.972968 ], heading: 29.3, pieces: [
		// The porch: three arches with bronze doors behind them.
		{ ring: box( C - 12.4, - 41, C + 12.4, - 38 ), y: [ 0, 11 ], ...dark },
		...half( C, 2.8, - 1, 4.2, 5, front, - 41 ), ...half( C, 2.8, 1, 4.2, 5, front, - 41 ),
		...[ - 1, 1 ].flatMap( s => [ ...half( C + s * 7.4, 2.1, - s, 3.2, 4.6, front, - 41 ), ...half( C + s * 7.4, 2.1, s, 5, 4.6, front, - 41 ) ] ),
		{ ring: box( C - 12.4, front, C - 4.2, - 41 ), y: [ 6.7, 10.6 ], ...stone }, { ring: box( C + 4.2, front, C + 12.4, - 41 ), y: [ 6.7, 10.6 ], ...stone },
		{ ring: box( C - 4.2, front, C + 4.2, - 41 ), y: [ 7.8, 11.6 ], ...stone },
		{ ring: box( C - 12.8, front - 0.4, C + 12.8, - 40.8 ), y: [ 0, 0.5 ], ...stone },
		{ ring: box( C - 12.8, front - 0.3, C + 12.8, - 38 ), y: [ 11.6, 12.4 ], ...stone },
		// The nave with its great west window, and the lower aisles beside it.
		{ ring: box( - 16.9, - 41, 12.5, 5 ), y: [ 0, 11 ], ...brick, floor: 11 },
		{ ring: box( - 16.9, - 38, 12.5, 5 ), y: [ 11, 14.2 ], top: box( - 6.4, - 38, 10.6, 5 ), ...tiles },
		{ ring: box( - 6.6, - 38, 10.8, 5 ), y: [ 0, 21.5 ], ...brick, floor: 7.1 },
		along( - 6.8, - 37.4, 11, 5, 21.5, 27 ),
		along( - 6.7, - 38.1, 10.9, - 37.4, 21.5, 27.4, wall ),
		...[ [ 4.4, 12.4, 16.6 ], [ 3.8, 16.6, 18.4 ], [ 2.6, 18.4, 19.8 ] ].map( ( [ w, a, b ] ) => ( { ring: box( C - w, - 38.7, C + w, - 37.5 ), y: [ a, b ], ...dark, wall: '#4a4c56' } ) ),
		// The arms, their gables north and south, and the end behind the altar.
		{ ring: box( - 20.5, - 15.8, 21.2, 2.6 ), y: [ 0, 21.5 ], ...brick, floor: 7.1 },
		over( - 19.9, - 16, 20.6, 2.8, 21.5, 27 ),
		over( - 20.6, - 15.9, - 19.9, 2.7, 21.5, 27.4, wall ), over( 20.6, - 15.9, 21.3, 2.7, 21.5, 27.4, wall ),
		{ ring: box( - 9.8, 2.6, 14.2, 20.3 ), y: [ 0, 19 ], ...brick, floor: 6.3 },
		along( - 10, 2.8, 14.4, 20.5, 19, 24 ),
		// The crossing, its drum of windows, and the dome with a lantern.
		{ ring: box( - 9.2, - 16.4, 12, 3.2 ), y: [ 21.5, 28 ], ...wall },
		{ ring: round( 1.4, - 6.6, 9.6, 9.6, 16 ), top: round( 1.4, - 6.6, 9.6, 9.6, 16 ), y: [ 28, 32 ], ...brick, floor: 4, bay: 3.7 },
		{ ring: round( 1.4, - 6.6, 10, 10, 16 ), y: [ 32, 32.6 ], ...stone },
		...dome( round( 1.4, - 6.6, 9.4, 9.4, 16 ), 32.6, 6.4, { finish: 'stone', wall: '#a88c6c' }, 4 ),
		{ ring: round( 1.4, - 6.6, 1.3, 1.3, 8 ), y: [ 38.6, 40.6 ], ...stone },
		spire( round( 1.4, - 6.6, 1.6, 1.6, 8 ), 40.6, 42.2, { finish: 'stone', wall: '#c9a24a' } ),
		// The parish house behind the terrace.
		{ ring: box( - 39.2, - 15.7, - 21, 19.1 ), y: [ 0, 14 ], ...brick, floor: 4.7, bay: 4 },
		along( - 39.4, - 15.9, - 20.8, 19.3, 14, 18.5 ),
		{ ring: box( - 21, 5, - 9.8, 19.1 ), y: [ 0, 12.5 ], ...brick, floor: 4.2, bay: 4 },
	],
};
