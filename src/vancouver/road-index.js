// The streets of roads.gz (scripts/vancouver/roads.py), found by where they are. No three.js, for the tests.

import { TILE } from './frame.js';
import { points } from './tile-data.js';

const SQUARE = 100; // m

export class RoadIndex {

	constructor( { cities, classes, names, roads } ) {

		this.squares = new Map();
		this.roads = roads.map( ( [ name, kind, truck, pci, lanes, width, year, flat, speed = 0, allowance = 0, score = null, scored = 0, marks = 0 ], id ) => {

			const [ city, called, key ] = classes[ kind ];
			const line = points( flat );
			const road = { id, name: names[ name ], city, cityName: cities[ city ], class: called, key, truck, pci, lanes, width: width / 10, year, line, speed, allowance: allowance / 10, score, scored, disaster: marks & 3, major: !! ( marks & 4 ), gravel: !! ( marks & 8 ) };
			for ( let k = 0; k + 3 < line.length; k += 2 ) {

				const [ ax, ay, bx, by ] = line.slice( k, k + 4 ), s = [ road, ax, ay, bx - ax, by - ay ];
				for ( let j = Math.floor( Math.min( ay, by ) / SQUARE ); j <= Math.floor( Math.max( ay, by ) / SQUARE ); j ++ ) for ( let i = Math.floor( Math.min( ax, bx ) / SQUARE ); i <= Math.floor( Math.max( ax, bx ) / SQUARE ); i ++ ) {

					const key = `${ i }_${ j }`;
					if ( ! this.squares.has( key ) ) this.squares.set( key, [] );
					this.squares.get( key ).push( s );

				}

			}

			return road;

		} );

	}

	// The street whose centre line passes nearest a place in the map's frame, within `most` m:
	// { road, away } or null. Where two are as near (a meeting), the bigger one's paving goes through.
	near( x, y, most = 14 ) {

		let best = null, least = Infinity;
		for ( let j = Math.floor( ( y - most ) / SQUARE ); j <= Math.floor( ( y + most ) / SQUARE ); j ++ ) for ( let i = Math.floor( ( x - most ) / SQUARE ); i <= Math.floor( ( x + most ) / SQUARE ); i ++ ) for ( const [ road, ax, ay, dx, dy ] of this.squares.get( `${ i }_${ j }` ) ?? [] ) {

			const s = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
			const away = Math.hypot( ax + dx * s - x, ay + dy * s - y );
			if ( away > most ) continue;
			const rank = away + rankOf( road.key ) * 0.8;
			if ( rank < least ) [ best, least ] = [ { road, away }, rank ];

		}

		return best;

	}

	// The streets through a tile: [ road ].
	inTile( i, j ) {

		const seen = new Set();
		const n = TILE / SQUARE;
		for ( let b = 0; b < n; b ++ ) for ( let a = 0; a < n; a ++ ) for ( const [ road ] of this.squares.get( `${ i * n + a }_${ j * n + b }` ) ?? [] ) seen.add( road );
		return [ ...seen ];

	}

}

// 0 for the biggest, up.
export function rankOf( key ) {

	if ( key === 'highway' ) return 0;
	if ( /arterial/.test( key ) ) return 1;
	if ( key === 'secondary' ) return 2;
	if ( /collector/.test( key ) ) return 3;
	return key === 'local' ? 4 : 5;

}

export const CLASS_COLOURS = [ 0xd6336c, 0xf76707, 0xfab005, 0x74b816, 0x4dabf7, 0xadb5bd ];
export const CLASS_NAMES = [ 'Highway', 'Arterial', 'Secondary arterial', 'Collector', 'Local', 'Lane, private or no class' ];
export const CONDITION = [ '', 'very poor', 'poor', 'fair', 'good', 'very good' ];
