// The bridges that open: which of the world map's are the Dutch kind, with a white portal at the hinge and a balance beam over it, and
// which are the wide ones of a big river, with a bridge tender's house at each end (drawbridges.js draws them). The map draws the
// part that lifts as a line of its own for every lane, track and footway on it; these find which go together.
//
// Plain JS, positions in metres (east, north), so it's tested in node (scripts/test-city-drawbridges.mjs).

const tagsOf = p => { if ( ! p.source_tags ) return {}; try { return JSON.parse( p.source_tags ) ?? {}; } catch { return {}; } };
// Where a narrow bridge that opens is most often of that kind: the Netherlands, Flanders and Germany's north-west.
export const isDutch = ( lat, lon ) => lat > 50.75 && lat < 53.7 && lon > 2.5 && lon < 8;
const BIG = /^(motorway|trunk|primary)/;
const angle = ( a, b ) => { const d = Math.abs( a - b ) % Math.PI; return Math.min( d, Math.PI - d ); };

/**
 * @param features the map's infrastructure: [ type (2 line, 3 polygon), shape, properties ]
 * @param roads the city's: [ line (dm), width, kind, deck heights (dm) ]
 * @param wet, free ( x, y ) => whether it's water there, and whether nothing of ours is
 * @returns a row each: [ kind, east (dm), north (dm), height (dm), heading (hundredths), length (dm), width (dm), pick, for houses: which corners, how far apart (dm) ]
 */
