// The marks made on photos.py's sheets (what each building's walls are) put together with what was measured, as records in looks/seen.json:
//   node scripts/new-york/join.mjs <sheets folder> <marks folder> [<more sheets> <their marks> ...]
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { STYLES } from '../make-looks.mjs';
import { buildings, spotOf } from './common.mjs';
import { GLASSES } from '../../src/drive-app/city/walls-names.js';

const given = process.argv.slice( 2 ), out = [], done = new Set(), HEX = /^#[0-9a-f]{6}$/i;
const mapped = new Map( buildings().map( b => [ b.id, b ] ) );
let missing = 0, skipped = 0;
for ( let i = 0; i < given.length; i += 2 ) for ( const file of readdirSync( given[ i ] ).filter( f => f.endsWith( '.json' ) ).sort() ) {

	const sheets = given[ i ], marks = given[ i + 1 ];
	if ( ! existsSync( join( marks, file ) ) ) { missing ++; continue; }
	let said = [];
	try { said = JSON.parse( readFileSync( join( marks, file ) ) ); } catch ( err ) { console.warn( file, err.message ); }
	for ( const b of JSON.parse( readFileSync( join( sheets, file ) ) ) ) {

		const m = said.find( v => v.n === b.n );
		if ( ! m || m.skip || done.has( b.id ) || ! mapped.get( b.id ) || mapped.get( b.id ).under ) { skipped ++; continue; }
		if ( ! STYLES.includes( m.style ) ) { console.warn( `${ file } ${ b.n }: no style ${ m.style }` ); continue; }
		const wall = HEX.test( m.wall ?? '' ) ? m.wall : b.measured?.lit ? b.measured.wall : null;
		const steps = Array.isArray( m.tiers ) && m.tiers.length > 1 && m.tiers.length < 6 && m.tiers.every( ( [ by, to ], i ) => by >= 0 && to > ( m.tiers[ i - 1 ]?.[ 1 ] ?? 0 ) && by >= ( m.tiers[ i - 1 ]?.[ 0 ] ?? 0 ) ) && m.tiers.at( - 1 )[ 1 ] === 1 ? m.tiers : null;
		if ( m.tiers && ! steps ) console.warn( `${ file } ${ b.n }: tiers ${ JSON.stringify( m.tiers ) }` );
		done.add( b.id );
		out.push( { id: b.id, ...b.name && { name: b.name }, at: spotOf( mapped.get( b.id ) ), style: m.style, ...wall && { wall: wall.toLowerCase() }, ...GLASSES[ m.glass ] && { glass: m.glass }, ...m.floor > 2.4 && m.floor < 9 && { floor: m.floor }, ...m.bay > 0.9 && m.bay < 12 && { bay: m.bay }, ...steps && { tiers: steps } } );

	}

}

writeFileSync( join( import.meta.dirname, 'looks', 'seen.json' ), `[\n${ out.map( r => JSON.stringify( r ) ).join( ',\n' ) }\n]\n` );
console.log( `${ out.length } buildings from photos, ${ skipped } with nothing to say, ${ missing } sheets not marked yet` );
