// node --test scripts/test-city-graphics-lost.mjs: City Drive when the browser takes its 3D away
// (src/drive-app/city/graphics-lost.js): by itself if nobody was looking, else a card with a button.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { watchGraphics } from '../src/drive-app/city/graphics-lost.js';

function page( { hidden = false } = {} ) {

	const made = [], went = [], told = [], heard = [], kept = new Map();
	const element = () => ( { style: {}, listeners: {}, setAttribute() {}, append() {}, focus() {}, addEventListener( name, run ) { this.listeners[ name ] = run; } } );
	const canvas = new EventTarget(), doc = Object.assign( new EventTarget(), { hidden, getElementById: () => null, createElement() { const e = element(); made.push( e ); return e; }, body: { append() {} } } );
	Object.assign( globalThis, { document: doc, window: new EventTarget(), location: { href: 'https://worlddrive.app/city/?place=37.8,-122.4&go=1', assign: to => went.push( to ) }, sessionStorage: { getItem: k => kept.get( k ) ?? null, setItem: ( k, v ) => kept.set( k, v ) } } );
	watchGraphics( canvas, { where: () => null, lost: away => told.push( away ), lighter: () => heard.push( 'lighter' ) } );
	const see = now => { doc.hidden = ! now; doc.dispatchEvent( new Event( 'visibilitychange' ) ); };
	return { made, went, told, heard, see, lose: () => canvas.dispatchEvent( new Event( 'webglcontextlost', { cancelable: true } ) ) };

}

test( 'lost while playing: a card, and its button carries on lighter', () => {

	const p = page();
	p.lose();
	assert.deepEqual( p.told, [ false ] );
	assert.equal( p.went.length, 0 );
	p.made.find( e => e.listeners.click ).listeners.click();
	assert.deepEqual( p.heard, [ 'lighter' ] );
	assert.equal( p.went.length, 1 );

} );

test( 'lost behind another tab: open again as it\'s back in sight, with nothing to press', () => {

	const p = page( { hidden: true } );
	p.lose();
	assert.deepEqual( p.told, [ true ] );
	assert.equal( p.went.length, 0, 'not while it\'s out of sight' );
	p.see( true );
	assert.equal( p.went.length, 1 );
	assert.equal( p.made.length, 0, 'no card' );

} );

test( 'lost just as it\'s back in sight: open again at once, but only once', () => {

	const p = page();
	p.see( false ); p.see( true );
	p.lose();
	assert.deepEqual( [ p.told, p.went.length ], [ [ true ], 1 ] );
	p.lose();
	assert.equal( p.went.length, 1 );
	assert.ok( p.made.length, 'the card, the second time' );

} );
