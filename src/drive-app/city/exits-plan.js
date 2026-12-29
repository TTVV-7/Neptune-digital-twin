// The signs over a highway before each of its exits: where the open map has an exit (a motorway junction) with a slip road leaving it,
// a sign hung over the near lanes a little before it, saying what the map says: the exit's number, the places and streets the slip
// road goes to, and the roads it joins. What each says and where; exit-signs.js draws them.

const BACK = [ 70, 45, 110 ];	// (How far before the exit, m: the first of these with room for its post.)
const MOST = 24;
const json = ( text, other ) => { try { return JSON.parse( text ) ?? other; } catch { return other; } };
const tag = ( p, key ) => ( p.source_tags ?? '' ).match( new RegExp( `"${ key }\\\\?":\\\\?"([^"\\\\]*)` ) )?.[ 1 ] ?? '';
const fast = p => p.subtype === 'road' && ( p.class === 'motorway' || p.class === 'trunk' );
const unit = ( a, b ) => { const d = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ ( b[ 0 ] - a[ 0 ] ) / d, ( b[ 1 ] - a[ 1 ] ) / d ]; };

/** What the map says is down each slip road: its segment's id → { names, routes }. */
export function destinationsOf( segments ) {

	const out = new Map(), seen = new Set();
	for ( const [ , , p ] of segments ) {

		if ( ! p.destinations || seen.has( p.id ) ) continue;
		seen.add( p.id );
		for ( const { to_segment_id: to, labels = [] } of json( p.destinations, [] ) ) {

			const said = out.get( to ) ?? out.set( to, { names: [], routes: [] } ).get( to );
			for ( const { type, value } of labels ) {

				const list = /route_ref/.test( type ) ? said.routes : said.names;
				for ( const one of String( value ?? '' ).split( ';' ).map( v => v.trim() ) ) if ( one && ! list.includes( one ) ) list.push( one );

			}

		}

	}

	return out;

}

/** Back `far` m along the highway from `from`, against its traffic: { at, way (the way it's driven) }, or null where the map's line stops short. */
function backFrom( mains, from, way, far ) {

	let at = from, ahead = way, left = far;
	for ( let step = 0; step < 200; step ++ ) {

		let best = null, most = 0.8;
		for ( const line of mains ) for ( let i = 0; i < line.length; i ++ ) {

			if ( Math.abs( line[ i ][ 0 ] - at[ 0 ] ) > 1.5 || Math.abs( line[ i ][ 1 ] - at[ 1 ] ) > 1.5 ) continue;
			for ( const next of [ line[ i - 1 ], line[ i + 1 ] ] ) if ( next && Math.hypot( next[ 0 ] - at[ 0 ], next[ 1 ] - at[ 1 ] ) > 0.5 ) {

				const u = unit( next, at ), along = u[ 0 ] * ahead[ 0 ] + u[ 1 ] * ahead[ 1 ];
				if ( along > most ) most = along, best = { next, u };

			}

		}

		if ( ! best ) return null;
		const long = Math.hypot( best.next[ 0 ] - at[ 0 ], best.next[ 1 ] - at[ 1 ] );
		if ( long >= left ) return { at: [ at[ 0 ] - best.u[ 0 ] * left, at[ 1 ] - best.u[ 1 ] * left ], way: best.u };
		left -= long;
		at = best.next;
		ahead = best.u;

	}

	return null;

}

/** The built road under a spot that runs that way: { width, high (m, or null on the ground), off (how far from its middle) }. */
function roadAt( roads, [ x, y ], way ) {

	let best = null, near = 6;
	for ( const [ line, width, kind, deck ] of roads ) if ( kind === 'major' ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, long = Math.hypot( dx, dy );
		if ( ! long || Math.abs( dx * way[ 0 ] + dy * way[ 1 ] ) / long < 0.85 ) continue;
		const t = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / long / long ) ), off = Math.hypot( x - ax - dx * t, y - ay - dy * t );
		if ( off < near ) near = off, best = { width, off, high: Array.isArray( deck ) ? ( deck[ i / 2 ] + ( deck[ i / 2 + 1 ] - deck[ i / 2 ] ) * t ) / 10 : null };

	}

	return best;

}

/** No road where the post stands. */
function clearOfRoads( roads, x, y ) {

	for ( const [ line, width ] of roads ) for ( let i = 0; i + 3 < line.length; i += 2 ) {

		const ax = line[ i ] / 10, ay = line[ i + 1 ] / 10, dx = line[ i + 2 ] / 10 - ax, dy = line[ i + 3 ] / 10 - ay, long = dx * dx + dy * dy;
		if ( Math.abs( ax - x ) > 200 ) continue;
		const t = long ? Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / long ) ) : 0;
		if ( Math.hypot( x - ax - dx * t, y - ay - dy * t ) < width / 2 + 0.4 ) return false;

	}

	return true;

}

