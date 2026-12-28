// The street's small things where the map has them (src/drive-app/city/kerb-finds-plan.js): node --test scripts/test-city-kerb-finds.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { armsOf, barredBy, facingOf, kindOf, planFinds, postOf, viewFrom } from '../src/drive-app/city/kerb-finds-plan.js';
import { wayTo } from '../src/drive-app/city/plots-plan.js';
import { kerbKit } from '../src/drive-app/city/kerb-kit.js';
import { SMASH } from '../src/drive-app/city/smash.js';
import { CITY_HITS } from '../src/drive-app/city-board.js';

const spot = ( x, y, kind, tags = {} ) => [ 1, [ x, y ], { class: kind, source_tags: JSON.stringify( tags ) } ];
const listOf = list => Array.from( { length: ( list?.length ?? 0 ) / 4 }, ( _, i ) => list.slice( i * 4, i * 4 + 4 ) );
const way = wayTo( [ [ [ - 2000, 0, 2000, 0 ], 8, 'street' ] ] );

test( 'What each spot is, by its tags', () => {

	assert.deepEqual( kindOf( { class: 'bicycle_parking', source_tags: '{"capacity":"12","covered":"yes"}' } ), { kind: 'rack', n: 6, covered: true } );
	assert.equal( kindOf( { class: 'vending_machine', source_tags: '{"vending":"drinks"}' } ).kind, 'drinks' );
	assert.equal( kindOf( { class: 'vending_machine', source_tags: '{"vending":"parking_tickets"}' } ).kind, 'meter' );
	assert.equal( kindOf( { class: 'vending_machine', source_tags: '{"vending":"cigarettes"}' } ), null );
	assert.equal( kindOf( { class: 'toilets', source_tags: '{"access":"customers"}' } ), null );
	assert.equal( kindOf( { class: 'recycling', source_tags: '{"recycling_type":"centre"}' } ), null );
	assert.equal( kindOf( { class: 'bicycle_parking', source_tags: '{"location":"underground"}' } ), null );
	assert.equal( kindOf( { class: 'bench' } ), null );
	assert.equal( kindOf( { class: 'recycling', source_tags: '{"recycling:glass_bottles":"yes"}' } ).colour, 0x2f7a4a );
	assert.equal( kindOf( { class: 'waste_disposal', source_tags: '{"recycling:organic":"yes"}' } ).colour, 0x7a5232 );
	assert.equal( kindOf( { class: 'waste_disposal' }, { americas: true } ).kind, 'dumpster' );

} );

test( 'a post box is its country\'s', () => {

	for ( const [ at, box, hex ] of [ [ [ 49.28, - 123.1 ], 'mailbox' ], [ [ 48.43, - 123.36 ], 'mailbox' ], [ [ 43.65, - 79.38 ], 'mailbox' ], [ [ 45.5, - 73.57 ], 'mailbox' ], [ [ 47.6, - 122.33 ], 'usmail' ], [ [ 40.7, - 74 ], 'usmail' ], [ [ 42.33, - 83.05 ], 'usmail' ], [ [ 51.5, - 0.1 ], 'pillarbox', 0xc2201f ], [ [ 53.35, - 6.26 ], 'pillarbox', 0x1f7a44 ], [ [ 52.5, 13.4 ], 'letterbox', 0xe8b818 ], [ [ 35.7, 139.7 ], 'letterbox', 0xc8281e ], [ [ 41.4, 2.17 ], 'letterbox', 0xe8b818 ], [ [ - 33.9, 151.2 ], 'letterbox', 0xc8281e ] ] ) {

		const got = postOf( ...at );
		assert.equal( got[ 0 ], box, at.join() );
		if ( hex ) assert.equal( got[ 1 ], hex, at.join() );

	}

} );

