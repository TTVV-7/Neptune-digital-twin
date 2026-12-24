import { box, gabled, move, shrink } from '../shape.mjs';

// The Metropolitan Museum of Art behind its Fifth Avenue front (that's a model of its own: new-york.py's the_met). Parts of its
// inside are models one can drive through (scripts/blender/new_york_met.py), so it stands in blocks round those and is
// left hollow where they are: the great hall and its staircase, the Roman gallery south of it, the Egyptian rooms north
// of it, and the temple's hall behind the leaning glass on the north side. Its other wings are limestone boxes with
// great slopes of glass toward the park. x is out over the avenue from the middle of the front, z south along it.
const BACK = - 36, HIGH = 25.6;
const lime = { finish: 'stone', wall: '#cfc6b4' }, pale = { finish: 'stone', wall: '#d8d2c4' }, roof = { finish: 'stone', wall: '#b9b6ae' };
const old = { style: 'civic', wall: '#c9beaa', glass: 'smoke', floor: 6.4, bay: 5.4 };
const slope = { style: 'glass_dark', wall: '#6d7476', glass: 'sky', floor: 2.6, bay: 2.6 }, light = { style: 'glass_dark', wall: '#8a9294', glass: 'silver', floor: 3, bay: 3 };
const block = ( x0, z0, x1, z1, high, look, more ) => ( { ring: box( x0, z0, x1, z1 ), y: [ 0, high ], ...look, ...more } );
// Over a hall: from its ceiling to the roof.
const over = ( x0, z0, x1, z1, from, to = HIGH, look = pale ) => ( { ring: box( x0, z0, x1, z1 ), y: [ from, to ], ...look, hang: true } );
// A wing's glass, leaning back from its foot to its roof: toward `side` ( - x, + z or - z ).
const lean = ( x0, z0, x1, z1, high, side, by = 6.5 ) => ( { ring: box( x0, z0, x1, z1 ), y: [ 0, high ], top: side === 'x' ? box( x1 - 0.1, z0, x1, z1 ) : side === 'n' ? box( x0, z0 + by, x1, z1 ) : box( x0, z0, x1, z1 - by ), ...slope } );
const skylight = ( x0, z0, x1, z1, from, rise, along ) => gabled( x0, z0, x1, z1, from, from + rise, light, { finish: 'metal', wall: '#9aa0a0' }, along );

const pieces = [
	// Behind the avenue's front: north of the Egyptian rooms, over them, and behind them.
	block( - 35.2, - 153.6, 8.2, - 119.4, HIGH, lime ),
	block( - 3, - 119.4, 8.2, - 90, HIGH, lime ),
	over( - 35.2, - 119.4, - 3, - 90, 12.6 ),
	over( - 20.6, - 90, - 3, - 31, 12.6 ),
	block( - 36, - 100.4, - 20.6, - 31, HIGH - 0.6, old ),
	// Round the great hall and the staircase.
	block( - 36, - 31, - 24.4, - 10.4, HIGH - 0.6, old ),
	block( - 36, 10.4, - 24.4, 31, HIGH - 0.6, old ),
	block( - 56, - 31, - 36, - 10.4, HIGH, old ),
	block( - 56, 10.4, - 36, 31, HIGH, old ),
	over( - 56, - 10.4, - 24.4, 10.4, 24.7, 26.4 ),
	// Round the Roman gallery.
	block( - 36, 31, - 18.4, 88.6, HIGH - 0.6, old ),
	block( - 4.9, 31, - 2.6, 88.6, HIGH - 0.2, lime ),
	block( - 18.4, 64.2, - 4.9, 88.6, HIGH - 0.2, lime ),
	over( - 18.4, 31, - 4.9, 64.2, 24.4 ),
	block( - 35.2, 88.6, 8.4, 152, HIGH, lime ),
	// The old middle, with its skylights.
	block( - 98, - 100.4, - 56, - 31, 22, old ),
	block( - 56, - 100.4, - 36, - 31, 23, old ),
	block( - 138, - 31, - 56, 31, 23.4, old ),
	block( - 98, 31, - 36, 99.6, 22, old ),
	block( - 137.2, - 89.4, - 98, - 31, 17.4, lime ),
	block( - 138.6, 31, - 98, 88.9, 17.4, lime ),
	...skylight( - 92, - 84, - 62, - 46, 22, 4.2, 'z' ),
	...skylight( - 92, 44, - 62, 86, 22, 4.2, 'z' ),
	...skylight( - 128, - 9, - 66, 9, 23.4, 4.6, 'x' ),
	...skylight( - 30, - 86, - 25, - 40, 25, 1.6, 'z' ),
	...skylight( - 33, 38, - 22, 84, 25, 3, 'z' ),
	...skylight( - 30, - 146, - 6, - 126, HIGH, 3, 'x' ),
	...skylight( - 30, 104, - 6, 144, HIGH, 3.4, 'z' ),
	// The temple's hall: its roof, and the blocks its glass stands between (the glass is the hall's own).
	over( - 98.4, - 140.9, - 35.2, - 100.4, 20.2, 22, pale ),
	block( - 105, - 155, - 97.6, - 141, 22, pale ),
	block( - 105, - 141, - 97.6, - 100.4, 22, pale ),
	// Its twin on the south side.
	block( - 98.4, 99.6, - 36, 139.4, 22, pale ),
	lean( - 98.4, 139.4, - 37.4, 145.9, 21.4, 's' ),
	block( - 107, 140.6, - 98.4, 152.6, 22, pale ),
	// The two wings at the corners toward the park, glass down the side to it.
	block( - 149, - 141, - 105, - 90, 20.5, lime ),
	lean( - 162, - 138, - 149, - 92, 20, 'x' ),
	block( - 162, - 141, - 149, - 138, 20.5, lime ),
	block( - 162, - 92, - 149, - 89.5, 20.5, lime ),
	block( - 149, 88.9, - 98.4, 140.6, 20.5, lime ),
	lean( - 161, 91.5, - 149, 138, 20, 'x' ),
	block( - 161, 88.9, - 149, 91.5, 20.5, lime ),
	block( - 161, 138, - 149, 140.6, 20.5, lime ),
	...skylight( - 143, - 134, - 108, - 97, 20.5, 5, 'z' ),
	...skylight( - 143, 96, - 108, 133, 20.5, 5, 'z' ),
	// And the wing in the middle of that side, set cornerwise, with a pyramid of glass over its court.
	{ ring: [ [ - 138, - 29 ], [ - 158, - 29 ], [ - 181, - 6.1 ], [ - 181, 4.6 ], [ - 157.4, 27.6 ], [ - 138, 27.6 ] ], y: [ 0, 11.5 ], ...lime },
	{ ring: [ [ - 142, - 18 ], [ - 158, - 18.6 ], [ - 172.6, - 4 ], [ - 172.6, 2.6 ], [ - 158, 17.2 ], [ - 142, 17 ] ], y: [ 11.5, 21 ], top: shrink( [ [ - 142, - 18 ], [ - 158, - 18.6 ], [ - 172.6, - 4 ], [ - 172.6, 2.6 ], [ - 158, 17.2 ], [ - 142, 17 ] ], 0.05, [ - 155, - 0.7 ] ), ...light },
];

export default { id: 'metropolitan-museum', at: [ 40.77926, - 73.963036 ], heading: 118.9, pieces: pieces.map( p => ( { ...p, ring: move( p.ring, - BACK, 0 ), ...p.top ? { top: move( p.top, - BACK, 0 ) } : {} } ) ) };
