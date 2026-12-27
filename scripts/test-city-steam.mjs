// Steam off the roofs on a cold day (steam.js): when it's cold enough, and a square's puffs in one mesh each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { coldness, Steam } from '../src/drive-app/city/steam.js';

const on = month => new Date( 2027, month, 15 );

test( 'cold in the winter of the hemisphere the place is in, never near the equator', () => {

	assert.equal( coldness( 49.28, on( 0 ) ), 1 );
	assert.equal( coldness( 49.28, on( 6 ) ), 0 );
	assert.equal( coldness( - 45, on( 6 ) ), 1 * ( 13 / 14 ) );
	assert.equal( coldness( - 45, on( 0 ) ), 0 );
	for ( let month = 0; month < 12; month ++ ) assert.equal( coldness( 1.35, on( month ) ), 0 );

} );

test( 'each square\'s sources are one mesh of puffs, out of shadows and tunnel cuts', () => {

	const steam = new Steam(), group = { list: [], add( m ) { this.list.push( m ); } }, cells = [];
	steam.add( 10, 20, 10, 1, 0.2 );
	steam.add( 30, 25, 30, 0.7, 0.9 );
	steam.add( 500, 8, - 500, 1, 0.4 );
	steam.build( group, cells );
	assert.equal( steam.sources, 3 );
	assert.equal( group.list.length, 2 );
	assert.deepEqual( group.list.map( m => m.geometry.instanceCount ), [ 14, 7 ] );
	assert.equal( group.list[ 0 ].geometry.boundingSphere.containsPoint( { x: - 10, y: 24, z: 10, distanceToSquared( c ) { return ( this.x - c.x ) ** 2 + ( this.y - c.y ) ** 2 + ( this.z - c.z ) ** 2; } } ), true );
	assert.ok( group.list.every( m => m.userData.flat && m.userData.clear && ! m.visible ) );
	assert.ok( cells.every( c => c.steam && c.range > 0 ) );

} );
