// The doors of warehouses and works sheds (buildings drawn as industrial): a row of truck docks on the longest wall with the room
// to back a trailer in, as works-yards.js parks them; roll-up doors at the ground; a small works' units, each with its own door and
// office window; the offices at the end toward the street; and steel side doors. Plain sums: nothing of three.js.

const WORKS = new Set( [ 'industrial', 'shed', 'metal_panel' ] );
export const BAY = 4.2;			// from one dock to the next: works-yards.js's
const SMALLEST = 160, BIGGEST = 60000, BIG = 1100, TRUCK = 15.5;
// How much of the wall each takes (m), and how high the wall must be.
export const DOORS = { dock: { wide: 3.7, high: 5 }, roll: { wide: 4.4, high: 3.6 }, unit: { wide: 7.6, high: 4.2 }, office: { wide: 8.4, high: 4 }, side: { wide: 1.6, high: 2.9 } };
const hash = ( x, y ) => { const v = Math.sin( x * 127.1 + y * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

/** Whether it's one that has these, by what build.js says of it. */
export const isWarehouse = f => WORKS.has( f.style ) && ! f.house && ! f.raised && ! f.wet && ! f.parkade && ! f.carRoof && ! f.trade && ! f.doored && ! f.sacred && f.area >= SMALLEST && f.area <= BIGGEST && f.top - f.foot >= 3.4 && f.top - f.foot <= ( f.style === 'metal_panel' ? 15 : 24 );

/**
 * @param buildings [ { ring: [ [ e, n ] ], high, area } ], or null for one that has none
 * @param free( e, n ) whether nothing stands there; edge( e, n ) how far the nearest street is (m), or Infinity; lie( e, n ) the ground's height
 * @param shop( e, n, margin ) whether a shop's or a business's own front is there
 * @returns (a part at a time) [ { kind, at: [ e, n ], out, y, high, seed, paint (0 to 1, its building's) } ]
 */
export function* planWarehouseDoors( buildings, { free, edge = () => Infinity, lie = () => 0, shop = () => false, half = Infinity, most = Infinity } ) {

	const list = [];
	let k = 0;
	for ( const b of buildings.filter( Boolean ).sort( ( p, q ) => q.area - p.area ) ) {

		if ( list.length >= most ) break;
		if ( ++ k % 10 === 0 ) yield;
		const { ring, high, area } = b, n = ring.length, paint = hash( ring[ 0 ][ 0 ], ring[ 0 ][ 1 ] );
		const ccw = ring.reduce( ( t, p, i ) => { const q = ring[ ( i + 1 ) % n ]; return t + p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ]; }, 0 ) > 0;
		const walls = ring.map( ( a, i ) => {

			const c = ring[ ( i + 1 ) % n ], long = Math.hypot( c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ] ), ux = ( c[ 0 ] - a[ 0 ] ) / ( long || 1 ), uy = ( c[ 1 ] - a[ 1 ] ) / ( long || 1 );
			return { a, long, ux, uy, nx: ccw ? uy : - uy, ny: ccw ? - ux : ux, used: [] };

		} ).filter( w => w.long >= 5 && Math.max( Math.abs( w.a[ 0 ] ), Math.abs( w.a[ 1 ] ) ) < half ).sort( ( p, q ) => q.long - p.long );
		// (A door needs the wall to itself, level ground before it, and `deep` m of it clear.)
		const put = ( wall, along, kind, deep ) => {

			const { wide } = DOORS[ kind ], { a, ux, uy, nx, ny, long, used } = wall;
			if ( high < DOORS[ kind ].high || along < wide / 2 + 0.3 || along > long - wide / 2 - 0.3 || used.some( ( [ t, w ] ) => Math.abs( t - along ) < ( w + wide ) / 2 ) ) return false;
			const x = a[ 0 ] + ux * along, y = a[ 1 ] + uy * along, ys = [];
			if ( shop( x, y, wide / 2 ) ) return false;
			for ( const f of [ - 0.5, 0, 0.5 ] ) for ( let out = 0.8; out <= deep + 0.01; out += Math.max( 1, ( deep - 0.8 ) / Math.ceil( ( deep - 0.8 ) / 2.5 || 1 ) ) ) {

				const e = x + ux * wide * f + nx * out, m = y + uy * wide * f + ny * out;
				if ( ! free( e, m ) ) return false;
				ys.push( lie( e, m ) );

			}
			const near = [ - 0.5, 0, 0.5 ].map( f => lie( x + ux * wide * f + nx * 0.5, y + uy * wide * f + ny * 0.5 ) ), foot = Math.max( ...near );
			if ( foot < 0.6 || foot - Math.min( ...near ) > 0.5 || Math.max( ...ys ) - Math.min( ...ys ) > 1.1 ) return false;
			used.push( [ along, wide ] );
			list.push( { kind, at: [ x, y ], out: [ nx, ny ], y: foot, high, seed: hash( x, y ), paint } );
			return true;

		};
		const gap = w => edge( w.a[ 0 ] + w.ux * w.long / 2, w.a[ 1 ] + w.uy * w.long / 2 ), bays = Math.floor;
		// The wall to the street: a front corner's offices, or a small works' units.
		const front = walls.filter( w => w.long >= 9 ).map( w => ( { w, off: gap( w ) } ) ).filter( ( { off } ) => off < 60 ).sort( ( p, q ) => p.off - q.off )[ 0 ]?.w ?? null;
		if ( area < BIG || ! walls.some( w => w.long >= 24 ) ) {

			// (Units side by side along it, the same width each; or along its longest wall, where there's no street.)
			const wall = front ?? walls[ 0 ];
			if ( ! wall ) continue;
			const units = bays( wall.long / 8.2 );
			for ( let i = 0; i < units; i ++ ) put( wall, wall.long * ( i + 0.5 ) / units, 'unit', 4 );
			if ( ! units ) put( wall, wall.long / 2, 'roll', 4 );

		} else {

			if ( front ) for ( const t of [ 0.12, 0.88, 0.3, 0.7 ] ) if ( put( front, Math.min( front.long - 5, Math.max( 5, front.long * t ) ), 'office', 2.6 ) ) break;
			// The docks, as works-yards.js has its trailers: the longest wall with the room for one.
			let docks = null;
			for ( const wall of walls ) {

				if ( docks || wall.long < 12 ) break;
				const many = bays( ( wall.long - 2 ) / BAY ), lead = ( wall.long - many * BAY ) / 2, spots = Array.from( { length: many }, ( _, i ) => lead + BAY * ( i + 0.5 ) );
				const roomy = spots.filter( t => { const x = wall.a[ 0 ] + wall.ux * t, y = wall.a[ 1 ] + wall.uy * t; return [ 4, 8, 12, TRUCK ].every( o => free( x + wall.nx * o, y + wall.ny * o ) ); } );
				if ( roomy.length < Math.min( 2, many ) ) continue;
				// (A door at the ground for a forklift or a van at one end of the row; the rest of a very long wall is plain.)
				roomy.slice( 0, 26 ).forEach( ( t, i ) => put( wall, t, i === 0 && roomy.length > 3 ? 'roll' : 'dock', 9 ) );
				docks = wall;

			}
			// The other walls: a roll-up door here and there, and a way out beside it.
			for ( const wall of walls.slice( 0, 6 ) ) if ( wall !== docks ) for ( let t = 9 + 8 * hash( wall.a[ 1 ], wall.a[ 0 ] ); t < wall.long - 4; t += 26 ) { if ( put( wall, t, 'roll', 6 ) ) put( wall, t + 4, 'side', 1.6 ); else put( wall, t, 'side', 1.6 ); }

		}

	}
	return list;

}

/** Whether a spot's before one of them, where no pallets or skips are put down (works-yards.js). truck: how far out from a dock. */
export function beforeDoors( list, truck = 7 ) {

	const step = Math.max( 12, truck + 3 ), cells = new Map(), key = ( x, y ) => Math.floor( x / step ) * 65536 + Math.floor( y / step );
	for ( const one of list ) { const k = key( ...one.at ); if ( cells.has( k ) ) cells.get( k ).push( one ); else cells.set( k, [ one ] ); }
	return ( e, n ) => {

		for ( const dx of [ 0, - step, step ] ) for ( const dy of [ 0, - step, step ] ) for ( const { kind, at: [ x, y ], out: [ nx, ny ] } of cells.get( key( e + dx, n + dy ) ) ?? [] ) {

			const out = ( e - x ) * nx + ( n - y ) * ny, across = Math.abs( ( e - x ) * ny - ( n - y ) * nx );
			if ( out > - 1 && out < ( kind === 'dock' || kind === 'roll' ? truck : 7 ) && across < DOORS[ kind ].wide / 2 ) return true;

		}
		return false;

	};

}
