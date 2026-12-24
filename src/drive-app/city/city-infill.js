// The houses the open map hasn't got, for an old town built up street by street where whole blocks come empty
// (Valletta: half of them are drawn as a patch of "residential" and no more). regions.js's `infill` turns it on:
//   { front: [ narrowest, widest ], deep: m, gap: m from a street's edge to the walls, built: a block with more than this
//     share of it built up is left as it is }
// infill() finds the blocks between the streets, and lines each empty one's streets with houses, wall to wall, a yard
// left in the middle. They go in beside the map's own (place.js), so they get their style, height and shops like those.
//
// Plain JS, positions in metres (east, north), tested in node (scripts/test-city-walls.mjs).

const CELL = 1.5, STREET = 1, BUILT = 2, OPEN = 3;

// How wide a street of each kind is in such a town, half of it (m).
const HALF = { motorway: 11, trunk: 9, primary: 6, secondary: 5, tertiary: 4, residential: 3, unclassified: 3, living_street: 3, pedestrian: 3, service: 2.2, footway: 1.4, steps: 1.6, path: 1.2, cycleway: 1.4, track: 2 };

// ( What's on the map there that isn't houses: subtypes and classes of Overture's land use, and of its water. )
const KEPT = /^(park|garden|pedestrian|plaza|pitch|playground|recreation|grass|managed|horticulture|cemetery|religious|military|school|education|medical|parking|transit|construction|quarry|landfill|stadium|water|marina|sports_centre|zoo|beach|forest|wood|protected|fairground|golf)/;

/** Whether a stretch of the map's land use keeps the houses off it. */
export const keepsOff = p => KEPT.test( p.class ?? '' ) || KEPT.test( p.subtype ?? '' );

const noise = ( x, y ) => { const v = Math.sin( x * 12.9898 + y * 78.233 ) * 43758.5453; return v - Math.floor( v ); };

/**
 * @param o.half half the square's side (m)
 * @param o.roads [ [ line ([ x, y ] …), class ] … ]
 * @param o.buildings, o.open rings: what's built, and what's to stay open
 * @param o.walls [ [ line, half width ] … ]: the town's walls
 * @returns the new houses' rings
 */
