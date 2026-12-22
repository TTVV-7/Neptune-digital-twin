import { box, loft, round, shrink, spire } from '../shape.mjs';

// St. Patrick's Cathedral: white marble, a cross in plan with steep slate roofs, two spires a hundred metres high on
// Fifth Avenue with a gable and a rose window between them, and a pinnacle on every buttress of the nave.
const white = '#e9e4d8', dark = { finish: 'stone', wall: '#343a46' }, stone = { finish: 'stone', wall: white }, slate = { finish: 'stone', wall: '#7b8386' };
const tall = { style: 'gothic', wall: white, glass: 'smoke' };
const front = - 35.6;	// (The wall on Fifth Avenue.)

// A pane on a wall: `at` its middle, `n` the way the wall faces, w wide, from y0, straight to `spring`, pointed at `tip`.
const pane = ( [ x, z ], [ nx, nz ], w, out ) => [ [ - w / 2, - 0.2 ], [ w / 2, - 0.2 ], [ w / 2, out ], [ - w / 2, out ] ].map( ( [ t, o ] ) => [ x + nz * t + nx * o, z - nx * t + nz * o ] );
const lancet = ( at, n, w, y0, spring, tip, look = dark, out = 0.35 ) => {

	const wide = k => pane( at, n, w * k, out ), rise = tip - spring;
	return [ { ring: wide( 1 ), y: [ y0, spring ], ...look }, ...loft( [ [ wide( 1 ), spring ], [ wide( 0.72 ), spring + rise * 0.55 ], [ wide( 0.04 ), tip ] ], look ) ];

};
const wheel = ( at, n, r, y, look, out ) => loft( Array.from( { length: 9 }, ( _, i ) => { const a = ( i / 8 - 0.5 ) * Math.PI; return [ pane( at, n, Math.max( 0.3, Math.cos( a ) * 2 * r ), out ), y + Math.sin( a ) * r ]; } ), look );
// A square pier with a pointed cap.
const pinnacle = ( x, z, w, from, to, tip ) => [ { ring: box( x - w / 2, z - w / 2, x + w / 2, z + w / 2 ), y: [ from, to ], ...stone }, spire( box( x - w * 0.42, z - w * 0.42, x + w * 0.42, z + w * 0.42 ), to, tip, stone ) ];

