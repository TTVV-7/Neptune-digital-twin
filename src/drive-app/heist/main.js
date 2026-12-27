import { createBoard } from './board.js';
import { createGame } from './game.js';
import { createView, HOURS } from './render.js';
import { countRun } from './count.js';
import { createSound } from './sound.js';
import { createWorld } from './world.js';

// Hometown Heist (/heist/, drive/heist/index.html): World Drive's 2D game. Any town's real streets, drawn as a
// picture from straight above (town.js, render.js, sprites.js), with cash to grab and police to lose
// (game.js). Free, and none of it costs a map visit: it's all open map data, read in the browser.
// ?place=<lat>,<lon>&name=<Name> opens somewhere; ?hour=day|dusk|night; ?go=1 starts at once.

const $ = id => document.getElementById( id );
const query = new URLSearchParams( location.search );
const PLACES = [ [ 'Lisbon', 38.7115, - 9.1375 ], [ 'New York', 40.7577, - 73.9857 ], [ 'Paris', 48.8606, 2.3376 ], [ 'Tokyo', 35.6595, 139.7005 ], [ 'San Francisco', 37.7955, - 122.3990 ], [ 'Vancouver', 49.2836, - 123.1187 ], [ 'Rome', 41.8955, 12.4823 ], [ 'Sydney', - 33.8610, 151.2090 ] ];
const keep = { get( k ) { try { return localStorage.getItem( `hometown-heist.${ k }` ); } catch { return null; } }, set( k, v ) { try { localStorage.setItem( `hometown-heist.${ k }`, v ); } catch { /* nowhere to keep it */ } } };

const canvas = $( 'town' ), ink = $( 'ink' ), pen = ink.getContext( '2d' );
let view;
try { view = createView( canvas ); } catch ( err ) { document.querySelector( '.pitch' ).textContent = 'This browser can\'t draw the game (it needs WebGL 2).'; throw err; }
const sound = createSound();
let sayTimer = 0;
const say = text => { $( 'say' ).textContent = text; $( 'say' ).classList.add( 'on' ); clearTimeout( sayTimer ); sayTimer = setTimeout( () => $( 'say' ).classList.remove( 'on' ), 1700 ); };
let game;
const world = createWorld( { view, onCell: c => game.cellIn( c ), onDrop: c => game.cellOut( c ), onFail: () => { if ( ! ready ) note( 'The map isn\'t answering. Trying again…' ); } } );
game = createGame( { world, view, sound, say } );
game.reset( 0, 0, 0 );

let alarmed = false, place = null, ready = false, mode = 'title', hour = HOURS.includes( query.get( 'hour' ) ) ? query.get( 'hour' ) : 'day', dark = 0, wantGo = query.get( 'go' ) === '1';
const cam = { x: 0, y: 0, tall: 80 };
let W = 1, H = 1, clock = 0;

function setHour( h ) { hour = h; dark = view.hour( h ); game.night( dark ); $( 'hour' ).textContent = h.toUpperCase(); }
setHour( hour );
const note = text => { $( 'found' ).replaceChildren( text ); };

function go( name, lat, lon ) {

	place = { name, lat, lon };
	ready = false;
	world.start( lat, lon );
	game.reset( 0, 0, 0 );
	cam.x = cam.y = 0;
	$( 'play' ).disabled = true; $( 'play' ).textContent = 'DRAWING…';
	for ( const b of $( 'places' ).children ) b.setAttribute( 'aria-pressed', String( b.textContent === name ) );
	const q = new URLSearchParams( location.search );
	q.set( 'place', `${ lat.toFixed( 5 ) },${ lon.toFixed( 5 ) }` ); q.set( 'name', name ); q.delete( 'go' );
	history.replaceState( null, '', `?${ q }` );

}

for ( const [ name, lat, lon ] of PLACES ) { const b = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: name } ); b.addEventListener( 'click', () => { note( '' ); go( name, lat, lon ); } ); $( 'places' ).append( b ); }

