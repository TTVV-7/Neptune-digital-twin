import { createView } from '../render.js';
import { createBoard } from '../board.js';
import { countRun } from '../count.js';
import { createAccount } from '../account.js';
import { createSound } from '../sound.js';
import { createCarry } from './carry.js';
import { drawMore, portrait } from './art.js';
import { bank, BLAST, buyCar, buyUpgrade, CARS, carOf, countMedals, CREW, doneBefore, FALLS, GADGETS, haulOf, jobAt, jobOf, JOBS, MEDALS, mostOf, nextBuy, openJob, priceOf, reached, readSave, rigOf, SPRINGS, streakOf, todaysJob, UPGRADES, WEAPONS } from './jobs.js';
import { createRoad, LONG } from './road.js';
import { createRun, steerTo } from './run.js';

// Highway Heist (/heist/highway/, drive/heist/highway/index.html): Hometown Heist's sister. No map: its
// highways are made up (road.js), so it opens at once and works anywhere. Pick a job and a car in the
// hideout, drive the haul from A to B (run.js), and spend what you got away with (jobs.js).
// ?job=<id> opens on one that's unlocked.

const $ = id => document.getElementById( id );
const SAVE = 'highway-heist.save';
let carry = null;
const store = () => { try { localStorage.setItem( SAVE, JSON.stringify( save ) ); } catch { /* nowhere to keep it */ } carry?.changed(); };
let save;
try { save = readSave( localStorage.getItem( SAVE ) ); } catch { save = readSave( null ); }
const money = n => `$${ Math.round( n ).toLocaleString( 'en-US' ) }`;

const canvas = $( 'town' ), ink = $( 'ink' ), pen = ink.getContext( '2d' );
let view;
try { view = createView( canvas, { more: drawMore } ); } catch ( err ) { document.querySelector( '.pitch' ).textContent = 'This browser can\'t draw the game (it needs WebGL 2).'; throw err; }
const sound = createSound();
let sayTimer = 0;
const say = text => { $( 'say' ).textContent = text; $( 'say' ).classList.add( 'on' ); clearTimeout( sayTimer ); sayTimer = setTimeout( () => $( 'say' ).classList.remove( 'on' ), 1500 ); };

let run = null, road = null, mode = 'hideout', clock = 0, job = jobOf( new URLSearchParams( location.search ).get( 'job' ) ?? save.at );
if ( ! openJob( save, job.id ) ) job = jobOf( save.at );
let looking = save.car, W = 1, H = 1;
const cam = { x: 0, y: 0, tall: 90 }, laid = new Map(), drops = [];

// --- the road, laid ahead and taken up behind ---

function lay( all = false ) {

	const from = Math.floor( ( cam.y - 90 ) / LONG ), to = Math.floor( ( cam.y + 130 ) / LONG );
	for ( const [ n, c ] of laid ) if ( n < from || n > to + 1 ) { c.drawn.dispose(); laid.delete( n ); }
	// (One a frame, a little ahead of being seen, so none is ever felt.)
	for ( let n = from; n <= to + ( all ? 0 : 1 ); n ++ ) if ( ! laid.has( n ) ) { const c = road.chunk( n ); laid.set( n, { lamps: c.lamps, drawn: view.add( c ) } ); if ( ! all ) return; }

}
const lamps = () => [ ...laid.values() ].flatMap( c => c.lamps );

function set( j ) {

	for ( const c of laid.values() ) c.drawn.dispose();
	laid.clear();
	job = j;
	const seed = 1 + Math.floor( Math.random() * 1e6 );
	road = createRoad( job, seed );
	const rig = rigOf( carOf( save.car ), save.ups );
	run = createRun( { road, job, rig, haul: haulOf( { job, rig, before: doneBefore( save, job ) } ), view, sound, say } );
	view.hour( job.hour );
	drops.length = 0;
	aim = run.you.off; cam.y = run.you.y + 20; cam.x = 0; cam.tall = tall( 16 );
	lay( true );

}

// --- the hideout ---

