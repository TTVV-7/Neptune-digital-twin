// What stands round a warehouse or a works shed (buildings drawn as industrial): trailers backed up
// to its longest wall, and against the others pallets of goods, timber, pipe, skips and a forklift.
// All of it the street kit's models (models.js puts them down); here is only where they go.
// Plain sums: heights, roads and buildings are asked of whoever calls.

const WORKS = new Set( [ 'industrial', 'shed' ] );
// A building this big has a yard to speak of (m²); smaller is a garage, bigger is a mall or a station.
const SMALLEST = 350, BIGGEST = 30000;
// The most of it in one square of the city.
export const MOST = 420;
// Against a wall: [ name, how wide along it, how far out from it, how often ], m.
const GOODS = [
	[ 'bricks', 1.6, 1.6, 0.2 ], [ 'plywood', 2.6, 1.6, 0.18 ], [ 'lumber', 3, 2, 0.14 ], [ 'pipes', 3, 3, 0.1 ],
	[ 'rolloff', 3, 6.6, 0.16 ], [ 'forklift', 2, 4, 0.18 ],
];
const LONG = 14, WIDE = 2.7;	// a trailer
const BAY = 4.2;				// from one loading bay to the next

const hash = ( a, b ) => { const s = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return s - Math.floor( s ); };

/**
 * @param footprints build.js's: { p: corners { x: east, y: north }, style, area, house, raised, wet, parkade, carRoof }
 * @param at the ground's height at (east, north)
 * @param taken whether something's already at (east, north), or within `by` m of it: a road, a building, another's ground
 * @param before( e, n ) whether it's before a door, where no goods are put down (trailers are: they back up to them)
 * @returns [ [ name, east, north, heading ] ], heading as models.js's: forward is ( sin, cos ) of it.
 */
export function worksSpots( footprints, { at, taken, before = null, most = MOST, has = () => true } ) {

	const sheds = [];
	for ( const f of footprints ?? [] ) {

		if ( ! WORKS.has( f.style ) || f.house || f.raised || f.wet || f.parkade || f.carRoof || f.area < SMALLEST || f.area > BIGGEST ) continue;
		sheds.push( f );

	}

	// (In no order of the map's, so a square that has too many is thinned all over.)
	const first = f => hash( f.p[ 0 ].x, f.p[ 0 ].y );
	sheds.sort( ( a, b ) => first( a ) - first( b ) );
	const out = [], held = [];
	// (Nothing of one yard in another's.)
	const free = ( x, y, r ) => held.every( ( [ a, b, s ] ) => Math.hypot( a - x, b - y ) >= r + s );
	// A clear, level rectangle `wide` along the wall and `long` out from it, its near side `gap` off.
	const room = ( x, y, ux, uy, nx, ny, wide, long, gap ) => {

		const floor = at( x + nx * ( gap + long / 2 ), y + ny * ( gap + long / 2 ) );
		if ( floor < 0.6 ) return false;
		const across = Math.max( 1, Math.ceil( wide / 1.5 ) ), along = Math.max( 1, Math.ceil( long / 2 ) );
		for ( let i = 0; i <= across; i ++ ) for ( let j = 0; j <= along; j ++ ) {

			const a = ( i / across - 0.5 ) * wide, b = gap + long * j / along;
			const e = x + ux * a + nx * b, n = y + uy * a + ny * b;
			if ( taken( e, n, 0.3 ) || Math.abs( at( e, n ) - floor ) > 0.6 ) return false;

		}

		return true;

	};

	for ( const { p } of sheds ) {

		if ( out.length >= most ) break;
		let twice = 0;
		for ( let i = 0; i < p.length; i ++ ) twice += p[ i ].x * p[ ( i + 1 ) % p.length ].y - p[ ( i + 1 ) % p.length ].x * p[ i ].y;
		const ccw = twice > 0;
		const walls = p.map( ( a, i ) => {

			const b = p[ ( i + 1 ) % p.length ], length = Math.hypot( b.x - a.x, b.y - a.y );
			const ux = ( b.x - a.x ) / ( length || 1 ), uy = ( b.y - a.y ) / ( length || 1 );
			return { a, length, ux, uy, nx: ccw ? uy : - uy, ny: ccw ? - ux : ux };

		} ).filter( w => w.length >= 8 ).sort( ( a, b ) => b.length - a.length );
		let docked = false, goods = 0;
		for ( const { a, length, ux, uy, nx, ny } of walls ) {

			// Trailers: on the longest wall with the room, a few bays of them.
			if ( ! docked && length >= 12 && has( 'trailer' ) ) {

				const bays = Math.floor( ( length - 2 ) / BAY ), lead = ( length - bays * BAY ) / 2;
				for ( let k = 0, put = 0; k < bays && put < 4 && out.length < most; k ++ ) {

					const along = lead + BAY * ( k + 0.5 ), x = a.x + ux * along, y = a.y + uy * along;
					if ( hash( x, y ) > 0.55 ) continue;
					const e = x + nx * ( LONG / 2 + 0.6 ), n = y + ny * ( LONG / 2 + 0.6 );
					// (Room to back it in: the trailer and a little past its nose.)
					if ( ! free( e, n, WIDE / 2 ) || ! room( x, y, ux, uy, nx, ny, WIDE + 0.6, LONG + 1.5, 0.5 ) ) continue;
					out.push( [ 'trailer', e, n, Math.atan2( nx, ny ) ] );
					for ( const out_ of [ - 5, 0, 5 ] ) held.push( [ e + nx * out_, n + ny * out_, 1.6 ] );
					put ++;
					docked = true;

				}

				if ( docked ) continue;

			}

			// Goods along a wall, hard up against it.
			for ( let along = 2.5; along < length - 2.5 && goods < 6 && out.length < most; along += 3.5 ) {

				const x = a.x + ux * along, y = a.y + uy * along;
				if ( hash( x, y ) > 0.4 ) continue;
				let pick = hash( y, x ) * GOODS.reduce( ( sum, g ) => sum + g[ 3 ], 0 ), k = 0;
				while ( k < GOODS.length - 1 && pick > GOODS[ k ][ 3 ] ) pick -= GOODS[ k ++ ][ 3 ];
				const [ name, wide, long ] = GOODS[ k ];
				const e = x + nx * ( long / 2 + 0.7 ), n = y + ny * ( long / 2 + 0.7 ), r = Math.max( wide, long ) / 2;
				if ( ! has( name ) || before?.( e, n ) || ! free( e, n, r ) || ! room( x, y, ux, uy, nx, ny, wide, long, 0.7 ) ) continue;
				// (A forklift stands any way round; the rest square to the wall.)
				out.push( [ name, e, n, name === 'forklift' ? hash( e, n ) * 6.283 : Math.atan2( nx, ny ) ] );
				held.push( [ e, n, r ] );
				goods ++;

			}

		}

	}

	return out;

}
