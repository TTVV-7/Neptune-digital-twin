// The daily courier race's page (/courier/, docs/world-drive.md): the day's few blocks in 3D (scene.js), a bike that
// pedals itself and is only steered, left or right, and today's best riders on the street with you, each riding the
// line they rode. Before and after a ride the whole course is seen from above with their rides playing over and
// over. It's also City Drive's loading screen (?embed=1, in a frame: it asks to be shut with a message).
import { createPlayer, getConfig, getCourierBoard, postCourierRun, postVisit, robotCheck } from '../api.js';
import { CITY_VISIT, readStored, writeStored } from '../orrery-first.js';
import { FINE, SAMPLE, STEP, courseOf, dayOf, packLine, runOk, unpackLine } from './rules.js';
import { createScene } from './scene.js';
import { createRide, createRoute } from './sim.js';

const $ = id => document.getElementById( id );
const embed = new URLSearchParams( location.search ).has( 'embed' );
const day = dayOf( Date.now() ), meta = courseOf( day );
const canvas = $( 'view' ), over = $( 'over' ), ctx = over.getContext( '2d' ), card = $( 'card' );
const COLOURS = [ '#ff5d5d', '#4aa8ff', '#7be08a', '#ff7fb6', '#b48cff', '#ff9f43', '#2ee6d6', '#e6e96a' ];
const PLAYER = 'world-drive.player', BEST = 'world-drive.courier', SEEN = 'world-drive.courier-seen';
const read = key => { try { return JSON.parse( readStored( key ) ); } catch { return null; } };
const readPlayer = () => { const p = read( PLAYER ); return typeof p?.id === 'string' && typeof p.secret === 'string' ? p : null; };
const el = ( tag, props = {}, ...kids ) => { const e = Object.assign( document.createElement( tag ), props ); e.append( ...kids ); return e; };
const secs = ms => ( ms / 1000 ).toFixed( 1 ) + ' s';

let course, route = null, view = null, carsIn = false, lean = 0, cityReady = false, ride = null, state = 'loading', board = { rows: [], total: 0, me: null }, ghosts = [], replayFrom = performance.now();
let W = 0, H = 0, ratio = 1, last = 0, owed = 0, countdown = 0;

// This browser's own best today: { day, ms, reds, line, posted: the player it's gone up for }.
const kept = () => { const best = read( BEST ); return best?.day === day ? best : null; };

// --- the boards and the riders -------------------------------------------------------

function takeBoard( next ) {

	board = next;
	const mine = readPlayer();
	ghosts = board.rows.slice( 0, 8 ).map( ( row, i ) => ( { name: row.name, ms: row.ms, line: unpackLine( row.line ), colour: COLOURS[ i % COLOURS.length ], me: !! mine && board.me?.rank === row.rank } ) );
	const best = kept();
	if ( best && ! ghosts.some( g => g.me ) ) ghosts.push( { name: 'Your best', ms: best.ms, line: unpackLine( best.line ), colour: '#ffffff', me: true } );
	if ( state === 'menu' ) menu();

}

async function fetchBoard() {

	const answer = await getCourierBoard( day, readPlayer()?.id ).catch( () => null );
	takeBoard( answer?.ok && answer.body.rows ? answer.body : { rows: [], total: 0, me: null } );

}

// Where a rider is `t` s into their ride, and which way they're going.
const spotAt = ( line, t ) => {

	const at = t / ( SAMPLE * STEP ), i = Math.min( line.length - 1, Math.floor( at ) ), j = Math.min( line.length - 1, i + 1 ), f = Math.min( 1, at - i );
	// (The way they're going: from the last spot that's somewhere else.)
	let k = i;
	while ( k > 0 && Math.hypot( line[ j ][ 0 ] - line[ k ][ 0 ], line[ j ][ 1 ] - line[ k ][ 1 ] ) < 0.3 ) k --;
	const x = line[ i ][ 0 ] + ( line[ j ][ 0 ] - line[ i ][ 0 ] ) * f, y = line[ i ][ 1 ] + ( line[ j ][ 1 ] - line[ i ][ 1 ] ) * f;
	return { x, y, heading: Math.atan2( line[ j ][ 0 ] - line[ k ][ 0 ], line[ j ][ 1 ] - line[ k ][ 1 ] ) };

};