const el = ( tag, props = {}, ...kids ) => { const e = Object.assign( document.createElement( tag ), props ); e.append( ...kids ); return e; };
function paintHideout() {

	$( 'bank' ).textContent = money( save.cash );
	// Every job there is, and past the last of them as far as you've got. (Locked ones say so, five at a time.)
	const at = reached( save ), row = ( j, open, words, name = `${ j.from } to ${ j.to }` ) => {

		const won = save.medals[ j.id ] ?? 0, b = el( 'button', { type: 'button', disabled: ! open }, el( 'em', {}, name ), el( 'b', { textContent: money( j.pay ) } ), el( 'span', { textContent: words } ), el( 'i', { ariaLabel: `${ j.heat } of 5 police, ${ countMedals( won ) } of 3 medals` }, '★'.repeat( j.heat ), ...( j.id === 'today' ? [] : [ el( 'u', {}, ...[ 1, 2, 4 ].map( bit => el( 's', { className: won & bit ? 'on' : '' } ) ) ) ] ) ) );
		b.dataset.job = j.id; b.setAttribute( 'aria-pressed', String( j.id === job.id ) );
		b.addEventListener( 'click', () => { if ( j.id !== 'today' ) { save.at = j.id; store(); } set( j ); paintHideout(); b.isConnected || $( 'jobs-box' ).querySelector( `[data-job="${ j.id }"]` )?.focus( { preventScroll: true } ); } );
		return b;

	}, sky = j => [ j.hour === 'day' ? '' : j.hour, j.wet ? 'wet' : '', j.fog ? 'fog' : '' ].filter( Boolean ).map( w => `, ${ w }` ).join( '' );
	const today = todaysJob( save ), run_ = streakOf( save, today.day ), done = save.day === today.day;
	$( 'today' ).replaceChildren( row( today, true, done ? `Done. ${ run_ } day${ run_ === 1 ? '' : 's' } in a row, a new one tomorrow` : `Today's job, for double${ run_ ? `. ${ run_ } day${ run_ === 1 ? '' : 's' } in a row so far` : '' }` ) );
	const was = $( 'jobs' ).scrollTop, across = $( 'jobs' ).scrollLeft;
	$( 'jobs' ).replaceChildren( ...Array.from( { length: Math.max( JOBS.length, at + 1 ) }, ( _, i ) => { const j = jobAt( i ), open = i <= at, best = save.done[ j.id ]; return row( j, open, ! open ? i === at + 1 ? `Do ${ jobAt( at ).to } first` : `Job ${ i + 1 }` : best ? `Done in ${ clockOf( best ) }, quick is ${ clockOf( j.par ) }` : `${ j.haul }${ sky( j ) }`, `${ i + 1 }. ${ j.from } to ${ j.to }` ); } ) );
	$( 'jobs' ).scrollTop = was; $( 'jobs' ).scrollLeft = across;
	const medals = Object.values( save.medals ).reduce( ( a, m ) => a + countMedals( m ), 0 );
	$( 'far' ).textContent = `${ Object.keys( save.done ).length } done, ${ medals } medal${ medals === 1 ? '' : 's' }`;
	const i = CARS.findIndex( c => c.id === looking ), car = CARS[ i ], mine = save.cars.includes( car.id );
	$( 'car-back' ).disabled = i === 0; $( 'car-next' ).disabled = i === CARS.length - 1;
	$( 'car-words' ).firstElementChild.textContent = car.name; $( 'car-words' ).lastElementChild.textContent = car.line;
	$( 'buy-car' ).hidden = mine; $( 'buy-car' ).textContent = save.cash >= car.price ? `BUY IT, ${ money( car.price ) }` : `${ money( car.price ) }, ${ money( car.price - save.cash ) } TO GO`; $( 'buy-car' ).disabled = save.cash < car.price;
	const art = $( 'car-art' ), g = art.getContext( '2d' ), s = view.art.mine, sheet = view.sheet, long = 430;
	view.redraw( kit => kit.dress( car.id, save.ups ) );
	g.clearRect( 0, 0, art.width, art.height );
	g.save(); g.translate( art.width / 2, art.height / 2 ); g.rotate( Math.PI / 2 ); g.scale( long / 6, long / 6 );
	g.globalAlpha = mine ? 1 : 0.45;
	g.drawImage( sheet, s.u0 * sheet.width, ( 1 - s.v1 ) * sheet.height, ( s.u1 - s.u0 ) * sheet.width, ( s.v1 - s.v0 ) * sheet.height, - s.w / 2, - s.h / 2, s.w, s.h );
	// (Whoever's been hired sits in it, guns out once they have them.)
	for ( const { id, side } of CREW ) { const n = Math.min( 3, save.ups[ id ] ?? 0 ); if ( ! n ) continue; const p = view.art[ `${ id }${ n }` ]; g.save(); g.translate( side * ( car.wide / 2 - 0.02 ), - ( car.seat ?? 0 ) ); g.rotate( side * 0.6 ); g.drawImage( sheet, p.u0 * sheet.width, ( 1 - p.v1 ) * sheet.height, ( p.u1 - p.u0 ) * sheet.width, ( p.v1 - p.v0 ) * sheet.height, - p.w / 2, - p.h / 2, p.w, p.h ); g.restore(); }
	g.restore();
	const card = up => {

		const at = save.ups[ up.id ] ?? 0, most = mostOf( up.id ), line = up.line ?? up.lines[ Math.min( at, most - 1 ) ], price = priceOf( up.id, at ), can = price !== null && save.cash >= price;
		const b = el( 'button', { type: 'button', disabled: ! can, className: can ? 'can' : '' }, el( 'em', { textContent: price === null ? 'FULL' : money( price ) } ), up.name, el( 'span', { textContent: line } ), el( 'u', {}, ...Array.from( { length: most }, ( _, k ) => el( 'i', { className: k < at ? 'on' : '' } ) ) ) );
		b.dataset.up = up.id; b.setAttribute( 'aria-label', `${ up.name }: ${ line }. Level ${ at } of ${ most }${ price === null ? '' : `, next ${ money( price ) }` }` );
		b.addEventListener( 'click', () => { if ( ! buyUpgrade( save, up.id ) ) return; store(); sound.wake(); sound.till(); set( job ); paintHideout(); $( 'title' ).querySelector( `[data-up="${ up.id }"]` )?.focus(); } );
		if ( up.side ) { const face = el( 'canvas', { width: 100, height: 100 } ); portrait( up.id, face.getContext( '2d' ) ); b.prepend( face ); }
		return b;

	};
	$( 'ups' ).replaceChildren( ...UPGRADES.map( card ) );
	$( 'more' ).replaceChildren( ...[ ...CREW, ...GADGETS, ...WEAPONS ].map( card ) );

}
const clockOf = s => `${ Math.floor( s / 60 ) }:${ String( Math.floor( s % 60 ) ).padStart( 2, '0' ) }`;
function turnCar( by ) { looking = CARS[ Math.max( 0, Math.min( CARS.length - 1, CARS.findIndex( c => c.id === looking ) + by ) ) ].id; if ( save.cars.includes( looking ) ) { save.car = looking; store(); set( job ); } paintHideout(); }
$( 'car-back' ).addEventListener( 'click', () => turnCar( - 1 ) );
$( 'car-next' ).addEventListener( 'click', () => turnCar( 1 ) );
$( 'buy-car' ).addEventListener( 'click', () => { if ( buyCar( save, looking ) ) { store(); sound.wake(); sound.till(); set( job ); paintHideout(); } } );

