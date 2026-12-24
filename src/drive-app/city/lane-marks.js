// What's painted in a bike lane or a bus lane besides its lines (street-section.js says where they run): its colour, by country, and every
// so often a bicycle or BUS, as wide shapes to be read from a car's height. And the thin posts that keep cars out of a bike lane.
// Plain sums, for build.js's workers.

const EVERY = 55, POST = 4;	// m between two marks, and two posts

// [ what the bike lanes are, [ south, north, west, east ] ], the first that fits; green elsewhere.
const BIKES = [
	[ 'blue', [ 54.7, 57.8, 8, 12.75 ] ], [ 'blue', [ 30, 45.6, 129.5, 146 ] ],	// Denmark; Japan
	[ 'brick', [ 51.2, 53.7, 3.3, 7.2 ] ], [ 'brick', [ 50.72, 51.5, 2.6, 6.2 ] ], [ 'brick', [ 49.9, 50.72, 3.6, 6.2 ] ],	// The Netherlands; Belgium
	[ 'brick', [ 47.7, 55, 7.9, 12.1 ] ], [ 'brick', [ 50.7, 54.7, 6.1, 14.6 ] ],	// Germany
];
// (Where they don't write BUS on the road: China, Korea, Japan, Taiwan, the Gulf, Thailand.)
const NO_WORD = [ [ 18, 54, 97.4, 146 ], [ 5.6, 20.5, 97.35, 105.7 ], [ 12, 33, 34, 60 ] ];
const within = ( [ south, north, west, east ], lat, lon ) => lat > south && lat < north && lon > west && lon < east;

/** { bike, bus (paints: ground-materials.js), word: whether BUS is written } for a place. */
export const lanePaint = ( [ lat, lon ] = [] ) => ( {
	// (A cycleway's asphalt, but where they're all red or blue.)
	path: BIKES.find( ( [ , box ] ) => within( box, lat, lon ) )?.[ 0 ] ?? 'tar',
	bike: BIKES.find( ( [ , box ] ) => within( box, lat, lon ) )?.[ 0 ] ?? 'green', bus: 'red',
	word: ! NO_WORD.some( box => within( box, lat, lon ) ) || lat > 22.1 && lat < 22.6 && lon > 113.8 && lon < 114.5,
} );

// A stroke from one spot to another, t m wide.
const stroke = ( [ x0, y0 ], [ x1, y1 ], t ) => {

	const l = Math.hypot( x1 - x0, y1 - y0 ) || 1, nx = - ( y1 - y0 ) / l * t / 2, ny = ( x1 - x0 ) / l * t / 2;
	return [ [ x0 - nx, y0 - ny ], [ x1 - nx, y1 - ny ], [ x1 + nx, y1 + ny ], [ x0 + nx, y0 + ny ] ];

};

const path = ( points, t ) => points.slice( 1 ).map( ( p, i ) => stroke( points[ i ], p, t ) );
const wheel = x => path( Array.from( { length: 9 }, ( _, k ) => [ x + Math.cos( k * Math.PI / 4 ) * 0.23, 0.34 + Math.sin( k * Math.PI / 4 ) * 0.34 ] ), 0.07 );

// Shapes of four corners, each [ m to the right, m on ], from the end nearest whoever's coming.
const BICYCLE = [
	...wheel( - 0.31 ), ...wheel( 0.31 ),
	...path( [ [ - 0.31, 0.34 ], [ - 0.14, 0.95 ], [ 0.2, 0.95 ], [ - 0.02, 0.34 ], [ - 0.31, 0.34 ] ], 0.07 ), ...path( [ [ - 0.02, 0.34 ], [ - 0.17, 1.12 ] ], 0.07 ), ...path( [ [ 0.31, 0.34 ], [ 0.17, 1.2 ], [ 0.34, 1.24 ] ], 0.07 ), ...path( [ [ - 0.27, 1.13 ], [ - 0.07, 1.13 ] ], 0.1 ),
	// (An arrow on from it.)
	[ [ - 0.06, 1.75 ], [ 0.06, 1.75 ], [ 0.06, 2.5 ], [ - 0.06, 2.5 ] ], [ [ - 0.26, 2.5 ], [ 0.26, 2.5 ], [ 0, 3.15 ], [ 0, 3.15 ] ],
];
const letter = ( x, lines ) => lines.flatMap( points => path( points.map( ( [ a, b ] ) => [ x + a * 0.56, b * 2.4 ] ), 0.15 ) );
const WORD = [
	...letter( - 1.05, [ [ [ 0, 0 ], [ 0, 1 ], [ 0.75, 1 ], [ 1, 0.88 ], [ 1, 0.64 ], [ 0.75, 0.53 ], [ 0, 0.53 ] ], [ [ 0.75, 0.53 ], [ 1, 0.4 ], [ 1, 0.13 ], [ 0.75, 0 ], [ 0, 0 ] ] ] ),
	...letter( - 0.28, [ [ [ 0, 1 ], [ 0, 0.14 ], [ 0.25, 0 ], [ 0.75, 0 ], [ 1, 0.14 ], [ 1, 1 ] ] ] ),
	...letter( 0.49, [ [ [ 1, 0.84 ], [ 0.75, 1 ], [ 0.25, 1 ], [ 0, 0.86 ], [ 0, 0.62 ], [ 1, 0.4 ], [ 1, 0.14 ], [ 0.75, 0 ], [ 0.25, 0 ], [ 0, 0.16 ] ] ] ),
];