function list( rows, mine ) {

	const out = el( 'ol' );
	rows.forEach( ( row, i ) => out.append( el( 'li', { className: mine?.( row, i ) ? 'me' : '' }, el( 'b', { textContent: row.rank ?? i + 1 } ), el( 'i', { style: `background:${ row.colour ?? COLOURS[ i % COLOURS.length ] }` } ), el( 'span', { textContent: row.name } ), el( 'em', { textContent: secs( row.ms ) } ) ) ) );
	return out;

}

const close = () => ( embed && parent !== window ? parent.postMessage( { courier: 'close' }, location.origin ) : location.assign( '/city/' ) );
const leaveButton = () => el( 'button', { type: 'button', id: 'leave', textContent: ! embed ? 'City Drive' : cityReady ? 'Enter the city' : 'Skip, just load', onclick: close } );
const goButton = words => el( 'button', { type: 'button', className: 'go', id: 'go', textContent: carsIn ? words : 'Loading…', disabled: ! carsIn, onclick: start } );

function menu() {

	state = 'menu';
	$( 'hud' ).hidden = $( 'pads' ).hidden = true; $( 'say' ).textContent = '';
	const top = board.rows.slice( 0, 5 );
	card.replaceChildren(
		el( 'h1', { textContent: `Today's courier run: ${ meta.name }` } ),
		el( 'p', { textContent: `Race ${ meta.drops.length } drops through traffic. Just steer: miss doors, cars and cones. Cut it close for a boost. A red light costs ${ FINE } s.` } ),
		top.length ? list( top, row => board.me?.rank === row.rank ) : el( 'p', { textContent: 'No one has ridden it yet today. Set the time to beat.' } ),
		el( 'div', { className: 'row' }, goButton( 'Ride' ), leaveButton() ),
	);
	card.hidden = false;

}

function start() {

	card.hidden = true;
	ride = createRide( { ...course, ...meta }, day );
	state = 'ride'; countdown = 3; owed = 0; lean = 0;
	view.ride();
	held.clear(); touches.clear();
	$( 'hud' ).hidden = $( 'pads' ).hidden = false;
	writeStored( SEEN, day );

}

let sayFor = 0;
function say( words, colour = '#fff', seconds = 1.4 ) {

	$( 'say' ).textContent = words; $( 'say' ).style.color = colour; sayFor = seconds;

}

const total = () => Math.round( ( ride.steps * STEP + ride.reds * FINE ) * 1000 );

// --- the end of a ride, and putting it on the board -------------------------------------

// A visit, as the heists' boards get theirs (heist/board.js): the one City Drive left in this tab, else one of
// this page's own behind a robot check.
async function visit( box, fresh = false ) {

	const token = readStored( CITY_VISIT, globalThis.sessionStorage );
	if ( ! fresh && typeof token === 'string' && Number( token.split( '.' )[ 2 ] ) * 1000 > Date.now() + 60000 ) return token;
	const config = await getConfig();
	if ( ! config?.turnstileSiteKey ) return null;
	try {

		const got = await postVisit( await robotCheck( config.turnstileSiteKey, box ), { globe: true, start: 'courier' } );
		if ( got.visit ) writeStored( CITY_VISIT, got.visit, globalThis.sessionStorage );
		return got.visit ?? null;

	} catch { return null; }

}

async function send( status, box ) {

	const best = kept(), player = readPlayer();
	if ( ! best || ! player || best.posted === player.id ) return;
	status.textContent = 'Putting it on the board…';
	const post = token => postCourierRun( { id: player.id, secret: player.secret, visit: token, day, ms: best.ms, reds: best.reds, line: best.line } );
	let token = await visit( box ), answer = token ? await post( token ) : { ok: false, body: {} };
	if ( answer.status === 403 && answer.body?.reason === 'visit' && ( token = await visit( box, true ) ) ) answer = await post( token );
	if ( ! answer.ok ) { status.textContent = 'The board isn\'t answering. Your time is kept on this device.'; return; }
	writeStored( BEST, JSON.stringify( { ...best, posted: player.id } ) );
	status.textContent = `You're #${ answer.body.rank } of ${ answer.body.total } today.`;
	await fetchBoard();

}

