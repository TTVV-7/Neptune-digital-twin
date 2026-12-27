// The recorded sounds (src/drive-app/sfx.js): node --test scripts/test-sfx.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createSfx, SOUNDS } from '../src/drive-app/sfx.js';

// A Web Audio that only keeps what was started and stopped.
function fake() {

	const log = [];
	const param = () => ( { value: 0, setTargetAtTime( v ) { this.value = v; } } );
	const context = {
		state: 'running', currentTime: 10, destination: {},
		createGain: () => ( { gain: param(), connect() {} } ),
		createBufferSource() {

			const node = { buffer: null, loop: false, connect( gain ) { node.gain = gain.gain; }, start( at ) { log.push( { name: node.buffer, at, node } ); }, stop() { node.stopped = true; } };
			return node;

		},
		decodeAudioData: async bytes => new TextDecoder().decode( bytes ),
	};
	const load = async url => ( { ok: true, arrayBuffer: async () => new TextEncoder().encode( url.match( /([a-z]+)\.mp3$/ )[ 1 ] ).buffer } );
	return { log, context, load };

}

const loaded = () => new Promise( done => setTimeout( done, 20 ) );

test( 'every sound has its file, and the Heist its music', () => {

	for ( const name of [ ...Object.keys( SOUNDS ), 'heist-music' ] ) assert.ok( existsSync( new URL( `../drive/public/sounds/${ name }.mp3`, import.meta.url ) ), name );

} );

test( 'a sound plays once it is loaded, not twice within its gap', async () => {

	const { log, context, load } = fake();
	const sfx = createSfx( { context: () => context, load } );
	assert.equal( sfx.play( 'wall' ), false );
	await loaded();
	assert.equal( sfx.play( 'wall' ), true );
	assert.equal( sfx.play( 'wall' ), false );
	context.currentTime += SOUNDS.wall.gap + 0.01;
	assert.equal( sfx.play( 'wall', 0.5 ), true );
	assert.deepEqual( log.map( e => e.name ), [ 'wall', 'wall' ] );
	assert.equal( log[ 1 ].node.gain.value, SOUNDS.wall.level * 0.5 );

} );

test( 'silent while there is nothing to hear, and no file asked for', () => {

	let asked = 0;
	const { context } = fake();
	const sfx = createSfx( { heard: () => false, context: () => context, load: async () => { asked ++; return { ok: false }; } } );
	assert.equal( sfx.play( 'wall' ), false );
	sfx.rain( 1 );
	assert.equal( asked, 0 );

} );

test( 'the rain loops while it falls and stops after it', async () => {

	const { log, context, load } = fake();
	const sfx = createSfx( { context: () => context, load } );
	sfx.rain( 1 );
	await loaded();
	sfx.rain( 1 );
	sfx.rain( 1 );
	assert.equal( log.length, 1 );
	assert.equal( log[ 0 ].node.loop, true );
	sfx.rain( 0 );
	context.currentTime += 2;
	sfx.rain( 0 );
	assert.equal( log[ 0 ].node.stopped, true );

} );

test( 'warm loads every file before anything has happened', async () => {

	const { context, load } = fake();
	const sfx = createSfx( { context: () => context, load } );
	sfx.warm();
	await loaded();
	assert.equal( sfx.play( 'splash' ), true );

} );