const panels = { hideout: 'title', paused: 'paused', end: 'end', play: 'hud', over: 'hud' };
function show( m ) { mode = m; for ( const id of [ 'title', 'paused', 'end', 'hud' ] ) $( id ).hidden = panels[ m ] !== id; if ( m === 'hideout' ) seeJob(); }
// (Only the list moves, not the hideout it's in.)
function seeJob() { const box = $( 'jobs' ), b = box.querySelector( '[aria-pressed="true"]' ); if ( ! b ) return; const a = b.getBoundingClientRect(), o = box.getBoundingClientRect(); box.scrollTop += a.top - o.top - ( o.height - a.height ) / 2; box.scrollLeft += a.left - o.left - ( o.width - a.width ) / 2; }

function hideout() { looking = save.car; set( job.id === 'today' ? todaysJob( save ) : jobOf( save.at ) ); paintHideout(); show( 'hideout' ); }
function begin() {

	sound.wake();
	set( job );
	view.redraw( kit => kit.dress( save.car, save.ups ) );
	for ( const [ id, has ] of [ [ 'jump', 'springs' ], [ 'blast', 'blast' ] ] ) $( id ).hidden = ! run.rig[ has ];
	$( 'fire' ).hidden = ! WEAPONS.some( w => run.rig[ w.id ] );
	$( 'from' ).textContent = job.from; $( 'to' ).textContent = job.to;
	drop(); show( 'play' ); paintHud( true ); clock = 0;
	say( `${ job.from.toUpperCase() } TO ${ job.to.toUpperCase() }` );
	countRun( 'highway_go' );

}