export function infill( { half, roads, buildings, open = [], walls = [] }, { front: [ least, most ] = [ 6.5, 10 ], deep = 11, gap = 0.9, built = 0.5 } = {} ) {

	const many = Math.ceil( 2 * half / CELL ), grid = new Uint8Array( many * many ), cell = v => Math.floor( ( v + half ) / CELL );
	const whose = new Int32Array( many * many );
	const sheet = ( ring, kind, house = 0 ) => {

		let y0 = Infinity, y1 = - Infinity;
		for ( const [ , y ] of ring ) { y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		for ( let r = Math.max( 0, cell( y0 ) ); r <= Math.min( many - 1, cell( y1 ) ); r ++ ) {

			const y = - half + ( r + 0.5 ) * CELL, xs = [];
			for ( let i = 0, j = ring.length - 1; i < ring.length; j = i ++ ) { const [ ax, ay ] = ring[ j ], [ bx, by ] = ring[ i ]; if ( ay > y !== by > y ) xs.push( ax + ( bx - ax ) * ( y - ay ) / ( by - ay ) ); }
			xs.sort( ( a, b ) => a - b );
			for ( let i = 0; i + 1 < xs.length; i += 2 ) for ( let c = Math.max( 0, Math.round( ( xs[ i ] + half ) / CELL ) ); c < Math.min( many, Math.round( ( xs[ i + 1 ] + half ) / CELL ) ); c ++ ) { grid[ r * many + c ] = kind; whose[ r * many + c ] = house; }

		}

	};
	const band = ( line, wide, kind ) => {

		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1;
			for ( let r = Math.max( 0, cell( Math.min( ay, by ) - wide ) ); r <= Math.min( many - 1, cell( Math.max( ay, by ) + wide ) ); r ++ ) for ( let c = Math.max( 0, cell( Math.min( ax, bx ) - wide ) ); c <= Math.min( many - 1, cell( Math.max( ax, bx ) + wide ) ); c ++ ) {

				const x = - half + ( c + 0.5 ) * CELL - ax, y = - half + ( r + 0.5 ) * CELL - ay, t = Math.max( 0, Math.min( 1, ( x * ex + y * ey ) / l ) );
				if ( Math.hypot( x - ex * t, y - ey * t ) <= wide ) grid[ r * many + c ] = kind;

			}

		}

	};
	for ( const ring of open ) sheet( ring, OPEN );
	for ( const ring of buildings ) sheet( ring, BUILT );
	for ( const [ line, wide ] of walls ) band( line, wide + 3, OPEN );
	const streets = roads.map( ( [ line, kind ] ) => ( { line, wide: ( HALF[ kind ] ?? 3 ) + gap, path: /footway|steps|path|cycleway|track/.test( kind ) } ) ).filter( s => s.line.length > 1 );
	for ( const { line, wide } of streets ) band( line, wide - 0.4, STREET );

	// The blocks: what's left between the streets, each with how much of it is built and how much of its edge is on a street.
	const block = new Int32Array( many * many ).fill( - 1 ), empty = [], stack = [];
	for ( let k = 0; k < grid.length; k ++ ) {

		if ( block[ k ] >= 0 || grid[ k ] === STREET || grid[ k ] === OPEN ) continue;
		const id = empty.length;
		let all = 0, full = 0, on = 0, off = 0, edge = false;
		stack.push( k ); block[ k ] = id;
		while ( stack.length ) {

			const q = stack.pop(), c = q % many, r = ( q - c ) / many;
			all ++; if ( grid[ q ] === BUILT ) full ++;
			if ( ! c || ! r || c === many - 1 || r === many - 1 ) { edge = true; continue; }
			for ( const o of [ q - 1, q + 1, q - many, q + many ] ) {

				if ( grid[ o ] === STREET ) on ++; else if ( grid[ o ] === OPEN ) off ++;
				else if ( block[ o ] < 0 ) { block[ o ] = id; stack.push( o ); }

			}

		}

		const size = all * CELL * CELL;
		empty.push( ! edge && size > 120 && size < 16000 && full < all * built && on > ( on + off ) * 0.55 );

	}

	// The rows: along each street, on both its sides, a house as wide as the last one or not, as deep as there's room for.
	const houses = [];
	for ( const paths of [ false, true ] ) for ( const { line, wide, path } of streets ) if ( path === paths ) for ( let i = 1; i < line.length; i ++ ) {

		const [ ax, ay ] = line[ i - 1 ], [ bx, by ] = line[ i ], long = Math.hypot( bx - ax, by - ay );
		if ( long < least ) continue;
		const ux = ( bx - ax ) / long, uy = ( by - ay ) / long;
		for ( const side of [ - 1, 1 ] ) {

			// ( The house just built: the next one stands against it. )
			let last = - 1;
			const at = ( s, d ) => [ ax + ux * s - uy * side * d, ay + uy * s + ux * side * d ];
			const free = ( s0, s1, d ) => {

				for ( let i = 0, m = Math.ceil( ( s1 - s0 ) / 1.2 ); i <= m; i ++ ) for ( let o = wide + 0.6; o <= wide + d - 0.4; o += 1.2 ) {

					const [ x, y ] = at( s0 + 0.1 + ( s1 - s0 - 0.2 ) * i / m, o ), c = cell( x ), r = cell( y );
					if ( c < 0 || r < 0 || c >= many || r >= many || grid[ r * many + c ] && whose[ r * many + c ] !== last || ! empty[ block[ r * many + c ] ] ) return false;

				}

				return true;

			};
			for ( let s = 0; s < long - least + 0.5; ) {

				const [ x, y ] = at( s, wide ), want = least + ( most - least ) * noise( Math.round( x ), Math.round( y ) );
				let w = 0, d = deep + 2 * noise( Math.round( y ), Math.round( x ) );
				for ( const share of [ 1, 0.8, 0.6 ] ) {

					for ( const go of [ want, least ] ) if ( ! w && s + go < long + wide && free( s, s + go, d * share ) ) { w = go; d *= share; }
					if ( w ) break;

				}
				if ( ! w ) { s += 0.8; continue; }
				const ring = [ at( s, wide ), at( s + w, wide ), at( s + w, wide + d ), at( s, wide + d ) ];
				if ( side < 0 ) ring.reverse();
				houses.push( ring.reverse() );
				sheet( ring, BUILT, last = houses.length );
				s += w;

			}

		}

	}

	return houses;

}
