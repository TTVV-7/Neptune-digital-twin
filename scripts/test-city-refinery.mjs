// City Drive's oil refineries (src/drive-app/city/refinery-plan.js and refinery.js): node --test scripts/test-city-refinery.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { drumOf, isOilYard, isRefinery, planRefineries, UNITS } from '../src/drive-app/city/refinery-plan.js';
import { planTankers } from '../src/drive-app/city/tankers-plan.js';
import { buildWorks } from '../src/drive-app/city/works.js';
import { REFINERY } from '../src/drive-app/city/refinery.js';

const square = ( x, y, w, l = w ) => [ [ x - w / 2, y - l / 2 ], [ x + w / 2, y - l / 2 ], [ x + w / 2, y + l / 2 ], [ x - w / 2, y + l / 2 ] ];
const corners = ( { kind, x, y, heading } ) => { const [ long, broad ] = UNITS[ kind ], s = Math.sin( heading ), c = Math.cos( heading ), out = []; for ( let a = - 1; a <= 1; a += 0.25 ) for ( let b = - 1; b <= 1; b += 0.25 ) out.push( [ x + s * a * long / 2 + c * b * broad / 2, y + c * a * long / 2 - s * b * broad / 2 ] ); return out; };

test( 'a refinery is known by the map\'s word or its name; a sugar works, a shop called after one or a tank farm isn\'t one', () => {

	const is = ( name, tags = {}, kind = 'industrial' ) => isRefinery( { class: kind, '@name': name, source_tags: JSON.stringify( tags ) } );
	assert.ok( is( 'Burnaby Refinery', { industrial: 'oil' } ) );
	assert.ok( is( '', { industrial: 'refinery' } ) );
	assert.ok( is( 'Raffinerie de Donges' ) );
	assert.ok( ! is( 'Refinery Row', {}, 'retail' ) );
	assert.ok( ! is( 'Rogers Sugar Refinery' ) );
	assert.ok( ! is( 'Westridge Marine Terminal', { industrial: 'oil' } ) );
	assert.ok( ! isRefinery( { class: 'industrial', source_tags: 'not json' } ) );
	assert.ok( isOilYard( { class: 'industrial', '@name': 'Westridge Marine Terminal', source_tags: '{"industrial":"oil"}' } ) );
	const ring = n => Array.from( { length: n }, ( _, i ) => [ 9 + 12 * Math.cos( i / n * 2 * Math.PI ), 12 * Math.sin( i / n * 2 * Math.PI ) ] );
	assert.ok( Math.abs( drumOf( ring( 12 ), 432 ) - 12 ) < 0.01 );
	assert.ok( drumOf( ring( 6 ), 374 ) > 11 );
	assert.equal( drumOf( square( 0, 0, 20 ), 400 ), 0 );

} );

test( 'its units keep off roads, tanks, water and buildings with a name, and apart', () => {

	const lines = [ [ [ - 400, 0 ], [ 400, 0 ] ], [ [ 0, - 400 ], [ 0, 400 ] ] ], tanks = [ [ 120, 120, 25 ], [ - 150, - 90, 18 ] ], named = { ring: square( - 120, 120, 40 ), area: 1600, plain: false };
	const { units, gone } = planRefineries( [ square( 0, 0, 700 ) ], { half: 480, lines, tanks, buildings: [ named ], free: x => x > - 300 } );
	assert.ok( units.length > 6 && units.length < 15, `${ units.length } units` );
	assert.deepEqual( gone, [] );
	assert.equal( units.filter( u => u.kind === 'flare' ).length, 1 );
	for ( const u of units ) for ( const [ x, y ] of corners( u ) ) {

		assert.ok( Math.abs( x ) > 4 && Math.abs( y ) > 4, 'on a road' );
		assert.ok( x > - 304, 'in the water' );
		for ( const [ a, b, r ] of tanks ) assert.ok( Math.hypot( x - a, y - b ) > r, 'in a tank' );
		assert.ok( ! ( Math.abs( x + 120 ) < 20 && Math.abs( y - 120 ) < 20 ), 'in a building' );

	}

	for ( const a of units ) for ( const b of units ) if ( a !== b ) assert.ok( Math.hypot( a.x - b.x, a.y - b.y ) > ( UNITS[ a.kind ][ 1 ] + UNITS[ b.kind ][ 1 ] ) / 2 );

} );

test( 'they line up with its streets, and stand first where the map has a nameless block', () => {

	const t = 0.4, lines = [ [ [ - 300 * Math.sin( t ), - 300 * Math.cos( t ) ], [ 300 * Math.sin( t ), 300 * Math.cos( t ) ] ] ], block = { ring: square( 130, - 60, 34 ), area: 1156, plain: true };
	const { units, gone } = planRefineries( [ square( 0, 0, 500 ) ], { half: 480, lines, buildings: [ block ] } );
	assert.deepEqual( gone, [ block ] );
	for ( const u of units ) assert.ok( Math.abs( Math.sin( 2 * ( u.heading - t ) ) ) < 0.01 );
	assert.deepEqual( planRefineries( [ square( 0, 0, 90 ) ], { half: 480 } ).units, [] );

} );

