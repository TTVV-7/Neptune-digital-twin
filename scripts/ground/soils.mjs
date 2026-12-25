// Packs BC's soils for World Drive Build's ground layers (docs/ground.md): what each named soil is like, layer by
// layer down to about 1.5 m, from the province's Soil Name and Layer Files (Open Government Licence - Canada).
//   node scripts/ground/soils.mjs <work folder>
// downloads the two tables there (20 MB) and writes drive/public/ground/soils.json:
//   { "<symbol>": [ name, kind, drainage, water table, what stops roots, how it was laid down, over what,
//     [ [ top cm, bottom cm, horizon, texture, % sand, % silt, % clay, % stones, % organic carbon, cm an hour water sinks ], ... ] ] }
// A number that isn't given is null. The symbols are what a soil area's SOILSYM_1 to _3 say.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FROM = 'https://catalogue.data.gov.bc.ca/dataset/a3bc4cd3-0f1b-4a2f-bd88-76f821756d10/resource';
const NAMES = '4ebfe094-ce49-4cc5-869a-b9ee6bec5429/download/bcsnfsoilnamefile.csv';
const LAYERS = '3ac4b7ff-41a1-4270-9c01-6eeb52ee08b6/download/bcslfsoillayerfile.csv';

const work = process.argv[ 2 ];
if ( ! work ) throw new Error( 'node scripts/ground/soils.mjs <work folder>' );
mkdirSync( work, { recursive: true } );

async function table( path ) {

	const file = join( work, path.split( '/' ).at( - 1 ) );
	if ( ! existsSync( file ) ) {

		const res = await fetch( `${ FROM }/${ path }` );
		if ( ! res.ok ) throw new Error( `${ path } answered ${ res.status }` );
		writeFileSync( file, Buffer.from( await res.arrayBuffer() ) );

	}

	const [ head, ...rows ] = parse( readFileSync( file, 'utf8' ).replace( /^\ufeff/, '' ) );
	return rows.filter( row => row.length === head.length ).map( row => Object.fromEntries( head.map( ( name, k ) => [ name, row[ k ].trim() ] ) ) );

}

function parse( text ) {

	const rows = [ [] ];
	for ( const [ , quoted, plain, end ] of text.matchAll( /(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|$)/g ) ) {

		rows.at( - 1 ).push( quoted?.replaceAll( '""', '"' ) ?? plain );
		if ( end !== ',' ) rows.push( [] );

	}

	return rows.filter( row => row.length > 1 );

}

const word = v => v === '-' || v === '<Null>' ? '' : v;
// (-9 is their "not known".)
const number = ( v, places = 0 ) => v === '' || Number( v ) < 0 || ! Number.isFinite( Number( v ) ) ? null : Number( Number( v ).toFixed( places ) );

const soils = {};
for ( const r of await table( NAMES ) ) soils[ r.Soil_Symbo ] ??= [ title( r.SOILNAME ), word( r.KIND ), word( r.DRAINAGE ).toUpperCase(), word( r.WATERTBL ), word( r.RESTR_TYPE ), word( r.MDEP1 ), word( r.MDEP2 ), [] ];
const seen = new Set();
for ( const r of await table( LAYERS ) ) {

	const key = r.PRIMARYKEY || `${ r.SOIL_ID } ${ r.LAYER_NO }`, soil = soils[ r.Soil_Symbo ];
	const top = number( r.UDEPTH ), bottom = number( r.LDEPTH );
	if ( ! soil || seen.has( key ) || top === null || bottom === null || bottom <= top ) continue;
	seen.add( key );
	soil[ 7 ].push( [ top, bottom, word( r.HZN_MAS ), word( r.TEXTURE ), number( r.TSAND ), number( r.TSILT ), number( r.TCLAY ), number( r.COFRAG ), number( r.ORGCARB, 1 ), number( r.KSAT, 2 ) ] );

}

for ( const soil of Object.values( soils ) ) soil[ 7 ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
mkdirSync( 'drive/public/ground', { recursive: true } );
const out = JSON.stringify( soils );
writeFileSync( 'drive/public/ground/soils.json', out );
console.log( Object.keys( soils ).length, 'soils,', Object.values( soils ).filter( s => s[ 7 ].length ).length, 'with layers,', Math.round( out.length / 1024 ), 'KB' );

function title( name ) {

	return name.toLowerCase().replace( /(^|[\s\-/(])([a-z])/g, ( _, a, b ) => a + b.toUpperCase() );

}
