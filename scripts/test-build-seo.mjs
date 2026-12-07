// npm run test:build-seo: World Drive Build's pages for search engines (docs/build.md, "In search";
// drive/site/build-pages.js, build-guides.js and drive/build/index.html). It builds the site (npm run
// build:drive, into dist-drive/; TEST_SEO_DIST=<folder> checks one already built there instead) and
// reads what's built, with no browser:
//   - a page for every item in the catalogue (worker/drive/build-catalog.json) at
//     /build/library/<id>/, one for each category and one listing them all, and the five guides;
//   - each with its own title, description and canonical address, in search (no noindex) and in the
//     sitemap, with structured data that parses (ItemPage, CollectionPage or WebPage, breadcrumbs,
//     FAQPage with the page's own questions word for word; never Product, prices or ratings);
//   - an item's page: its name as its one heading, its size in metres and in feet and inches from
//     the catalogue, its picture with words for it where the library has one, similar items in its
//     category, a Place it on your site link that carries the item into Build, and a credit for every
//     model used under a Creative Commons licence (as public/library/CREDITS.md has it);
//   - each guide 600 to 1,200 words, with steps, questions and links to the others, the library
//     and Build;
//   - /build/ itself: its questions (FAQPage, the same words) and links to the guides and library;
//   - every link and picture within the site going to something built, Build's editor, account and
//     legal pages still out of search, robots.txt still letting crawlers in;
//   - the dev server serving the same pages;
//   - and the build within Cloudflare's static assets limits (20,000 files, 25 MiB a file).
//
// TEST_VITE_PORT picks the dev server's port (7405 unless set).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, describe, test } from 'node:test';
import { buildSeoPages, categorySlug, libraryItems } from '../drive/site/build-pages.js';
import { GUIDES } from '../drive/site/build-guides.js';
import { startVite } from './worker-harness.mjs';

