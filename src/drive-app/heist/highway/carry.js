import { send } from '../../api.js';
import { freshSave, joinSaves, readSave, sameSave } from './jobs.js';

// The garage on every device: signed in to World Drive, the save goes with the account
// (worker/drive/heist-saves.js). What's done here since the two were last the same is added to what's
// there, so a phone and a computer that both have a career end up with all of both. Signed out, or with no
// connection, it's this browser's alone, as before, and catches up later.

const KEY = 'highway-heist.synced', SAVE = 'highway-heist.save', PATH = '/api/heist-save';
const read = key => { try { return JSON.parse( localStorage.getItem( key ) ); } catch { return null; } };
const write = ( key, value ) => { try { localStorage.setItem( key, JSON.stringify( value ) ); } catch { /* nowhere to keep it */ } };

/**
 * @param get the save as it's being played
 * @param set a new one, to play on with
 * @param told ( signedIn ) whenever it's known: true, false, or null for no answer
 */
export function createCarry( { get, set, told } ) {

	// The save as it was when the account and this browser last had the same, and the write that hasn't been
	// answered: { by, rev, save, sent: { mark, save } | null }. (This tab's own, kept with its save: another
	// tab's goes with another save.)
	let base = read( KEY ), busy = null, again = false, timer = 0, asked = 0, signedIn = null;
	if ( typeof base?.by !== 'string' || ! base.save ) base = null;
	const keep = () => { write( SAVE, get() ); write( KEY, base ); };
	const tell = is => { signedIn = is; told( is ); };

	// What the account has, joined with what's here. (All at once: nothing's waited for in between.)
	function join( theirs ) {

		if ( base && base.by !== theirs.by ) {

			// Somebody else signed in here: the last one's garage is put by for them, not given away.
			write( `${ SAVE }.${ base.by }`, { save: get(), base } );
			const mine = read( `${ SAVE }.${ theirs.by }` );
			set( mine?.save ? readSave( JSON.stringify( mine.save ) ) : freshSave() ); base = mine?.base ?? null;

		}
		// (A write whose answer never came, but that went in, is something both have.)
		const since = base?.sent && theirs.marks.includes( base.sent.mark ) ? base.sent.save : base?.save, there = theirs.save ? readSave( JSON.stringify( theirs.save ) ) : freshSave(), here = get(), both = joinSaves( there, here, since ?? freshSave() );
		if ( ! sameSave( both, here ) ) set( both );
		base = { by: theirs.by, rev: theirs.rev, save: there, sent: null };
		keep();

	}
	async function work( ask, keepalive ) {

		if ( ask || ! base || base.sent ) {

			const answer = await send( 'GET', PATH );
			asked = Date.now();
			if ( ! answer.ok ) return tell( null );
			if ( ! answer.body.by ) return tell( false );
			join( answer.body ); tell( true );

		}
		for ( let tries = 0; tries < 4 && ! sameSave( get(), base.save ); tries ++ ) {

			const save = JSON.parse( JSON.stringify( get() ) ), mark = Array.from( crypto.getRandomValues( new Uint8Array( 9 ) ), n => n.toString( 16 ).padStart( 2, '0' ) ).join( '' );
			base.sent = { mark, save }; keep();
			const answer = await send( 'POST', PATH, { by: base.by, rev: base.rev, mark, save }, { keepalive } );
			if ( answer.status === 401 ) return tell( false );
			if ( ! answer.ok ) return;
			if ( answer.body.stale ) join( answer.body ); else { base = { by: base.by, rev: answer.body.rev, save, sent: null }; keep(); }

		}

	}
	function run( ask, keepalive = false ) {

		clearTimeout( timer );
		if ( busy ) { again = true; return busy; }
		return busy = work( ask, keepalive ).catch( err => console.warn( 'Highway Heist: not carried over', err?.message ) ).finally( () => { busy = null; if ( again ) { again = false; run( false ); } } );

	}
	document.addEventListener( 'visibilitychange', () => {

		if ( document.hidden ) { if ( signedIn && base && ! base.sent && ! sameSave( get(), base.save ) ) run( false, true ); }
		else if ( Date.now() - asked > 5000 ) run( true );

	} );
	run( true );
	return {
		// Something was won or bought: along it goes, a moment later, with whatever else is.
		changed() { keep(); if ( signedIn === false ) return; clearTimeout( timer ); timer = setTimeout( () => run( signedIn !== true ), 1200 ); },
		// Signed in or out just now.
		ask: () => run( true ),
	};

}
