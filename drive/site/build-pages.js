import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIMITS } from '../../src/build-plans.js';
import { GUIDES } from './build-guides.js';
import { creditEntries } from './legal.js';

// World Drive Build's pages for search engines (docs/build.md, "In search"), beside its own page
// (/build/, drive/build/index.html):
//
// - the equipment library: /build/library/ (every category), /build/library/<category>/ (every item
//   in it) and /build/library/<id>/ for each item, made from the catalogue the MCP server offers
//   (worker/drive/build-catalog.json: id, name, category, real size, whether the free plan has it)
//   and the downloaded models' entries in public/library/library.json (picture, source) with their
//   credits from public/library/CREDITS.md. Only what those know is said: its size (metric and
//   imperial), its category, its plan, its row spacing, where its model came from. Nothing about any
//   maker. An item the asset hunt adds to library.json before the catalogue is rebuilt gets its page
//   too, so every build has a page for every item.
// - the guides (build-guides.js): /build/site-logistics-plan/ and the rest.
//
// Plain HTML with the places' pages' look (site.css) in Build's slate and safety yellow, no script.
// Written into dist-drive/build/ by vite.drive.config.js's buildApp (after the dashboard's build has
// emptied it), served by the dev server (build.js's driveSite) and listed in the sitemap
// (build.js's sitePages). The pictures are the library's own thumbnails, published with the editor
// at /build/app/library/thumbs/; nothing is copied.

const HERE = dirname( fileURLToPath( import.meta.url ) );
const ROOT = join( HERE, '..', '..' );
const SITE = 'https://worlddrive.app';
const NAME = 'World Drive Build';
const CARD = '/og/build.png';
const CARD_ALT = 'World Drive Build: a construction site laid out on a 3D map, in your browser';
const LIBRARY = '/build/library/';
const THUMBS = '/build/app/library/';
const IN_TO_M = 0.0254;
const M2_TO_FT2 = 10.7639;

// The files the pages are made from, for their dates in the sitemap (build.js's lastChanged).
export const BUILD_PAGE_SOURCES = {
	library: [ 'worker/drive/build-catalog.json', 'public/library/library.json', 'public/library/CREDITS.md', 'drive/site/build-pages.js', 'drive/site/site.css' ],
	guides: [ 'drive/site/build-guides.js', 'drive/site/build-pages.js', 'drive/site/site.css' ],
};

// A line on each category's page (and its items'): what it holds and what it's for in a site plan,
// in general words. A category the catalogue gains later gets the plain line at the end.
const CATEGORY_LINES = {
	'Vehicles': 'Trucks, vans, cars and trailers at their real length and width, for checking a delivery bay, a gate, a haul route or parking on site.',
	'Heavy equipment': 'Excavators, dozers, loaders, rollers and other earthmoving plant, for checking working room, access and where machines stand while they work.',
	'Cranes & lifts': 'Tower and mobile cranes set up for work, boom and scissor lifts, hoists and lifting gear, for crane positions, outrigger room and access at height.',
	'Material handling': 'Forklifts, telehandlers and other machines that move materials round a site, for laydown access and the routes between.',
	'Concrete & batching': 'Mixer trucks, pumps, placing booms and batching plant, for planning where trucks queue and pumps set up for a pour.',
	'Rail': 'Rail vehicles and trackside equipment, for work on or beside a railway.',
	'Marine': 'Barges, workboats and marine plant, for work on or by the water.',
	'Site trailers & containers': 'Site office and welfare trailers, shipping containers and tool cribs, for laying out the site compound.',
	'Temporary covers': 'Fabric shelters, canopies and weather enclosures, for covered work and storage areas.',
	'Waste': 'Dumpsters, bins, skips and debris piles, for where waste is kept and how it\'s collected.',
	'Barriers & fencing': 'Temporary fence, hoarding, concrete and water-filled barriers, gates and bollards, for the site boundary and keeping people and traffic apart.',
	'Traffic control': 'Cones, drums, signs, barricades, arrow boards and signals, for laying out a work zone or a site entrance.',
	'Site services': 'Toilets, wash stations, signs, safety stations, survey gear and other site facilities.',
	'Power & air': 'Generators, light towers, compressors and temporary power, for where site power and lighting go.',
	'Dewatering & water treatment': 'Frac tanks, settling tanks, filters, pumps and dewatering bags, for handling water pumped from a dig.',
	'Environmental & erosion control': 'Silt fence, inlet protection, washouts, spill kits and stabilized entrances, for erosion and sediment control on site.',
	'Utilities': 'Pipes, manholes, ducts and utility plant, for underground services work.',
	'Access & scaffolding': 'Scaffolds, towers, ladders, stairs and access equipment, for work at height.',
	'Shoring': 'Trench boxes, sheet piles, H-piles and shores, to stage and lay down on site.',
	'Tunnelling': 'Tunnelling plant and equipment, for underground work.',
	'Materials': 'Pallets, bags, stacks of pipe, lumber and other materials, for sizing laydown and storage areas.',
	'Landscaping & site context': 'Trees, planters, street furniture and other surroundings, for showing a site in its setting.',
	'People': 'Workers and members of the public at real height, for scale and for showing where people walk.',
};
const categoryLine = category => CATEGORY_LINES[ category ] ?? `${ category } at real size, for site plans.`;

