// npm run test:drive-tile-memory: what one of Google's tiles lets go of once it's drawn (tile-memory.js),
// and the game's page closed by the browser coming back to where it was, and counted (last-page.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Mesh, MeshBasicMaterial, Texture } from 'three';

globalThis.ImageBitmap = class {

	constructor( width ) { this.width = this.height = width; this.shut = false; }
	close() { this.shut = true; this.width = this.height = 0; }

};
const { SMALL, lightenTile, spend } = await import( '../src/drive-app/tile-memory.js' );
const { keepSpot, lastSpot, countKill } = await import( '../src/drive-app/city/hold-up.js' );
const { CRASHED_AT, METRICS } = await import( '../src/drive-app/stats-protocol.js' );

test( 'a tile\'s picture is swapped for a small one, once it\'s been sent to the graphics card', async () => {

	const big = new ImageBitmap( 512 ), map = new Texture( big );
	map.needsUpdate = true;
	const { version } = map;
	spend( map, async () => new ImageBitmap( SMALL ) );
	assert.equal( map.image, big );
	assert.equal( big.shut, false );
	await map.onUpdate( map );
	assert.equal( big.shut, true );
	assert.equal( map.image.width, SMALL );
	assert.equal( map.version, version, 'not sent again' );
	assert.equal( map.onUpdate, null );

} );

test( 'a tile gone while the copy\'s made leaves nothing open; a copy that can\'t be made leaves the picture', async () => {

	const copy = new ImageBitmap( SMALL ), map = new Texture( new ImageBitmap( 512 ) );
	spend( map, async () => { map.dispose(); return copy; } );
	await map.onUpdate( map );
	assert.equal( copy.shut, true );
	const big = new ImageBitmap( 512 ), kept = new Texture( big );
	spend( kept, async () => { throw new Error( 'no' ); } );
	await kept.onUpdate( kept );
	assert.equal( kept.image, big );
	assert.equal( big.shut, false );

} );

test( 'a tile lets go of the file it came in, not of its credits', () => {

	const scene = new Group().add( new Mesh( undefined, new MeshBasicMaterial() ) );
	const metadata = { parser: { json: {} }, asset: { copyright: 'Google' } };
	lightenTile( { scene, tile: { engineData: { metadata } } } );
	assert.deepEqual( metadata, { parser: null, asset: { copyright: 'Google' } } );
	lightenTile( { scene, tile: { engineData: { metadata: null } } } );

} );

test( 'the game\'s last page and City Drive\'s are kept apart in a tab', async () => {

	const kept = new Map(), storage = { getItem: k => kept.get( k ) ?? null, setItem: ( k, v ) => kept.set( k, String( v ) ), removeItem: k => kept.delete( k ) };
	const doc = Object.assign( new EventTarget(), { hidden: false } ), page = Object.assign( new EventTarget(), { location: { href: 'https://worlddrive.app/' } } );
	const here = { lat: 40.7, lon: - 74, world: 'earth' };
	const stop = keepSpot( { storage, where: () => here, every: 1e6, now: () => 1000, page, doc, name: 'game' } );
	doc.dispatchEvent( new Event( 'visibilitychange' ) );
	stop();
	assert.equal( lastSpot( { storage, href: page.location.href, now: 2000 } ).killed, false );
	const last = lastSpot( { storage, href: page.location.href, now: 2000, name: 'game' } );
	assert.deepEqual( [ last.killed, last.kills, last.here ], [ true, 1, here ] );
	countKill( { storage, name: 'game' } );
	assert.equal( lastSpot( { storage, href: page.location.href, name: 'game' } ).kills, 2 );
	const { wasAt } = await import( '../src/drive-app/last-page.js' );
	assert.deepEqual( [ last, { here: { world: 'mars' } }, { waiting: 'earth' }, { waiting: 'globe' }, { waiting: null } ].map( wasAt ), [ 'earth', 'world', 'earth', 'globe', 'globe' ] );
	for ( const at of CRASHED_AT ) assert.ok( METRICS.crash.key( `${ at } phone page_killed` ) );
	assert.equal( METRICS.crash.key( 'earth phone' ), null );

} );