function finish() {

	const run = { day, ms: total(), reds: ride.reds, line: packLine( ride.line ) };
	const before = kept(), better = ! before || run.ms < before.ms;
	if ( better && runOk( meta, run ) ) writeStored( BEST, JSON.stringify( run ) );
	state = 'done'; replayFrom = performance.now();
	$( 'hud' ).hidden = $( 'pads' ).hidden = true; $( 'say' ).textContent = '';
	const status = el( 'p', { role: 'status' } ), box = el( 'div', { id: 'robot' } );
	const share = el( 'button', { type: 'button', textContent: 'Share', onclick: async () => {

		const text = `I delivered ${ meta.name } in ${ secs( run.ms ) } on today's courier race. https://worlddrive.app/courier/`;
		try { if ( navigator.share ) await navigator.share( { text } ); else { await navigator.clipboard.writeText( text ); share.textContent = 'Copied'; } } catch { /* (shut again) */ }

	} } );
	card.replaceChildren(
		el( 'h1', { textContent: `Delivered in ${ secs( run.ms ) }` } ),
		el( 'p', { textContent: `${ run.reds ? `${ run.reds } red light${ run.reds > 1 ? 's' : '' } ran (+${ run.reds * FINE } s)` : 'Every light obeyed' }${ before ? better ? ` · beat your ${ secs( before.ms ) }` : ` · your best is ${ secs( before.ms ) }` : '' }` } ),
		status, box,
	);
	if ( ! readPlayer() ) {

		const input = el( 'input', { name: 'name', maxLength: 16, placeholder: 'Your name', autocomplete: 'nickname' } ), button = el( 'button', { type: 'submit', textContent: 'Post it' } );
		input.setAttribute( 'aria-label', 'Your name on today\'s board' );
		const form = el( 'form', { className: 'row' }, input, button );
		form.addEventListener( 'submit', async event => {

			event.preventDefault();
			button.disabled = true;
			const token = await visit( box );
			const answer = token ? await createPlayer( token, input.value ) : { ok: false, body: {} };
			button.disabled = false;
			if ( ! answer.ok ) { status.textContent = answer.body?.error ?? 'That didn\'t work. Try again.'; return; }
			writeStored( PLAYER, JSON.stringify( { id: answer.body.id, secret: answer.body.secret, name: answer.body.name } ) );
			form.remove();
			send( status, box );

		} );
		card.append( form );

	} else send( status, box );
	card.append( el( 'div', { className: 'row' }, goButton( 'Ride again' ), share, leaveButton() ) );
	card.hidden = false;

}

// --- steering ------------------------------------------------------------------------

// Hold the screen's left half to turn left, its right half to turn right, both to brake; or the arrows (A, D, S).
const held = new Set(), touches = new Map();
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake' };
addEventListener( 'keydown', e => {

	if ( e.target.closest?.( 'input' ) ) return;
	if ( KEYS[ e.code ] && state === 'ride' ) { held.add( e.code ); e.preventDefault(); }
	if ( e.key === 'Enter' && state === 'menu' && carsIn && ! e.target.closest?.( 'button' ) ) { e.preventDefault(); start(); }

} );
addEventListener( 'keyup', e => held.delete( e.code ) );
addEventListener( 'blur', () => { held.clear(); touches.clear(); } );
const side = e => ( e.clientX < W / 2 ? 'left' : 'right' );
over.addEventListener( 'pointerdown', e => { e.preventDefault(); touches.set( e.pointerId, side( e ) ); over.setPointerCapture( e.pointerId ); } );
over.addEventListener( 'pointermove', e => { if ( touches.has( e.pointerId ) ) touches.set( e.pointerId, side( e ) ); } );
for ( const type of [ 'pointerup', 'pointercancel', 'lostpointercapture' ] ) over.addEventListener( type, e => touches.delete( e.pointerId ) );

function steering() {

	const on = new Set( [ ...touches.values(), ...[ ...held ].map( code => KEYS[ code ] ) ] );
	$( 'left' ).classList.toggle( 'on', on.has( 'left' ) ); $( 'right' ).classList.toggle( 'on', on.has( 'right' ) );
	const brake = on.has( 'brake' ) || ( on.has( 'left' ) && on.has( 'right' ) );
	return { turn: brake ? 0 : on.has( 'left' ) ? - 1 : on.has( 'right' ) ? 1 : 0, brake };

}

// --- drawing -------------------------------------------------------------------------

function size() {

	ratio = Math.min( 2, devicePixelRatio || 1 ); W = innerWidth; H = innerHeight;
	over.width = W * ratio; over.height = H * ratio;
	view?.resize( W, H );

}
addEventListener( 'resize', size );

