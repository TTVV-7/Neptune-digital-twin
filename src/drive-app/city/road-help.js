import { wrap } from '../../drive-feel.js';

// Which way the streets run round the car, for the steering help (drive-feel.js) and for R, which
// puts it back on one. Made from a square's roads ([ flat points in 0.1 m, width, kind, heights ]),
// each piece kept in every 16 m cell it passes, so a look is a few cells however big the city is.

const CELL = 16;
const key = ( cx, cy ) => ( cx + 32768 ) * 65536 + cy + 32768;

export function streetLines( roads ) {

	const cells = new Map();
	for ( const [ flat, width, kind, , , , bored ] of roads ) {

		// (Footpaths aren't driven along, nor lanes too narrow to be a street.)
		if ( kind === 'path' || width < 3 ) continue;
		for ( let i = 0; i + 3 < flat.length; i += 2 ) {

			const ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ i + 2 ] / 10, by = flat[ i + 3 ] / 10;
			const length = Math.hypot( bx - ax, by - ay );
			if ( length < 0.05 ) continue;
			const piece = { ax, ay, ux: ( bx - ax ) / length, uy: ( by - ay ) / length, length, width, bored: bored ?? 0 };
			let last = null;
			for ( let s = 0; ; s = Math.min( length, s + CELL / 2 ) ) {

				const k = key( Math.floor( ( ax + piece.ux * s ) / CELL ), Math.floor( ( ay + piece.uy * s ) / CELL ) );
				if ( k !== last ) {

					const list = cells.get( k );
					if ( ! list ) cells.set( k, [ piece ] );
					else if ( list[ list.length - 1 ] !== piece ) list.push( piece );
					last = k;

				}

				if ( s >= length ) break;

			}

		}

	}

	// The streets within `reach` m of ( x, y ), each { east, north, distance, heading, width }: the
	// nearest spot on its middle line and the way it runs there (°, either way round).
	// (`under`: the ride's in a tunnel, or on a ramp down to one: those only; else, all but the tunnels.)
	function around( x, y, reach, under = false ) {

		const found = [], seen = new Set();
		const r = Math.ceil( reach / CELL ), cx = Math.floor( x / CELL ), cy = Math.floor( y / CELL );
		for ( let i = - r; i <= r; i ++ ) for ( let j = - r; j <= r; j ++ ) for ( const piece of cells.get( key( cx + i, cy + j ) ) ?? [] ) {

			if ( seen.has( piece ) ) continue;
			seen.add( piece );
			if ( under ? ! piece.bored : piece.bored === 1 ) continue;
			const { ax, ay, ux, uy, length, width } = piece;
			const s = Math.min( length, Math.max( 0, ( x - ax ) * ux + ( y - ay ) * uy ) );
			const east = ax + ux * s, north = ay + uy * s;
			const distance = Math.hypot( east - x, north - y );
			if ( distance <= reach ) found.push( { east, north, distance, heading: Math.atan2( ux, uy ) * 180 / Math.PI, width } );

		}

		return found.sort( ( a, b ) => a.distance - b.distance );

	}

	return { around };

}

// A street's way (°) nearest to the way the car's facing: along it one way or the other.
export function alongside( heading, street ) {

	const off = wrap( street - heading );
	return Math.abs( off ) <= 90 ? off : wrap( off + 180 );

}

// How far off (°) the street under the car runs from the way it faces, or null: of the streets it's
// on, the one it's lined up with best, so crossing another at a junction doesn't turn it.
export function streetWay( lines, east, north, heading, within, under = false ) {

	let best = null;
	for ( const street of lines.around( east, north, 14, under ) ) {

		if ( street.distance > street.width / 2 + 1 ) continue;
		const off = alongside( heading, street.heading );
		if ( Math.abs( off ) <= within && ( best === null || Math.abs( off ) < Math.abs( best ) ) ) best = off;

	}

	return best;

}

// Where R could put the car: on the streets round it, nearest first, on the side they drive on
// there (`hand`: 1 the right, -1 the left), facing the way along nearest to how it faced ([ { east, north, heading } ]).
export function backOnStreet( lines, east, north, heading, under = false, reach = 160, hand = 1 ) {

	// (Well past the nearest few: a long ride may not fit in the lane right beside it.)
	return lines.around( east, north, reach, under ).slice( 0, 24 ).map( street => {

		const way = heading + alongside( heading, street.heading );
		const rad = way * Math.PI / 180;
		// (A lane's width over from the middle; a narrow lane, down the middle.)
		const over = street.width >= 6 ? hand * Math.min( street.width / 4, 3 ) : 0;
		return { east: street.east + Math.cos( rad ) * over, north: street.north - Math.sin( rad ) * over, heading: ( way % 360 + 360 ) % 360 };

	} );

}