test( 'what is drawn stays on its own ground, lit at night, and within its share of triangles', () => {

	for ( const kind of Object.keys( UNITS ) ) {

		const [ , , shape, lamps ] = REFINERY[ kind ](), p = shape.attributes.position;
		assert.ok( p.count / 3 < 10500, `${ kind }: ${ p.count / 3 }` );
		for ( let i = 0; i < p.count; i ++ ) assert.ok( Math.abs( p.getX( i ) ) < UNITS[ kind ][ 1 ] / 2 + 3 && Math.abs( p.getZ( i ) ) < UNITS[ kind ][ 0 ] / 2 + 3 && Number.isFinite( p.getY( i ) ), kind );
		assert.ok( lamps.length );

	}

	const { group, count } = buildWorks( [ [ 'crude', 100, 200, 1, 46, 3, 157 ], [ 'flare', 900, 200, 1, 78, 3, 0 ] ], () => 5 );
	assert.deepEqual( count, { crude: 1, flare: 1 } );
	assert.equal( group.children.length, 4 );

} );

test( 'a tanker lies at a pier by an oil yard: clear of the shore, of piers and of the next one', () => {

	const yard = square( 0, - 300, 400, 200 ), wet = ( x, y ) => y > - 180, sea = { half: 480, wet };
	const jetty = { ring: true, points: [ [ - 4, - 190 ], [ 4, - 190 ], [ 4, 20 ], [ 40, 20 ], [ 40, 34 ], [ - 40, 34 ], [ - 40, 20 ], [ - 4, 20 ] ] };
	const ships = planTankers( [ yard ], [ jetty ], sea );
	assert.ok( ships.length >= 1 );
	const front = ships.find( s => Math.abs( s.at[ 1 ] - 58 ) < 1 );
	assert.ok( front && Math.abs( front.at[ 0 ] ) < 1 && Math.abs( Math.sin( ( front.heading - 90 ) * Math.PI / 180 ) ) < 0.01, 'alongside its head' );
	for ( const s of ships ) assert.ok( s.at[ 1 ] > - 180 + s.size[ 0 ] / 2 );
	assert.equal( planTankers( [], [ jetty ], sea ).length, 0 );
	assert.equal( planTankers( [ square( 0, - 1600, 400 ) ], [ jetty ], sea ).length, 0, 'no yard near' );
	assert.equal( planTankers( [ yard ], [ jetty ], { half: 480, wet: ( x, y ) => wet( x, y ) && y < 70 } ).filter( s => s.at[ 1 ] > 30 ).length, 0, 'no room' );
	assert.equal( planTankers( [ yard ], [ jetty ], { ...sea, free: () => false } ).length, 0, 'a landmark has the place' );

} );

test( 'loading arms stand beside each tanker, reaching over her rail', () => {

	const yard = square( 0, - 300, 400, 200 ), arms = [];
	const jetty = { ring: true, points: [ [ - 4, - 190 ], [ 4, - 190 ], [ 4, 20 ], [ 40, 20 ], [ 40, 34 ], [ - 40, 34 ], [ - 40, 20 ], [ - 4, 20 ] ] };
	const ships = planTankers( [ yard ], [ jetty ], { half: 480, wet: ( x, y ) => y > - 180, arms } );
	assert.equal( arms.length, ships.length );
	for ( const [ i, [ x, y, h ] ] of arms.entries() ) {

		// (The model's x is to the left of its heading: out over the ship.)
		const { at, size, heading } = ships[ i ], t = heading * Math.PI / 180, tip = [ x - Math.cos( h ) * 7.3, y + Math.sin( h ) * 7.3 ], off = q => Math.abs( ( q[ 0 ] - at[ 0 ] ) * Math.cos( t ) - ( q[ 1 ] - at[ 1 ] ) * Math.sin( t ) );
		assert.ok( off( [ x, y ] ) > size[ 0 ] / 2 && off( tip ) < size[ 0 ] / 2, 'the foot clear of her, the tips over her deck' );

	}

	const [ , , shape, lamps ] = REFINERY.arms();
	assert.ok( shape.attributes.position.count / 3 < 3000 && lamps.length );
	const { group } = buildWorks( [ [ 'arms', 0, 0, 1, 25, 0, 0 ] ], () => - 14 );
	group.children[ 0 ].geometry.computeBoundingBox();
	assert.ok( group.children.length === 2 );

} );