// How far along the route a ridden line is at each of its spots, worked out once: the nearest point of the route,
// looking on from where it last was.
function alongOf( line ) {

	let at = 0;
	return line.map( ( [ x, y ] ) => {

		let best = Infinity, found = at;
		for ( let i = at; i < Math.min( route.points.length, at + 14 ); i ++ ) { const far = Math.hypot( x - route.points[ i ][ 0 ], y - route.points[ i ][ 1 ] ); if ( far < best ) { best = far; found = i; } }
		at = found;
		return route.run[ found ];

	} );

}

// Who's where, the furthest along first.
function standings( t ) {

	const score = g => { g.along ??= alongOf( g.line ); const i = Math.floor( t / ( SAMPLE * STEP ) ); return i >= g.line.length - 1 ? 1e7 - g.ms : g.along[ i ]; };
	const riders = [ { name: 'You', colour: '#ffffff', me: true, score: ride.done ? 1e7 - total() : ride.s }, ...ghosts.map( g => ( { name: g.name, colour: g.colour, score: score( g ) } ) ) ].sort( ( a, b ) => b.score - a.score );
	if ( riders.length < 2 ) return;
	const place = riders.findIndex( r => r.me ), rows = riders.slice( 0, 4 );
	if ( place >= 4 ) rows[ 3 ] = riders[ place ];
	ctx.fillStyle = 'rgba(11,19,34,0.75)'; ctx.beginPath(); ctx.roundRect( 10, 66, 150, rows.length * 20 + 12, 10 ); ctx.fill();
	ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
	rows.forEach( ( r, i ) => {

		const y = 82 + i * 20;
		ctx.fillStyle = r.colour; ctx.beginPath(); ctx.arc( 36, y, 5, 0, 7 ); ctx.fill();
		ctx.font = `${ r.me ? 800 : 500 } 13px system-ui, sans-serif`; ctx.fillStyle = r.me ? '#ffd60a' : '#fff';
		ctx.fillText( String( riders.indexOf( r ) + 1 ), 18, y ); ctx.fillText( r.name, 48, y, 104 );

	} );

}

// A small map in the corner: the streets, the drops, you and the others.
let chart = null;
function minimap( t ) {

	const [ wide, tall ] = meta.size, scale = Math.min( 110 / ( wide * 2 ), 150 / ( tall * 2 ) ), w = wide * 2 * scale, h = tall * 2 * scale;
	if ( ! chart ) {

		chart = document.createElement( 'canvas' );
		chart.width = w * 2; chart.height = h * 2;
		const g = chart.getContext( '2d' );
		g.scale( 2 * scale, 2 * scale ); g.translate( wide, tall );
		g.fillStyle = 'rgba(11,19,34,0.8)'; g.fillRect( - wide, - tall, wide * 2, tall * 2 );
		g.lineCap = 'round';
		for ( const { p, w: across, k } of course.streets ) {

			if ( ! k ) continue;
			g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = across * 0.8; g.beginPath();
			for ( let i = 0; i < p.length; i += 2 ) g.lineTo( p[ i ], - p[ i + 1 ] );
			g.stroke();

		}
		g.strokeStyle = '#ffd60a'; g.lineWidth = 7; g.beginPath();
		for ( const [ x, y ] of route.points ) g.lineTo( x, - y );
		g.stroke();

	}
	const left = W - w - 10, top = 66;
	ctx.drawImage( chart, left, top, w, h );
	const dot = ( x, y, colour, r ) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc( left + ( x + wide ) * scale, top + ( tall - y ) * scale, r, 0, 7 ); ctx.fill(); };
	meta.drops.forEach( ( d, i ) => { if ( i >= ride.next ) dot( d[ 0 ], d[ 1 ], i === ride.next ? '#ffd60a' : '#c9d3e3', 5 ); } );
	for ( const g of ghosts ) { const at = spotAt( g.line, t ); dot( at.x, at.y, g.colour, 3 ); }
	dot( ride.bike.x, ride.bike.y, '#ffffff', 4 );

}

const ridersAt = t => ghosts.map( g => ( { name: g.name, colour: g.colour, ...spotAt( g.line, t ) } ) );

