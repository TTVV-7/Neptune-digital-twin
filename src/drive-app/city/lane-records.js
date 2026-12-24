// Which of the world's streets have a bike lane or a bus lane of their own, as OpenStreetMap has it. The map the streets come from
// (Overture's) says nothing of either, but does say which of OpenStreetMap's ways each street is, so scripts/world-lanes/make.py
// keeps those ways' numbers, a file to a map tile, and place.js asks here for each street by its own. Plain data and sums: it's
// read in the page, its workers and node.
import { readSite } from './records.js';

/**
 * A file's ways: for each, how much its number is over the one before (a varint), and two bytes (scripts/world-lanes/rules.py).
 * @param into a Map: way's number => its two bytes, as one number
 */
export function unpackLanes( bytes, into = new Map() ) {

	for ( let i = 0, way = 0; i < bytes.length; ) {

		let step = 0, by = 1, b;
		do { b = bytes[ i ++ ]; step += ( b & 127 ) * by; by *= 128; } while ( b > 127 );
		way += step;
		into.set( way, bytes[ i ] | bytes[ i + 1 ] << 8 );
		i += 2;

	}

	return into;

}

// Those two bytes in words, as street-section.js wants them. Bikes: 1 painted, 2 kept from the traffic. Buses: 1 at the kerb,
// 3 nearest the middle. against (on a one-way street): 1 the bikes ride against the traffic, 2 both ways.
export const lineOf = code => ( {
	bikeRight: code & 3, bikeLeft: code >> 2 & 3, busRight: code >> 4 & 3, busLeft: code >> 6 & 3,
	lanes: code >> 8 & 7, parks: ( code >> 11 & 1 ) + ( code >> 12 & 1 ), parkRight: code >> 11 & 1, parkLeft: code >> 12 & 1, against: code >> 13 & 3,
} );

// Which files there are: zoom => Set of 'x-y'.
const spread = index => new Map( Object.entries( index ).map( ( [ z, text ] ) => [ Number( z ), new Set( text.split( ' ' ).flatMap( row => { const [ x, ys ] = row.split( ':' ); return ys.split( ',' ).map( y => `${ x }-${ y }` ); } ) ) ] ) );

let files = null;

/**
 * The lanes of the streets round a place, or null (none near, or they didn't come: the place is built without).
 * @param tiles [ [ z, x, y ] ]: the map tiles it's on
 * @param read( path ) a site file's bytes, or null
 * @returns ( p, a street's properties on the map ) => lineOf()'s, or null
 */
export async function streetLanes( tiles, read = readSite ) {

	if ( ! read ) return null;
	try {

		files ??= spread( ( await import( './looks/lanes-index.js' ) ).default );
		const wanted = new Set();
		for ( const [ z, x, y ] of tiles ) for ( const [ zoom, has ] of files ) {

			const by = 2 ** ( z - zoom ), key = `${ Math.floor( x / by ) }-${ Math.floor( y / by ) }`;
			if ( zoom <= z && has.has( key ) ) wanted.add( `${ zoom }-${ key }` );

		}

		const ways = new Map();
		for ( const bytes of await Promise.all( [ ...wanted ].map( name => read( `/cities/lanes/${ name }.bin` ) ) ) ) if ( bytes ) unpackLanes( bytes, ways );
		if ( ! ways.size ) return null;
		return p => {

			const way = /"w(\d+)@/.exec( p.sources ?? '' )?.[ 1 ], code = way && ways.get( Number( way ) );
			return code ? lineOf( code ) : null;

		};

	} catch ( err ) { console.warn( 'City Drive: no bike or bus lanes', err?.message ?? err ); return null; }

}