$( 'find' ).addEventListener( 'submit', async e => {

	e.preventDefault();
	const text = $( 'where-to' ).value.trim(), pair = text.match( /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/ );
	if ( ! text ) return;
	$( 'where-to' ).blur();
	if ( pair && Math.abs( pair[ 1 ] ) < 84 && Math.abs( pair[ 2 ] ) <= 180 ) return go( text, + pair[ 1 ], + pair[ 2 ] );
	note( 'Looking…' );
	const res = await fetch( `/api/search?q=${ encodeURIComponent( text ) }`, { headers: { Accept: 'application/json' } } ).catch( () => null );
	const body = res && /json/.test( res.headers.get( 'Content-Type' ) ?? '' ) ? await res.json().catch( () => null ) : null;
	if ( res?.status === 429 ) return note( 'Lots of people are searching. Try again in a moment.' );
	if ( ! res?.ok || ! Array.isArray( body?.results ) ) return note( 'Search isn\'t answering. Pick a town below, or type a latitude and longitude.' );
	if ( ! body.results.length ) return note( 'Nothing found by that name. Try a town, or a street with its town.' );
	const pick = r => { note( '' ); go( String( r.name ).split( ',' )[ 0 ], r.lat, r.lon ); };
	if ( body.results.length === 1 ) return pick( body.results[ 0 ] );
	$( 'found' ).replaceChildren( ...body.results.slice( 0, 4 ).map( r => { const b = Object.assign( document.createElement( 'button' ), { type: 'button', textContent: r.name } ); b.addEventListener( 'click', () => pick( r ) ); return b; } ), body.provider === 'google' ? 'Search results from Google Maps' : 'Search © OpenStreetMap contributors' );

} );

function begin() {

	if ( ! ready ) return;
	sound.wake();
	const s = world.streetAt( 0, 0, 900 ) ?? { x: 0, y: 0, a: { x: 0, y: 0 }, b: { x: 1, y: 0 } };
	game.reset( s.x, s.y, Math.atan2( s.b.y - s.a.y, s.b.x - s.a.x ) );
	// (The parked cars again, all in their places.)
	world.start( place.lat, place.lon );
	cam.x = s.x; cam.y = s.y; clock = 0;
	mode = 'loading'; alarmed = false; countRun( 'hometown_go' );
	$( 'title' ).hidden = $( 'end' ).hidden = true; $( 'hud' ).hidden = false;
	paintHud( true );

}

function over() {

	mode = 'over';
	const s = game.state, key = `best.${ place.lat.toFixed( 2 ) },${ place.lon.toFixed( 2 ) }`, was = + ( keep.get( key ) ?? 0 );
	if ( s.cash > was ) keep.set( key, s.cash );
	board.ran( s.cash, s.time );
	setTimeout( () => {

		if ( mode !== 'over' ) return;
		$( 'end' ).querySelector( 'h2' ).textContent = s.over;
		$( 'end-place' ).textContent = `in ${ place.name }`;
		$( 'end-cash' ).textContent = money( s.cash );
		$( 'end-best' ).textContent = s.cash > was ? was ? `Your best here yet. It was ${ money( was ) }.` : 'Your first score here.' : `Your best here is ${ money( was ) }.`;
		$( 'end-list' ).replaceChildren( ...[ `${ s.bags } bags of cash`, `${ s.smashed } things smashed`, `${ s.wrecks } cars wrecked`, `${ s.top } star chase`, `x${ 1 + Math.min( 9, Math.floor( s.best / 4 ) ) } best combo`, `${ Math.floor( s.time / 60 ) }:${ String( Math.floor( s.time % 60 ) ).padStart( 2, '0' ) } on the run` ].map( t => Object.assign( document.createElement( 'li' ), { textContent: t } ) ) );
		$( 'end' ).hidden = false; $( 'hud' ).hidden = true;

	}, 1700 );

}
const board = createBoard( { id: 'hometown-heist', place: $( 'end-board' ), buttons: [ $( 'top' ), $( 'top-end' ) ] } );
const money = n => `$${ Math.round( n ).toLocaleString( 'en-US' ) }`;

