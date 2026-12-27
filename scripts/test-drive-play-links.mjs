// node --test scripts/test-drive-play-links.mjs: the mini games' links (src/drive-app/play-links.js,
// docs/world-drive.md, "Links to the mini games"): worlddrive.app/mars-tycoon and ?play=, the spot each
// drops in at, the short addresses' pages (drive/site/play-pages.js) and that a ?ref= tag still
// counts. Plain functions and the pages' HTML, so no browser: test-drive-play-links-ui.mjs drives the
// real page.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import vm from 'node:vm';
import { existsSync } from 'node:fs';
import { GAMES, gameOf, playLink, playUrl } from '../src/drive-app/play-links.js';
import { LINK_PARAMS, linkedPlace } from '../src/drive-app/places.js';
import { worldSpot } from '../src/drive-app/world-places.js';
import { earthUrl, orreryFirstFor } from '../src/drive-app/orrery-first.js';
import { checkCounts, sourceOf } from '../src/drive-app/stats-protocol.js';
import { PLAY_PATHS, playPages } from '../drive/site/play-pages.js';
import { FREE_OFF_EARTH } from '../src/drive-app/worlds.js';

describe( 'the games and their names', () => {

	test( 'the two heists on pages of their own; Mars Tycoon, the Moon base and the Ceres ball, each with a spot on a free world', () => {

		assert.deepEqual( GAMES.map( game => game.id ), [ 'highway-heist', 'hometown-heist', 'mars-tycoon', 'moon-base', 'ceres-ball' ] );
		assert.deepEqual( GAMES.filter( game => game.href ).map( game => [ game.href, game.spot ] ), [ [ '/heist/highway/', undefined ], [ '/heist/', undefined ] ] );
		for ( const game of GAMES.filter( game => ! game.href ) ) {

			const spot = worldSpot( game.spot );
			assert.ok( spot, `${ game.id }'s spot ${ game.spot } is a start spot` );
			assert.ok( FREE_OFF_EARTH.includes( spot.world ), `${ game.id } is on a free world off the Earth (no Google session, no pass)` );

		}

		assert.equal( worldSpot( 'mars-colony' ).world, 'mars' );
		assert.equal( worldSpot( 'moon-base' ).world, 'moon' );
		assert.equal( worldSpot( 'ceres-occator' ).world, 'ceres' );

	} );

	test( 'a game by its id or its other names, in any case; nothing else is one', () => {

		assert.equal( gameOf( 'mars-tycoon' ).id, 'mars-tycoon' );
		assert.equal( gameOf( ' Mars-Colony ' ).id, 'mars-tycoon' );
		assert.equal( gameOf( 'tycoon' ).id, 'mars-tycoon' );
		assert.equal( gameOf( 'moon-tycoon' ).id, 'moon-base' );
		assert.equal( gameOf( 'ball' ).id, 'ceres-ball' );
		for ( const not of [ '', 'mars', 'moon', 'earth', 'mars-tycoon-x', null, undefined, 3 ] ) assert.equal( gameOf( not ), null, String( not ) );
		const ids = GAMES.flatMap( game => [ game.id, ...game.also ] );
		assert.equal( new Set( ids ).size, ids.length, 'no name stands for two games' );

	} );

} );