const board = createBoard( { id: 'highway-heist', place: $( 'end-board' ), buttons: [ $( 'top' ), $( 'top-end' ) ] } );
function over() {

	show( 'over' ); drop();
	countRun( run.state.over === 'MADE IT' ? 'highway_made' : 'highway_lost' );
	const done = job, take = bank( save, run );
	store();
	// (Only a getaway counts: the haul has to get there.)
	board.ran( run.state.over === 'MADE IT' ? take.run : 0, run.state.time );
	setTimeout( () => {

		if ( mode !== 'over' ) return;
		const made = run.state.over === 'MADE IT', s = run.state, rows = [ [ `${ done.haul }, as you set off`, money( s.full ) ], [ made ? 'Lost on the way' : 'All of it lost', `-${ money( take.lost - ( made ? Math.min( take.lost, Math.round( s.fined / 10 ) * 10 ) : 0 ) ) }` ], ...( made && s.fined > 5 ? [ [ 'Fines, for ordinary cars', `-${ money( Math.min( take.lost, Math.round( s.fined / 10 ) * 10 ) ) }` ] ] : [] ), ...( take.bounty ? [ [ 'Police cars you got rid of', `+${ money( take.bounty ) }` ] ] : [] ), ...( take.extra ? [ [ `New medal: ${ MEDALS.filter( ( _, k ) => k && take.won & 1 << k ).join( ' and ' ).toLowerCase() }`, money( take.extra ) ] ] : [] ) ], fell = CREW.filter( c => s.fell.includes( c.id ) ).map( c => c.name ).join( ' and ' );
		$( 'end' ).classList.toggle( 'made', made );
		$( 'end' ).querySelector( 'h2' ).textContent = s.over;
		$( 'end-place' ).textContent = made ? `${ done.from } to ${ done.to } in ${ clockOf( s.time ) }${ take.best ? ', your quickest yet' : '' }. ${ countMedals( take.medals ) } of 3 medals, ${ s.close } close shave${ s.close === 1 ? '' : 's' }, ${ s.wrecks } wreck${ s.wrecks === 1 ? '' : 's' }.` : `${ Math.max( 1, Math.round( ( 1 - run.you.y / done.long ) * 100 ) ) }% of the way still to go to ${ done.to }.`;
		if ( fell ) $( 'end-place' ).append( ` ${ fell } fell out, and will be back for the next one.` );
		$( 'end-list' ).replaceChildren( ...rows.map( ( [ a, b ] ) => el( 'tr', {}, el( 'td', { textContent: a } ), el( 'td', { textContent: b } ) ) ) );
		$( 'end-cash' ).textContent = `+${ money( take.total ) }`;
		const want = nextBuy( save );
		$( 'end-next' ).textContent = take.next ? `New job: ${ take.next.from } to ${ take.next.to }, for ${ money( take.next.pay ) }.` : take.streak ? `${ take.streak } day${ take.streak === 1 ? '' : 's' } in a row. There's a new one tomorrow.` : made && ! ( take.medals & 4 ) && done.id !== 'today' ? `Under ${ clockOf( done.par ) } gets you the quick medal.` : made && ! ( take.medals & 2 ) && done.id !== 'today' ? 'Three quarters of the haul gets you the tidy medal.' : want && save.cash >= want.price ? `You have ${ money( save.cash ) }. ${ want.up.name } costs ${ money( want.price ) }.` : `You have ${ money( save.cash ) }.`;
		show( 'end' ); $( 'again' ).focus( { preventScroll: true } );

	}, run.state.over === 'MADE IT' ? 1500 : 1700 );

}

$( 'play' ).addEventListener( 'click', begin );
$( 'retry' ).addEventListener( 'click', begin );
$( 'again' ).addEventListener( 'click', hideout );
$( 'leave' ).addEventListener( 'click', hideout );
$( 'resume' ).addEventListener( 'click', () => { sound.wake(); drop(); show( 'play' ); } );
function pause() { if ( mode !== 'play' ) return; drop(); show( 'paused' ); sound.run( { speed: 0, gas: 0, slip: 0, chase: 0, time: clock, on: false } ); }
$( 'pause' ).addEventListener( 'click', pause );
document.addEventListener( 'visibilitychange', () => { if ( document.hidden ) pause(); } );
const muteWords = () => { $( 'mute' ).textContent = sound.muted ? 'SOUND OFF' : 'SOUND ON'; };
$( 'mute' ).addEventListener( 'click', () => { sound.wake(); sound.mute( ! sound.muted ); muteWords(); } );
muteWords();
$( 'share' ).addEventListener( 'click', async () => {

	const s = run.state, text = s.over === 'MADE IT' ? `I got ${ money( s.loot ) } of ${ job.haul.toLowerCase() } from ${ job.from } to ${ job.to } in ${ clockOf( s.time ) }. Your turn.` : `I was ${ s.over.toLowerCase() } on the way to ${ job.to }. See if you can do better.`, url = 'https://worlddrive.app/highway-heist?ref=heist-share';
	try { if ( navigator.share ) await navigator.share( { text, url } ); else { await navigator.clipboard.writeText( `${ text } ${ url }` ); $( 'share' ).textContent = 'COPIED'; setTimeout( () => { $( 'share' ).textContent = 'SHARE'; }, 1500 ); } } catch { /* thought better of it */ }

} );

