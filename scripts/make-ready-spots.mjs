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

// A place that takes longer than this (ms) is put by, and tried again on its own once the rest are done: the
// site's builder is half as fast some days, and the big cities' middles take it over a minute then.
const WAIT = 45000;
// How long it gets then, and how long all of those get between them: the builder stops a build at 20 minutes.
const AGAIN = 120000, AGAIN_ALL = 300000;
// How many are made side by side.
const AT_ONCE = 3;

async function decodeElevation( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const bytes = Buffer.from( await res.arrayBuffer() );
	const { data, info } = await sharp( bytes ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return { width: info.width, height: info.height, data, bytes: bytes.length };

}

const build = spot => Promise.all( [ buildPlace( { lat: spot.lat, lon: spot.lon, name: spot.id, decodeElevation, site } ), findShops( { lat: spot.lat, lon: spot.lon, reach: 1100, most: 1200 } ).catch( () => null ) ] );

// (What makes a place, and the times, are the test's to change.)
export async function makeReadySpots( folder, spots = READY_SPOTS, { put = build, wait = WAIT, again = AGAIN, againAll = AGAIN_ALL } = {} ) {

	const made = [], waiting = [ ...spots ];
	let missed = [];
	const one = async ( spot, longest ) => {

		let timer;
		try {

			const late = new Promise( ( _, reject ) => { timer = setTimeout( () => reject( new Error( 'took too long' ) ), longest ); } );
			const [ place, shops ] = await Promise.race( [ put( spot ), late ] );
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

	};
	const make = async () => {

		// (None of the first few made is the map's servers down, not the places: the rest are left.)
		const spot = missed.length >= 3 && ! made.length ? null : waiting.shift();
		if ( ! spot ) return;
		await one( spot, wait );
		return make();

	};

	await Promise.all( Array.from( { length: AT_ONCE }, make ) );

	// What was missed, one at a time with longer for each, as long as there's time left.
	if ( made.length && missed.length ) {

		const left = spots.filter( spot => missed.includes( spot.id ) ), until = Date.now() + againAll;
		missed = [];
		for ( const spot of left ) {

			const time = Math.min( again, until - Date.now() );
			if ( time > 0 ) await one( spot, time ); else missed.push( spot.id );

		}

	}

	console.log( `City Drive: ${ made.length } of ${ spots.length } places ready, ${ ( made.reduce( ( sum, m ) => sum + m.bytes, 0 ) / 1e6 ).toFixed( 1 ) } MB` );
	return { made, missed };

}

if ( import.meta.url === pathToFileURL( process.argv[ 1 ] ?? '' ).href ) await makeReadySpots( process.argv[ 2 ] ?? 'dist-drive' );
