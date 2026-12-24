// Finds the way from one place to another by road (trip-rules.js) from OpenFreeMap's tiles: asked
// { from, to } ({ lat, lon } each), answers { line, metres, seconds, sure } or { why }: 'far', 'from', 'to'
// or 'way'. Throws where the tiles can't be had.
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { FURTHEST, createRoads, metresApart, roadsIn, tilesFor } from './trip-rules.js';

const TILES = 'https://tiles.openfreemap.org/planet';
// How many tiles' roads are kept for the next time it's asked.
const KEPT = 80;
const kept = new Map();
let address = null;

const ask = async url => {

	const res = await fetch( url, { signal: AbortSignal.timeout( 20000 ), referrerPolicy: 'no-referrer', credentials: 'omit' } );
	// (No tile out at sea.)
	if ( res.status === 404 || res.status === 204 ) return null;
	if ( ! res.ok ) throw new Error( `the map answered ${ res.status }` );
	return res;

};

function roadsOf( { z, x, y } ) {

	const key = `${ z }/${ x }/${ y }`;
	if ( ! kept.has( key ) ) {

		const roads = ( async () => {

			const { tiles } = await ( address ??= ask( TILES ).then( async res => { if ( ! res ) throw new Error( 'no map' ); return res.json(); } ) );
			const res = await ask( tiles[ 0 ].replace( '{z}', z ).replace( '{x}', x ).replace( '{y}', y ) ), bytes = res ? new Uint8Array( await res.arrayBuffer() ) : [];
			return bytes.length ? roadsIn( new VectorTile( new Pbf( bytes ) ).layers.transportation ) : [];

		} )();
		roads.catch( () => { kept.delete( key ); address = null; } );
		kept.set( key, roads );
		while ( kept.size > KEPT ) kept.delete( kept.keys().next().value );

	}

	return kept.get( key );

}

export async function findTrip( { from, to } ) {

	if ( metresApart( from, to ) > FURTHEST ) return { why: 'far' };
	let found;
	// (Round a bay or a mountain, the way can be a good deal wider than straight there.)
	for ( const wide of [ 1, 2 ] ) {

		const tiles = await Promise.all( tilesFor( from, to, wide ).map( async tile => ( { ...tile, roads: await roadsOf( tile ) } ) ) );
		found = createRoads( tiles ).route( from, to );
		if ( ! found.why ) break;

	}

	return found;

}