// --- hands: keys, a finger, a pad ---

const held = new Set();
// The jump and the shockwave: a tap each, held till the next frame sees it.
const TAPS = [ 'jump', 'blast', 'fire' ], taps = Object.fromEntries( TAPS.map( k => [ k, false ] ) ), padWas = {};
let thumb = null, aim = 0, boosting = false, braking = false;
addEventListener( 'keydown', e => {

	if ( e.code === 'Escape' || e.code === 'KeyP' ) { if ( mode === 'paused' ) $( 'resume' ).click(); else pause(); return; }
	if ( e.code === 'Enter' && ! ( e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement ) ) { if ( mode === 'hideout' ) begin(); else if ( mode === 'paused' ) $( 'resume' ).click(); }
	if ( mode === 'play' || mode === 'over' ) { if ( /^(Arrow|Space)/.test( e.code ) ) e.preventDefault(); if ( ! e.repeat ) { if ( /^Key[XJ]$/.test( e.code ) ) taps.jump = true; if ( /^Key[CK]$/.test( e.code ) ) taps.blast = true; if ( e.code === 'KeyF' ) taps.fire = true; const arm = /^Digit[123]$/.test( e.code ) && WEAPONS[ e.code.at( - 1 ) - 1 ]; if ( arm ) taps.fire = arm.id; } held.add( e.code ); }

} );
addEventListener( 'keyup', e => held.delete( e.code ) );
function drop() { held.clear(); for ( const k of TAPS ) taps[ k ] = false; thumb = null; boosting = braking = false; }
addEventListener( 'blur', drop );
const touch = () => document.documentElement.classList.add( 'touch' );
if ( matchMedia( '(pointer: coarse)' ).matches ) touch();
// The car goes across as your finger does, wherever on the glass it is: it's the move that counts.
canvas.addEventListener( 'pointerdown', e => { if ( e.pointerType === 'mouse' && e.button ) return; if ( e.pointerType !== 'mouse' ) touch(); if ( thumb || mode !== 'play' ) return; thumb = { id: e.pointerId, x: e.clientX }; aim = run.you.off; canvas.setPointerCapture( e.pointerId ); } );
canvas.addEventListener( 'pointermove', e => { if ( e.pointerId !== thumb?.id ) return; aim = Math.max( road.left + 1, Math.min( road.right - 1, aim + ( e.clientX - thumb.x ) * cam.tall / H * 1.35 ) ); thumb.x = e.clientX; } );
for ( const type of [ 'pointerup', 'pointercancel' ] ) canvas.addEventListener( type, e => { if ( e.pointerId === thumb?.id ) thumb = null; } );
for ( const [ id, f ] of [ [ 'nitro', on => { boosting = on; } ], [ 'brake', on => { braking = on; } ] ] ) { $( id ).addEventListener( 'pointerdown', e => { e.preventDefault(); f( true ); $( id ).setPointerCapture( e.pointerId ); } ); for ( const type of [ 'pointerup', 'pointercancel' ] ) $( id ).addEventListener( type, () => f( false ) ); }
for ( const id of TAPS ) $( id ).addEventListener( 'pointerdown', e => { e.preventDefault(); taps[ id ] = true; } );
document.addEventListener( 'contextmenu', e => { if ( e.target === canvas || e.target.closest?.( '#hud' ) ) e.preventDefault(); } );

let robot = null, thumbed = false;
function hands( dt ) {

	if ( robot ) return robot( dt );
	const on = ( ...codes ) => codes.some( c => held.has( c ) );
	const pad = [ ...navigator.getGamepads?.() ?? [] ].find( p => p?.connected ), x = pad?.axes[ 0 ] ?? 0;
	for ( const [ k, n ] of [ [ 'jump', 1 ], [ 'blast', 2 ], [ 'fire', 3 ] ] ) { const down = !! pad?.buttons[ n ]?.pressed; if ( down && ! padWas[ k ] ) taps[ k ] = true; padWas[ k ] = down; }
	const { jump, blast, fire } = taps;
	for ( const k of TAPS ) taps[ k ] = false;
	let steer = ( on( 'ArrowRight', 'KeyD' ) ? 1 : 0 ) - ( on( 'ArrowLeft', 'KeyA' ) ? 1 : 0 );
	const gas = ( on( 'ArrowUp', 'KeyW' ) || pad?.buttons[ 7 ]?.pressed ? 1 : 0 ) - ( on( 'ArrowDown', 'KeyS' ) || braking || pad?.buttons[ 6 ]?.pressed ? 1 : 0 );
	if ( ! steer && Math.abs( x ) > 0.15 ) steer = x;
	// (A finger that's lifted leaves the car in its lane, the bends taken care of.)
	if ( thumb ) thumbed = true; else if ( steer ) thumbed = false;
	const fingers = document.documentElement.classList.contains( 'touch' );
	if ( thumbed ) steer = steerTo( run, aim );
	return { steer, gas: gas || ( fingers ? 1 : 0 ), nitro: on( 'Space', 'ShiftLeft', 'ShiftRight' ) || boosting || !! pad?.buttons[ 0 ]?.pressed, jump, blast, fire };

}

