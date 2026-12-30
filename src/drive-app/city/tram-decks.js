// The bridges a city's streetcars go over: how high their deck is at a spot on the track. (trains.js: the rails and the
// cars both ask; without it they'd run on down the bank and through the river under the bridge.) And what carries a track that the
// map has beside a bridge's roadway, between its two halves say: trackDecks(), for place.js.

const SQUARE = 16, BESIDE = 2.2, PAST = 1.5;
// Half the width a track takes, and how far apart it's looked at (m).
const HALF = 1.5, STEP = 4;

/**
 * @param roads the city's; a bridge has its deck's heights (dm)
 * @returns decked( e, n, ue, un ): the height (m) of the deck a track going ( ue, un ) runs along at ( e, n ), or null: on
 *   the ground, or under a bridge that only crosses it. decked.over: how far the track's middle was past the roadway's edge there
 */
export function tramDecks( roads ) {

	const cells = new Map();
	for ( const [ line, width, kind, heights, , , bored ] of roads ) {

		if ( ! heights || bored || kind === 'path' ) continue;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const x = line[ k ] / 10, y = line[ k + 1 ] / 10, dx = line[ k + 2 ] / 10 - x, dy = line[ k + 3 ] / 10 - y, long = Math.hypot( dx, dy );
			if ( long < 0.05 ) continue;
			const half = width / 2 + BESIDE, piece = { x, y, ux: dx / long, uy: dy / long, long, half, from: heights[ k / 2 ] / 10, to: heights[ k / 2 + 1 ] / 10 };
			for ( let c = Math.floor( ( Math.min( x, x + dx ) - half ) / SQUARE ); c <= Math.floor( ( Math.max( x, x + dx ) + half ) / SQUARE ); c ++ ) for ( let r = Math.floor( ( Math.min( y, y + dy ) - half ) / SQUARE ); r <= Math.floor( ( Math.max( y, y + dy ) + half ) / SQUARE ); r ++ ) {

				const key = c * 65536 + r, list = cells.get( key );
				if ( list ) list.push( piece ); else cells.set( key, [ piece ] );

			}

		}

	}

	const decked = ( e, n, ue, un ) => {

		let best = null, least = Infinity;
		for ( const p of cells.get( Math.floor( e / SQUARE ) * 65536 + Math.floor( n / SQUARE ) ) ?? [] ) {

			// (Along it, not across: within 25 degrees.)
			if ( Math.abs( p.ux * ue + p.uy * un ) < 0.9 ) continue;
			const dx = e - p.x, dy = n - p.y, d = dx * p.ux + dy * p.uy, off = Math.abs( dx * p.uy - dy * p.ux );
			if ( d < - PAST || d > p.long + PAST || off > p.half || off >= least ) continue;
			least = off;
			decked.over = off - p.half + BESIDE;
			best = p.from + ( p.to - p.from ) * Math.min( 1, Math.max( 0, d / p.long ) );

		}

		return best;

	};
	return decked;

}

/** Those of the map's own bridge tracks ([ east, north, ... ] in dm) that run along a street's bridge, nearly all their way. */
export function ontoDecks( roads, tracks ) {

	const decked = tramDecks( roads );
	return tracks.filter( track => {

		let on = 0, all = 0;
		for ( let k = 0; k + 3 < track.length; k += 2 ) {

			const x = track[ k ] / 10, y = track[ k + 1 ] / 10, dx = track[ k + 2 ] / 10 - x, dy = track[ k + 3 ] / 10 - y, long = Math.hypot( dx, dy ), steps = Math.ceil( long / STEP );
			for ( let i = 0; i < steps; i ++ ) { all += long / steps; if ( decked( x + dx * ( i + 0.5 ) / steps, y + dy * ( i + 0.5 ) / steps, dx / long, dy / long ) !== null ) on += long / steps; }

		}

		return all > 0 && on > all * 0.85;

	} );

}

/**
 * A deck under each stretch of track that runs along a bridge but over its edge.
 * @param roads as above; trams the tracks ([ east, north, ... ] in dm)
 * @returns them as roads of the city's, level with the bridge: too narrow for any traffic but the streetcars (roadnet.js)
 */
export function trackDecks( roads, trams ) {

	const decked = tramDecks( roads ), made = [];
	for ( const track of trams ) {

		let line = [], heights = [];
		const done = () => { if ( heights.length > 1 ) made.push( [ line, HALF * 2, 'minor', heights, 0, 0, 0, 0 ] ); line = []; heights = []; };
		for ( let k = 0; k + 3 < track.length; k += 2 ) {

			const x = track[ k ] / 10, y = track[ k + 1 ] / 10, dx = track[ k + 2 ] / 10 - x, dy = track[ k + 3 ] / 10 - y, long = Math.hypot( dx, dy );
			if ( long < 0.05 ) continue;
			const steps = Math.ceil( long / STEP );
			// (Each corner once, as the start of the next piece.)
			for ( let i = 0; i < steps + ( k + 5 > track.length ? 1 : 0 ); i ++ ) {

				const e = x + dx * i / steps, n = y + dy * i / steps, high = decked( e, n, dx / long, dy / long );
				if ( high === null || decked.over < - HALF ) { done(); continue; }
				line.push( Math.round( e * 10 ), Math.round( n * 10 ) );
				heights.push( Math.round( high * 10 ) );

			}

		}

		done();

	}

	return made;

}
