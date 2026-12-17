import './bug-report.css';
// "Report bug" (Build's editor): one click sends what went wrong with what's needed to find it,
// a picture of the 3D view, the editor's state (where, what tool, what's selected, what's placed,
// what can be undone) and the page's recent console errors and clicks, to POST api/bug-reports
// (worker/drive/build.js), kept with the account. Signed out, or with no server (the twin app),
// it downloads the same report as a file instead.
//
// startErrorLog() runs first thing (main.js), so errors from setting the editor up are in it too:
// window errors, unhandled promise rejections, console.error and console.warn, the newest
// ERRORS_KEPT. And the last STEPS_KEPT things done: buttons clicked (by their title or words)
// and keys pressed, never what's typed into a box. window.twinErrors() lists the errors.

const ERRORS_KEPT = 60;
const STEPS_KEPT = 40;
const TEXT = 600;
const STACK = 2000;
// The picture: JPEG this wide at most.
const SHOT_WIDTH = 1280;

const errors = [];
const steps = [];
const started = Date.now();
let logging = false;

const clip = ( text, max ) => {

	const s = String( text ?? '' );
	return s.length > max ? `${ s.slice( 0, max ) }…` : s;

};

const describe = value => {

	if ( value instanceof Error ) return value.message;
	if ( typeof value === 'object' && value !== null ) {

		try {

			return JSON.stringify( value );

		} catch {

			return String( value );

		}

	}

	return String( value );

};

const at = () => Math.round( ( Date.now() - started ) / 100 ) / 10;

function keep( list, max, item ) {

	list.push( item );
	if ( list.length > max ) list.splice( 0, list.length - max );

}

function logError( level, message, stack ) {

	keep( errors, ERRORS_KEPT, { level, at: at(), message: clip( message, TEXT ), ...stack ? { stack: clip( stack, STACK ) } : {} } );

}

// What a click was on: a button's or link's title, aria-label or words, else the element.
function nameOf( target ) {

	const el = target?.closest?.( 'button, a, [role=button], summary, label, input, select, .lil-controller, canvas' );
	if ( ! el ) return target?.tagName?.toLowerCase() ?? '?';
	if ( el.tagName === 'CANVAS' ) return 'the 3D view';
	const words = el.getAttribute( 'aria-label' ) || el.title || el.textContent || el.name || el.className;
	return `${ el.tagName.toLowerCase() } "${ clip( String( words ).replace( /\s+/g, ' ' ).trim(), 60 ) }"`;

}

const typing = e => {

	const el = e.target;
	return !! el && ( el.isContentEditable || ( el.tagName === 'INPUT' && ! [ 'checkbox', 'radio', 'button', 'range' ].includes( el.type ) ) || el.tagName === 'TEXTAREA' );

};

export function startErrorLog() {

	if ( logging ) return;
	logging = true;
	window.addEventListener( 'error', e => {

		// A script or image that didn't load: its address.
		if ( ! e.message && e.target && e.target !== window ) return logError( 'load', `couldn't load ${ e.target.src ?? e.target.href ?? e.target.tagName }` );
		logError( 'error', `${ e.message }${ e.filename ? ` (${ e.filename.split( '/' ).pop() }:${ e.lineno }:${ e.colno })` : '' }`, e.error?.stack );

	}, true );
	window.addEventListener( 'unhandledrejection', e => logError( 'unhandled', describe( e.reason ), e.reason?.stack ) );
	for ( const level of [ 'error', 'warn' ] ) {

		const original = console[ level ];
		console[ level ] = ( ...args ) => {

			logError( level, args.map( describe ).join( ' ' ), args.find( a => a instanceof Error )?.stack );
			original.apply( console, args );

		};

	}

	window.addEventListener( 'pointerdown', e => {

		if ( e.target?.closest?.( '.bug-card' ) ) return;
		keep( steps, STEPS_KEPT, { at: at(), did: `${ e.button === 2 ? 'right-' : '' }pressed ${ nameOf( e.target ) }` } );

	}, true );
	window.addEventListener( 'keydown', e => {

		if ( e.repeat || typing( e ) || [ 'Shift', 'Control', 'Alt', 'Meta' ].includes( e.key ) ) return;
		const mods = [ e.ctrlKey && 'Ctrl', e.metaKey && 'Cmd', e.altKey && 'Alt', e.shiftKey && 'Shift' ].filter( Boolean );
		keep( steps, STEPS_KEPT, { at: at(), did: `key ${ [ ...mods, e.key.length === 1 ? e.key.toUpperCase() : e.key ].join( '+' ) }` } );

	}, true );
	window.twinErrors = () => errors.map( e => ( { ...e } ) );

}

// The errors and steps so far (for tests and the report).
export const errorLog = () => ( { errors: errors.map( e => ( { ...e } ) ), steps: steps.map( s => ( { ...s } ) ) } );

// The page's address without a share link's token (?shared=...), which is someone's to give.
function pageOf() {

	const url = new URL( window.location.href );
	for ( const key of [ 'shared', 'token', 'share' ] ) if ( url.searchParams.has( key ) ) url.searchParams.set( key, '(left out)' );
	return url.href;

}

// The 3D view as a JPEG data URL (drawn again just now, so the canvas still has it), or null.
function screenshot( renderer, scene, camera ) {

	try {

		renderer.render( scene, camera );
		const source = renderer.domElement;
		const scale = Math.min( 1, SHOT_WIDTH / source.width );
		const canvas = document.createElement( 'canvas' );
		canvas.width = Math.max( 1, Math.round( source.width * scale ) );
		canvas.height = Math.max( 1, Math.round( source.height * scale ) );
		canvas.getContext( '2d' ).drawImage( source, 0, 0, canvas.width, canvas.height );
		return canvas.toDataURL( 'image/jpeg', 0.72 );

	} catch ( err ) {

		logError( 'report', `no screenshot: ${ err.message }` );
		return null;

	}

}