// --- the picture ---

let ratio = Math.min( devicePixelRatio, 2 ), slow = 0;
const tall = v => ( W > H ? 76 : Math.max( 92, 34 * H / W ) ) * ( 1 + Math.min( 1, v / 55 ) * 0.16 );
function size() { W = innerWidth; H = innerHeight; view.size( W, H, ratio ); const k = Math.min( devicePixelRatio, 2 ); ink.width = W * k; ink.height = H * k; pen.setTransform( k, 0, 0, k, 0, 0 ); }
addEventListener( 'resize', size );
size();

let shown = {};
function paintHud( all ) {

	const s = run.state, put = ( k, v, f ) => { if ( all || shown[ k ] !== v ) { shown[ k ] = v; f( v ); } };
	put( 'cash', Math.round( ( s.loot + s.bounty ) / 10 ) * 10, v => { const less = v < ( shown.loot ?? v ); shown.loot = v; $( 'cash' ).firstElementChild.textContent = money( v ); if ( less && ! all ) { $( 'cash' ).classList.add( 'less' ); clearTimeout( shown.red ); shown.red = setTimeout( () => $( 'cash' ).classList.remove( 'less' ), 350 ); } } );
	// (A notch on the car's bar for each of the crew still to lose, where they'd go.)
	put( 'crew', run.crew.filter( c => ! c.out ).length, v => { const left = FALLS.filter( at => s.hp / run.rig.hp > at ).slice( 0, v ); $( 'health' ).querySelectorAll( 's' ).forEach( ( e, i ) => { e.hidden = left[ i ] === undefined; e.style.left = `${ ( left[ i ] ?? 0 ) * 100 }%`; } ); } );
	put( 'combo', run.many(), v => { $( 'combo' ).textContent = v > 1 ? `x${ v }` : ''; } );
	put( 'hp', Math.ceil( s.hp / run.rig.hp * 100 ), v => { $( 'health' ).firstElementChild.style.width = `${ v }%`; $( 'health' ).classList.toggle( 'low', v < 35 ); $( 'health' ).setAttribute( 'aria-valuenow', v ); } );
	put( 'tank', Math.round( s.nitro / run.rig.tank * 100 ), v => { $( 'tank' ).firstElementChild.style.width = `${ v }%`; $( 'nitro' ).classList.toggle( 'dry', v < 8 ); } );
	put( 'at', Math.round( Math.min( 1, run.you.y / job.long ) * 1000 ) / 10, v => { $( 'line' ).firstElementChild.style.width = `${ v }%`; $( 'line' ).lastElementChild.style.left = `${ v }%`; } );
	put( 'chased', s.nearest < 45, v => $( 'line' ).classList.toggle( 'chased', v ) );
	put( 'speed', Math.round( run.you.vy * 3.6 / 3 ) * 3, v => { $( 'speed' ).firstElementChild.textContent = v; } );
	for ( const [ id, left, all ] of [ [ 'jump', s.jumpIn, SPRINGS[ run.rig.springs ]?.again ], [ 'blast', s.blastIn, BLAST[ run.rig.blast ]?.again ] ] ) if ( all ) put( id, Math.ceil( left / all * 40 ), v => { $( id ).style.setProperty( '--wait', `${ v * 2.5 }%` ); $( id ).classList.toggle( 'ready', ! v ); } );
	// (What's left of each, and lit when there's somebody to use one on.)
	put( 'arms', WEAPONS.filter( w => run.rig[ w.id ] ).map( w => `${ w.name } ${ s[ w.id ] }` ).join( ' · ' ), v => { $( 'fire' ).querySelector( 'span' ).textContent = v; $( 'fire' ).querySelector( 'u' ).textContent = `${ WEAPONS.reduce( ( n, w ) => n + s[ w.id ], 0 ) } LEFT`; } );
	put( 'arm', s.arm ?? '', v => $( 'fire' ).classList.toggle( 'ready', !! v ) );
	put( 'held', Math.round( s.held * 20 ), v => { $( 'held' ).hidden = v < 2; $( 'held' ).style.setProperty( '--at', `${ v * 5 }%` ); } );

}

