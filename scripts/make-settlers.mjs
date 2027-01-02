// A sewage works' tanks in a ready-made city (Vancouver, Los Angeles), which a place built on the spot finds for itself (place.js): kept in
// its plan as `settlers` (settlers-plan.js's settlerOf), and the ground under them made land again, not the ponds the map's waters were.
//   node scripts/make-settlers.mjs [vancouver|losangeles] [--dry]
// Run again after its ground is remade.
import { readFileSync, writeFileSync } from 'node:fs';
import { settlerOf } from '../src/drive-app/city/settlers-plan.js';
import { openCity } from './ready-map.mjs';

const id = process.argv.slice( 2 ).find( a => ! a.startsWith( '-' ) ) ?? 'vancouver', { city, mapped, here, modelled, save } = openCity( id );
const { columns, rows, spacing, west, north, kinds, file } = city.ground, path = new URL( `../drive/public/cities/${ file }`, import.meta.url ), bytes = readFileSync( path ), from = columns * rows * 2, lake = kinds.indexOf( 'lake' ), land = kinds.indexOf( 'land' );
const list = [];
let dried = 0;
for ( const [ , ring ] of await mapped( 'base', 'water', 13, ( p, type ) => type === 3 && p.class === 'wastewater' ) ) {

	const tank = settlerOf( ring );
	if ( ! tank ) continue;
	const x = tank[ 0 ] / 10, y = tank[ 1 ] / 10, turn = ( tank[ 4 ] ?? 0 ) / 100, ux = Math.sin( turn ), uy = Math.cos( turn ), l = tank[ 2 ] / 10 + 12, s = ( tank[ 3 ] ?? tank[ 2 ] ) / 10 + 12;
	if ( ! here( x, y ) || modelled( x, y ) ) continue;
	list.push( tank );
	for ( let r = Math.max( 0, Math.floor( ( north - y - l - s ) / spacing ) ); r <= Math.min( rows - 1, ( north - y + l + s ) / spacing ); r ++ ) for ( let c = Math.max( 0, Math.floor( ( x - l - s - west ) / spacing ) ); c <= Math.min( columns - 1, ( x + l + s - west ) / spacing ); c ++ ) {

		const dx = west + c * spacing - x, dy = north - r * spacing - y, i = from + r * columns + c;
		if ( bytes[ i ] === lake && Math.abs( dx * ux + dy * uy ) < l && Math.abs( dx * uy - dy * ux ) < s ) { bytes[ i ] = land; dried ++; }

	}

}
console.log( `${ id }: ${ list.length } tanks, ${ dried } spots of pond made land`, JSON.stringify( list ) );
if ( ! process.argv.includes( '--dry' ) && ( list.length || city.settlers ) ) { if ( list.length ) city.settlers = list; else delete city.settlers; save(); if ( dried ) writeFileSync( path, bytes ); }
process.exit( 0 );
