import { box, round, shrink } from '../shape.mjs';

// Jefferson Market Library, the old courthouse on Sixth Avenue: Victorian Gothic in red brick striped with pale stone, steep
// slate roofs with gables and, on the corner of 10th Street, a round-cornered clock tower with a pointed roof.
// x ahead: uptown; z right: Sixth Avenue.
const brick = { style: 'gothic', wall: '#a4523c', glass: 'smoke', floor: 6, bay: 4 }, plain = { finish: 'stone', wall: '#8f4433' }, trim = { finish: 'stone', wall: '#d6c49e' }, slate = { finish: 'ribs', wall: '#555b61' }, dark = { finish: 'stone', wall: '#35363a' };
const at = ( ring, y0, y1, look, top ) => ( { ring, y: [ y0, y1 ], ...top && { top }, ...look } );
const on = ( along, wall, s, u0, u1, out ) => along ? box( wall - s * 1.4, u0, wall + s * out, u1 ) : box( u0, wall - s * 1.4, u1, wall + s * out );
const lancet = ( along, wall, s, u, w, y0, y1, look = dark, out = 0.15 ) => [ at( on( along, wall, s, u - w, u + w, out ), y0, y1 - w * 1.5, look ), at( on( along, wall, s, u - w, u + w, out ), y1 - w * 1.5, y1, look, on( along, wall, s, u - 0.05, u + 0.05, out ) ) ];
// The tower's middle and half its width.
const X = 20.3, Z = 4.8, H = 3.9;
const tower = ( d, y0, y1, look, d1 = d ) => at( round( X, Z, H + d, H + d, 12 ), y0, y1, look, d1 === d ? null : round( X, Z, H + d1, H + d1, 12 ) );
const square = ( h, y0, y1, look, h1 = h ) => at( box( X - h, Z - h, X + h, Z + h ), y0, y1, look, h1 === h ? null : box( X - h1, Z - h1, X + h1, Z + h1 ) );
const faces = [ [ true, X + 3.9, 1, Z ], [ true, X - 3.9, - 1, Z ], [ false, Z + 3.9, 1, X ], [ false, Z - 3.9, - 1, X ] ], CLOCK = 33.5;
// The hall's ground: Sixth Avenue on one side, 10th Street's slant on the other.
const hall = [ [ 18.6, 8.7 ], [ - 18, 8.7 ], [ - 18, 4.2 ], [ - 13.5, 4.1 ], [ - 13.5, - 3.1 ], [ - 10.6, - 7.3 ], [ - 6, - 7.3 ], [ - 2.3, - 11.8 ], [ 3, - 11.8 ], [ 7.4, - 7.6 ], [ 11.3, - 12.3 ], [ 20.5, - 0.2 ] ];

// (Every ring's corners run the way the game lights walls from outside: against the clock, seen from above.)
const outward = p => p.ring.reduce( ( s, [ x, z ], i, all ) => s + x * all[ ( i + 1 ) % all.length ][ 1 ] - all[ ( i + 1 ) % all.length ][ 0 ] * z, 0 ) > 0 ? { ...p, ring: [ ...p.ring ].reverse(), ...p.top && { top: [ ...p.top ].reverse() } } : p;