function paintInk( dt ) {

	pen.clearRect( 0, 0, W, H );
	const k = H / cam.tall;
	// Rain, in streaks that lean back the faster you go.
	if ( job.wet && ( mode === 'play' || mode === 'over' || mode === 'hideout' ) ) {

		while ( drops.length < Math.min( 130, W * H / 7000 ) ) drops.push( [ Math.random() * W, Math.random() * H, 0.6 + Math.random() * 0.8 ] );
		pen.strokeStyle = job.land === 'snow' ? 'rgba(255,255,255,.75)' : 'rgba(224,240,248,.4)'; pen.lineWidth = job.land === 'snow' ? 3 : 1.6; pen.lineCap = 'round'; pen.beginPath();
		const fall = 260 + run.you.vy * 22, long = job.land === 'snow' ? 4 : 24;
		for ( const d of drops ) { d[ 1 ] += fall * d[ 2 ] * dt * ( job.land === 'snow' ? 0.6 : 1 ); if ( d[ 1 ] > H + 20 ) { d[ 0 ] = Math.random() * W; d[ 1 ] = - 20; } pen.moveTo( d[ 0 ], d[ 1 ] ); pen.lineTo( d[ 0 ] + 2, d[ 1 ] - long * d[ 2 ] ); }
		pen.stroke();

	}
	// Fog: the road ahead comes out of it late.
	if ( job.fog ) { const far = pen.createLinearGradient( 0, 0, 0, H * ( W > H ? 0.6 : 0.62 ) ), c = job.hour === 'night' ? '74,72,104' : job.hour === 'dusk' ? '214,178,168' : '226,232,234'; far.addColorStop( 0, `rgba(${ c },.97)` ); far.addColorStop( 0.42, `rgba(${ c },.86)` ); far.addColorStop( 1, `rgba(${ c },0)` ); pen.fillStyle = far; pen.fillRect( 0, 0, W, H ); }
	if ( mode !== 'play' && mode !== 'over' ) return;
	pen.textAlign = 'center'; pen.lineJoin = 'round'; pen.strokeStyle = '#241d3d';
	for ( const f of run.floats ) {

		// (They stay by the car, not the bit of road it was on, or they'd be gone in a blink.)
		f.up ??= f.y - run.you.y;
		const x = Math.max( 60, Math.min( W - 60, W / 2 + ( f.x - cam.x ) * k ) ), y = H / 2 - ( run.you.y + f.up - cam.y ) * k - 26 - f.age * 50 - ( f.lift ?? 0 ), pop = f.age < 0.12 ? 0.6 + f.age * 4.5 : 1.14 - Math.min( 0.14, f.age - 0.12 );
		pen.globalAlpha = Math.min( 1, ( 1.15 - f.age ) * 3.5 );
		const px = ( f.big ? 25 : 18 ) * pop;
		pen.font = `${ px }px Bungee, Impact, sans-serif`; pen.lineWidth = px * 0.26;
		pen.strokeText( f.text, x, y ); pen.fillStyle = f.bad ? '#ff6a5e' : f.big ? '#ffe14d' : '#fbeccb'; pen.fillText( f.text, x, y );
		if ( f.word ) { pen.font = `${ px * 0.72 }px Bungee, Impact, sans-serif`; pen.strokeText( f.word, x, y - px ); pen.fillStyle = '#fff'; pen.fillText( f.word, x, y - px ); }

	}
	// And one coming the wrong way, from ahead.
	for ( const c of run.cops ) { const y = H / 2 - ( c.y - cam.y ) * k; if ( ! c.head || c.dead || y > 0 ) continue; const x = W / 2 + ( c.off + road.xAt( run.you.y + 40 ) - cam.x ) * k, big = Math.floor( clock * 7 ) % 2 ? 15 : 12; pen.globalAlpha = 1; pen.strokeStyle = '#241d3d'; pen.fillStyle = '#ff3b30'; pen.lineWidth = 5; pen.beginPath(); pen.moveTo( x, 82 + big ); pen.lineTo( x - big, 82 - big ); pen.lineTo( x + big, 82 - big ); pen.closePath(); pen.stroke(); pen.fill(); }
	// Something coming up behind, off the picture: which side it's on.
	for ( const c of run.cops ) { const y = H / 2 - ( c.y - cam.y ) * k; if ( c.dead || y < H + 10 || c.y < run.you.y - 80 ) continue; const x = W / 2 + ( c.x - cam.x ) * k; pen.globalAlpha = 1; pen.strokeStyle = '#241d3d'; pen.fillStyle = c.rival ? '#c6f04a' : Math.floor( clock * 7 ) % 2 ? '#ff3b30' : '#3a6cff'; pen.lineWidth = 5; pen.beginPath(); pen.moveTo( x, H - 30 ); pen.lineTo( x - 12, H - 9 ); pen.lineTo( x + 12, H - 9 ); pen.closePath(); pen.stroke(); pen.fill(); }
	pen.globalAlpha = 1;

}