// A cycleway: a path of its own, ridden both ways.
export const cycleway = width => [ { kind: 'bike', x0: - width / 2, x1: width / 2, way: 1, both: true } ];

/**
 * The marks and the posts of one street.
 * @param stretches its straight pieces in order: { from (m along the street), length, open( off, s ) whether there's no junction there,
 *   spot( off, s, up ) that point of its surface }, `off` m left of the middle and `s` m along the piece
 * @param section street-section.js's
 * @param paint lanePaint()'s, with hand: 1 where they keep to the right, -1 to the left
 * @param quad( a, b, c, d ) white paint between four points
 */
export function layMarks( stretches, section, paint, quad ) {

	const last = stretches[ stretches.length - 1 ], whole = last.from + last.length;
	let k = 0;
	const on = d => {

		while ( k > 0 && stretches[ k ].from > d ) k --;
		while ( k < stretches.length - 1 && stretches[ k + 1 ].from <= d ) k ++;
		return stretches[ k ];

	};
	const at = ( off, d, up ) => { const piece = on( d ); return piece.spot( off, d - piece.from, up ); };
	const open = ( off, d ) => { const piece = on( d ), s = d - piece.from; return s >= - 0.01 && s <= piece.length + 0.01 && piece.open( off, s ); };
	const mark = ( shapes, off, sign, start ) => {

		for ( let d = start; d < whole; d += EVERY ) if ( [ 0, 1.6, 3.2 ].every( y => open( off, d + y * sign ) ) ) for ( const shape of shapes ) quad( ...shape.map( ( [ x, y ] ) => at( off - x * sign, d + y * sign ) ) );

	};

	section.forEach( ( strip, i ) => {

		const wide = strip.x1 - strip.x0, off = - ( strip.x0 + strip.x1 ) / 2, start = 16 + i * 7 % 12;
		if ( strip.kind === 'bus' && paint.word ) mark( WORD, off, strip.way, start );
		if ( strip.kind === 'bike' && wide > 1.1 ) {

			if ( ! strip.both ) return mark( BICYCLE, off, strip.way, start );
			// (Ridden both ways: one each way on its own half, and dashes between.)
			for ( const sign of [ 1, - 1 ] ) mark( BICYCLE, off - sign * wide / 4 * ( paint.hand ?? 1 ), sign, start + ( sign > 0 ? 0 : EVERY / 2 ) );
			for ( let d = 2; d < whole - 1; d += 4 ) if ( open( off, d ) && open( off, d + 1 ) ) quad( at( off - 0.05, d ), at( off + 0.05, d ), at( off + 0.05, d + 1 ), at( off - 0.05, d + 1 ) );

		}

		// Thin posts in the buffer between a bike lane and the traffic.
		if ( strip.kind === 'gap' && wide < 1.6 && ( section[ i - 1 ]?.kind === 'bike' || section[ i + 1 ]?.kind === 'bike' ) ) for ( let d = POST / 2; d < whole; d += POST ) {

			if ( ! open( off, d - 0.6 ) || ! open( off, d + 0.6 ) ) continue;
			const ring = [ 0, 1, 2 ].map( k => [ off + Math.cos( k * 2.094 ) * 0.055, d + Math.sin( k * 2.094 ) * 0.055 ] );
			ring.forEach( ( p, k ) => { const q = ring[ ( k + 1 ) % 3 ]; quad( at( ...p, 0 ), at( ...q, 0 ), at( ...q, 0.85 ), at( ...p, 0.85 ) ); } );

		}

	} );

}