test( 'a rack has a hoop to every two bikes, in a row beside the street', () => {

	const plan = planFinds( [ spot( 0, 6, 'bicycle_parking', { capacity: '10' } ) ], { way, free: ( x, y ) => Math.abs( y ) > 4.4 } ), hoops = [ 'bikehoops', 'bikehoops2', 'barehoop' ].flatMap( name => listOf( plan.put[ name ] ) );
	assert.equal( hoops.length, 5 );
	assert.ok( hoops.every( q => q[ 1 ] === 60 ), JSON.stringify( hoops ) );
	const along = hoops.map( q => q[ 0 ] ).sort( ( a, b ) => a - b );
	assert.ok( along.every( ( v, i ) => ! i || v - along[ i - 1 ] >= 9 ), along.join() );
	assert.equal( plan.put.bikeroof, undefined );
	assert.ok( planFinds( [ spot( 0, 6, 'bicycle_parking', { capacity: '10', covered: 'yes' } ) ], { way } ).put.bikeroof.length );

} );

test( 'nothing stands in the street, in a building or in another thing', () => {

	const free = ( x, y ) => Math.abs( y ) > 4.4 && y < 9, plan = planFinds( [ spot( 0, 3.6, 'post_box' ), spot( 0, 5, 'waste_basket' ), spot( 0.1, 5, 'waste_basket' ), spot( 20, 0, 'post_box' ), spot( 40, 8.8, 'vending_machine', { vending: 'drinks' } ) ], { way, free, housed: ( x, y ) => y > 9 } );
	const all = Object.values( plan.put ).flatMap( listOf );
	assert.ok( all.every( q => free( q[ 0 ] / 10, q[ 1 ] / 10 ) ) );
	for ( const [ i, a ] of all.entries() ) for ( const b of all.slice( 0, i ) ) assert.ok( Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] ) > 5 );
	assert.equal( plan.kinds.post, 1 );	// (The one in the middle of the road isn't anywhere.)
	// (The drinks machine has its back to the wall north of it.)
	assert.ok( Math.abs( Math.cos( plan.put.drinks[ 2 ] / 100 ) + 1 ) < 0.01, `${ plan.put.drinks }` );

} );

test( 'bollards stand where they are, each of what the map says', () => {

	const plan = planFinds( [ ...[ 0, 1.5, 3, 4.5 ].map( x => spot( x, 0, 'bollard' ) ), spot( 0, 20, 'bollard', { material: 'stone' } ), spot( 0, 30, 'bollard', { bollard: 'removable' } ), spot( 40, 40, 'bollard' ), spot( 60, 0, 'block' ) ], { free: ( x, y ) => Math.hypot( x - 40, y - 40 ) > 3 } );
	assert.deepEqual( listOf( plan.put.steelpost ).map( q => q.slice( 0, 2 ) ), [ [ 0, 0 ], [ 15, 0 ], [ 30, 0 ], [ 45, 0 ] ] );
	assert.ok( plan.put.stonepost.length === 4 && plan.put.foldpost.length === 4 && plan.put.roadblock.length === 4 );
	assert.equal( plan.kinds.bollard, 6 );	// (The one in the middle of a street isn't stood on its kerb.)

} );

test( 'a viewpoint looks down the hill or over the water, or the way the map says, from behind a railing off the path', () => {

	const slope = { land: ( x, y ) => 40 + y * 0.2 }, one = tags => [ spot( 0, 0, 'viewpoint', tags ) ];
	const south = planFinds( one( {} ), slope ), [ rail ] = listOf( south.put.lookrail ), [ spy ] = listOf( south.put.spyglass );
	assert.ok( Math.abs( rail[ 2 ] - 314 ) < 2 && rail[ 1 ] < 0 && spy[ 1 ] > rail[ 1 ], `${ rail } ${ spy }` );
	assert.equal( planFinds( one( {} ), {} ), null );	// (Flat, with nothing said: nowhere to look.)
	assert.ok( Math.abs( listOf( planFinds( one( { direction: '90-270' } ), {} ).put.lookrail )[ 0 ][ 2 ] - 314 ) < 2 );
	assert.ok( Math.abs( listOf( planFinds( one( { direction: 'SE' } ), {} ).put.lookrail )[ 0 ][ 2 ] - 236 ) < 2 );
	assert.equal( planFinds( one( { level: '31', direction: '90' } ), {} ), null );
	assert.equal( viewFrom( 0, 0, { land: () => 2, wet: x => x > 30 } ) > 0, true );
	// (A path along the edge: the railing's past it.)
	const past = listOf( planFinds( one( {} ), { ...slope, trod: ( x, y ) => Math.abs( y ) < 2.4 } ).put.lookrail )[ 0 ];
	assert.ok( past[ 1 ] < - 24, `${ past }` );
	// (A wall there already: just the viewer, on this side of it.)
	const over = planFinds( one( {} ), { ...slope, barred: barredBy( [ 0, 100, 0, - 30, 157, 80 ] ) } );
	assert.ok( ! over.put.lookrail && over.put.spyglass[ 1 ] < 0 && over.put.spyglass[ 1 ] > - 27, JSON.stringify( over ) );
	assert.deepEqual( [ facingOf( '350-10' ), facingOf( '0-360' ), facingOf( 'all round' ), facingOf() ], [ 0, null, null, null ] );

} );