export function planDrawbridges( features, { half, roads, dutch = false, wet = () => true, free = () => true } ) {

	const lines = [], marks = [];
	for ( const [ type, shape, p ] of features ?? [] ) {

		if ( p.class !== 'movable' ) continue;
		const tags = tagsOf( p ), kind = tags[ 'bridge:movable' ] ?? '', flat = type === 3 && Array.isArray( shape[ 0 ]?.[ 0 ] ) ? shape[ 0 ] : shape;
		if ( type === 3 ) { marks.push( { x: flat.reduce( ( s, q ) => s + q[ 0 ], 0 ) / flat.length, y: flat.reduce( ( s, q ) => s + q[ 1 ], 0 ) / flat.length, kind } ); continue; }
		if ( type !== 2 || flat.length < 2 || ! tags.highway && ! tags.railway || tags.highway === 'construction' ) continue;
		const a = flat[ 0 ], b = flat[ flat.length - 1 ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
		if ( long < 1.5 ) continue;
		lines.push( { a, b, long, way: Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), kind, rail: !! tags.railway, big: BIG.test( tags.highway ?? '' ), path: /^(footway|cycleway|path|pedestrian|steps)$/.test( tags.highway ?? '' ) } );

	}

	// Those side by side on one bridge, or end to end where a tile's edge cut one.
	// (Streets first: a footway may be marked so from one bank to the other.)
	lines.sort( ( a, b ) => a.path - b.path || b.long - a.long );
	const groups = [];
	for ( const line of lines ) {

		const spread = ( g, q ) => [ ( q[ 0 ] - g.x ) * g.s + ( q[ 1 ] - g.y ) * g.c, ( q[ 1 ] - g.y ) * g.s - ( q[ 0 ] - g.x ) * g.c ];
		const g = groups.find( g => {

			if ( angle( g.way, line.way ) > 0.22 ) return false;
			const [ u, v ] = spread( g, line.a ), [ u1, v1 ] = spread( g, line.b );
			return g.across.some( a => Math.abs( ( v + v1 ) / 2 - a ) < 17 ) && Math.min( u, u1 ) < g.to + 2.5 && Math.max( u, u1 ) > g.from - 2.5;

		} );
		if ( ! g ) { groups.push( { x: line.a[ 0 ], y: line.a[ 1 ], way: line.way, s: Math.sin( line.way ), c: Math.cos( line.way ), from: 0, to: line.long, across: [ 0 ], list: [ line ] } ); continue; }
		const [ u, v ] = spread( g, line.a ), [ u1, v1 ] = spread( g, line.b );
		if ( ! line.path || g.list[ 0 ].path ) { g.from = Math.min( g.from, u, u1 ); g.to = Math.max( g.to, u, u1 ); }
		g.across.push( ( v + v1 ) / 2 );
		g.list.push( line );

	}

	const out = [];
	for ( const g of groups ) {

		const long = g.to - g.from, mid = ( g.from + g.to ) / 2, x = g.x + g.s * mid, y = g.y + g.c * mid;
		if ( Math.abs( x ) > half - 20 || Math.abs( y ) > half - 20 || long < 4 || long > 95 ) continue;
		// The city's own roads on it: how wide they are and how high.
		let left = - Infinity, right = Infinity, high = - Infinity, street = false;
		for ( const [ line, width, kind, deck ] of roads ) {

			if ( ! deck ) continue;
			for ( let i = 0; i + 3 < line.length; i += 2 ) {

				const ax = line[ i ] / 10 - x, ay = line[ i + 1 ] / 10 - y, bx = line[ i + 2 ] / 10 - x, by = line[ i + 3 ] / 10 - y;
				if ( Math.min( ax * ax + ay * ay, bx * bx + by * by ) > 3600 && Math.abs( ax * by - ay * bx ) > 60 * Math.hypot( bx - ax, by - ay ) ) continue;
				const u0 = ax * g.s + ay * g.c, u1 = bx * g.s + by * g.c;
				if ( u0 * u1 > 0 || Math.abs( u1 - u0 ) < 0.01 || angle( Math.atan2( bx - ax, by - ay ), g.way ) > 0.3 ) continue;
				const t = u0 / ( u0 - u1 ), v0 = ay * g.s - ax * g.c, v1 = by * g.s - bx * g.c, v = v0 + ( v1 - v0 ) * t;
				if ( ! g.across.some( a => Math.abs( a - v ) < 3 ) ) continue;
				left = Math.max( left, v + width / 2 ); right = Math.min( right, v - width / 2 );
				high = Math.max( high, ( deck[ i / 2 ] + ( deck[ i / 2 + 1 ] - deck[ i / 2 ] ) * t ) / 10 );
				if ( kind !== 'path' ) street = true;

			}

		}
		if ( ! Number.isFinite( left ) ) continue;
		const wide = left - right, over = ( left + right ) / 2, cx = x - g.c * over, cy = y + g.s * over;
		if ( ! free( cx, cy ) ) continue;
		const near = marks.filter( m => Math.hypot( m.x - cx, m.y - cy ) < Math.max( 12, long / 2 ) ), kinds = [ ...g.list, ...near ].map( q => q.kind ), is = re => kinds.some( k => re.test( k ) );
		const rail = g.list.some( q => q.rail ), big = g.list.some( q => q.big );
		const kind = is( /^(swing|lift|transporter|submersible|retractable)/ ) ? null
			: ! rail && wide < 12 && long < 26 && ( is( /^drawbridge/ ) || dutch && ! big && ! ( is( /^bascule/ ) && wide > 8 ) ) ? 'beam'
				: street && ! ( rail && g.list.every( q => q.rail ) ) && wide >= 7 && long >= 18 ? 'houses' : null;
		if ( ! kind ) continue;
		const row = [ kind, ...[ cx, cy, high ].map( v => Math.round( v * 10 ) ), Math.round( g.way * 100 ), Math.round( long * 10 ), Math.round( wide * 10 ), Math.abs( Math.round( cx * 7 + cy * 13 ) ) % 997 ];
		// (Where a house may stand: over the water off the deck's side, a bit for each corner; nearer the middle where the ends are over land.)
		if ( kind === 'houses' ) {

			let corners = 0, apart = long;
			for ( const share of [ 1, 0.8, 0.6 ] ) if ( ! corners ) CORNERS.forEach( ( [ u, v ], i ) => { const [ a, b ] = houseAt( u, v, apart = long * share, wide ), hx = cx + g.s * a - g.c * b, hy = cy + g.c * a + g.s * b; if ( wet( hx, hy ) && free( hx, hy ) ) corners |= 1 << i; } );
			if ( ! corners ) continue;
			row.push( corners, Math.round( apart * 10 ) );

		}
		out.push( row );

	}

	return out;

}

// The corners of a bridge, and a house's middle there ( along it, to its left ): those across from each other come first.
export const CORNERS = [ [ - 1, - 1 ], [ 1, 1 ], [ - 1, 1 ], [ 1, - 1 ] ];
export const houseAt = ( u, v, long, wide ) => [ u * ( long / 2 + 1 ), v * ( wide / 2 + 3.1 ) ];