// getState() -> the editor's own state (main.js's reportState); anything it can't tell is left out.
export function setUpBugReport( { renderer, scene, camera, getState = () => ( {} ), toast = () => {}, apiBase = 'api/' } ) {

	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'bug-report-open';
	button.title = 'Something wrong? Send a report: a picture of the view, what\'s selected and placed, and the page\'s recent errors';
	button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0z"/><path d="M9.5 5.5 8 4M14.5 5.5 16 4M4 12h4M16 12h4M5 18l3-1.5M19 18l-3-1.5M5 7l3 2M19 7l-3 2"/></svg><span>Report bug</span>';
	const bar = document.querySelector( '.site-picker .site-bar' );
	if ( bar ) bar.append( button );
	else {

		button.classList.add( 'floating' );
		document.body.append( button );

	}

	const card = document.createElement( 'section' );
	card.className = 'bug-card';
	card.hidden = true;
	card.setAttribute( 'role', 'dialog' );
	card.setAttribute( 'aria-label', 'Report a bug' );
	card.innerHTML = `
		<header><strong>Report a bug</strong><button type="button" class="close" title="Close (Esc)" aria-label="Close">×</button></header>
		<label class="what">What went wrong? What did you expect?<textarea rows="4" maxlength="4000" placeholder="e.g. I pressed Ctrl+Z after drawing a solid and it stayed"></textarea></label>
		<label class="check"><input type="checkbox" class="with-shot" checked> A picture of the 3D view</label>
		<p class="sends"></p>
		<p class="result" role="status"></p>
		<footer><button type="button" class="download">Download instead</button><button type="button" class="send">Send report</button></footer>`;
	document.body.append( card );
	const note = card.querySelector( 'textarea' );
	const withShot = card.querySelector( '.with-shot' );
	const sends = card.querySelector( '.sends' );
	const result = card.querySelector( '.result' );
	const send = card.querySelector( '.send' );
	let shot = null;

	function open() {

		// The picture is taken now, before the card covers anything.
		shot = screenshot( renderer, scene, camera );
		const n = errors.filter( e => e.level !== 'warn' ).length;
		sends.textContent = `Sent with it: where you are, the tool, what's selected and placed, the last ${ steps.length } clicks and keys, and ${ n ? `${ n } error${ n === 1 ? '' : 's' } from the page` : 'no errors from the page' }${ errors.length > n ? ` (and ${ errors.length - n } warning${ errors.length - n === 1 ? '' : 's' })` : '' }.`;
		result.textContent = '';
		send.disabled = false;
		card.hidden = false;
		note.focus();

	}

	function close() {

		card.hidden = true;

	}

	function report() {

		let state;
		try {

			state = getState() ?? {};

		} catch ( err ) {

			state = { stateError: err.message };

		}

		return {
			note: note.value.trim(),
			page: pageOf(),
			state: {
				...state,
				browser: { userAgent: navigator.userAgent, language: navigator.language, viewport: [ innerWidth, innerHeight ], pixelRatio: devicePixelRatio },
				build: document.querySelector( 'script[type=module][src*="/assets/"]' )?.src.split( '/' ).pop() ?? null,
				openFor: at(),
				...errorLog(),
			},
			screenshot: withShot.checked ? shot : null,
		};

	}

	function download( body ) {

		const blob = new Blob( [ JSON.stringify( body, null, '\t' ) ], { type: 'application/json' } );
		const a = Object.assign( document.createElement( 'a' ), { href: URL.createObjectURL( blob ), download: `bug-report-${ new Date().toISOString().slice( 0, 19 ).replace( /:/g, '-' ) }.json` } );
		document.body.append( a );
		a.click();
		a.remove();
		setTimeout( () => URL.revokeObjectURL( a.href ), 10000 );

	}

	async function submit() {

		const body = report();
		send.disabled = true;
		result.textContent = 'Sending…';
		try {

			const res = await fetch( new URL( `${ apiBase }bug-reports`, document.baseURI ), {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
				body: JSON.stringify( body ),
			} );
			const answer = await res.json().catch( () => ( {} ) );
			// Signed out, or no server for it (the twin app): the file instead.
			if ( res.status === 401 || res.status === 404 ) {

				download( body );
				send.disabled = false;
				result.textContent = res.status === 401 ? 'Sign in to send it. It was downloaded instead: attach the file when you tell us.' : 'It was downloaded: attach the file when you tell us.';
				return null;

			}

			if ( ! res.ok ) throw new Error( answer.error ?? `the server answered ${ res.status }` );
			note.value = '';
			close();
			toast( `Bug report #${ answer.id } sent. Thanks!` );
			return answer.id;

		} catch ( err ) {

			send.disabled = false;
			result.textContent = `Couldn't send it (${ err.message }). Download it instead?`;
			return null;

		}

	}

	button.addEventListener( 'click', () => ( card.hidden ? open() : close() ) );
	card.querySelector( '.close' ).addEventListener( 'click', close );
	send.addEventListener( 'click', () => submit() );
	card.querySelector( '.download' ).addEventListener( 'click', () => {

		download( report() );
		result.textContent = 'Downloaded.';

	} );
	// The editor's keys aren't for the card.
	for ( const type of [ 'keydown', 'keyup' ] ) card.addEventListener( type, e => {

		e.stopPropagation();
		if ( type === 'keydown' && e.key === 'Escape' ) close();
		if ( type === 'keydown' && e.key === 'Enter' && ( e.ctrlKey || e.metaKey ) ) submit();

	} );

	return { button, card, open, close, report, submit };

}