export default {
	id: 'jefferson-market', at: [ 40.734578, - 73.999193 ], heading: 29.4, pieces: [
		at( hall, 0, 15, { ...brick, floor: 7.5 } ),
		...[ 6.4, 14.4 ].map( y => at( hall.map( ( [ x, z ] ) => [ x * 1.012, z * 1.025 ] ), y, y + 0.7, trim ) ),
		// The steep roof along Sixth Avenue, and its gables with a great pointed window in each.
		at( box( - 13.6, - 3, 18.4, 8.8 ), 15.1, 23.5, slate, [ [ - 13.6, 2.9 ], [ 17, 2.9 ], [ 17, 2.9 ], [ - 13.6, 2.9 ] ] ),
		...[ - 11.5, 2 ].flatMap( x => [
			at( box( x - 4.4, - 1, x + 4.4, 9.1 ), 0, 15.2, plain ),
			at( box( x - 4.4, - 1, x + 4.4, 9.1 ), 15.2, 24.5, plain, [ [ x, - 1 ], [ x, - 1 ], [ x, 9.1 ], [ x, 9.1 ] ] ),
			...lancet( false, 9.1, 1, x, 2.6, 8, 18.5, trim, 0.2 ), ...lancet( false, 9.1, 1, x, 2, 8.4, 17.2, dark, 0.35 ),
			...[ - 2, 2 ].flatMap( d => lancet( false, 9.1, 1, x + d, 0.95, 1.4, 5.8 ) ),
			at( on( false, 9.1, 1, x - 4.5, x + 4.5, 0.2 ), 6.4, 7.1, trim ) ] ),
		// The gable on the slant of 10th Street.
		at( [ [ 4, - 8 ], [ 11.3, - 12.6 ], [ 18, - 3.8 ], [ 10, 1 ] ], 0, 15.2, plain ),
		at( [ [ 4, - 8 ], [ 11.3, - 12.6 ], [ 18, - 3.8 ], [ 10, 1 ] ], 15.2, 23, slate, [ [ 7, - 3.5 ], [ 14.6, - 8.2 ], [ 14.6, - 8.2 ], [ 7, - 3.5 ] ] ),
		// The small round stair tower at the other end.
		at( round( - 15.6, 6.6, 2.7, 2.7, 10 ), 0, 18.5, plain ), at( round( - 15.6, 6.6, 3, 3, 10 ), 18.5, 19.2, trim ), at( round( - 15.6, 6.6, 2.9, 2.9, 10 ), 19.2, 27, slate, round( - 15.6, 6.6, 0.1, 0.1, 10 ) ),
		// The clock tower: a striped round foot, a square storey with a clock and a gable on each side, a pointed roof.
		tower( 0.9, 0, 27, plain ),
		...[ 6.4, 10.5, 14.4, 18.5, 22.6 ].map( y => tower( 1.15, y, y + 0.8, trim ) ),
		...[ [ true, X + 4.6, 1, Z ], [ false, Z + 4.6, 1, X ] ].flatMap( ( [ along, wall, s, u ] ) => [ 1.4, 11.6, 19.6 ].flatMap( y => lancet( along, wall, s, u, 0.75, y, y + 4, dark, 0.2 ) ) ),
		tower( 0.9, 27, 28.6, trim, 1.5 ),
		square( 3.9, 28.6, 38, plain ),
		...faces.flatMap( ( [ along, wall, s, u ] ) => [
			at( on( along, wall, s, u - 0.95, u + 0.95, 0.25 ), CLOCK - 2.3, CLOCK - 0.95, trim, on( along, wall, s, u - 2.3, u + 2.3, 0.25 ) ), at( on( along, wall, s, u - 2.3, u + 2.3, 0.25 ), CLOCK - 0.95, CLOCK + 0.95, trim ), at( on( along, wall, s, u - 2.3, u + 2.3, 0.25 ), CLOCK + 0.95, CLOCK + 2.3, trim, on( along, wall, s, u - 0.95, u + 0.95, 0.25 ) ),
			...[ [ 0.75, 1.8, - 1.8, - 0.75 ], [ 1.8, 1.8, - 0.75, 0.75 ], [ 1.8, 0.75, 0.75, 1.8 ] ].map( ( [ a, b, y0, y1 ] ) => at( on( along, wall, s, u - a, u + a, 0.4 ), CLOCK + y0, CLOCK + y1, { finish: 'glow', wall: '#f4efe0' }, on( along, wall, s, u - b, u + b, 0.4 ) ) ),
			at( on( along, wall, s, u - 0.12, u + 0.12, 0.55 ), CLOCK, CLOCK + 1.5, dark ),
			at( on( along, wall, s, u - 3.2, u + 3.2, 0.3 ), 38, 43, plain, on( along, wall, s, u - 0.05, u + 0.05, 0.3 ) ) ] ),
		...[ - 1, 1 ].flatMap( i => [ - 1, 1 ].flatMap( j => { const r = round( X + i * 3.25, Z + j * 3.25, 0.8, 0.8, 6 ); return [ at( r, 27.6, 39.5, trim ), at( r, 39.5, 43, slate, shrink( r, 0.05 ) ) ]; } ) ),
		square( 4.1, 37.6, 38.4, trim ),
		square( 3.8, 38.4, 50.5, slate, 0.12 ),
		at( round( X, Z, 0.12, 0.12, 4 ), 50.5, 52.2, dark ),
	].map( outward ),
};
