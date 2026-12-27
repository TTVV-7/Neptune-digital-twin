// City Drive's container docks (docks-plan.js): which ground is one, where its quay is, and what stands along it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isContainerDock, levelDocks, planDocks } from '../src/drive-app/city/docks-plan.js';
import { frame } from '../src/drive-app/city/district.js';
import { ICONS } from '../src/drive-app/city/landmarks.js';
import { Vector2 } from 'three';

const ground = ( tags, name = '', cls = 'industrial', id = 'a' ) => ( { id, class: cls, '@name': name, source_tags: JSON.stringify( tags ) } );

test( 'a dock is told from what the map says of it, and a depot or a coal dock is not one', () => {

	assert.ok( isContainerDock( ground( { man_made: 'container_terminal' } ) ) );
	assert.ok( isContainerDock( ground( { industrial: 'port', cargo: 'container' }, 'Brani Terminal' ) ) );
	assert.ok( isContainerDock( ground( { industrial: 'port' }, 'Pasir Panjang Container Terminal' ) ) );
	assert.ok( isContainerDock( ground( {}, 'Hutchison ECT Delta Terminal' ) ) );
	assert.ok( ! isContainerDock( ground( { depot: 'container', industrial: 'depot', cargo: 'container' } ) ) );
	assert.ok( ! isContainerDock( ground( { industrial: 'port', cargo: 'dry bulk' }, 'Ocean Terminals' ) ) );
	assert.ok( ! isContainerDock( ground( {}, 'Projects Division Workshop' ) ) );
	assert.ok( ! isContainerDock( ground( {}, 'Container Store', 'retail' ) ) );

} );

// A dock 900 m long and 400 deep, turned 30 degrees, with the sea along one long side; mapped either way round, and 12 m short of the water.
const turn = Math.PI / 6, at = ( u, v ) => [ u * Math.cos( turn ) - v * Math.sin( turn ), u * Math.sin( turn ) + v * Math.cos( turn ) ];
const out = ( x, y ) => - x * Math.sin( turn ) + y * Math.cos( turn ), wet = ( x, y ) => out( x, y ) > 212;
const ring = [ at( - 450, - 200 ), at( 450, - 200 ), at( 450, 200 ), at( - 450, 200 ) ], tags = ground( { man_made: 'container_terminal' } );

test( 'its quay is found on the side the water is, cranes on land and ships afloat, whichever way round it was mapped', () => {

	for ( const one of [ ring, [ ...ring ].reverse() ] ) {

		const { industrial, cranes, docks } = planDocks( [ [ 3, one, tags ] ], { half: 1000, wet } );
		assert.equal( docks.length, 1 );
		assert.equal( industrial.length, 1 );
		assert.equal( cranes.length, 1 );
		const [ dock ] = docks, way = dock.heading * Math.PI / 180, spot = ( x, z ) => [ dock.at[ 0 ] + x * Math.sin( way ) + z * Math.cos( way ), dock.at[ 1 ] + x * Math.cos( way ) - z * Math.sin( way ) ];
		assert.ok( Math.abs( out( ...dock.at ) - 212 ) < 4, `the quay's edge at ${ out( ...dock.at ) }` );
		assert.ok( dock.size[ 1 ] > 820 && dock.size[ 1 ] < 920 );
		const kinds = dock.parts.map( p => p[ 0 ] );
		assert.ok( kinds.filter( id => /crane/.test( id ) ).length >= 5 );
		assert.ok( kinds.some( id => /ship/.test( id ) ) );
		for ( const [ id, x, z ] of dock.parts ) { assert.ok( ICONS.includes( id ), id ); assert.equal( wet( ...spot( x, z ) ), /ship/.test( id ), `${ id } at ${ x }` ); }
		// The rows run along the quay, and the rails are a crane's (district.js keeps stacks off them).
		assert.ok( Math.abs( Math.sin( industrial[ 0 ][ 2 ] - turn ) ) < 0.02 );
		const rails = frame( Array.from( { length: 4 }, ( _, i ) => new Vector2( cranes[ 0 ][ i * 2 ] / 10, cranes[ 0 ][ i * 2 + 1 ] / 10 ) ) );
		assert.ok( rails.v1 - rails.v0 < 42 && rails.u1 - rails.u0 > 60 );

	}

} );

test( 'cranes stand clear of one another, and a square has only so many', () => {

	const uses = Array.from( { length: 6 }, ( _, i ) => [ 3, ring.map( ( [ x, y ] ) => [ x + i * 3000, y ] ), ground( { man_made: 'container_terminal' }, '', 'industrial', `d${ i }` ) ] );
	const { docks } = planDocks( uses, { half: 20000, wet: ( x, y ) => { const i = Math.round( x / 3000 ); return wet( x - i * 3000, y ); } } );
	assert.equal( docks.length, 6 );
	let all = 0;
	for ( const dock of docks ) { const xs = dock.parts.filter( p => /crane/.test( p[ 0 ] ) ).map( p => p[ 1 ] ).sort( ( a, b ) => a - b ); all += xs.length; assert.ok( xs.length >= 2 ); for ( let i = 1; i < xs.length; i ++ ) assert.ok( xs[ i ] - xs[ i - 1 ] > 27, xs.join() ); }
	assert.ok( all <= 24 );

} );

test( 'a dock inland, or where a landmark has its own, has stacks and no cranes', () => {

	const dry = planDocks( [ [ 3, ring, tags ] ], { half: 1000, wet: () => false } );
	assert.equal( dry.docks.length, 0 );
	assert.equal( dry.industrial.length, 1 );
	assert.equal( planDocks( [ [ 3, ring, tags ] ], { half: 1000, wet, free: () => false } ).docks.length, 0 );

} );

test( 'a port\'s ground round its docks counts once', () => {

	const round = [ at( - 700, - 500 ), at( 700, - 500 ), at( 700, 200 ), at( - 700, 200 ) ];
	const { industrial, docks } = planDocks( [ [ 3, round, ground( { industrial: 'port', cargo: 'container' }, '', 'industrial', 'b' ) ], [ 3, ring, tags ] ], { half: 1000, wet } );
	assert.equal( industrial.length, 1 );
	assert.equal( docks.length, 1 );

} );

test( 'its ground is made level at the quay\'s height, the hills of its stacks gone, and runs out to the land round it', () => {

	const spacing = 20, half = 800, columns = 81, rows = 81, spot = i => [ i % columns * spacing - half, half - Math.floor( i / columns ) * spacing ];
	const lie = Array.from( { length: columns * rows }, ( _, i ) => wet( ...spot( i ) ) ? - 4 : 6 + 5 * Math.sin( i * 1.7 ) ), heights = [ ...lie ];
	const { grounds } = planDocks( [ [ 3, ring, tags ] ], { half, wet } );
	assert.ok( levelDocks( grounds, { heights, columns, rows, spacing, half, wet: i => wet( ...spot( i ) ) } ) > 800 );
	for ( let i = 0; i < heights.length; i ++ ) {

		const [ x, y ] = spot( i ), u = x * Math.cos( turn ) + y * Math.sin( turn ), v = out( x, y );
		if ( Math.abs( u ) < 440 && Math.abs( v ) < 195 ) assert.ok( Math.abs( heights[ i ] - 3.5 ) < 1e-6 );
		else if ( wet( x, y ) || Math.abs( u ) > 530 || v < - 270 ) assert.equal( heights[ i ], lie[ i ] );

	}

} );