const west = [ 0, - 1 ];
const tower = ( x, z ) => {

	const s = 4.4, sq = box( x - s, z - s, x + s, z + s ), eight = round( x, z, 4.1, 4.1, 8 );
	return [
		{ ring: sq, y: [ 0, 42 ], top: shrink( sq, 0.95 ), ...tall, floor: 14, bay: 4.4 },
		{ ring: eight, y: [ 42, 57 ], top: shrink( eight, 0.94 ), ...tall, floor: 14.25, bay: 3 },
		{ ring: shrink( eight, 1.02 ), y: [ 57, 58.2 ], ...stone },
		spire( shrink( eight, 0.92 ), 58.2, 100.5, stone ),
		...[ [ 1, 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 1, - 1 ] ].flatMap( ( [ a, b ] ) => pinnacle( x + a * 3.7, z + b * 3.7, 1.7, 41, 46, 55 ) ),
	];

};
const bays = [ - 23.5, - 17, - 10.5, - 4, 2.5, 36, 43, 50 ];
const apse = [ [ 8.6, 47 ], [ 7.6, 52.6 ], [ 4.5, 56.8 ], [ 0, 58.2 ], [ - 4.6, 56.8 ], [ - 7.7, 52.6 ], [ - 8.6, 47 ] ];
const lady = [ [ 5.4, 57 ], [ 5.4, 76.5 ], [ 2.4, 81 ], [ - 2.4, 81 ], [ - 5.4, 76.5 ], [ - 5.4, 57 ] ];
export default {
	id: 'st-patricks', at: [ 40.758591, - 73.976364 ], heading: 28.8, over: [ [ - 14, 45 ] ], pieces: [
		// The aisles and their lean-to roofs, the nave and the transept across it, the round end on Madison Avenue.
		{ ring: box( - 18.7, - 27.5, 19.2, 8 ), y: [ 0, 15 ], top: box( - 18.7, - 27.5, 19.2, 8 ), ...tall, floor: 15, bay: 6.5 },
		{ ring: box( - 18.7, - 27.5, 19.2, 8 ), y: [ 15, 20 ], top: box( - 8.5, - 27.5, 8.5, 8 ), ...slate },
		{ ring: box( - 8.6, front, 8.6, 47 ), y: [ 0, 32 ], top: box( - 8.6, front, 8.6, 47 ), ...tall, floor: 16, bay: 6.5 },
		{ ring: box( - 8.8, front, 8.8, 47 ), y: [ 32, 46 ], top: [ [ 0, front ], [ 0, front ], [ 0, 47 ], [ 0, 47 ] ], ...slate },
		{ ring: apse, y: [ 0, 32 ], top: apse, ...tall, floor: 16, bay: 5 },
		{ ring: apse, y: [ 32, 46 ], top: apse.map( () => [ 0, 47 ] ), ...slate },
		{ ring: box( - 18.4, 29, 18.4, 59 ), y: [ 0, 15 ], top: box( - 18.4, 29, 18.4, 59 ), ...tall, floor: 15, bay: 6.5 },
		{ ring: box( - 18.4, 29, 18.4, 59 ), y: [ 15, 20 ], top: box( - 7.5, 29, 7.5, 51 ), ...slate },
		// (The Lady Chapel behind it.)
		{ ring: lady, y: [ 0, 19 ], top: lady, ...tall, floor: 19, bay: 4.5 },
		{ ring: lady, y: [ 19, 27 ], top: [ [ 0, 57 ], [ 0, 75 ], [ 0, 75 ], [ 0, 75 ], [ 0, 75 ], [ 0, 57 ] ], ...slate },
		{ ring: box( - 22.7, 8, 23, 29.5 ), y: [ 0, 32 ], top: box( - 22.7, 8, 23, 29.5 ), ...tall, floor: 16, bay: 7 },
		{ ring: box( - 22.7, 7.8, 23, 29.7 ), y: [ 32, 46.2 ], top: [ [ - 22.7, 18.75 ], [ 23, 18.75 ], [ 23, 18.75 ], [ - 22.7, 18.75 ] ], ...slate },
		// The gables' stone faces, the great windows and doors of the two arms.
		...[ [ - 22.7, - 1 ], [ 23, 1 ] ].flatMap( ( [ x, n ] ) => [
			{ ring: pane( [ x, 18.75 ], [ n, 0 ], 22.4, 0.4 ), y: [ 31.5, 47.5 ], top: pane( [ x, 18.75 ], [ n, 0 ], 0.4, 0.4 ), ...stone },
			{ ring: pane( [ x, 18.75 ], [ n, 0 ], 10.6, 0.4 ), y: [ 0, 31.6 ], ...stone },
			...lancet( [ x, 18.75 ], [ n, 0 ], 8, 12, 20, 29, dark, 0.8 ), ...lancet( [ x, 18.75 ], [ n, 0 ], 4.6, 0, 5, 9, dark, 0.8 ),
			...pinnacle( x, 8.4, 2.4, 0, 36, 46 ), ...pinnacle( x, 29.1, 2.4, 0, 36, 46 ),
		] ),
		// Fifth Avenue: the doors under their gable, the gallery, the rose, the great gable.
		{ ring: pane( [ 0.2, front ], west, 21.6, 0.4 ), y: [ 0, 33 ], ...stone },
		{ ring: pane( [ 0.2, front ], west, 19, 0.4 ), y: [ 33, 49 ], top: pane( [ 0.2, front ], west, 0.4, 0.4 ), ...stone },
		{ ring: pane( [ 0.2, front ], west, 11.5, 0.8 ), y: [ 0, 8 ], ...stone },
		{ ring: pane( [ 0.2, front ], west, 11.5, 0.8 ), y: [ 8, 18.5 ], top: pane( [ 0.2, front ], west, 0.4, 0.8 ), ...stone },
		...lancet( [ 0.2, front ], west, 6.4, 0, 6.5, 12, dark, 1.2 ),
		{ ring: pane( [ 0.2, front ], west, 21.6, 0.7 ), y: [ 19, 20.4 ], ...stone },
		...wheel( [ 0.2, front ], west, 4.3, 26.2, dark, 0.75 ),
		...wheel( [ 0.2, front ], west, 1.3, 26.2, stone, 1 ),
		...tower( 15.1, - 31.6 ), ...tower( - 14.6, - 31.6 ),
		...bays.flatMap( z => [ ...pinnacle( - 19, z, 1.7, 0, 17.5, 24 ), ...pinnacle( 19.3, z, 1.7, 0, 17.5, 24 ), spire( box( - 9.6, z - 0.7, - 8.2, z + 0.7 ), 29, 38, stone ), spire( box( 8.2, z - 0.7, 9.6, z + 0.7 ), 29, 38, stone ) ] ),
	],
};
