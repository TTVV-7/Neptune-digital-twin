// Ski runs (the open map's downhill `piste`s): which there are, how wide, how hard, and where the markers down their sides stand. A run is
// groomed snow all winter, down to its lift's foot however green the valley is, and mown meadow in summer; no tree stands on it (place.js
// paints the ground). Plain JS, tested in node (scripts/test-city-pistes.mjs).

// How hard a run is, easy to hard: the map's words for it.
export const LEVELS = [ 'novice', 'easy', 'intermediate', 'advanced', 'expert' ];
// How wide (m) a run is, and one that's a track down through the trees; how far apart (m) its markers are.
const WIDE = 34, TRACK = 15, EVERY = 70;
const tag = ( tags, name ) => new RegExp( `"${ name }\\\\?":\\s*\\\\?"([^"\\\\]*)` ).exec( tags )?.[ 1 ] ?? '';

/** Whether that half of the world is in its winter: when lifts run (`snowLineAt`'s own months). */
export function skiing( lat, date = new Date() ) {

	const month = ( date.getMonth() + ( lat < 0 ? 6 : 0 ) ) % 12;
	return month >= 10 || month <= 3;

}

/**
 * @param features the map's land use: [ type (2 a line, 3 a ring), points (m), properties ]
 * @returns { runs: [ { line, wide, level } ], fields: [ ring ] }; runs left wild (freeride, through the trees) aren't in it
 */
export function planPistes( features ) {

	const runs = [], fields = [];
	for ( const [ type, points, p ] of features ) {

		if ( p.class !== 'downhill' ) continue;
		const tags = p.source_tags ?? '', hard = tag( tags, 'piste:difficulty' );
		if ( hard === 'freeride' || tag( tags, 'gladed' ) === 'yes' || tag( tags, 'piste:type' ) === 'skitour' ) continue;
		const closed = points.length > 3 && Math.hypot( points[ 0 ][ 0 ] - points.at( - 1 )[ 0 ], points[ 0 ][ 1 ] - points.at( - 1 )[ 1 ] ) < 1;
		if ( type === 3 || closed && tag( tags, 'area' ) === 'yes' ) { fields.push( points ); continue; }
		if ( type !== 2 || points.length < 2 || tag( tags, 'area' ) === 'yes' ) continue;
		const wide = Number.parseFloat( tag( tags, 'width' ) ) || ( /^(track|service|unclassified|residential)$/.test( tag( tags, 'highway' ) ) ? TRACK : WIDE );
		runs.push( { line: points, wide: Math.min( 80, Math.max( 8, wide ) ), level: Math.max( 0, LEVELS.indexOf( hard === 'extreme' ? 'expert' : hard || 'easy' ) ) } );

	}
	return { runs, fields };

}

/** The markers down both sides of the runs: [ e, n, heading (hundredths, up the run's side), level ] each, e and n in dm. Not where `free` says no. */
export function markersOf( runs, free = () => true ) {

	const out = [], near = ( x, y ) => runs.some( ( { line, wide } ) => { for ( let i = 1; i < line.length; i ++ ) { const [ ax, ay ] = line[ i - 1 ], dx = line[ i ][ 0 ] - ax, dy = line[ i ][ 1 ] - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); if ( Math.hypot( ax + dx * t - x, ay + dy * t - y ) < wide / 2 - 1 ) return true; } return false; } );
	for ( const { line, wide, level } of runs ) {

		let left = EVERY * 0.3, k = 0;
		for ( let i = 1; i < line.length; i ++ ) {

			const [ ax, ay ] = line[ i - 1 ], dx = line[ i ][ 0 ] - ax, dy = line[ i ][ 1 ] - ay, length = Math.hypot( dx, dy );
			if ( length < 0.01 ) continue;
			for ( ; left < length; left += EVERY / 2, k ++ ) {

				const side = k % 2 ? 1 : - 1, x = ax + dx / length * left + side * dy / length * wide / 2, y = ay + dy / length * left - side * dx / length * wide / 2;
				if ( free( x, y ) && ! near( x, y ) ) out.push( Math.round( x * 10 ), Math.round( y * 10 ), Math.round( Math.atan2( - dx, - dy ) * 100 ), level );

			}
			left -= length;

		}

	}
	return out;

}

/** A flat line (dm) cut where it's `on` a run: what's left of it, over 12 m a piece, and whether any was cut. */
export function outside( line, on ) {

	const kept = [];
	let part = [], cut = false;
	const length = flat => { let sum = 0; for ( let i = 2; i < flat.length; i += 2 ) sum += Math.hypot( flat[ i ] - flat[ i - 2 ], flat[ i + 1 ] - flat[ i - 1 ] ); return sum; };
	const end = () => { if ( part.length > 2 && length( part ) > 120 ) kept.push( part ); part = []; };
	const at = ( x, y ) => { if ( on( x / 10, y / 10 ) ) { cut = true; end(); return false; } return true; };
	for ( let i = 0; i + 1 < line.length; i += 2 ) {

		const x = line[ i ], y = line[ i + 1 ];
		if ( i ) {

			// (Every 5 m on the way, so a run it crosses between two of its bends is found; only a piece's own ends and bends are kept.)
			const px = line[ i - 2 ], py = line[ i - 1 ], steps = Math.ceil( Math.hypot( x - px, y - py ) / 50 );
			let last = null;
			for ( let k = 1; k < steps; k ++ ) {

				const q = [ Math.round( px + ( x - px ) * k / steps ), Math.round( py + ( y - py ) * k / steps ) ];
				if ( on( q[ 0 ] / 10, q[ 1 ] / 10 ) ) { cut = true; if ( last ) part.push( ...last ); end(); last = null; continue; }
				if ( ! part.length ) part.push( ...q ); else last = q;

			}

			if ( last && on( x / 10, y / 10 ) ) part.push( ...last );

		}
		if ( at( x, y ) ) part.push( x, y );

	}
	end();
	return { kept: cut ? kept : [ line ], cut };

}
