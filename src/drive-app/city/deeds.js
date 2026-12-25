import { postDeeds } from '../api.js';
import { GAP, MOST } from '../city-deeds.js';
import { storage } from '../places.js';

// The tasks done and landmarks reached in City Drive, on their way to their boards (city-deeds.js):
// kept in this browser until the Worker has them, so ones from before there was a nickname, or with no
// connection, go up later. Nothing here may get in the way of driving.

// { tasks: { [ place ]: how many }, landmarks: { [ page number ]: [ name, place ] }: still to go up;
// by, sent: the player they've gone up for, and that player's landmarks' page numbers }.
const KEY = 'world-drive.city-deeds';
const HELD = 200, RETRY = 30000, TRIES = 4;

/**
 * @param player () => leaderboard.js's player, or null
 * @param visit () => this visit's token, or null
 * @param place () => the place being driven, as its board has it (city-board.js's boardPlace)
 * @param onPosted ( answer ) => void, the Worker's
 */
export function createDeeds( { player, visit, place, onPosted = () => {}, post = postDeeds } ) {

	let sending = false, timer = 0, next = 0, failures = 0, over = null;

	// (Read afresh each time: another tab's may have been added.)
	let memory = null;
	function read() {

		const kept = storage( () => JSON.parse( localStorage.getItem( KEY ) ) ) ?? memory;
		return { tasks: { ...kept?.tasks }, landmarks: { ...kept?.landmarks }, by: kept?.by ?? null, sent: Array.isArray( kept?.sent ) ? kept.sent : [] };

	}

	function change( fn ) {

		const kept = read();
		fn( kept );
		memory = kept;
		storage( () => localStorage.setItem( KEY, JSON.stringify( kept ) ) );

	}

	function schedule( wait = 0 ) {

		if ( timer || sending ) return;
		timer = setTimeout( () => {

			timer = 0;
			send();

		}, Math.max( wait, next - Date.now(), 1500 ) );

	}

	async function send() {

		const who = player(), token = visit();
		if ( sending || ! who || ! token || over === token ) return;
		const kept = read();
		const at = Object.keys( kept.tasks )[ 0 ] ?? Object.values( kept.landmarks )[ 0 ]?.[ 1 ];
		if ( ! at ) return;
		const landmarks = Object.entries( kept.landmarks ).filter( ( [ , one ] ) => one[ 1 ] === at ).slice( 0, MOST.landmarks ).map( ( [ id, one ] ) => [ Number( id ), one[ 0 ] ] );
		const tasks = Math.min( MOST.tasks, kept.tasks[ at ] ?? 0 );
		sending = true;
		const answer = await post( { id: who.id, secret: who.secret, visit: token, place: at, tasks, landmarks } );
		sending = false;
		next = Date.now() + ( GAP + 1 ) * 1000;
		if ( answer.ok || answer.status === 400 ) {

			// (A 400 won't ever be taken: not tried again.)
			failures = 0;
			const taken = answer.ok ? answer.body.taken : { tasks, landmarks: landmarks.map( one => one[ 0 ] ) };
			change( now => {

				now.tasks[ at ] = ( now.tasks[ at ] ?? 0 ) - taken.tasks;
				if ( ! ( now.tasks[ at ] > 0 ) ) delete now.tasks[ at ];
				for ( const id of taken.landmarks ) delete now.landmarks[ id ];
				if ( now.by !== who.id ) [ now.by, now.sent ] = [ who.id, [] ];
				now.sent = [ ...new Set( [ ...now.sent, ...taken.landmarks ] ) ].slice( - 5000 );

			} );
			if ( answer.ok ) onPosted( answer.body );

		} else if ( answer.status === 429 ) {

			if ( answer.retryAfter > 60 ) over = token;
			else next = Date.now() + answer.retryAfter * 1000;

		} else if ( answer.status === 403 ) {

			// The visit's run out, or the player's gone: the leaderboard says so (leaderboard.js).
			over = token;
			return;

		} else if ( ++ failures < TRIES ) next = Date.now() + RETRY;
		else return;
		schedule();

	}

	return {
		// A task done.
		task() {

			change( kept => { const at = place(); kept.tasks[ at ] = ( kept.tasks[ at ] ?? 0 ) + 1; } );
			schedule();

		},
		// A landmark reached: { id, name }.
		landmark( { id, name } ) {

			change( kept => {

				kept.landmarks[ id ] = [ String( name ).slice( 0, 100 ), place() ];
				for ( const old of Object.keys( kept.landmarks ).slice( 0, - HELD ) ) if ( Number( old ) !== id ) delete kept.landmarks[ old ];

			} );
			schedule();

		},
		// Whether a landmark's counted for whoever's driving: gone up, or on its way.
		counted( id ) {

			const kept = memory ??= read();
			return id in kept.landmarks || kept.by === ( player()?.id ?? kept.by ) && kept.sent.includes( id );

		},
		// There's a player, or a visit, that there wasn't.
		changed() {

			over = null;
			schedule();

		},
	};

}
