// The standard pieces of the ready-made cities (make-pieces.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SHAPES } from '../src/drive-app/city/worship.js';

const read = name => JSON.parse( readFileSync( new URL( `../drive/public/cities/${ name }.json`, import.meta.url ) ) );

for ( const id of [ 'vancouver', 'losangeles' ] ) {

	const city = read( id );

	test( `${ id }: every church's things are on a building of the city's, and all of them are drawn`, () => {

		assert.ok( city.worship.list.length > 10 );
		const rings = new Set( city.buildings.map( b => b[ 0 ].join() ) );
		for ( const [ ring ] of city.worship.list ) assert.ok( rings.has( ring.join() ) );
		for ( const shape of city.worship.shapes ) assert.ok( SHAPES.includes?.( shape ) ?? shape in SHAPES, shape );
		assert.ok( city.buildings.every( b => city.styles[ b[ 4 ] ] ) );
		// (To begin again from, when its buildings are remade.)
		const { was } = JSON.parse( readFileSync( new URL( `./data/${ id }-churches.json`, import.meta.url ) ) );
		assert.ok( was.length >= city.worship.list.length );

	} );

	test( `${ id }: its gates are by its lanes, and its wires run from pylon to pylon`, () => {

		const near = ( x, y ) => city.roads.some( ( [ line, width ] ) => { for ( let i = 0; i + 3 < line.length; i += 2 ) { const dx = line[ i + 2 ] - line[ i ], dy = line[ i + 3 ] - line[ i + 1 ], t = Math.max( 0, Math.min( 1, ( ( x - line[ i ] ) * dx + ( y - line[ i + 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); if ( Math.hypot( line[ i ] + dx * t - x, line[ i + 1 ] + dy * t - y ) < width * 5 + 12 ) return true; } return false; } );
		assert.ok( city.gates.length > 5 && city.gates.every( g => near( g[ 1 ], g[ 2 ] ) ) );
		if ( city.power ) assert.ok( city.power.spans.every( s => s.length === 8 && Math.hypot( s[ 0 ] - s[ 4 ], s[ 1 ] - s[ 5 ] ) < 9000 ) );

	} );

	test( `${ id }: running tracks among its pitches`, () => {

		const { pitches } = read( `${ id }.extras` );
		assert.ok( pitches.filter( p => p[ 5 ] === 'track' ).length > 0 );

	} );

}
