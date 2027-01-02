import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAND, DEEP, snowOn, SUNNY, whiteFrom } from '../src/drive-app/city/snow.js';
import { familyOf, FEEL, gravelRide } from '../src/drive-app/city/gravel.js';
import { tyreGround } from '../src/drive-app/city/tyre-ground.js';
import { createGroundSpray, thrown } from '../src/drive-app/city/ground-spray.js';
import { buildFar } from '../src/drive-app/city/far.js';
import { Scene } from 'three';

test( 'snow thins out evenly below its line, and a flat town is all one', () => {

	assert.equal( snowOn( 0 ), 1 );
	assert.equal( snowOn( - BAND ), 0 );
	let last = 1;
	for ( let over = 0; over >= - BAND; over -= 1 ) { const now = snowOn( over ); assert.ok( now <= last && last - now < 0.06, `${ over }: ${ now }` ); last = now; }
	// Calgary's streets lie within a few metres of one another.
	for ( let over = 1045 - whiteFrom( 1096 ), k = 0; k < 40; k ++ ) assert.equal( snowOn( over + k ), 1 );

} );

test( 'a slope in the sun is bare higher up than one in the shade, each side of the equator', () => {

	assert.ok( snowOn( 0, 0.4 ) < DEEP && snowOn( - SUNNY, - 0.4 ) >= DEEP );
	assert.equal( snowOn( 0, 0.4, true ), snowOn( 0, - 0.4 ) );

} );

test( 'the far hills turn white where the near ground does', () => {

	const white = ( height, moved ) => {

		const mesh = buildFar( { columns: 3, rows: 3, spacing: 500, west: - 500, north: 500, heights: new Float32Array( 9 ).fill( height - moved ), cover: null }, { snowLine: 1000, levelAt: () => moved } );
		return mesh.geometry.attributes.color.getX( 4 );

	};
	const line = whiteFrom( 1000 );
	assert.ok( white( line + 5, 600 ) > 0.8 );
	assert.ok( white( line - BAND - 5, 600 ) < 0.2 );
	assert.equal( white( line + 5, 600 ), white( line + 5, 0 ), 'however far the ground was moved down' );

} );

test( 'snow, sod and dirt are each felt their own way', () => {

	assert.equal( familyOf( 'frost' ), 'snow' );
	assert.equal( familyOf( 'green' ), 'sod' );
	assert.equal( familyOf( 'gravel' ), 'dirt' );
	assert.equal( familyOf( null ), null );
	assert.equal( familyOf( null, 1 ), 'snow', 'on a street under falling snow too' );
	// How many times a second it pitches over, and how hard it rattles.
	const ride = family => { const step = gravelRide(); let turns = 0, last = 0, felt; for ( let i = 0; i < 600; i ++ ) { felt = step( 0.5, 14, 1 / 60, family ); if ( Math.sign( felt.pitch ) !== last ) turns ++; last = Math.sign( felt.pitch ); } return { turns, shake: felt.shake }; };
	const snow = ride( 'snow' ), sod = ride( 'sod' ), dirt = ride( 'dirt' );
	assert.ok( snow.turns * 1.6 < sod.turns && sod.turns * 1.4 < dirt.turns, `${ snow.turns } ${ sod.turns } ${ dirt.turns }` );
	assert.ok( snow.shake < sod.shake && sod.shake < dirt.shake );
	assert.ok( FEEL.snow.drag > FEEL.sod.drag && FEEL.sod.drag > FEEL.dirt.drag );
	assert.deepEqual( [ 'snow', 'green', 'bare' ].map( kind => tyreGround( { kind } ).ground ), [ 'snow', 'sod', 'dirt' ] );

} );

test( 'what flies: powder off snow, turf off sod as it slips, dust off dirt', () => {

	assert.deepEqual( thrown( null, 20 ), { puffs: 0, lumps: 0, blades: 0 } );
	assert.equal( thrown( 'snow', 0 ).puffs, 0 );
	assert.ok( thrown( 'snow', 20 ).puffs > 20 && ! thrown( 'snow', 20 ).blades );
	assert.ok( thrown( 'sod', 20, 1 ).blades > thrown( 'sod', 20 ).blades * 3 && ! thrown( 'sod', 20 ).puffs );
	assert.ok( thrown( 'dirt', 20 ).puffs > 15 );

} );

test( 'the spray: thrown while it rolls there, a burst as it lands, and nothing drawn when it has settled', () => {

	const spray = createGroundSpray( new Scene(), () => 0.5 ), driver = { east: 0, north: 0, y: 0, heading: 0, speed: 20, grounded: true, width: 2, rear: 2.3, length: 4.6, vy: 0, pitch: 0 };
	const count = () => { let n = 0; for ( let i = 3; i < spray.born.array.length; i += 4 ) if ( spray.born.array[ i ] >= 0 ) n ++; return n; };
	for ( let i = 0; i < 30; i ++ ) spray.update( 1 / 60, { driver, family: null } );
	assert.equal( count(), 0, 'none off a street' );
	for ( let i = 0; i < 30; i ++ ) spray.update( 1 / 60, { driver, family: 'snow', kind: 'snow' } );
	const rolled = count();
	assert.ok( rolled > 15, `${ rolled }` );
	driver.grounded = false; driver.vy = - 9;
	for ( let i = 0; i < 10; i ++ ) spray.update( 1 / 60, { driver, family: null } );
	driver.grounded = true;
	spray.update( 1 / 60, { driver, family: 'snow', kind: 'snow' } );
	assert.ok( count() > rolled + 20 );
	assert.equal( spray.mesh.visible, true );
	for ( let i = 0; i < 40; i ++ ) spray.update( 0.1, {} );
	assert.equal( spray.mesh.visible, false );

} );
