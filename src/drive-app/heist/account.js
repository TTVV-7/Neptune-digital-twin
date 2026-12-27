import { accountPlayer, endSession, getConfig, getMe, send, startSession } from '../api.js';
import { readStored, writeStored } from '../orrery-first.js';

// Signing in to World Drive from a heist: the game's own account panel (../account.js), with what it needs
// from here. (Not through supporter.js, which brings the pass's sheet, every ride and the game's own
// styles with it.) Nothing's fetched until it's opened.

const PLAYER = 'world-drive.player', LINKED = 'world-drive.linked.2', GOOGLE = 'https://accounts.google.com/gsi/client';
const player = () => { try { const p = JSON.parse( readStored( PLAYER ) ); return typeof p?.id === 'string' && typeof p.secret === 'string' ? p : null; } catch { return null; } };

// onChange(): somebody's just signed in or out. say( text ): something to tell them. Returns { open() }.
export function createAccount( { onChange, say } ) {

	let me = null, config = null, google = null, onCredential = null;
	const changed = new Set(), who = () => me?.username || me?.email || me?.name || 'you';
	function update( next ) {

		if ( typeof next?.signedIn !== 'boolean' ) return;
		const news = me && me.signedIn !== next.signedIn;
		me = next;
		for ( const fn of changed ) fn();
		if ( news ) { if ( me.signedIn ) link(); onChange(); }

	}
	// One account, one player on every device (supporter.js's linkPlayer): the board's name is the account's.
	async function link() {

		const here = player(), { ok, body } = await accountPlayer( here );
		if ( ok && body.player?.secret && player()?.id === here?.id ) writeStored( PLAYER, JSON.stringify( { id: body.player.id, secret: body.player.secret, name: body.player.name, handed: true } ) );

	}
	async function signIn( credential ) {

		const answer = await startSession( credential );
		if ( ! answer.ok ) return say( answer.status === 429 ? 'That\'s all the signing in from here for today. Try again tomorrow.' : 'Signing in didn\'t work. Try again.' );
		update( answer.body ); say( `Signed in as ${ who() }` ); document.getElementById( 'account' )?.close();

	}
	async function signOut( { everywhere = false } = {} ) {

		const handed = player()?.handed ? player() : null, answer = everywhere ? await send( 'POST', '/api/account/sign-out-everywhere', {} ) : await endSession( handed?.secret );
		if ( ! answer.ok ) return answer;
		// (The account's player goes with it, off a shared computer; one made here stays.)
		writeStored( LINKED, null ); if ( handed ) writeStored( PLAYER, null );
		window.google?.accounts?.id?.disableAutoSelect?.();
		update( { signedIn: false } ); say( 'Signed out' );
		return answer;

	}
	const loadGoogle = () => google ??= new Promise( ( resolve, reject ) => {

		const script = Object.assign( document.createElement( 'script' ), { src: GOOGLE, async: true, onerror: reject, onload() {

			const id = window.google?.accounts?.id;
			if ( ! id ) return reject( new Error( 'no Google' ) );
			id.initialize( { client_id: config.googleClientId, callback: ( { credential } ) => ( onCredential ?? signIn )( credential ), ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true } );
			resolve( id );

		} } );
		document.head.append( script );

	} ).catch( err => { google = null; throw err; } );
	const hooks = {
		get me() { return me; }, get google() { return !! config.googleClientId; }, get siteKey() { return config.turnstileSiteKey ?? ''; },
		update, signOut, who, onChange: fn => changed.add( fn ),
		drawGoogle( slot, to = null ) { loadGoogle().then( id => { if ( slot.isConnected ) id.renderButton( slot, { theme: 'filled_black', size: 'large', text: to ? 'continue_with' : 'signin_with', shape: 'pill', width: 240, click_listener: () => { onCredential = to; } } ); } ).catch( () => { slot.textContent = 'Google sign-in didn\'t load. Check your connection, or allow accounts.google.com.'; } ); },
	};
	return { async open() {

		try {

			config ??= await getConfig();
			if ( ! config?.googleClientId && config?.passwords !== true ) { config = null; throw new Error( 'no signing in' ); }
			const [ panel, answer ] = await Promise.all( [ import( '../account.js' ), getMe() ] );
			if ( ! answer.ok ) throw new Error( 'no answer' );
			update( answer.body );
			panel.openAccount( hooks );

		} catch { say( 'Signing in isn\'t answering. Try again in a moment.' ); }

	} };

}