/**
 * @param segments the map's [ type, line, props ] of the roads; points its infrastructure; roads the city's own, as built
 * @param hand 1 where they drive on the right, -1 on the left; free( x, y ): no building or water there
 * @returns [ [ e (dm), n (dm), turn (rad × 100, the way it's driven, from north), post's foot (dm) or null for on the ground,
 *   in (m dm: how far the post is from the middle of the lanes it hangs over), ref, names, routes ] ]
 */
export function planExits( segments, points, roads, { hand = 1, half = Infinity, free = () => true } = {} ) {

	const mains = [], links = [];
	for ( const [ type, line, p ] of segments ) if ( type === 2 && fast( p ) ) ( /is_link/.test( p.road_flags ?? '' ) || p.subclass === 'link' ? links : mains ).push( p.subclass === 'link' || /is_link/.test( p.road_flags ?? '' ) ? { line, id: p.id } : line );
	if ( ! mains.length || ! links.length ) return [];
	const said = destinationsOf( segments ), out = [];
	const junctions = points.filter( ( [ type, at, p ] ) => type === 1 && p.class === 'motorway_junction' && Math.abs( at[ 0 ] ) < half - 8 && Math.abs( at[ 1 ] ) < half - 8 )
		.sort( ( a, b ) => Math.hypot( ...a[ 1 ] ) - Math.hypot( ...b[ 1 ] ) );
	for ( const [ , at, p ] of junctions ) {

		if ( out.length >= MOST ) break;
		// (An exit's slip road starts here: one that ends here comes on to the highway.)
		const off = links.filter( l => l.line.length > 1 && Math.hypot( l.line[ 0 ][ 0 ] - at[ 0 ], l.line[ 0 ][ 1 ] - at[ 1 ] ) < 2 );
		let way = null;
		for ( const link of off ) {

			const out_ = unit( link.line[ 0 ], link.line[ 1 ] );
			for ( const line of mains ) for ( let i = 0; i < line.length; i ++ ) if ( Math.hypot( line[ i ][ 0 ] - at[ 0 ], line[ i ][ 1 ] - at[ 1 ] ) < 2 ) for ( const next of [ line[ i - 1 ], line[ i + 1 ] ] ) if ( next ) {

				const u = unit( at, next );
				if ( u[ 0 ] * out_[ 0 ] + u[ 1 ] * out_[ 1 ] > ( way ? way.along : 0.6 ) ) way = { u, along: u[ 0 ] * out_[ 0 ] + u[ 1 ] * out_[ 1 ], link };

			}

		}

		if ( ! way ) continue;
		const names = [], routes = [];
		for ( const link of off ) {

			const d = said.get( link.id );
			for ( const [ list, more ] of [ [ names, d?.names ], [ routes, d?.routes ] ] ) for ( const one of more ?? [] ) if ( ! list.includes( one ) ) list.push( one );

		}

		const ref = tag( p, 'ref' ).split( ';' )[ 0 ].slice( 0, 6 ), own = json( p.names, {} ).primary ?? '';
		if ( ! names.length && own ) names.push( own );
		if ( ! names.length && ! routes.length && ! ref ) continue;
		for ( const back of BACK ) {

			const spot = backFrom( mains, at, way.u, back ), road = spot && roadAt( roads, spot.at, spot.way );
			if ( ! road ) continue;
			const [ dx, dy ] = spot.way, out_ = [ dy * hand, - dx * hand ], reach = road.width / 2 + 0.9;
			const x = spot.at[ 0 ] + out_[ 0 ] * reach, y = spot.at[ 1 ] + out_[ 1 ] * reach;
			if ( ! clearOfRoads( roads, x, y ) || road.high === null && ! free( x, y ) ) continue;
			if ( out.some( o => Math.hypot( o[ 0 ] / 10 - x, o[ 1 ] / 10 - y ) < 40 ) ) break;
			out.push( [ Math.round( x * 10 ), Math.round( y * 10 ), Math.round( Math.atan2( dx, dy ) * 100 ), road.high === null ? null : Math.round( road.high * 10 ), Math.round( reach * 10 ), ref, names.slice( 0, 3 ).map( s => s.slice( 0, 34 ) ), routes.slice( 0, 3 ).map( s => s.slice( 0, 12 ) ) ] );
			break;

		}

	}

	return out;

}
