// npm run test:city-insides: what's inside the buildings the Workshop's ram goes into
// (src/drive-app/city/inside-plan.js, inside-kit.js), in node: every sort of building has a plan that keeps
// inside its walls and off the street, no bigger than a phone can hold, and every thing in it can be knocked
// over, is counted, and is on the board's list.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insideRing, KINDS, kindOf, MOST, planInside } from '../src/drive-app/city/inside-plan.js';
import { shapeOf, STRETCHED, THINGS } from '../src/drive-app/city/inside-kit.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { MATERIALS, givenBy } from '../src/drive-app/city/workshop-rules.js';
import { CITY_HITS } from '../src/drive-app/city-board.js';

const box = ( w, h ) => [ [ 0, 0 ], [ w, 0 ], [ w, h ], [ 0, h ] ].map( ( [ x, y ] ) => ( { x, y } ) );
const el = [ [ 0, 0 ], [ 30, 0 ], [ 30, 12 ], [ 12, 12 ], [ 12, 28 ], [ 0, 28 ] ].map( ( [ x, y ] ) => ( { x, y } ) );
const turned = ( p, a ) => p.map( ( { x, y } ) => ( { x: x * Math.cos( a ) - y * Math.sin( a ) + 900, y: x * Math.sin( a ) + y * Math.cos( a ) - 400 } ) );
const SORTS = {
	home: { p: box( 12, 10 ), area: 120, house: true }, office: { p: turned( box( 60, 40 ), 0.5 ), area: 2400, style: 'glass_blue', top: 80 },
	shop: { p: turned( box( 14, 20 ), 1.1 ), area: 280, style: 'shopfront' }, store: { p: box( 80, 60 ), area: 4800, top: 8 },
	warehouse: { p: box( 40, 60 ), area: 2400, style: 'industrial' }, parkade: { p: box( 50, 40 ), area: 2000, parkade: true },
};

test( 'each sort of building gets the rooms and things of its sort', () => {

	for ( const [ kind, f ] of Object.entries( SORTS ) ) {

		assert.equal( kindOf( f ), kind );
		const plan = planInside( { index: 4, foot: 0, ...f } );
		assert.equal( plan.kind, kind );
		assert.ok( plan.things.length > 3, `${ kind }: ${ plan.things.length } things` );
		assert.ok( ! KINDS[ kind ].rooms || kind === 'shop' || plan.walls.length > 4, `${ kind }: ${ plan.walls.length } panels` );

	}

} );

test( 'it all stands inside the walls, off the street, and is the same each time', () => {

	for ( const p of [ el, turned( el, 0.7 ), box( 9, 7 ), box( 200, 150 ) ] ) for ( const style of [ 'brick', 'glass_blue', 'shopfront', 'industrial' ] ) {

		const free = ( x, y ) => Math.abs( x + y - 20 ) > 3, f = { index: 12, foot: 0, top: 30, area: 500, style, p };
		const plan = planInside( f, { free } );
		for ( const [ x, y ] of [ ...plan.walls, ...plan.things.map( t => t.slice( 1 ) ) ] ) assert.ok( insideRing( p, x, y ) && free( x, y ), `${ style } ${ x },${ y }` );
		assert.deepEqual( planInside( f, { free } ), plan );
		for ( const size of [ 'small', 'large' ] ) { const { walls, things } = planInside( f, { most: MOST[ size ] } ); assert.ok( walls.length + things.length > 2, `${ style } ${ size }: something` ); assert.ok( walls.length + things.length <= MOST[ size ], `${ style } ${ size }: ${ walls.length } + ${ things.length }` ); }

	}

} );

test( 'everything there can be hit, counted, and kept on the board', () => {

	const names = [ ...THINGS ];
	assert.ok( names.length > 30 );
	for ( const name of names ) {

		const geometry = shapeOf( name ), hit = SMASH[ `in-${ name }` ];
		assert.ok( geometry.attributes.position.count > 0 && geometry.attributes.color, name );
		geometry.computeBoundingBox();
		assert.ok( geometry.boundingBox.min.y > - 0.02 && geometry.boundingBox.max.y < 3.5, name );
		if ( STRETCHED.has( name ) ) assert.ok( Math.abs( geometry.boundingBox.max.y - 1 ) < 0.01, name );
		assert.ok( hit, `${ name } can be hit` );
		assert.ok( CITY_HITS.has( hit[ 0 ] ), `${ hit[ 0 ] } is on the board's list` );
		// (From 100 points a hit hurts the car.)
		assert.ok( hit[ 1 ] < 100, name );
		const given = givenBy( hit[ 0 ] );
		assert.ok( ! given || MATERIALS.some( m => m.id === given[ 0 ] ), hit[ 0 ] );

	}

	const kinds = new Set( Object.values( SORTS ).flatMap( f => planInside( { index: 4, foot: 0, ...f } ).things.map( ( [ name ] ) => name ) ) );
	for ( const name of kinds ) assert.ok( names.includes( name ), `${ name } has a shape` );

} );
