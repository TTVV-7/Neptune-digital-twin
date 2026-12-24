// The street trees of London, Vienna and Montreal from the cities' own open lists, made into what the game reads
// (src/drive-app/city/listed-trees.js): drive/public/cities/trees/<city>/<x>-<y>.bin, one to a map tile, and
// src/drive-app/city/looks/<city>-trees.js, which tiles there are.
//   node scripts/street-trees/make.mjs <folder> [city ...]     the folder holds london.csv, vienna.csv and montreal.csv
// Where they're from (looked at Dec 24 2026; all free for commercial use with the source named, listed-trees.js's `credit`):
//   london    data.london.gov.uk/dataset/2r45m, London Public Realm Trees (Nov 2025), Open Government Licence v3
//   vienna    data.wien.gv.at WFS, ogdwien:BAUMKATOGD, outputFormat=csv&srsName=EPSG:4326, CC BY 4.0
//   montreal  donnees.montreal.ca, arbres, the consolidated list (its API's datastore_search: INV_TYPE, Essence_latin, DHP, Longitude, Latitude), CC BY 4.0
// (Barcelona's is CC BY 4.0 too, but its site turned this machine away. Paris's is ODbL, share-alike: not for here.)
import { createReadStream, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { packStreets, unpackStreets } from '../../src/drive-app/city/street-records.js';
import { LISTS } from '../../src/drive-app/city/listed-trees.js';

const [ , , from, ...only ] = process.argv, REPO = join( import.meta.dirname, '../..' );
const num = v => parseFloat( v ) || 0;
// As tall as a street tree that thick usually is (cm through), as New York's (scripts/new-york/streets.mjs).
const byGirth = cm => cm ? Math.min( 22, 2.6 + 3.05 * Math.sqrt( cm / 2.54 ) * 0.78 ) : 0;
const CITIES = {
	// (The parks' and the estates' own aren't in it: the game plants those. A height is "8 m", "05 to 10 m", "<5 m" or not recorded; the girth's how thick it is through.)
	london: r => /^(Highways|Other)$/.test( r.location ) && { lat: num( r.lat ), lon: num( r.lon ), kind: r.taxon_species || r.taxon_genus, tall: / to /.test( r.height_m ) ? ( num( r.height_m ) + num( r.height_m.split( ' to ' )[ 1 ] ) ) / 2 : /^</.test( r.height_m ) ? 4 : num( r.height_m ) || byGirth( num( r.girth_dbh ) ) },
	// (Streets' and main roads'; its heights are steps of 5 m, its trunks measured round.)
	vienna: r => /Straße|Hauptstraße/.test( r.GEBIETSGRUPPE ) && { lat: num( r.SHAPE.split( ' ' )[ 2 ] ), lon: num( r.SHAPE.split( '(' )[ 1 ] ), kind: r.GATTUNG_ART, tall: num( r.BAUMHOEHE ) ? num( r.BAUMHOEHE ) * 5 - 2 : byGirth( num( r.STAMMUMFANG ) / Math.PI ) },
	montreal: r => r.INV_TYPE === 'R' && { lat: num( r.Latitude ), lon: num( r.Longitude ), kind: r.Essence_latin, tall: byGirth( num( r.DHP ) ) },
};
// The kind each is drawn as (street-records.js's TREES), the first that fits; most others are broad, round and green: lindens.
const KIND = [
	[ /^(prunus|malus|cercis)/i, 'cherry' ], [ /^(acer|liquidambar|liriodendron)/i, 'maple' ], [ /^platanus/i, 'plane' ],
	[ /^(quercus|castanea|fagus|juglans|carya|pterocarya)/i, 'oak' ], [ /^(betula|eucalyptus)/i, 'birch' ], [ /^(populus .*(italica|simonii)|cupress|chamaecyparis|x cupress|taxodium)/i, 'cypress' ],
	[ /^(populus|salix|alnus)/i, 'aspen' ], [ /^(pinus|larix)/i, 'pine' ], [ /^(picea|abies|pseudot)/i, 'spruce' ], [ /^(thuja|thuya|cedrus|tsuga|metasequoia|sequoia|taxus|juniperus)/i, 'cedar' ],
	[ /^ginkgo/i, 'ginkgo' ], [ /^(magnolia|ilex|laurus|ligustrum|photinia)/i, 'magnolia' ], [ /^(ulmus|zelkova|celtis|gleditsia|sophora|styphnolobium|robinia|gymnocladus|fraxinus|ailanthus|koelreuteria)/i, 'zelkova' ],
];
const kindOf = said => KIND.find( ( [ test ] ) => test.test( said ) )?.[ 1 ] ?? 'linden';
const LOW = { cherry: 8, magnolia: 9 };

function cells( line ) {

	const out = [];
	let at = '', quoted = false;
	for ( let i = 0; i < line.length; i ++ ) { const c = line[ i ]; if ( c === '"' ) { if ( quoted && line[ i + 1 ] === '"' ) { at += c; i ++; } else quoted = ! quoted; } else if ( c === ',' && ! quoted ) out.push( at ), at = ''; else at += c; }
	return [ ...out, at ];

}

const N = 2 ** 14, tileX = lon => ( lon + 180 ) / 360 * N, tileY = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * N;
for ( const city of only.length ? only : Object.keys( CITIES ) ) {

	const tiles = new Map(), kinds = {}, seen = new Set(), [ s, w, n, e ] = LISTS[ city ].box;
	let names = null, count = 0, twice = 0;
	for await ( const line of createInterface( { input: createReadStream( join( from, `${ city }.csv` ) ) } ) ) {

		const row = cells( line );
		if ( ! names ) { names = row.map( name => name.replace( /^\ufeff/, '' ) ); continue; }
		if ( row.length !== names.length ) continue;
		const tree = CITIES[ city ]( Object.fromEntries( names.map( ( name, i ) => [ name, row[ i ] ] ) ) );
		if ( ! tree || ! ( tree.lat > s && tree.lat < n && tree.lon > w && tree.lon < e ) ) continue;
		// (Some are listed twice, by a borough and by who looks after its main roads.)
		const x = tileX( tree.lon ), y = tileY( tree.lat ), spot = `${ Math.round( x * 1000 ) },${ Math.round( y * 1000 ) }`;
		if ( seen.has( spot ) ) { twice ++; continue; }
		seen.add( spot );
		const kind = kindOf( tree.kind ), key = `${ Math.floor( x ) }-${ Math.floor( y ) }`;
		if ( ! tiles.has( key ) ) tiles.set( key, [] );
		tiles.get( key ).push( { x: x % 1, y: y % 1, kind, height: Math.max( 3, Math.min( LOW[ kind ] ?? 26, tree.tall || 7 ) ) } );
		kinds[ kind ] = ( kinds[ kind ] ?? 0 ) + 1;
		count ++;

	}

	const out = join( REPO, 'drive/public/cities/trees', city ), has = {};
	if ( existsSync( out ) ) for ( const file of readdirSync( out ) ) if ( /^\d+-\d+\.bin$/.test( file ) ) rmSync( join( out, file ) );
	mkdirSync( out, { recursive: true } );
	let bytes = 0, most = 0;
	for ( const [ key, trees ] of [ ...tiles ].sort() ) {

		if ( trees.length < 10 ) continue;
		const packed = packStreets( { trees }, 2 );
		if ( unpackStreets( packed ).trees.length !== trees.length ) throw new Error( key );
		writeFileSync( join( out, `${ key }.bin` ), packed );
		bytes += packed.length; most = Math.max( most, packed.length );
		const [ x, y ] = key.split( '-' ).map( Number );
		( has[ x ] ??= [] ).push( y );

	}

	writeFileSync( join( REPO, `src/drive-app/city/looks/${ city }-trees.js` ), `// Written by scripts/street-trees/make.mjs: the map tiles (zoom 14, by x) there are listed street trees for (listed-trees.js).\nexport default ${ JSON.stringify( has ) };\n` );
	console.log( city, count, 'trees,', twice, 'listed twice,', Object.values( has ).flat().length, 'files,', ( bytes / 1e6 ).toFixed( 2 ), 'MB, the biggest', most, JSON.stringify( kinds ) );

}