// The guides each category's page points to.
const GUIDES_FOR = {
	'Cranes & lifts': [ 'crane-placement' ],
	'Material handling': [ 'crane-placement', 'site-logistics-plan' ],
	'Barriers & fencing': [ 'site-fencing-traffic-plan' ],
	'Traffic control': [ 'site-fencing-traffic-plan' ],
	'Environmental & erosion control': [ 'site-fencing-traffic-plan', 'earthworks-stockpile-layout' ],
	'Heavy equipment': [ 'earthworks-stockpile-layout' ],
	'Shoring': [ 'earthworks-stockpile-layout' ],
	'Dewatering & water treatment': [ 'earthworks-stockpile-layout' ],
	'Utilities': [ 'dwg-viewer-online', 'earthworks-stockpile-layout' ],
};
const guidesFor = category => GUIDES_FOR[ category ] ?? [ 'site-logistics-plan' ];

// --- the library's data ------------------------------------------------------------------------

// "Cranes & lifts" → "cranes-lifts".
export function categorySlug( category ) {

	return category.toLowerCase().replace( /&/g, ' ' ).replace( /[^a-z0-9]+/g, '-' ).replace( /^-|-$/g, '' );

}

// Every item with a page: the catalogue's, in its order (by category, then name), then any
// downloaded model library.json has that the catalogue doesn't yet. Each { id, name, category,
// dimensions, free, rowLength, kind, thumb, source, own, credit (CREDITS.md's line, as HTML) }.
export function libraryItems() {

	const catalogue = JSON.parse( readFileSync( join( ROOT, 'worker', 'drive', 'build-catalog.json' ), 'utf8' ) ).items;
	const downloaded = JSON.parse( readFileSync( join( ROOT, 'public', 'library', 'library.json' ), 'utf8' ) ).filter( item => item.category !== 'Race' );
	const credits = new Map( creditEntries( readFileSync( join( ROOT, 'public', 'library', 'CREDITS.md' ), 'utf8' ) )
		.map( line => [ line.match( /<code>([^<]+)<\/code>/ )?.[ 1 ], line ] ).filter( ( [ file ] ) => file ) );
	const byId = new Map( downloaded.map( item => [ item.id, item ] ) );
	const known = new Set( catalogue.map( item => item.id ) );
	const items = [
		...catalogue,
		...downloaded.filter( item => ! known.has( item.id ) && item.dimensions ).map( item => ( { id: item.id, name: item.name, category: item.category, dimensions: item.dimensions, free: false } ) ),
	].map( item => {

		const model = byId.get( item.id );
		return {
			id: item.id,
			name: item.name,
			category: item.category,
			dimensions: item.dimensions,
			free: !! item.free,
			rowLength: Number( item.rowLength ) > 0 ? Number( item.rowLength ) : null,
			kind: item.kind ?? null,
			thumb: model?.thumb ?? null,
			source: model?.source ?? null,
			own: !! model?.own,
			credit: model ? credits.get( model.file ) ?? null : null,
		};

	} );
	for ( const item of items ) {

		if ( ! /^[a-z0-9]+(-[a-z0-9]+)*$/.test( item.id ) ) throw new Error( `Build's library: "${ item.id }" can't be an address` );
		if ( item.source && ! item.credit && /^CC/i.test( item.source.license ?? '' ) ) throw new Error( `Build's library: ${ item.id } (${ item.source.license }) has no line in public/library/CREDITS.md` );

	}

	return items;

}

// The categories in the catalogue's order: { name, slug, items }.
export function libraryCategories( items = libraryItems() ) {

	const categories = new Map();
	for ( const item of items ) {

		if ( ! categories.has( item.category ) ) categories.set( item.category, { name: item.category, slug: categorySlug( item.category ), items: [] } );
		categories.get( item.category ).items.push( item );

	}

	const all = [ ...categories.values() ];
	// A category's address and an item's share /build/library/: none may be the other's.
	const ids = new Set( items.map( item => item.id ) );
	for ( const { slug } of all ) if ( ids.has( slug ) ) throw new Error( `Build's library: the category ${ slug } has the same address as an item` );
	return all;

}

// --- numbers -----------------------------------------------------------------------------------

// 2.85 → "2.85 m", 6.7 → "6.7 m", 12 → "12 m".
const metres = m => `${ trim( m ) } m`;
const trim = n => String( Math.round( n * 100 ) / 100 );
// 6.7 m → "22 ft", 2.85 m → "9 ft 4 in", 0.3 m → "12 in".
function feet( m ) {

	const inches = Math.round( m / IN_TO_M );
	const ft = Math.floor( inches / 12 );
	const rest = inches % 12;
	if ( ft === 0 ) return `${ rest } in`;
	return rest ? `${ ft } ft ${ rest } in` : `${ ft } ft`;

}

