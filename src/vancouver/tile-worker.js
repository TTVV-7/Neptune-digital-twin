// Our own Vancouver's tiles made into meshes and pictures off the page's thread (own-map.js asks).
// What's asked for: { id, what, i, j, ... } answered { id, result } or { id, error }.

import { fetchPack } from './tile-data.js';
import { makePiece } from './pieces.js';

const KEEP = 60;
const kept = new Map(); // url -> the tile's data (a promise), the last used last

function read( url ) {

	let data = kept.get( url );
	kept.delete( url );
	data ??= fetchPack( url );
	kept.set( url, data );
	data.catch( () => kept.delete( url ) );
	if ( kept.size > KEEP ) kept.delete( kept.keys().next().value );
	return data;

}

const makeCanvas = ( w, h ) => new OffscreenCanvas( w, h );

self.onmessage = async ( { data: { id, ...ask } } ) => {

	try {

		const result = await makePiece( ask, { read, makeCanvas } );
		const give = [];
		const find = value => {

			if ( ! value || typeof value !== 'object' ) return;
			if ( ArrayBuffer.isView( value ) ) give.push( value.buffer );
			else if ( value instanceof ImageBitmap ) give.push( value );
			else for ( const v of Object.values( value ) ) find( v );

		};
		find( result );
		self.postMessage( { id, result }, [ ...new Set( give ) ] );

	} catch ( err ) {

		self.postMessage( { id, error: err?.message ?? String( err ) } );

	}

};
