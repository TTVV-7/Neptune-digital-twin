// Tells Bing (and the other search engines that share IndexNow: https://www.indexnow.org) which of
// World Drive's pages a deploy changed, so they're read again in hours rather than weeks. Google
// doesn't take part; it reads the sitemap. Two halves, either side of the deploy (package.json's
// deploy:drive):
//
//   node scripts/indexnow.mjs plan    before it: the pages new or newly dated in the build's sitemap
//                                     (dist-drive/sitemap.xml) against the live site's, kept in a file
//   node scripts/indexnow.mjs send    after it, once those pages are live: sends their addresses
//
// Only the pages' public addresses are sent. The key isn't a secret: it's a file on the site
// (drive/public/<key>.txt) that shows the sender owns it. Neither half ever fails a deploy: whatever
// goes wrong is said, and it exits 0.

import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOST = 'worlddrive.app';
export const KEY = 'a5dfba280f46672600d8440bb6632b30';
const PLAN = join( tmpdir(), 'world-drive-indexnow.json' );
// The most addresses IndexNow takes at once.
const MOST = 10000;
// Seconds before each try at sending.
const WAITS = [ 5, 20, 60 ];

// A sitemap's pages: address -> date ('' where it gives none).
export function pagesOf( xml ) {

	return new Map( [ ...xml.matchAll( /<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>)?/g ) ].map( ( [ , loc, date ] ) => [ loc, date ?? '' ] ) );

}

// The pages in `built` that aren't in `live`, or have another date there. A page the build has no
// date for (a shallow clone's) is only sent when it's new.
export function changed( built, live ) {

	const before = pagesOf( live );
	return [ ...pagesOf( built ) ].filter( ( [ loc, date ] ) => ! before.has( loc ) || ( date && before.get( loc ) !== date ) ).map( ( [ loc ] ) => loc ).slice( 0, MOST );

}

async function plan() {

	const built = readFileSync( new URL( '../dist-drive/sitemap.xml', import.meta.url ), 'utf8' );
	const res = await fetch( `https://${ HOST }/sitemap.xml`, { signal: AbortSignal.timeout( 15000 ) } );
	const live = await res.text();
	// Without the live one to compare with, every page would look new.
	if ( ! res.ok || ! pagesOf( live ).size ) throw new Error( `the live sitemap answered ${ res.status }` );
	const urls = changed( built, live );
	writeFileSync( PLAN, JSON.stringify( urls ) );
	console.log( `IndexNow: ${ urls.length } pages changed` );

}

async function send() {

	const urlList = JSON.parse( readFileSync( PLAN, 'utf8' ) );
	rmSync( PLAN, { force: true } );
	if ( ! urlList.length ) return;
	// IndexNow reads the key off the site before it takes anything, and says 403 where it can't: the
	// first deploy with the key got that, sent the second it was out. So it's asked again.
	for ( const wait of WAITS ) {

		await new Promise( done => setTimeout( done, wait * 1000 ) );
		const res = await fetch( 'https://api.indexnow.org/indexnow', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json; charset=utf-8' },
			body: JSON.stringify( { host: HOST, key: KEY, keyLocation: `https://${ HOST }/${ KEY }.txt`, urlList } ),
			signal: AbortSignal.timeout( 15000 ),
		} );
		console.log( `IndexNow: sent ${ urlList.length } pages, answered ${ res.status }${ res.ok ? '' : ` ${ ( await res.text() ).slice( 0, 300 ) }` }` );
		if ( res.ok || res.status !== 403 ) return;

	}

}

if ( process.argv[ 1 ] === fileURLToPath( import.meta.url ) ) {

	const what = { plan, send }[ process.argv[ 2 ] ];
	try {

		if ( ! what ) throw new Error( 'say plan or send' );
		if ( process.argv[ 2 ] === 'plan' ) rmSync( PLAN, { force: true } );
		await what();

	} catch ( error ) {

		console.log( `IndexNow: skipped (${ error.message })` );

	}

	process.exitCode = 0;

}
