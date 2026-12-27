import { GAMES, PLAY_PARAM } from '../../src/drive-app/play-links.js';

// The mini games' short addresses (src/drive-app/play-links.js): worlddrive.app/mars-tycoon and the
// rest, for Reels and bios. Each is a tiny page of its own, dist-drive/<id>.html (Cloudflare's assets
// serve it at /<id>, and send /<id>/ there), with its own preview card for chat apps, that sends the
// browser on to the game's address at once (/?play=mars-tycoon), keeping the rest of its query, so a
// tagged link, worlddrive.app/mars-tycoon?ref=reel-12, is still counted by its tag. Out of search:
// the game's page is the one people find.

const SITE = 'https://worlddrive.app';
const CARD_SIZE = [ 1200, 630 ];

// { path, file (in dist-drive/), html } for each game.
export function playPages() {

	return GAMES.map( game => ( { path: `/${ game.id }`, file: `${ game.id }.html`, html: playPage( game ) } ) );

}

// The short addresses' paths, for the dev server (vite: build.js's driveSite), with or without a
// slash after them.
export const PLAY_PATHS = new RegExp( `^/(${ GAMES.map( game => game.id ).join( '|' ) })/?$` );

function playPage( game ) {

	const title = `${ game.title } · World Drive`;
	const url = `${ SITE }/${ game.id }`;
	const card = `${ SITE }/og/${ game.card }`;
	const to = game.href ?? `/?${ PLAY_PARAM }=${ game.id }`;
	// (play-links.js's playUrl, written out for the browser: the game's own ?play= first, then the
	// rest of the query as it came.)
	const go = `var q=new URLSearchParams(location.search);q.delete(${ JSON.stringify( PLAY_PARAM ) });var r=q.toString();location.replace(${ JSON.stringify( to ) }+(r?'${ game.href ? '?' : '&' }'+r:'')+location.hash);`;
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>${ esc( title ) }</title>
	<meta name="description" content="${ esc( game.blurb ) }" />
	<meta name="robots" content="noindex, nofollow" />
	<meta name="theme-color" content="#070c16" />
	<meta property="og:site_name" content="World Drive" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="${ esc( `${ game.icon } ${ title }` ) }" />
	<meta property="og:description" content="${ esc( game.blurb ) }" />
	<meta property="og:url" content="${ url }" />
	<meta property="og:image" content="${ card }" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="${ CARD_SIZE[ 0 ] }" />
	<meta property="og:image:height" content="${ CARD_SIZE[ 1 ] }" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="${ esc( `${ game.icon } ${ title }` ) }" />
	<meta name="twitter:description" content="${ esc( game.blurb ) }" />
	<meta name="twitter:image" content="${ card }" />
	<link rel="icon" href="/favicon.ico?v=2" sizes="48x48" />
	<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" />
	<script>${ go }</script>
	<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070c16;color:#e8eefc;font:16px/1.4 system-ui,sans-serif;text-align:center}a{color:#ffb547}</style>
</head>
<body>
	<p>${ esc( game.icon ) } Opening <b>${ esc( game.title ) }</b> in World Drive…<br /><a href="${ to }">Play now</a></p>
</body>
</html>
`;

}

function esc( text ) {

	return String( text ).replace( /[&<>"']/g, ch => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ ch ] );

}