const commas = n => n.toLocaleString( 'en-US' );
// Area on plan, rounded as a planner would read it.
function area( m2 ) {

	const round = v => v >= 100 ? Math.round( v ) : v >= 10 ? Math.round( v * 10 ) / 10 : Math.round( v * 100 ) / 100;
	return { m2: commas( round( m2 ) ), ft2: commas( round( m2 * M2_TO_FT2 ) ) };

}

// "6.7 × 2.85 × 2.75 m": length (front to back) × width × height.
const sizeMetric = ( { length, width, height } ) => `${ trim( length ) } × ${ trim( width ) } × ${ trim( height ) } m`;
const sizeImperial = ( { length, width, height } ) => `${ feet( length ) } × ${ feet( width ) } × ${ feet( height ) }`;

// --- the pages ---------------------------------------------------------------------------------

// Every page made here: { path, file (in dist-drive/), html, group ('library' or 'guides', for its
// date in the sitemap) }.
export function buildSeoPages() {

	const items = libraryItems();
	const categories = libraryCategories( items );
	const titles = new Set();
	const pages = [
		{ path: LIBRARY, html: libraryHub( items, categories ), group: 'library' },
		...categories.map( category => ( { path: `${ LIBRARY }${ category.slug }/`, html: categoryPage( category, categories ), group: 'library' } ) ),
		...items.map( item => ( { path: `${ LIBRARY }${ item.id }/`, html: itemPage( item, categories.find( c => c.name === item.category ), titles ), group: 'library' } ) ),
		...GUIDES.map( guide => ( { path: `/build/${ guide.slug }/`, html: guidePage( guide, items, categories ), group: 'guides' } ) ),
	];
	return pages.map( page => ( { ...page, file: `${ page.path.slice( 1 ) }index.html` } ) );

}

// The addresses of them all (for the dev server's middleware).
export function buildSeoPaths() {

	return buildSeoPages().map( page => page.path );

}

// Fits a title or a description: the first of `options` between min and max characters, else the
// first cut to max at a word.
function fit( options, min, max ) {

	const good = options.find( text => text.length >= min && text.length <= max );
	if ( good ) return good;
	const first = options[ 0 ];
	return first.length > max ? `${ first.slice( 0, max - 1 ).replace( /\s+\S*$/, '' ) }…` : first;

}

// The name without what's in brackets ("Articulated dump truck (30 t)" → "Articulated dump truck").
const shortName = name => name.replace( /\s*\([^)]*\)/g, '' ).replace( /,\s*$/, '' ).trim();

// Its title: the name and "Size & 3D Model" where they fit, else the name, else the name without
// what's in brackets and the size, else the name cut short; never one another page has (`taken`).
function itemTitle( item, taken ) {

	const tail = ` – ${ NAME }`;
	const options = [
		`${ item.name }: Size & 3D Model${ tail }`,
		`${ item.name }${ tail }`,
		`${ shortName( item.name ) }, ${ sizeMetric( item.dimensions ) }${ tail }`,
		`${ shortName( item.name ) } (${ item.id })${ tail }`,
	].filter( text => text.length >= 20 && text.length <= 80 && ! taken.has( text ) );
	const title = options[ 0 ] ?? `${ item.name.slice( 0, 80 - tail.length - 1 ).replace( /\s+\S*$/, '' ).replace( /[,(/]+$/, '' ) }…${ tail }`;
	if ( taken.has( title ) ) throw new Error( `Build's library: no title for ${ item.id } that another page hasn't` );
	taken.add( title );
	return title;

}

function itemDescription( item ) {

	const size = `${ sizeMetric( item.dimensions ) } (${ sizeImperial( item.dimensions ) })`;
	const where = 'to place at real scale on a 3D map of your site';
	return fit( [
		`${ item.name}: ${ size }, L × W × H. A 3D model in World Drive Build's ${ item.category.toLowerCase() } library, ${ where }.`,
		`${ item.name }: ${ size }. In World Drive Build's ${ item.category.toLowerCase() } library, ${ where }.`,
		`${ item.name }: ${ sizeMetric( item.dimensions ) }. A 3D model ${ where } in World Drive Build.`,
		`${ shortName( item.name ) }: ${ sizeMetric( item.dimensions ) }. A real-size 3D model ${ where } in World Drive Build.`,
		`${ item.name }: ${ sizeMetric( item.dimensions ) }, in World Drive Build.`,
	], 100, 170 );

}