const require = createRequire( import.meta.url );
const ROOT = join( dirname( fileURLToPath( import.meta.url ) ), '..' );
const DIST = process.env.TEST_SEO_DIST || join( ROOT, 'dist-drive' );
const PORT = Number( process.env.TEST_VITE_PORT ) || 7405;
const SITE = 'https://worlddrive.app';
const CATALOGUE = JSON.parse( readFileSync( join( ROOT, 'worker', 'drive', 'build-catalog.json' ), 'utf8' ) ).items;
const LIBRARY = JSON.parse( readFileSync( join( ROOT, 'public', 'library', 'library.json' ), 'utf8' ) );
const CREDITS = readFileSync( join( ROOT, 'public', 'library', 'CREDITS.md' ), 'utf8' );
// Cloudflare Workers static assets: files a version, and bytes a file.
const MAX_FILES = 20000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const decode = text => text.replace( /&quot;/g, '"' ).replace( /&#39;/g, '\'' ).replace( /&lt;/g, '<' ).replace( /&gt;/g, '>' ).replace( /&amp;/g, '&' );
const titleOf = html => decode( html.match( /<title>([^<]*)<\/title>/ )?.[ 1 ] ?? '' );
const metaOf = ( html, key ) => {

	const tag = html.match( new RegExp( `<meta\\s+(?:name|property)="${ key.replace( /[:.]/g, '\\$&' ) }"\\s+content="([^"]*)"`, 'i' ) );
	return tag ? decode( tag[ 1 ] ) : null;

};
const canonicalOf = html => html.match( /<link rel="canonical" href="([^"]+)"/ )?.[ 1 ] ?? null;
const jsonLd = html => [ ...html.matchAll( /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g ) ].map( match => JSON.parse( match[ 1 ] ) );
const linksOf = html => [ ...html.matchAll( /<a\s[^>]*href="([^"]+)"/g ) ].map( match => decode( match[ 1 ] ) );
const imagesOf = html => [ ...html.matchAll( /<img\s[^>]*>/g ) ].map( match => ( { src: decode( match[ 0 ].match( /src="([^"]+)"/ )?.[ 1 ] ?? '' ), alt: match[ 0 ].match( /alt="([^"]*)"/ )?.[ 1 ] } ) );
const textOf = html => decode( html.replace( /<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ' ).replace( /<[^>]+>/g, ' ' ) ).split( /\s+/ ).filter( Boolean ).join( ' ' );
const mainOf = html => html.match( /<main>([\s\S]*)<\/main>/ )?.[ 1 ] ?? '';
const wordCount = html => textOf( html ).split( ' ' ).filter( word => /\p{L}/u.test( word ) ).length;
const noindex = html => /<meta\s+name="robots"\s+content="[^"]*noindex/i.test( html );
const built = path => readFileSync( join( DIST, path.replace( /^\//, '' ), 'index.html' ), 'utf8' );
// The file in the build an address of the site is, or null.
function builtFile( path ) {

	const clean = decodeURIComponent( path.split( /[?#]/ )[ 0 ] );
	const file = join( DIST, clean );
	if ( clean.endsWith( '/' ) ) return existsSync( join( file, 'index.html' ) ) ? join( file, 'index.html' ) : null;
	return existsSync( file ) && statSync( file ).isFile() ? file : null;

}

function filesUnder( dir ) {

	const found = [];
	const walk = folder => {

		for ( const name of readdirSync( folder ) ) {

			const file = join( folder, name );
			if ( statSync( file ).isDirectory() ) walk( file );
			else found.push( file );

		}

	};

	walk( dir );
	return found;

}

let made;
let pages;

before( () => {

	if ( ! process.env.TEST_SEO_DIST ) {

		const noKey = Object.fromEntries( [ 'GOOGLE_API', 'google_api', 'GOOGLE_MAPS_API_KEY', 'VITE_GOOGLE_MAPS_API_KEY', 'GOOGLE_MAPS_KEY', 'GOOGLE_MAPS_API' ].map( name => [ name, '' ] ) );
		const vite = join( dirname( require.resolve( 'vite/package.json' ) ), 'bin', 'vite.js' );
		const run = spawnSync( process.execPath, [ vite, 'build', '--config', 'vite.drive.config.js', '--logLevel', 'error' ], { cwd: ROOT, env: { ...process.env, ...noKey }, encoding: 'utf8' } );
		assert.equal( run.status, 0, `npm run build:drive failed:\n${ run.stdout }\n${ run.stderr }` );

	}

	made = buildSeoPages();
	pages = made.map( page => ( { path: page.path, html: built( page.path ) } ) );

} );

describe( 'World Drive Build\'s pages for search engines', () => {

	test( 'a page for every item in the catalogue, every category and the library, and the five guides, all built', () => {

		const items = made.filter( page => /^\/build\/library\/[^/]+\/$/.test( page.path ) );
		const categories = [ ...new Set( CATALOGUE.map( item => item.category ) ) ];
		// The items' and the categories' pages share /build/library/<slug>/.
		assert.equal( items.length, CATALOGUE.length + categories.length + libraryItems().filter( item => ! CATALOGUE.some( c => c.id === item.id ) ).length );
		for ( const item of CATALOGUE ) assert.ok( builtFile( `/build/library/${ item.id }/` ), `no page for ${ item.id }` );
		for ( const category of categories ) assert.ok( builtFile( `/build/library/${ categorySlug( category ) }/` ), `no page for ${ category }` );
		assert.equal( libraryItems().length, made.filter( page => /<body>[\s\S]*class="hero item"/.test( page.html ) ).length, 'item pages and items' );
		assert.ok( CATALOGUE.length > 800 );
		assert.ok( builtFile( '/build/library/' ) );
		assert.deepEqual( GUIDES.map( guide => guide.slug ), [ 'site-logistics-plan', 'dwg-viewer-online', 'crane-placement', 'site-fencing-traffic-plan', 'earthworks-stockpile-layout' ] );
		for ( const { slug } of GUIDES ) assert.ok( builtFile( `/build/${ slug }/` ), `no /build/${ slug }/` );
		// As built: what's in the build is what build-pages.js makes now.
		for ( const page of made.filter( ( _, i ) => i % 50 === 0 ) ) assert.equal( built( page.path ), page.html, page.path );

	} );

	test( 'each has its own title, description and canonical address, is in search and in the sitemap', () => {

		const sitemap = readFileSync( join( DIST, 'sitemap.xml' ), 'utf8' );
		const listed = new Set( [ ...sitemap.matchAll( /<loc>([^<]+)<\/loc>/g ) ].map( match => match[ 1 ] ) );
		const titles = new Set();
		const descriptions = new Set();
		for ( const { path, html } of [ ...pages, { path: '/build/', html: built( '/build/' ) } ] ) {

			assert.ok( ! noindex( html ), `${ path } is kept out of search` );
			const title = titleOf( html );
			assert.ok( title.length >= 20 && title.length <= 80 && /World Drive Build/.test( title ), `${ path }: title "${ title }"` );
			assert.ok( ! titles.has( title ), `${ path }: the same title as another page: ${ title }` );
			titles.add( title );
			const description = metaOf( html, 'description' );
			assert.ok( description.length >= 100 && description.length <= 170, `${ path }: description "${ description }" (${ description.length })` );
			assert.ok( ! descriptions.has( description ), `${ path }: the same description as another page` );
			descriptions.add( description );
			assert.equal( canonicalOf( html ), SITE + path, `${ path }: canonical` );
			assert.equal( metaOf( html, 'og:url' ), SITE + path );
			assert.equal( metaOf( html, 'og:image' ), `${ SITE }/og/build.png` );
			assert.ok( listed.has( SITE + path ), `${ path } isn't in the sitemap` );
			assert.equal( ( html.match( /<h1[\s>]/g ) ?? [] ).length, 1, `${ path }: one h1` );

		}

		// Build's editor, account page and legal pages stay out of search and out of the sitemap.
		for ( const path of [ '/build/app/', '/build/account/', '/build/terms/', '/build/privacy/', '/build/refunds/', '/build/acceptable-use/', '/build/credits/' ] ) {

			assert.ok( noindex( built( path ) ), `${ path } is in search` );
			assert.ok( ! listed.has( SITE + path ), `${ path } is in the sitemap` );

		}

		// And crawlers may read all of /build/ (robots.txt keeps them off /api/ alone).
		const robots = readFileSync( join( DIST, 'robots.txt' ), 'utf8' ).split( '\n' ).map( line => line.trim() ).filter( line => line && ! line.startsWith( '#' ) );
		assert.deepEqual( robots, [ 'User-agent: *', 'Allow: /', 'Disallow: /api/', `Sitemap: ${ SITE }/sitemap.xml` ] );

	} );

	test( 'structured data: it parses, with breadcrumbs to pages that are built, and is never a product, a price or a rating', () => {

		for ( const { path, html } of pages ) {

			const items = jsonLd( html );
			const types = items.map( item => item[ '@type' ] );
			const text = JSON.stringify( items );
			assert.doesNotMatch( text, /"Product"|"Offer"|aggregateRating|"review"|ratingValue|"price"/, `${ path }: a product, price or rating` );
			for ( const item of items ) assert.equal( item[ '@context' ], 'https://schema.org' );
			const crumbs = items.find( item => item[ '@type' ] === 'BreadcrumbList' );
			assert.ok( crumbs, `${ path }: no breadcrumbs` );
			assert.deepEqual( crumbs.itemListElement.slice( 0, 2 ).map( crumb => crumb.item ), [ `${ SITE }/`, `${ SITE }/build/` ] );
			assert.equal( crumbs.itemListElement.at( - 1 ).item, SITE + path );
			crumbs.itemListElement.forEach( ( crumb, i ) => {

				assert.equal( crumb.position, i + 1 );
				assert.ok( builtFile( crumb.item.slice( SITE.length ) ), `${ path }: crumb ${ crumb.item }` );

			} );
			if ( path === '/build/library/' || /^\/build\/library\/[^/]+\/$/.test( path ) && types.includes( 'CollectionPage' ) ) {

				const list = items.find( item => item[ '@type' ] === 'CollectionPage' ).mainEntity;
				assert.equal( list[ '@type' ], 'ItemList' );
				assert.equal( list.numberOfItems, list.itemListElement.length );
				for ( const entry of list.itemListElement ) assert.ok( builtFile( entry.url.slice( SITE.length ) ), `${ path }: ${ entry.url }` );

			} else if ( path.startsWith( '/build/library/' ) ) {

				const item = items.find( entry => entry[ '@type' ] === 'ItemPage' );
				assert.ok( item, `${ path }: no ItemPage` );
				assert.equal( item.url, SITE + path );
				if ( item.primaryImageOfPage ) assert.ok( builtFile( item.primaryImageOfPage.url.slice( SITE.length ) ), `${ path }: its picture` );

			} else {

				assert.ok( types.includes( 'WebPage' ) && types.includes( 'FAQPage' ), `${ path }: ${ types }` );

			}

		}

	} );

	test( 'an item\'s page: its name, its size in metric and imperial from the catalogue, its category, its picture, similar items, the way into Build, and its model\'s credit', () => {

		const byId = new Map( LIBRARY.map( item => [ item.id, item ] ) );
		const metres = m => `${ String( Math.round( m * 100 ) / 100 ) } m`;
		for ( const item of CATALOGUE ) {

			const path = `/build/library/${ item.id }/`;
			const html = built( path );
			const main = mainOf( html );
			assert.equal( decode( main.match( /<h1>([^<]*)<\/h1>/ )[ 1 ] ), item.name, path );
			const { length, width, height } = item.dimensions;
			const text = textOf( main );
			assert.ok( text.includes( `${ metres( length ) } long front to back, ${ metres( width ) } wide and ${ metres( height ) } tall` ), `${ path }: its size` );
			// Feet and inches: 12 in a foot, never "12 in" after a number of feet.
			assert.match( text, /\d+ (ft|in)( \d+ in)? × \d+ (ft|in)/, `${ path }: imperial` );
			assert.doesNotMatch( text, /\d+ ft 12 in/ );
			assert.ok( linksOf( main ).includes( `/build/library/${ categorySlug( item.category ) }/` ), `${ path }: its category` );
			assert.ok( linksOf( main ).includes( `/build/?item=${ item.id }` ), `${ path }: Place it on your site` );
			assert.match( main, new RegExp( `<a class="go" href="/build/\\?item=${ item.id }">Place it on your site</a>` ) );
			// Similar items: others in its category.
			const similar = [ ...main.matchAll( /<ul class="lib">([\s\S]*?)<\/ul>/g ) ].flatMap( match => linksOf( match[ 1 ] ) );
			const sameCategory = CATALOGUE.filter( other => other.category === item.category && other !== item );
			assert.equal( similar.length, Math.min( 8, sameCategory.length ), `${ path }: similar` );
			for ( const link of similar ) assert.ok( sameCategory.some( other => link === `/build/library/${ other.id }/` ), `${ path }: ${ link } isn't in its category` );
			// Its picture, with words, where the library has one; every item has its outlines.
			const model = byId.get( item.id );
			const pictures = imagesOf( main.split( '<h2>Size</h2>' )[ 0 ] );
			if ( model?.thumb ) {

				assert.equal( pictures.length, 1, `${ path }: its picture` );
				assert.equal( pictures[ 0 ].src, `/build/app/library/${ model.thumb }` );
				assert.ok( decode( pictures[ 0 ].alt ).startsWith( item.name ), `${ path }: the picture's words` );

			} else assert.equal( pictures.length, 0 );
			assert.match( main, /<svg class="outline"[^>]* role="img" aria-label="Outlines of /, `${ path }: its outlines` );
			// A model used under Creative Commons: its credit, as CREDITS.md has it, with its links.
			if ( /^CC/i.test( model?.source?.license ?? '' ) ) {

				assert.ok( CREDITS.includes( `(\`${ model.file }\`)` ), `${ item.id } isn't in CREDITS.md` );
				const credit = main.match( /<p class="credit">([\s\S]*?)<\/p>/ )?.[ 1 ] ?? '';
				assert.ok( linksOf( credit ).includes( model.source.url ), `${ path }: no link to its source` );
				if ( model.source.authorUrl ) assert.ok( linksOf( credit ).includes( model.source.authorUrl ), `${ path }: no link to its author` );
				assert.ok( linksOf( credit ).includes( model.source.licenseUrl ), `${ path }: no link to its licence` );
				assert.ok( decode( credit ).includes( model.source.author ), `${ path }: its author's name` );

			}

			// Only what the catalogue knows: no prices or specs beyond its size, and no maker vouching for it.
			assert.doesNotMatch( text, /\$\s?\d|US\$|horsepower|lifting capacity of|rated (capacity|load)/i, `${ path }: a spec the catalogue doesn't have` );
			assert.match( text, /isn't made, sponsored or endorsed by any maker/ );

		}

		// The tower crane's page says what can be set; a fence panel its spacing in a row.
		assert.match( textOf( built( '/build/library/tower-crane/' ) ), /height under the hook \(10 to 90 m\) and jib working radius \(20 to 80 m\)/ );
		assert.match( textOf( built( '/build/library/fence-panel/' ) ), /copies go 3\.05 m \(10 ft\) apart/ );
		// A model of our own, and one built in code, say so.
		const own = LIBRARY.find( item => item.own && CATALOGUE.some( c => c.id === item.id ) );
		if ( own ) assert.match( textOf( built( `/build/library/${ own.id }/` ) ), /The 3D model is World Drive Build's own/ );
		assert.match( textOf( built( '/build/library/jersey-barrier/' ) ), /built in code/ );

	} );

	test( 'the categories\' pages list every item in them, and the library lists every category', () => {

		const hub = built( '/build/library/' );
		const categories = [ ...new Set( CATALOGUE.map( item => item.category ) ) ];
		for ( const category of categories ) {

			const slug = categorySlug( category );
			assert.ok( linksOf( hub ).includes( `/build/library/${ slug }/` ), `the library doesn't link to ${ category }` );
			const html = built( `/build/library/${ slug }/` );
			const links = linksOf( html );
			for ( const item of CATALOGUE.filter( i => i.category === category ) ) assert.ok( links.includes( `/build/library/${ item.id }/` ), `${ category } doesn't list ${ item.id }` );
			assert.equal( decode( mainOf( html ).match( /<h1>([^<]*)<\/h1>/ )[ 1 ] ), category );

		}

	} );

	test( 'the guides: 600 to 1,200 words each, with steps, their questions as FAQPage word for word, and links to each other, the library and Build', () => {

		for ( const guide of GUIDES ) {

			const path = `/build/${ guide.slug }/`;
			const html = built( path );
			const main = mainOf( html );
			const words = wordCount( main.replace( /<nav class="crumbs"[\s\S]*?<\/nav>/, '' ) );
			assert.ok( words >= 600 && words <= 1200, `${ path }: ${ words } words` );
			assert.match( main, /<ol class="steps">/ );
			assert.ok( ( main.match( /<h2>/g ) ?? [] ).length >= 4, `${ path }: headings` );
			const faq = jsonLd( html ).find( item => item[ '@type' ] === 'FAQPage' );
			assert.equal( faq.mainEntity.length, guide.faq.length );
			assert.ok( faq.mainEntity.length >= 4 );
			const shown = textOf( main.match( /<section class="faq">([\s\S]*?)<\/section>/ )[ 1 ] );
			for ( const question of faq.mainEntity ) {

				assert.equal( question[ '@type' ], 'Question' );
				assert.ok( shown.includes( question.name ), `${ path }: "${ question.name }" isn't on the page` );
				assert.ok( shown.includes( question.acceptedAnswer.text ), `${ path }: the answer to "${ question.name }" isn't on the page` );

			}

			const links = linksOf( main );
			for ( const other of GUIDES.filter( g => g !== guide ) ) assert.ok( links.includes( `/build/${ other.slug }/` ), `${ path } doesn't link to ${ other.slug }` );
			assert.ok( links.includes( '/build/' ), `${ path }: no way into Build` );
			assert.ok( links.includes( '/build/library/' ), `${ path }: no link to the library` );
			assert.ok( links.some( link => /^\/build\/library\/[a-z0-9-]+\/$/.test( link ) && link !== '/build/library/' ), `${ path }: no category or item` );
			// Nothing made up: no testimonials, user counts or ratings.
			assert.doesNotMatch( textOf( main ), /testimonial|trusted by|\d[\d,]* (users|customers|companies)|★|5 stars/i, path );

		}

		// What the DWG guide must say: a third-party converter, and daily limits.
		const dwg = textOf( built( '/build/dwg-viewer-online/' ) );
		assert.match( dwg, /third-party conversion service/ );
		assert.match( dwg, /daily limit/ );

	} );

	test( '/build/ itself: its questions as FAQPage word for word, and links to the guides and the library', () => {

		const html = built( '/build/' );
		const faq = jsonLd( html ).find( item => item[ '@type' ] === 'FAQPage' );
		assert.ok( faq?.mainEntity.length >= 4, 'no FAQPage' );
		const shown = textOf( html.match( /<section class="about-build build-faq"[\s\S]*?<\/section>/ )[ 0 ] );
		for ( const question of faq.mainEntity ) {

			assert.ok( shown.includes( question.name ), `"${ question.name }" isn't on the page` );
			assert.ok( shown.includes( question.acceptedAnswer.text ), `the answer to "${ question.name }" isn't on the page` );

		}

		const links = linksOf( html );
		for ( const { slug } of GUIDES ) assert.ok( links.includes( `/build/${ slug }/` ), `/build/ doesn't link to ${ slug }` );
		assert.ok( links.includes( '/build/library/' ) );
		// Still the app's page: its search, its h1, and the old words for anyone new.
		assert.match( html, /<h1 id="find-title">Where's the site\?<\/h1>/ );
		assert.match( html, /<form class="find" id="find" role="search">/ );
		assert.match( html, /<h2 id="about-title">What you can do<\/h2>/ );

	} );

	test( 'every link and picture within the site goes to something built; off the site, only the models\' credits', () => {

		const checked = new Set();
		const outside = new Set();
		for ( const { path, html } of [ ...pages, { path: '/build/', html: built( '/build/' ) } ] ) {

			for ( const href of [ ...linksOf( html ), ...imagesOf( html ).map( image => image.src ), ...[ ...html.matchAll( /<link [^>]*href="([^"]+)"/g ) ].map( match => match[ 1 ] ) ] ) {

				const url = new URL( href, SITE + path );
				if ( url.origin !== SITE ) {

					outside.add( url.origin );
					continue;

				}

				if ( checked.has( url.pathname ) ) continue;
				checked.add( url.pathname );
				assert.ok( url.pathname === '/' || builtFile( url.pathname ), `${ path } links to ${ href }, which isn't built` );

			}

		}

		assert.ok( checked.size > CATALOGUE.length );
		for ( const origin of outside ) assert.match( origin, /^https:\/\/(sketchfab\.com|skfb\.ly|creativecommons\.org|polyhaven\.com)$/, `a link off the site to ${ origin }` );

	} );

	test( 'the dev server serves the same pages', async () => {

		const vite = await startVite( PORT, {}, 'vite.drive.config.js' );
		try {

			const base = `http://127.0.0.1:${ PORT }`;
			for ( const path of [ '/build/library/', '/build/library/cranes-lifts/', '/build/library/tower-crane/', '/build/crane-placement/' ] ) {

				const res = await fetch( base + path );
				assert.equal( res.status, 200, path );
				assert.equal( titleOf( await res.text() ), titleOf( built( path ) ), path );

			}

			const bare = await fetch( `${ base }/build/library/tower-crane`, { redirect: 'manual' } );
			assert.deepEqual( [ bare.status, bare.headers.get( 'location' ) ], [ 307, '/build/library/tower-crane/' ] );
			assert.match( await ( await fetch( `${ base }/sitemap.xml` ) ).text(), /<loc>https:\/\/worlddrive\.app\/build\/library\/tower-crane\/<\/loc>/ );

		} finally {

			vite.stop();

		}

	} );

	test( 'the build is within Cloudflare\'s static assets limits: 20,000 files, 25 MiB a file', () => {

		const files = filesUnder( DIST );
		assert.ok( files.length < MAX_FILES, `${ files.length } files` );
		const biggest = files.map( file => ( { file, size: statSync( file ).size } ) ).sort( ( a, b ) => b.size - a.size )[ 0 ];
		assert.ok( biggest.size < MAX_FILE_BYTES, `${ relative( DIST, biggest.file ) } is ${ biggest.size } bytes` );
		const total = files.reduce( ( sum, file ) => sum + statSync( file ).size, 0 );
		const library = filesUnder( join( DIST, 'build', 'library' ) ).reduce( ( sum, file ) => sum + statSync( file ).size, 0 );
		console.log( `# dist-drive: ${ files.length } files, ${ ( total / 1048576 ).toFixed( 1 ) } MiB; /build/library/: ${ ( library / 1048576 ).toFixed( 1 ) } MiB; biggest ${ relative( DIST, biggest.file ) } ${ ( biggest.size / 1048576 ).toFixed( 1 ) } MiB` );

	} );

} );