test( 'too many are thinned out all over, and every shape can be hit by a name the board knows', () => {

	const many = Array.from( { length: 4000 }, ( _, i ) => spot( ( i % 80 ) * 12.3, Math.floor( i / 80 ) * 13.7, 'bicycle_parking', { capacity: '8' } ) ), plan = planFinds( many, {} );
	const hoops = [ 'bikehoops', 'bikehoops2', 'barehoop' ].flatMap( name => listOf( plan.put[ name ] ) );
	assert.ok( hoops.length > 600 && hoops.length < 1300, `${ hoops.length }` );
	assert.ok( hoops.filter( q => q[ 1 ] > 3500 ).length > hoops.length * 0.3 );
	const kit = kerbKit();
	for ( const name of [ 'barehoop', 'bikeroof', 'scooter', 'ticketpost', 'parcels', 'bottlebank', 'dumpster', 'toiletbox', 'watertap', 'steelpost', 'runpole', 'runcircle', 'runsquare', 'rundiamond', 'rundiamonds', 'rundisc', 'ironpost', 'ironpostwhite', 'stonepost', 'foldpost', 'roadblock', 'boulder', 'trough', 'lookrail', 'spyglass', 'viewboard', 'mapboard', 'infohut', 'guidepost', 'fingerpost' ] ) {

		assert.ok( kit[ name ]?.attributes.color, name );
		kit[ name ].computeBoundingBox();
		assert.ok( Math.abs( kit[ name ].boundingBox.min.y ) < 0.05, `${ name } ${ kit[ name ].boundingBox.min.y }` );
		assert.ok( CITY_HITS.includes?.( SMASH[ name ][ 0 ] ) ?? CITY_HITS.has( SMASH[ name ][ 0 ] ), name );

	}

} );

test( "a board or a map is off the path, facing it: under a roof out in the country, a plain one in town", () => {

	const things = [ spot( 0, 0, 'information', { information: 'board', board_type: 'nature' } ), spot( 30, 0, 'information', { information: 'guidepost' } ), spot( 60, 0, 'information', { information: 'office' } ), spot( 90, 0, 'information', { information: 'map' } ) ];
	// (The path runs east, its paving up to 1 m either side of 1.5 m south of them.)
	const trod = ( x, y ) => Math.abs( y + 1.5 ) < 1, off = planFinds( things, { trod } ).put, town = planFinds( things, { trod, housed: ( x, y ) => y > 10 } ).put;
	assert.equal( listOf( off.infohut ).length, 2 );
	assert.equal( listOf( off.guidepost ).length, 1 );
	assert.ok( listOf( off.infohut ).every( ( [ , y, turn ] ) => ! trod( 0, y / 10 ) && Math.cos( turn / 100 ) < - 0.95 ) );
	assert.ok( listOf( town.mapboard ).length === 1 && listOf( town.viewboard ).length === 1 && ! town.infohut );
	assert.equal( new Set( [ [ 46.02, 7.75 ], [ 47.99, 7.85 ], [ 47.268, 11.39 ], [ 49.3, - 123.1 ] ].map( q => armsOf( ...q ) ) ).size, 4 );
	assert.ok( Math.cos( listOf( town.viewboard )[ 0 ][ 2 ] / 100 ) > 0.95 );

} );