function toTitle() { mode = 'title'; $( 'title' ).hidden = false; $( 'end' ).hidden = $( 'hud' ).hidden = true; $( 'play' ).textContent = 'PLAY'; }
$( 'play' ).addEventListener( 'click', () => { if ( mode === 'paused' ) { sound.wake(); mode = 'play'; $( 'title' ).hidden = true; $( 'hud' ).hidden = false; } else begin(); } );
$( 'again' ).addEventListener( 'click', begin );
$( 'elsewhere' ).addEventListener( 'click', () => { toTitle(); $( 'where-to' ).focus(); } );
$( 'hour' ).addEventListener( 'click', () => setHour( HOURS[ ( HOURS.indexOf( hour ) + 1 ) % HOURS.length ] ) );
const muteWords = () => { $( 'mute' ).textContent = sound.muted ? 'SOUND OFF' : 'SOUND ON'; };
$( 'mute' ).addEventListener( 'click', () => { sound.mute( ! sound.muted ); muteWords(); } );
muteWords();
function pause() { if ( mode !== 'play' ) return; mode = 'paused'; $( 'title' ).hidden = false; $( 'hud' ).hidden = true; $( 'play' ).disabled = false; $( 'play' ).textContent = 'KEEP GOING'; drop(); sound.run( { speed: 0, gas: 0, slip: 0, chase: 0, time: clock, on: false } ); }
$( 'pause' ).addEventListener( 'click', pause );
document.addEventListener( 'visibilitychange', () => { if ( document.hidden ) pause(); } );
$( 'share' ).addEventListener( 'click', async () => {

	const url = `${ location.origin }/heist/?${ new URLSearchParams( { place: `${ place.lat.toFixed( 5 ) },${ place.lon.toFixed( 5 ) }`, name: place.name, ref: 'heist-share' } ) }`, text = `I got away with ${ money( game.state.cash ) } in ${ place.name } before I was ${ game.state.over?.toLowerCase() }. Beat that.`;
	try { if ( navigator.share ) await navigator.share( { text, url } ); else { await navigator.clipboard.writeText( `${ text } ${ url }` ); $( 'share' ).textContent = 'COPIED'; setTimeout( () => { $( 'share' ).textContent = 'SHARE'; }, 1500 ); } } catch { /* thought better of it */ }

} );

// --- hands: keys, thumbs, pads ---

const held = new Set();
let thumb = null, sliding = false;
const typing = e => e.target instanceof HTMLInputElement;
addEventListener( 'keydown', e => { if ( typing( e ) ) return; if ( e.code === 'Escape' || e.code === 'KeyP' ) { if ( mode === 'paused' ) $( 'play' ).click(); else pause(); return; } if ( e.code === 'Enter' && mode !== 'play' && ! ( e.target instanceof HTMLButtonElement ) ) { if ( mode === 'title' ) $( 'play' ).click(); else if ( mode === 'over' && ! $( 'end' ).hidden ) begin(); } if ( mode === 'play' && /^(Arrow|Space)/.test( e.code ) ) e.preventDefault(); held.add( e.code ); } );
addEventListener( 'keyup', e => held.delete( e.code ) );
function drop() { held.clear(); thumb = null; sliding = false; $( 'stick' ).hidden = true; }
addEventListener( 'blur', drop );
const touch = () => document.documentElement.classList.add( 'touch' );
if ( matchMedia( '(pointer: coarse)' ).matches ) touch();
canvas.addEventListener( 'pointerdown', e => { if ( e.pointerType === 'mouse' && e.button ) return; if ( e.pointerType !== 'mouse' ) touch(); if ( thumb || mode !== 'play' ) return; thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; canvas.setPointerCapture( e.pointerId ); $( 'stick' ).hidden = false; $( 'stick' ).style.left = `${ e.clientX }px`; $( 'stick' ).style.top = `${ e.clientY }px`; $( 'stick' ).firstElementChild.style.translate = ''; } );
canvas.addEventListener( 'pointermove', e => { if ( e.pointerId !== thumb?.id ) return; let dx = e.clientX - thumb.x, dy = e.clientY - thumb.y; const d = Math.hypot( dx, dy ); if ( d > 58 ) { thumb.x += dx * ( 1 - 58 / d ); thumb.y += dy * ( 1 - 58 / d ); dx *= 58 / d; dy *= 58 / d; $( 'stick' ).style.left = `${ thumb.x }px`; $( 'stick' ).style.top = `${ thumb.y }px`; } thumb.dx = dx / 58; thumb.dy = - dy / 58; $( 'stick' ).firstElementChild.style.translate = `${ dx }px ${ dy }px`; } );
for ( const type of [ 'pointerup', 'pointercancel' ] ) canvas.addEventListener( type, e => { if ( e.pointerId === thumb?.id ) { thumb = null; $( 'stick' ).hidden = true; } } );
$( 'drift' ).addEventListener( 'pointerdown', e => { e.preventDefault(); sliding = true; $( 'drift' ).setPointerCapture( e.pointerId ); } );
for ( const type of [ 'pointerup', 'pointercancel' ] ) $( 'drift' ).addEventListener( type, () => { sliding = false; } );
document.addEventListener( 'contextmenu', e => { if ( e.target === canvas || e.target === $( 'drift' ) ) e.preventDefault(); } );

