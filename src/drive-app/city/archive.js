import { PMTiles } from 'pmtiles';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

// Overture's map tiles, as they're read for the places City Drive builds (place.js) and for the areas'
// names (areas.js), which the real 3D Earth has too (earth-gold.js): without the builder's own code.

const BUCKET = 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com';

let latest = null;
const RELEASE_KEY = 'world-drive.city-map-release';
// Each theme's archive, kept so the next square over needn't read its directory again.
const archives = new Map();
export function archiveOf( version, theme ) {

	const url = `${ BUCKET }/tiles/${ version }/${ theme }.pmtiles`;
	if ( ! archives.has( url ) ) archives.set( url, new PMTiles( url ) );
	return archives.get( url );

}

// A map tile, with another go or two when the connection drops it or leaves it hanging: a place is a
// dozen or more of them, and it can't be built with one missing. (Its archive is opened afresh for that:
// it keeps a directory that failed.)
const TRIES = 3, PATIENCE = 25000;
export async function steadily( ask, { again = () => {}, tries = TRIES, patience = PATIENCE, pause = 700 } = {} ) {

	for ( let n = 1; ; n ++ ) {

		let timer;
		try {

			return await Promise.race( [ ask(), new Promise( ( _, reject ) => { timer = setTimeout( () => reject( new Error( 'the map took too long' ) ), patience ); } ) ] );

		} catch ( err ) {

			if ( n >= tries ) throw err;
			again();
			await new Promise( done => setTimeout( done, pause * n ) );

		} finally { clearTimeout( timer ); }

	}

}
// A map tile's layers.
export const layersOf = data => new VectorTile( new Pbf( new Uint8Array( data ) ) ).layers;
// (With its directory to be read afresh.)
export const reopen = ( version, theme ) => archives.delete( `${ BUCKET }/tiles/${ version }/${ theme }.pmtiles` );

// The newest release of Overture's tiles (they keep a few months of them).
export async function release( fetcher ) {

	if ( latest ) return latest;
	// (Kept in the browser for a day: asking is a round trip to another continent for some, before a
	// single map tile can be.)
	try {

		const [ kept, at ] = JSON.parse( localStorage.getItem( RELEASE_KEY ) );
		if ( /^\d{4}-\d{2}-\d{2}\.\d+$/.test( kept ) && Math.abs( Date.now() - at ) < 86400000 ) return latest = kept;

	} catch { /* none kept, or nowhere to keep it (a Worker, node) */ }

	try {

		const text = await ( await fetcher( `${ BUCKET }/?list-type=2&prefix=tiles/&delimiter=/` ) ).text();
		const all = [ ...text.matchAll( /tiles\/(\d{4}-\d{2}-\d{2}\.\d+)\//g ) ].map( m => m[ 1 ] ).sort();
		if ( all.length ) {

			latest = all[ all.length - 1 ];
			try { localStorage.setItem( RELEASE_KEY, JSON.stringify( [ latest, Date.now() ] ) ); } catch { /* nowhere to keep it */ }

		}

	} catch { /* the one known when this was written */ }

	return latest ??= '2026-12-16.0';

}