function advance( dt ) {

	clock += dt;
	const you = run.you;
	if ( mode === 'play' || mode === 'over' ) {

		const input = mode === 'play' ? hands( dt ) : { steer: 0, gas: 0, nitro: false }, n = Math.max( 1, Math.ceil( dt / 0.0125 ) );
		for ( let i = 0; i < n; i ++ ) run.step( dt / n, input );
		const s = run.state, e = 1 - Math.exp( - 5 * dt );
		cam.tall += ( tall( you.vy ) - cam.tall ) * ( 1 - Math.exp( - 1.5 * dt ) );
		// The road is what's looked at, not the car, so changing lanes doesn't swing the world about.
		cam.x += ( road.xAt( you.y + 12 ) + you.off * ( W > H ? 0.25 : 0.55 ) - cam.x ) * e;
		cam.y = you.y + cam.tall * ( W > H ? 0.25 : 0.2 );
		sound.run( { speed: you.vy, gas: s.gas, slip: s.slip, chase: Math.max( 0, 1 - s.nearest / 70 ), time: clock, on: mode === 'play' } );
		if ( s.over && mode === 'play' ) over();
		paintHud();

	} else if ( mode === 'hideout' ) { cam.y = 60 + clock * 9 % Math.max( 1, job.long - 300 ); cam.x = road.xAt( cam.y ); cam.tall = tall( 0 ) * 1.1; }
	lay();

}
let lastDt = 0;
function picture() { const j = run.shake; run.draw( { playing: mode !== 'hideout', lamps: job.hour === 'day' ? [] : lamps() } ); view.look( cam.x + ( Math.random() - 0.5 ) * j, cam.y + ( Math.random() - 0.5 ) * j, cam.tall ); view.draw( clock ); paintInk( lastDt ); }

let last = performance.now(), hand = false;
function tick( now ) {

	if ( hand ) return;
	requestAnimationFrame( tick );
	const dt = Math.min( 0.05, ( now - last ) / 1000 );
	// (A phone that can't keep up gets a coarser picture.)
	if ( mode === 'play' ) { slow = slow * 0.97 + ( now - last > 24 ? 0.03 : 0 ); if ( slow > 0.6 && ratio > 1 ) { ratio = Math.max( 1, ratio - 0.5 ); slow = 0; size(); } }
	last = now;
	if ( mode !== 'paused' && mode !== 'end' ) { lastDt = dt; advance( dt ); } else lastDt = 0;
	picture();

}
hideout();
requestAnimationFrame( tick );

// For the tests and the pictures (scripts/shots-highway.mjs): a hand on the wheel, and frames one at a time.
// The same garage on every device, signed in (carry.js). In the hideout it changes as soon as it's known;
// out on the road, for when you're back.
const account = createAccount( { onChange: () => carry.ask(), say( text ) { const box = $( 'toast' ); box.textContent = text; box.hidden = false; clearTimeout( box.timer ); box.timer = setTimeout( () => { box.hidden = true; }, 5000 ); } } );
carry = createCarry( {
	get: () => save,
	set( next ) { save = next; if ( mode === 'hideout' ) hideout(); },
	told( signedIn ) { $( 'carry' ).hidden = signedIn === null; $( 'carry' ).firstChild.textContent = signedIn ? 'Saved to your account.' : 'Play on another device too?'; $( 'sign-in' ).textContent = signedIn ? 'Account' : 'Sign in to keep one garage'; },
} );
$( 'sign-in' ).addEventListener( 'click', () => account.open() );

window.highway = { cam, view, picture, get run() { return run; }, get mode() { return mode; }, get save() { return save; }, begin, hideout, over, drive( f ) { robot = f; }, byHand() { hand = true; }, frame( dt ) { lastDt = dt; advance( dt ); picture(); }, skip( dt ) { run.step( dt, hands( dt ) ); }, give( more ) { Object.assign( save, more ); store(); hideout(); } };