// Which way a stick points is which way the car should go: it's turned there.
function toward( dx, dy, push ) {

	const you = game.you, to = Math.atan2( dy, dx ) - you.a, off = Math.atan2( Math.sin( to ), Math.cos( to ) ), v = Math.hypot( you.vx, you.vy ), back = ( you.f ?? 0 ) < - 0.5;
	// Behind you, from slow: backed round till it's more or less ahead. (Rolling back, the wheels turn the other way.)
	if ( Math.abs( off ) > 2.3 && v < 5 || back && Math.abs( off ) > 1.1 ) return { gas: - 1, steer: off > 0 ? - 1 : 1, brake: false };
	const steer = Math.max( - 1, Math.min( 1, off * 2.6 ) );
	return { gas: Math.abs( off ) > 1.9 ? - 0.6 : Math.min( 1, push * 1.25 ), steer: back ? - steer : steer, brake: Math.abs( off ) > 1.25 && v > 14 };

}

let robot = null;
function hands() {

	if ( robot ) return robot( game, world );
	const on = ( ...codes ) => codes.some( c => held.has( c ) );
	const pad = [ ...navigator.getGamepads?.() ?? [] ].find( p => p?.connected );
	if ( thumb && Math.hypot( thumb.dx, thumb.dy ) > 0.18 ) { const t = toward( thumb.dx, thumb.dy, Math.hypot( thumb.dx, thumb.dy ) ); return { ...t, brake: t.brake || sliding }; }
	if ( pad ) { const x = pad.axes[ 0 ] ?? 0, gas = ( pad.buttons[ 7 ]?.value ?? 0 ) - ( pad.buttons[ 6 ]?.value ?? 0 ); if ( Math.abs( x ) > 0.15 || gas || pad.buttons[ 0 ]?.pressed ) return { gas, steer: Math.abs( x ) > 0.15 ? - x : 0, brake: !! pad.buttons[ 0 ]?.pressed }; }
	return { gas: ( on( 'ArrowUp', 'KeyW' ) ? 1 : 0 ) - ( on( 'ArrowDown', 'KeyS' ) ? 1 : 0 ), steer: ( on( 'ArrowLeft', 'KeyA' ) ? 1 : 0 ) - ( on( 'ArrowRight', 'KeyD' ) ? 1 : 0 ), brake: on( 'Space' ) || sliding };

}

// --- the picture ---

let ratio = Math.min( devicePixelRatio, 2 ), slow = 0;
function size() { W = innerWidth; H = innerHeight; view.size( W, H, ratio ); const k = Math.min( devicePixelRatio, 2 ); ink.width = W * k; ink.height = H * k; pen.setTransform( k, 0, 0, k, 0, 0 ); }
addEventListener( 'resize', size );
size();
let street = '', streetAt = 0;
$( 'stars' ).innerHTML = '<i>★</i>'.repeat( 5 );

let shown = {};
function paintHud( all ) {

	const s = game.state, put = ( k, v, f ) => { if ( all || shown[ k ] !== v ) { shown[ k ] = v; f( v ); } };
	put( 'cash', Math.round( s.cash ), v => { $( 'cash' ).firstElementChild.textContent = money( v ); } );
	put( 'combo', 1 + Math.min( 9, Math.floor( s.combo / 4 ) ), v => { $( 'combo' ).textContent = v > 1 ? `x${ v }` : ''; } );
	put( 'stars', s.stars, v => { [ ...$( 'stars' ).children ].forEach( ( i, n ) => i.classList.toggle( 'on', n < v ) ); } );
	put( 'hot', s.stars > 0 && s.nearest < 50, v => $( 'stars' ).classList.toggle( 'hot', v ) );
	put( 'hp', Math.round( game.you.hp ), v => { $( 'health' ).firstElementChild.style.width = `${ v }%`; $( 'health' ).classList.toggle( 'low', v < 35 ); } );
	put( 'held', Math.round( s.held * 20 ), v => { $( 'held' ).hidden = v < 2; $( 'held' ).style.setProperty( '--at', `${ v * 5 }%` ); } );
	put( 'street', street, v => { $( 'where' ).textContent = v; } );

}

function paintInk() {

	pen.clearRect( 0, 0, W, H );
	if ( mode === 'title' || mode === 'paused' ) return;
	const k = H / cam.tall;
	pen.textAlign = 'center'; pen.lineJoin = 'round'; pen.strokeStyle = '#241d3d';
	for ( const f of game.floats ) {

		const x = W / 2 + ( f.x - cam.x ) * k, y = H / 2 - ( f.y - cam.y ) * k - 26 - f.age * 46, pop = f.age < 0.12 ? 0.6 + f.age * 4.5 : 1.14 - Math.min( 0.14, ( f.age - 0.12 ) );
		pen.globalAlpha = Math.min( 1, ( 1.15 - f.age ) * 3.5 );
		const px = ( f.big ? 27 : 19 ) * pop;
		pen.font = `${ px }px Bungee, Impact, sans-serif`; pen.lineWidth = px * 0.26;
		pen.strokeText( f.text, x, y ); pen.fillStyle = f.big ? '#ffe14d' : '#fbeccb'; pen.fillText( f.text, x, y );
		if ( f.word ) { pen.font = `${ px * 0.72 }px Bungee, Impact, sans-serif`; pen.strokeText( f.word, x, y - px ); pen.fillStyle = '#fff'; pen.fillText( f.word, x, y - px ); }

	}

	pen.globalAlpha = 1;

}