function itemPage( item, category, taken ) {

	const path = `${ LIBRARY }${ item.id }/`;
	const { length, width, height } = item.dimensions;
	const plan = area( length * width );
	const title = itemTitle( item, taken );
	const description = itemDescription( item );
	const thumb = item.thumb ? `${ THUMBS }${ item.thumb }` : null;
	const alt = `${ item.name }: the 3D model in World Drive Build's equipment library`;
	const similar = similarItems( item, category.items );
	const lines = [
		`${ esc( item.name ) } is one of the ${ category.items.length } models in World Drive Build's <a href="${ LIBRARY }${ category.slug }/">${ esc( category.name.toLowerCase() ) }</a> library. It's placed at its real size: ${ metres( length ) } long front to back, ${ metres( width ) } wide and ${ metres( height ) } tall (${ feet( length ) } × ${ feet( width ) } × ${ feet( height ) }), taking up about ${ plan.m2 } m² (${ plan.ft2 } ft²) on plan.`,
	];
	if ( item.rowLength ) lines.push( `Placed as a row along a line (<b>Row</b> on its card), copies go ${ metres( item.rowLength ) } (${ feet( item.rowLength ) }) apart, joint to joint, as they stand on site.` );
	if ( item.kind === 'tower-crane' ) lines.push( 'Its height under the hook (10 to 90 m) and jib working radius (20 to 80 m) are set in its panel once placed, so the size above is as it\'s first put down; a reach circle and a tail swing ring show on the ground. See <a href="/build/crane-placement/">crane placement</a>.' );
	lines.push( item.free ? `It's one of the ${ LIMITS.free.items } everyday items on the free plan.` : 'It\'s in the full library, which comes with World Drive\'s Supporter Pass or Build Pro.' );
	const madeFrom = item.credit
		? `<p class="credit"><b>Model credit:</b> ${ item.credit.replace( /^<b>[^<]*<\/b>\s*\(<code>[^<]*<\/code>\):\s*/, '' ) }</p>`
		: item.own ? '<p class="credit">The 3D model is World Drive Build\'s own.</p>' : '<p class="credit">The 3D model is built in code for World Drive Build at the size above.</p>';
	const data = [
		crumbsData( [ [ 'World Drive', '/' ], [ NAME, '/build/' ], [ 'Equipment library', LIBRARY ], [ category.name, `${ LIBRARY }${ category.slug }/` ], [ item.name, path ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'ItemPage',
			name: item.name,
			description,
			url: SITE + path,
			inLanguage: 'en',
			...thumb ? { primaryImageOfPage: { '@type': 'ImageObject', url: SITE + thumb, width: 256, height: 256, caption: alt } } : {},
			isPartOf: { '@type': 'CollectionPage', name: `${ category.name }: World Drive Build's equipment library`, url: `${ SITE }${ LIBRARY }${ category.slug }/` },
		},
	];
	return page( {
		title,
		social: `${ item.name } – real-size 3D model`,
		description,
		path,
		data,
		crumbs: [ [ NAME, '/build/' ], [ 'Equipment library', LIBRARY ], [ category.name, `${ LIBRARY }${ category.slug }/` ], [ item.name ] ],
		body: `
	<section class="hero item">
		<p class="region"><a href="${ LIBRARY }${ category.slug }/">${ esc( category.name ) }</a></p>
		<h1>${ esc( item.name ) }</h1>
		<p class="lede">${ sizeMetric( item.dimensions ) } · ${ sizeImperial( item.dimensions ) } (length × width × height)</p>
		<div class="figure-row">
			${ thumb ? `<img class="thumb" src="${ thumb }" width="256" height="256" alt="${ esc( alt ) }" />` : '' }
			${ outlines( item ) }
		</div>
		<p><a class="go" href="/build/?item=${ item.id }">Place it on your site</a></p>
		<p class="note">Opens World Drive Build: find your site, and the editor's library opens on this item, ready to place.</p>
	</section>
	<section>
		<h2>Size</h2>
		<table class="figures">
			<thead><tr><th scope="col"></th><th scope="col">Metric</th><th scope="col">Imperial</th></tr></thead>
			<tbody>
				<tr><th scope="row">Length (front to back)</th><td>${ metres( length ) }</td><td>${ feet( length ) }</td></tr>
				<tr><th scope="row">Width</th><td>${ metres( width ) }</td><td>${ feet( width ) }</td></tr>
				<tr><th scope="row">Height</th><td>${ metres( height ) }</td><td>${ feet( height ) }</td></tr>
				<tr><th scope="row">Footprint on plan</th><td>${ plan.m2 } m²</td><td>${ plan.ft2 } ft²</td></tr>
				${ item.rowLength ? `<tr><th scope="row">Spacing in a row</th><td>${ metres( item.rowLength ) }</td><td>${ feet( item.rowLength ) }</td></tr>` : '' }
			</tbody>
		</table>
		<p class="note">The size of the model as it's placed: its whole box, with everything on it. Sizes are for planning: check the real equipment's or product's own figures before relying on a tight fit.</p>
	</section>
	<section>
		<h2>About this model</h2>
		${ lines.map( line => `<p>${ line }</p>` ).join( '\n\t\t' ) }
		<p>${ esc( categoryLine( category.name ) ) }</p>
		${ madeFrom }
		<p class="note">A name that mentions a make or model says what the size is based on; World Drive Build isn't made, sponsored or endorsed by any maker.</p>
	</section>
	<section>
		<h2>Using it in a site plan</h2>
		<ol class="steps">
			<li>Open <a href="/build/?item=${ item.id }">World Drive Build</a> and type the site's address: the editor opens on a 3D map of it (or start on a blank site with a metre grid).</li>
			<li>The library opens on this item. Click it, then click the ground to put it down; turn it with <kbd>R</kbd> and drag it into place${ item.kind ? '' : ', or use <b>Row</b> to place copies along a line' }.</li>
			<li>Check it fits with the Measure tool (<kbd>M</kbd>) and plan view (<kbd>O</kbd>), then print the plan to scale or share it.</li>
		</ol>
		<p>More in the guides: ${ guidesFor( category.name ).map( slug => guideLink( slug ) ).join( ' · ' ) }.</p>
	</section>
	<section>
		<h2>Similar ${ esc( category.name.toLowerCase() ) }</h2>
		${ itemList( similar ) }
		<p><a href="${ LIBRARY }${ category.slug }/">All ${ category.items.length } in ${ esc( category.name ) }</a> · <a href="${ LIBRARY }">Every category</a></p>
	</section>`,
	} );

}

// The plan and side outlines of an item's box, to scale, with its sizes: a drawing for every item,
// the ones built in code included (they have no picture).
function outlines( { name, dimensions: { length, width, height } } ) {

	const room = 150;
	const scale = room / Math.max( length, width, height, 0.01 );
	const box = ( w, h ) => [ Math.max( w * scale, 2 ), Math.max( h * scale, 2 ) ];
	const [ planW, planH ] = box( width, length );
	const [ sideW, sideH ] = box( length, height );
	const gap = 70;
	const top = 26;
	const W = 40 + planW + gap + sideW + 30;
	const H = top + Math.max( planH, sideH ) + 40;
	const base = top + Math.max( planH, sideH );
	const label = ( x, y, text, anchor = 'middle' ) => `<text x="${ x.toFixed( 1 ) }" y="${ y.toFixed( 1 ) }" text-anchor="${ anchor }">${ text }</text>`;
	const planX = 40;
	const sideX = planX + planW + gap;
	return `<svg class="outline" viewBox="0 0 ${ W.toFixed( 0 ) } ${ H.toFixed( 0 ) }" width="${ W.toFixed( 0 ) }" height="${ H.toFixed( 0 ) }" role="img" aria-label="${ esc( `Outlines of ${ name } to scale: on plan ${ trim( length ) } m long by ${ trim( width ) } m wide, from the side ${ trim( height ) } m tall` ) }">
				${ label( planX + planW / 2, 14, 'PLAN' ) }${ label( sideX + sideW / 2, 14, 'SIDE' ) }
				<rect x="${ planX }" y="${ ( base - planH ).toFixed( 1 ) }" width="${ planW.toFixed( 1 ) }" height="${ planH.toFixed( 1 ) }" />
				<path d="M${ ( planX + planW / 2 ).toFixed( 1 ) } ${ ( base - planH + 4 ).toFixed( 1 ) }l-4 7h8z" class="front" />
				${ label( planX + planW / 2, base + 18, metres( width ) ) }${ label( planX - 6, base - planH / 2 + 4, metres( length ), 'end' ) }
				<rect x="${ sideX.toFixed( 1 ) }" y="${ ( base - sideH ).toFixed( 1 ) }" width="${ sideW.toFixed( 1 ) }" height="${ sideH.toFixed( 1 ) }" />
				<line x1="${ ( sideX - 12 ).toFixed( 1 ) }" y1="${ base.toFixed( 1 ) }" x2="${ ( sideX + sideW + 12 ).toFixed( 1 ) }" y2="${ base.toFixed( 1 ) }" class="ground" />
				${ label( sideX + sideW / 2, base + 18, metres( length ) ) }${ label( sideX + sideW + 6, base - sideH / 2 + 4, metres( height ), 'start' ) }
			</svg>`;

}

// Up to eight others in the category, closest in size first.
function similarItems( item, others ) {

	const size = i => Math.log( Math.max( i.dimensions.length * i.dimensions.width * i.dimensions.height, 1e-6 ) );
	const own = size( item );
	return others.filter( other => other !== item ).sort( ( a, b ) => Math.abs( size( a ) - own ) - Math.abs( size( b ) - own ) || a.name.localeCompare( b.name ) ).slice( 0, 8 );

}

// Items as a grid of cards: picture (when it has one), name and size.
function itemList( items ) {

	return `<ul class="lib">
			${ items.map( item => `<li><a href="${ LIBRARY }${ item.id }/">${ item.thumb ? `<img src="${ THUMBS }${ item.thumb }" width="96" height="96" alt="" loading="lazy" />` : '<span class="no-thumb" aria-hidden="true"></span>' }<span class="name">${ esc( item.name ) }</span><span class="size">${ sizeMetric( item.dimensions ) }</span></a></li>` ).join( '\n\t\t\t' ) }
		</ul>`;

}

function categoryPage( category, categories ) {

	const path = `${ LIBRARY }${ category.slug }/`;
	const n = category.items.length;
	const tail = ` – ${ NAME }`;
	const title = fit( [
		`${ category.name }: ${ n } Real-Size 3D Models for Site Plans${ tail }`,
		`${ category.name }: ${ n } Real-Size 3D Models${ tail }`,
		`${ category.name }: ${ n } 3D Models${ tail }`,
	], 20, 80 );
	const examples = category.items.slice().sort( ( a, b ) => ( b.thumb ? 1 : 0 ) - ( a.thumb ? 1 : 0 ) ).map( item => shortName( item.name ).toLowerCase() ).filter( ( name, i, all ) => all.indexOf( name ) === i );
	const description = fit( [ 4, 3, 2, 1 ].map( k => `${ n } ${ category.name.toLowerCase() } models at real size, ${ examples.slice( 0, k ).join( ', ' ) } and more, to place on a 3D map of your construction site in World Drive Build.` ), 100, 170 );
	const data = [
		crumbsData( [ [ 'World Drive', '/' ], [ NAME, '/build/' ], [ 'Equipment library', LIBRARY ], [ category.name, path ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: `${ category.name }: World Drive Build's equipment library`,
			description,
			url: SITE + path,
			inLanguage: 'en',
			mainEntity: {
				'@type': 'ItemList',
				numberOfItems: n,
				itemListElement: category.items.map( ( item, i ) => ( { '@type': 'ListItem', position: i + 1, url: `${ SITE }${ LIBRARY }${ item.id }/`, name: item.name } ) ),
			},
		},
	];
	const free = category.items.filter( item => item.free ).length;
	return page( {
		title,
		social: `${ category.name }: real-size 3D models for site plans`,
		description,
		path,
		data,
		crumbs: [ [ NAME, '/build/' ], [ 'Equipment library', LIBRARY ], [ category.name ] ],
		body: `
	<section class="hero">
		<p class="region">Equipment library</p>
		<h1>${ esc( category.name ) }</h1>
		<p class="lede">${ esc( categoryLine( category.name ) ) } ${ n } models, each at its real size, to place on a 3D map of your site in World Drive Build${ free ? `; ${ free } of them on the free plan` : '' }.</p>
		<p><a class="go" href="/build/">Open World Drive Build</a></p>
	</section>
	<section>
		<h2>All ${ n } ${ esc( category.name.toLowerCase() ) }</h2>
		<p class="note">Sizes are length (front to back) × width × height, in metres; each item's page has them in feet and inches too.</p>
		${ itemList( category.items ) }
	</section>
	<section>
		<h2>Guides</h2>
		<p>${ guidesFor( category.name ).map( slug => guideLink( slug ) ).join( ' · ' ) }</p>
	</section>
	<section>
		<h2>Other categories</h2>
		${ categoryList( categories.filter( other => other !== category ) ) }
	</section>`,
	} );

}

function categoryList( categories ) {

	return `<ul class="places">
			${ categories.map( category => `<li><a href="${ LIBRARY }${ category.slug }/">${ esc( category.name ) }<span>${ category.items.length } models</span></a></li>` ).join( '\n\t\t\t' ) }
		</ul>`;

}

function libraryHub( items, categories ) {

	const n = items.length;
	const title = `Construction Equipment Library: ${ commas( n ) } Real-Size 3D Models – ${ NAME }`;
	const description = `${ commas( n ) } construction equipment and site models at real size, from excavators and cranes to fencing and site trailers, to place on a 3D map of your site.`;
	const data = [
		crumbsData( [ [ 'World Drive', '/' ], [ NAME, '/build/' ], [ 'Equipment library', LIBRARY ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'CollectionPage',
			name: 'World Drive Build\'s equipment library',
			description,
			url: SITE + LIBRARY,
			inLanguage: 'en',
			mainEntity: {
				'@type': 'ItemList',
				numberOfItems: categories.length,
				itemListElement: categories.map( ( category, i ) => ( { '@type': 'ListItem', position: i + 1, url: `${ SITE }${ LIBRARY }${ category.slug }/`, name: category.name } ) ),
			},
		},
	];
	return page( {
		title,
		social: 'Construction equipment library: real-size 3D models',
		description,
		path: LIBRARY,
		data,
		crumbs: [ [ NAME, '/build/' ], [ 'Equipment library' ] ],
		body: `
	<section class="hero">
		<p class="region">World Drive Build</p>
		<h1>Construction equipment library</h1>
		<p class="lede">${ commas( n ) } construction equipment and site models in ${ categories.length } categories, each at its real length, width and height. Place them on a 3D map of your site in World Drive Build to see what fits: trucks at the gate, a crane's reach, trailers in the compound, a fence round it all.</p>
		<p><a class="go" href="/build/">Open World Drive Build</a></p>
		<p class="note">${ LIMITS.free.items } everyday items are on the free plan (sign in with Google); World Drive\'s Supporter Pass and Build Pro have the whole library.</p>
	</section>
	<section>
		<h2>Categories</h2>
		${ categoryList( categories ) }
	</section>
	${ categories.map( category => `<section>
		<h2><a href="${ LIBRARY }${ category.slug }/">${ esc( category.name ) }</a></h2>
		<p>${ esc( categoryLine( category.name ) ) }</p>
		${ itemList( category.items.filter( item => item.thumb ).concat( category.items.filter( item => ! item.thumb ) ).slice( 0, 6 ) ) }
		<p><a href="${ LIBRARY }${ category.slug }/">All ${ category.items.length } in ${ esc( category.name ) }</a></p>
	</section>` ).join( '\n\t' ) }
	<section>
		<h2>Guides</h2>
		<p>${ GUIDES.map( guide => guideLink( guide.slug ) ).join( ' · ' ) }</p>
	</section>`,
	} );

}

function guideLink( slug ) {

	const guide = GUIDES.find( g => g.slug === slug );
	if ( ! guide ) throw new Error( `No Build guide called ${ slug }` );
	return `<a href="/build/${ guide.slug }/">${ esc( guide.crumb ) }</a>`;

}

function guidePage( guide, items, categories ) {

	const path = `/build/${ guide.slug }/`;
	const byId = new Map( items.map( item => [ item.id, item ] ) );
	for ( const id of guide.items ) if ( ! byId.has( id ) ) throw new Error( `The Build guide ${ guide.slug } shows ${ id }, which isn't in the library` );
	const shown = guide.items.map( id => byId.get( id ) );
	const linked = guide.categories.map( name => {

		const category = categories.find( c => c.name === name );
		if ( ! category ) throw new Error( `The Build guide ${ guide.slug } links to the category ${ name }, which isn't in the library` );
		return category;

	} );
	const data = [
		crumbsData( [ [ 'World Drive', '/' ], [ NAME, '/build/' ], [ guide.crumb, path ] ] ),
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: guide.h1,
			description: guide.description,
			url: SITE + path,
			inLanguage: 'en',
			isPartOf: { '@type': 'WebSite', name: 'World Drive', url: `${ SITE }/` },
			about: { '@type': 'WebApplication', name: NAME, url: `${ SITE }/build/`, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (a web browser with WebGL)' },
		},
		faqData( guide.faq ),
	];
	return page( {
		title: `${ guide.title } – ${ NAME }`,
		social: guide.h1,
		description: guide.description,
		path,
		data,
		crumbs: [ [ NAME, '/build/' ], [ guide.crumb ] ],
		body: `
	<section class="hero">
		<p class="region">Guide</p>
		<h1>${ esc( guide.h1 ) }</h1>
		<p class="lede">${ esc( guide.lede ) }</p>
		<p><a class="go" href="/build/">Open World Drive Build</a></p>
		<p class="note">Free to start in your browser: sign in with Google. Nothing to install.</p>
	</section>
	${ guide.body.replace( /\{\{ITEMS\}\}/g, String( Math.floor( items.length / 100 ) * 100 ) ) }
	<section>
		<h2>Equipment for this</h2>
		${ itemList( shown ) }
		<p>${ linked.map( category => `<a href="${ LIBRARY }${ category.slug }/">${ esc( category.name ) }</a>` ).join( ' · ' ) } · <a href="${ LIBRARY }">The whole library</a></p>
	</section>
	${ faqSection( guide.faq ) }
	<section>
		<h2>More guides</h2>
		<p>${ GUIDES.filter( other => other !== guide ).map( other => guideLink( other.slug ) ).join( ' · ' ) }</p>
		<p><a class="go" href="/build/">Start planning your site</a></p>
	</section>`,
	} );

}

// Questions and answers as the page shows them and as FAQPage structured data: the same words.
export function faqSection( faq ) {

	return `<section class="faq">
		<h2>Questions</h2>
		${ faq.map( ( [ q, a ] ) => `<h3>${ esc( q ) }</h3>
		<p>${ esc( a ) }</p>` ).join( '\n\t\t' ) }
	</section>`;

}

export function faqData( faq ) {

	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map( ( [ q, a ] ) => ( { '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } } ) ),
	};

}

function crumbsData( trail ) {

	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: trail.map( ( [ name, path ], i ) => ( { '@type': 'ListItem', position: i + 1, name, item: SITE + path } ) ),
	};

}

// Build's look over the places' pages' (site.css): its slate and safety yellow, as its legal pages
// have them, and the library's cards, tables and outlines.
const BUILD_CSS = `
		:root {
			--accent: #ffd60a;
			--accent-ink: #1a1503;
			--sky: #7fb3dd;
		}
		body {
			background: #11171d;
		}
		.brand b {
			margin-left: 6px;
			padding: 2px 8px;
			border-radius: 4px;
			background: var( --accent );
			color: var( --accent-ink );
			font-size: 15px;
			font-style: normal;
			vertical-align: middle;
		}
		.top nav {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 8px 16px;
			font-size: 15px;
		}
		.go {
			box-shadow: 0 5px 0 #b89600;
		}
		.region a {
			color: inherit;
		}
		.figure-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 16px;
			margin: 0 0 22px;
		}
		.figure-row .thumb {
			border-radius: 12px;
			background: #fff;
			max-width: 100%;
			height: auto;
		}
		.outline {
			max-width: 100%;
			height: auto;
			font: 12px var( --font );
			fill: var( --muted );
		}
		.outline rect {
			fill: rgba( 255, 214, 10, 0.12 );
			stroke: var( --accent );
			stroke-width: 1.5;
		}
		.outline .front {
			fill: var( --accent );
		}
		.outline .ground {
			stroke: var( --muted );
		}
		.figures {
			border-collapse: collapse;
			margin: 8px 0 12px;
			font-size: 16px;
		}
		.figures th,
		.figures td {
			padding: 6px 16px 6px 0;
			border-bottom: 1px solid var( --line );
			text-align: left;
		}
		.figures tbody th {
			font-weight: 600;
			color: var( --muted );
		}
		.steps li {
			margin: 8px 0;
		}
		.lib {
			display: grid;
			grid-template-columns: repeat( auto-fill, minmax( 180px, 1fr ) );
			gap: 10px;
			margin: 0 0 12px;
			padding: 0;
			list-style: none;
		}
		.lib a {
			display: flex;
			flex-direction: column;
			gap: 4px;
			height: 100%;
			padding: 10px;
			border: 1px solid var( --line );
			border-radius: 10px;
			background: var( --chip );
			color: var( --ink );
			text-decoration: none;
		}
		.lib img,
		.lib .no-thumb {
			width: 96px;
			height: 96px;
			border-radius: 8px;
			background: #fff;
		}
		.lib .no-thumb {
			background: repeating-linear-gradient( 45deg, rgba( 255, 255, 255, 0.05 ) 0 8px, rgba( 255, 255, 255, 0.09 ) 8px 16px );
		}
		.lib .name {
			font-size: 15px;
			font-weight: 650;
			line-height: 1.3;
		}
		.lib .size {
			font-size: 13px;
			color: var( --muted );
		}
		.credit {
			font-size: 15px;
		}
		.faq h3 {
			margin: 22px 0 4px;
			font-size: 18px;
		}
		.faq p {
			margin: 0;
		}
		code {
			font-size: 14px;
			overflow-wrap: anywhere;
		}
`;

// The page round `body`, as build.js's page() makes the game's: its head (title, description,
// canonical address, the card a link unfurls with, icons, structured data), Build's header with its
// breadcrumbs, and a footer linking the library, the guides and Build's legal pages.
function page( { title, social, description, path, data, crumbs, body } ) {

	const url = SITE + path;
	const css = readFileSync( join( HERE, 'site.css' ), 'utf8' );
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>${ esc( title ) }</title>
	<meta name="description" content="${ esc( description ) }" />
	<link rel="canonical" href="${ url }" />
	<meta name="theme-color" content="#11171d" />
	<meta property="og:site_name" content="World Drive" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="${ esc( social ) }" />
	<meta property="og:description" content="${ esc( description ) }" />
	<meta property="og:url" content="${ url }" />
	<meta property="og:image" content="${ SITE + CARD }" />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="${ esc( CARD_ALT ) }" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content="${ esc( social ) }" />
	<meta name="twitter:description" content="${ esc( description ) }" />
	<meta name="twitter:image" content="${ SITE + CARD }" />
	<meta name="twitter:image:alt" content="${ esc( CARD_ALT ) }" />
	<link rel="icon" href="/favicon.ico?v=2" sizes="48x48" />
	<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml" />
	<link rel="icon" href="/icons/favicon-32.png?v=2" type="image/png" sizes="32x32" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" />
	<link rel="manifest" href="/site.webmanifest" />
	${ data.map( item => `<script type="application/ld+json">${ json( item ) }</script>` ).join( '\n\t' ) }
	<style>
${ css }${ BUILD_CSS }	</style>
</head>
<body>
<header class="top">
	<a class="brand" href="/build/">World Drive <b>Build</b></a>
	<nav aria-label="Build"><a href="${ LIBRARY }">Equipment library</a><a class="play" href="/build/">Open Build</a></nav>
</header>
<main>
	<nav class="crumbs" aria-label="Breadcrumb">${ crumbs.map( ( [ name, href ] ) => href ? `<a href="${ href }">${ esc( name ) }</a>` : `<span aria-current="page">${ esc( name ) }</span>` ).join( ' <span aria-hidden="true">›</span> ' ) }</nav>
${ body }
</main>
<footer>
	<p><a href="/build/">World Drive Build</a> · <a href="${ LIBRARY }">Equipment library</a> · ${ GUIDES.map( guide => guideLink( guide.slug ) ).join( ' · ' ) }</p>
	<p><a href="/build/terms/">Terms</a> · <a href="/build/privacy/">Privacy</a> · <a href="/build/refunds/">Refunds and cancelling</a> · <a href="/build/acceptable-use/">Acceptable use</a> · <a href="/build/credits/">Credits</a> · <a href="/">World Drive</a></p>
	<p>World Drive Build is a planning aid. Its 3D map is Google's, credited in the editor; it isn't made or endorsed by Google or by any equipment maker.</p>
</footer>
</body>
</html>
`;

}

function esc( text ) {

	return String( text ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' ).replace( /"/g, '&quot;' );

}

function json( value ) {

	return JSON.stringify( value ).replace( /</g, '\\u003c' );

}