describe( '?play= on the page', () => {

	test( 'it is a link to the game\'s spot, as ?spot= would be, and is taken out of the address with it', () => {

		assert.equal( playLink( '?play=mars-tycoon' ).spot, 'mars-colony' );
		assert.equal( linkedPlace( '?play=mars-tycoon' ).id, 'mars-colony' );
		assert.equal( linkedPlace( '?play=moon-base&ref=reel-12' ).id, 'moon-base' );
		assert.equal( linkedPlace( '?play=ceres-ball' ).id, 'ceres-occator' );
		assert.equal( linkedPlace( '?play=nothing' ), null );
		// (A game with a page of its own has no spot to drop in at.)
		assert.equal( playLink( '?play=highway-heist' ), null );
		assert.equal( linkedPlace( '?play=hometown-heist' ), null );
		// (A ?spot= given too is the one taken.)
		assert.equal( linkedPlace( '?spot=moon-tycho&play=mars-tycoon' ).id, 'moon-tycho' );
		assert.ok( LINK_PARAMS.includes( 'play' ) );
		assert.ok( ! LINK_PARAMS.includes( 'ref' ), 'the ref tag is left in the address' );

	} );

	test( 'it never opens on the orrery, and the way to the Earth from it leaves it behind', () => {

		for ( const arm of [ null, 'galaxy' ] ) assert.equal( orreryFirstFor( '?play=mars-tycoon', { arm } ), false );
		// (With or without the start test's ?worlds=0: orrery-first.js.)
		const back = new URL( earthUrl( {}, 'https://worlddrive.app/?play=moon-base&ref=reel-12' ), 'https://worlddrive.app' );
		assert.equal( back.pathname, '/' );
		assert.equal( back.searchParams.get( 'play' ), null );
		assert.equal( back.searchParams.get( 'ref' ), 'reel-12' );

	} );

	test( 'the ref tag is still counted, and the game the link was for', () => {

		assert.equal( sourceOf( '?play=mars-tycoon&ref=reel-12' ), 'reel-12' );
		assert.deepEqual( checkCounts( { 'game_link:mars-tycoon': 1, 'game_link:nope': 1 } ), [ [ 'game_link', 'mars-tycoon', 1 ] ] );

	} );

} );

describe( 'the short addresses', () => {

	test( 'playUrl keeps the rest of the query (a ref tag) and puts the game first', () => {

		assert.equal( playUrl( 'mars-tycoon' ), '/?play=mars-tycoon' );
		assert.equal( playUrl( 'mars-tycoon', '?ref=reel-12' ), '/?play=mars-tycoon&ref=reel-12' );
		assert.equal( playUrl( 'moon-base', '?play=ceres-ball&utm_source=ig' ), '/?play=moon-base&utm_source=ig' );
		assert.equal( playUrl( 'highway-heist' ), '/heist/highway/' );
		assert.equal( playUrl( 'hometown-heist', '?ref=reel-12' ), '/heist/?ref=reel-12' );

	} );

	test( 'a page each, /<id> as <id>.html, with its own card, out of search', () => {

		const pages = playPages();
		assert.deepEqual( pages.map( page => [ page.path, page.file ] ), [ [ '/highway-heist', 'highway-heist.html' ], [ '/hometown-heist', 'hometown-heist.html' ], [ '/mars-tycoon', 'mars-tycoon.html' ], [ '/moon-base', 'moon-base.html' ], [ '/ceres-ball', 'ceres-ball.html' ] ] );
		for ( const page of pages ) {

			assert.match( page.html, /<meta name="robots" content="noindex, nofollow" \/>/ );
			assert.match( page.html, /<meta property="og:image" content="https:\/\/worlddrive\.app\/og\/[a-z-]+\.png" \/>/ );
			assert.match( page.html, new RegExp( `href="${ playUrl( page.path.slice( 1 ) ).replace( '?', '\\?' ) }"` ) );

		}

		assert.ok( PLAY_PATHS.test( '/mars-tycoon' ) && PLAY_PATHS.test( '/mars-tycoon/' ) && ! PLAY_PATHS.test( '/mars' ) && ! PLAY_PATHS.test( '/moon/' ) );

	} );

	test( 'each page\'s script sends the browser on as playUrl says, ref and all', () => {

		for ( const page of playPages() ) {

			const id = page.path.slice( 1 );
			const script = page.html.match( /<script>(.*?)<\/script>/s )[ 1 ];
			for ( const search of [ '', '?ref=reel-12', '?utm_source=instagram&play=other' ] ) {

				let went = null;
				const location = { search, hash: '', replace: to => ( went = to ) };
				vm.runInNewContext( script, { location, URLSearchParams } );
				assert.equal( went, playUrl( id, search ), `${ page.path }${ search }` );

			}

		}

	} );

	test( 'each game has a short name and a cover painting for its bubble on the galaxy start (orrery.js)', () => {

		for ( const game of GAMES ) {

			assert.ok( game.short && game.short.length <= 14, `${ game.id }'s short name fits its bubble` );
			assert.match( game.cover, /^\/art\/covers\/[a-z-]+\.webp$/, game.id );
			assert.ok( existsSync( new URL( `../drive/public${ game.cover }`, import.meta.url ) ), `${ game.cover } is there` );

		}

	} );

} );