function frame( time ) {

	requestAnimationFrame( frame );
	const dt = Math.min( 0.1, ( time - last ) / 1000 || 0 );
	last = time;
	if ( ! view ) return;
	ctx.setTransform( ratio, 0, 0, ratio, 0, 0 );
	ctx.clearRect( 0, 0, W, H );
	if ( state !== 'ride' ) {

		// Today's rides going round, three times as quick as they were ridden.
		const longest = Math.max( 30, ...ghosts.map( g => g.line.length * SAMPLE * STEP ) );
		const t = ( ( time - replayFrom ) / 1000 * 3 ) % ( longest + 6 );
		view.set( { clock: t, next: 0, riders: ridersAt( t ), time } );
		view.overview( time, W > 760 || card.hidden ? 1 : Math.max( 0.4, ( H - card.offsetHeight - 16 ) / H ) );
		view.draw();
		return;

	}
	let input = steering();
	if ( countdown > 0 ) {

		countdown -= dt;
		say( countdown > 0 ? String( Math.ceil( countdown ) ) : 'Go!', '#ffd60a', countdown > 0 ? 1 : 0.7 );

	} else {

		for ( owed += dt; owed >= STEP && ! ride.done; owed -= STEP ) for ( const event of ride.step( input ) ) {

			if ( event === 'red' ) say( `Red light! +${ FINE } s`, '#ff5d5d' );
			if ( event === 'crash' ) { say( 'Ouch!', '#ff5d5d' ); navigator.vibrate?.( 200 ); }
			if ( event === 'shave' ) say( 'Close one!', '#2ee6d6', 0.6 );
			if ( event === 'drop' ) say( 'Delivered. Next one!', '#7be08a' );

		}

	}
	lean += ( input.turn - lean ) * Math.min( 1, dt * 8 );
	const t = ride.steps * STEP;
	view.set( { clock: ride.clock(), next: ride.next, riders: ridersAt( t ), time } );
	view.traffic( ride.cars, ride.s );
	view.follow( ride.bike, ride.s, ride.d, lean, ride.stun > 0, dt );
	view.draw();
	standings( t );
	minimap( t );
	sayFor -= dt;
	if ( sayFor <= 0 ) $( 'say' ).textContent = '';
	$( 'time' ).textContent = ( total() / 1000 ).toFixed( 1 );
	$( 'goal' ).textContent = `Drop ${ Math.min( ride.next + 1, meta.drops.length ) } of ${ meta.drops.length }`;
	if ( ride.done ) finish();

}

// The city under the loading screen is ready: the button out says so.
addEventListener( 'message', e => {

	if ( e.source !== parent || e.data?.courier !== 'ready' ) return;
	cityReady = true;
	const leave = $( 'leave' );
	if ( leave ) { leave.textContent = 'Enter the city'; leave.classList.add( 'go' ); }

} );

( async () => {

	try {

		const res = await fetch( `/courier/${ meta.id }.json` );
		if ( ! res.ok ) throw new Error( res.status );
		course = await res.json();

	} catch {

		card.replaceChildren( el( 'p', { textContent: 'Today\'s course didn\'t load. Check your connection.' } ), el( 'div', { className: 'row' }, el( 'button', { type: 'button', textContent: 'Try again', onclick: () => location.reload() } ), leaveButton() ) );
		card.hidden = false;
		return;

	}

	try {

		route = createRoute( course.route );
		view = createScene( canvas, { ...course, ...meta } );

	} catch {

		card.replaceChildren( el( 'p', { textContent: 'This browser couldn\'t draw the race.' } ), el( 'div', { className: 'row' }, leaveButton() ) );
		card.hidden = false;
		return;

	}
	size();
	takeBoard( board );
	menu();
	if ( embed && parent !== window ) parent.postMessage( { courier: 'here' }, location.origin );
	// (For the tests.)
	window.courier = { get state() { return state; }, get ride() { return ride; }, course: meta, day };
	fetchBoard();
	// (No riding till the cars can be seen.)
	try { await view.ready; } catch {

		card.replaceChildren( el( 'p', { textContent: 'The cars didn\'t load. Check your connection.' } ), el( 'div', { className: 'row' }, el( 'button', { type: 'button', textContent: 'Try again', onclick: () => location.reload() } ), leaveButton() ) );
		return;

	}
	carsIn = true;
	const go = $( 'go' );
	if ( go ) { go.disabled = false; go.textContent = 'Ride'; }

} )();
requestAnimationFrame( frame );