function advance( dt ) {

	clock += dt;
	const you = game.you;
	if ( mode === 'title' ) { cam.x = Math.sin( clock * 0.07 ) * 60; cam.y = Math.sin( clock * 0.05 + 1 ) * 45; }
	const here = world.at ? world.reach( cam.x, cam.y ) : false;
	if ( ! ready && here ) { ready = true; note( '' ); $( 'play' ).disabled = false; $( 'play' ).textContent = 'PLAY'; if ( wantGo ) { wantGo = false; begin(); } }
	if ( mode === 'loading' && here ) { mode = 'play'; say( place.name.toUpperCase() ); }
	if ( mode === 'play' || mode === 'over' ) {

		// In steps short enough that nothing goes through a wall.
		const input = mode === 'play' ? hands() : { gas: 0, steer: 0, brake: true }, n = Math.max( 1, Math.ceil( dt / 0.0125 ) );
		for ( let i = 0; i < n; i ++ ) game.step( dt / n, input );
		const s = game.state, v = Math.hypot( you.vx, you.vy ), base = W > H ? 62 : Math.max( 64, 39 * H / W ), tall = base * ( 1 + Math.min( 1, v / 34 ) * 0.3 ), e = 1 - Math.exp( - 3.2 * dt );
		cam.tall += ( tall - cam.tall ) * ( 1 - Math.exp( - 1.6 * dt ) );
		cam.x += ( you.x + you.vx * 0.42 - cam.x ) * e * 1.6; cam.y += ( you.y + you.vy * 0.42 - cam.y ) * e * 1.6;
		sound.run( { speed: v, gas: s.gas, slip: s.slip, chase: s.stars ? Math.max( 0, 1 - ( s.nearest ?? 999 ) / 90 ) : 0, time: clock, on: mode === 'play' } );
		if ( ( streetAt -= dt ) < 0 ) { streetAt = 0.35; const near = world.streetAt( you.x, you.y, 18 ); if ( near?.street.name ) street = near.street.name; }
		// The alarm's gone off before you've got your belt on.
		if ( ! alarmed && s.time > 2.4 ) { alarmed = true; game.alarm(); }
		if ( s.over && mode === 'play' ) over();
		paintHud();

	} else { sound.run( { speed: 0, gas: 0, slip: 0, chase: 0, time: clock, on: false } ); if ( mode === 'title' ) cam.tall = W > H ? 105 : 130; }

}

function show() { const j = game.shake; game.draw( mode !== 'title' ); view.look( cam.x + ( Math.random() - 0.5 ) * j, cam.y + ( Math.random() - 0.5 ) * j, cam.tall ); view.draw( clock ); paintInk(); }

let last = performance.now(), hand = false;
function tick( now ) {

	if ( hand ) return;
	requestAnimationFrame( tick );
	const dt = Math.min( 0.05, ( now - last ) / 1000 );
	// (A phone that can't keep up gets a coarser picture.)
	if ( mode === 'play' ) { slow = slow * 0.97 + ( now - last > 24 ? 0.03 : 0 ); if ( slow > 0.6 && ratio > 1 ) { ratio = Math.max( 1, ratio - 0.5 ); slow = 0; size(); } }
	last = now;
	if ( mode !== 'paused' ) advance( dt );
	show();

}
requestAnimationFrame( tick );

const from = ( query.get( 'place' ) ?? '' ).split( ',' ).map( Number );
if ( from.length === 2 && from.every( Number.isFinite ) && Math.abs( from[ 0 ] ) < 84 ) go( ( query.get( 'name' ) ?? 'Somewhere' ).slice( 0, 60 ), ...from );
else go( ...PLACES[ Math.floor( Math.random() * PLACES.length ) ] );

// For the tests and the film (scripts/heist-*.mjs): a hand on the wheel, and frames one at a time.
window.heist = { game, world, view, get mode() { return mode; }, get ready() { return ready; }, begin, setHour, drive( f ) { robot = f; }, byHand() { hand = true; }, frame( dt ) { advance( dt ); show(); } };
