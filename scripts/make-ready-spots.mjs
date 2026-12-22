// The famous places City Drive opens on, built ahead of time (src/drive-app/city/ready-spots.js) into
// <folder>/cities/ready/<id>.gz. The site's build runs it (vite.drive.config.js); by hand:
//   node scripts/make-ready-spots.mjs [folder]
// Needs the open map's servers. A place that can't be made is left out, with a word: the page then
// builds it itself, so the map being down never stops a deploy.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { buildPlace } from '../src/drive-app/city/place.js';
import { findShops } from '../src/drive-app/city/place-shops.js';
import { READY_SPOTS, packPlace, readyFile } from '../src/drive-app/city/ready-spots.js';
import { site } from './site-files.mjs';

// A place that takes longer than this (ms) is left out.
const WAIT = 45000;
// How many are made side by side.
const AT_ONCE = 3;

async function decodeElevation( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const bytes = Buffer.from( await res.arrayBuffer() );
	const { data, info } = await sharp( bytes ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: bytes.length };

}

export async function makeReadySpots( folder, spots = READY_SPOTS ) {

	const made = [], missed = [], waiting = [ ...spots ];
	const make = async () => {

		// (None of the first few made is the map's servers down, not the places: the rest are left.)
		const spot = missed.length >= 3 && ! made.length ? null : waiting.shift();
		if ( ! spot ) return;

		let timer;
		try {

			const late = new Promise( ( _, reject ) => { timer = setTimeout( () => reject( new Error( 'took too long' ) ), WAIT ); } );
			const [ place, shops ] = await Promise.race( [ Promise.all( [ buildPlace( { lat: spot.lat, lon: spot.lon, name: spot.id, decodeElevation, site } ), findShops( { lat: spot.lat, lon: spot.lon, reach: 1100, most: 1200 } ).catch( () => null ) ] ), late ] );
			// (Its shops too: a city's middle has megabytes of them, mostly offices.)
			if ( shops ) place.city.shops = shops;
			// (A square with no streets is the map not answering, not a place: every one of these has some.)
			if ( ! place.city.roads.length ) throw new Error( 'no streets came' );
			const file = join( folder, readyFile( spot.id ) );
			mkdirSync( dirname( file ), { recursive: true } );
			const bytes = gzipSync( packPlace( place ), { level: 9 } );
			writeFileSync( file, bytes );
			made.push( { id: spot.id, bytes: bytes.length } );

		} catch ( err ) {

			missed.push( spot.id );
			console.warn( `City Drive: ${ spot.id } isn't ready ahead of time (${ err?.message ?? err })` );

		} finally {

			clearTimeout( timer );

		}

		return make();

	};

	await Promise.all( Array.from( { length: AT_ONCE }, make ) );

	console.log( `City Drive: ${ made.length } of ${ spots.length } places ready, ${ ( made.reduce( ( sum, m ) => sum + m.bytes, 0 ) / 1e6 ).toFixed( 1 ) } MB` );
	return { made, missed };

}

if ( import.meta.url === pathToFileURL( process.argv[ 1 ] ?? '' ).href ) await makeReadySpots( process.argv[ 2 ] ?? 'dist-drive' );
