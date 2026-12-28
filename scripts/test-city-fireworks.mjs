import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { createFireworks, SHELLS, SPARKS, TAIL } from '../src/drive-app/city/fireworks.js';

test( 'fireworks go up at midnight on New Year\'s Eve, and after each hour of the day before it', () => {

	const scene = new Scene();
	let when = new Date( 2026, 11, 28, 22, 0, 30 );
	const fireworks = createFireworks( scene, { now: () => when } );
	const at = date => { when = date; fireworks.update( 0.1, 12 ); return scene.children.length; };
	assert.equal( at( new Date( 2026, 11, 28, 22, 0, 30 ) ), 0 );
	assert.equal( at( new Date( 2026, 11, 31, 22, 1 ) ), 1 );
	assert.equal( scene.children[ 0 ].geometry.attributes.position.count, SHELLS * SPARKS * TAIL );
	assert.equal( at( new Date( 2026, 11, 31, 22, 30 ) ), 0, 'gone between the hours' );
	assert.equal( at( new Date( 2027, 0, 1, 0, 8 ) ), 1, 'ten minutes from midnight' );
	assert.equal( at( new Date( 2027, 0, 1, 0, 20 ) ), 0 );
	assert.equal( at( new Date( 2027, 0, 1, 1, 1 ) ), 0, 'over on New Year\'s Day' );

} );

test( 'none where there is no city to hold them over', () => {

	const scene = new Scene(), fireworks = createFireworks( scene, { now: () => new Date( 2027, 0, 1, 0, 1 ) } );
	fireworks.update( 0.1, 0, true );
	assert.equal( fireworks.on, false );
	assert.equal( scene.children.length, 0 );

} );

test( 'they come down with whoever was high up, and follow a hill gently', () => {

	const scene = new Scene(), fireworks = createFireworks( scene, { now: () => new Date( 2027, 0, 1, 0, 1 ) } );
	const base = () => scene.children[ 0 ].material.uniforms.base.value;
	fireworks.update( 0.05, 800 );
	fireworks.update( 0.05, 35 );
	assert.equal( base(), 35 );
	fireworks.update( 0.05, 55 );
	assert.ok( base() > 35 && base() < 36 );

} );
