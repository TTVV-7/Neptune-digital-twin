import './friend-list.css';
import { addFriend, getFriends, removeFriend } from './api.js';
import { EARTH, boundsOf, fromFrame, isCityRoom, parseRoom } from './live-protocol.js';
import { metresBetween, spotNear } from './places.js';
import { toast } from './screens.js';
import { isNameless, phraseOf, placeNear } from './towns.js';
import { onWorld } from './worlds.js';

// Your friends (docs/world-drive.md, "Friends"): other leaderboard players who have said yes to you, or you
// to them, kept by the Worker (worker/drive/friends.js) from one visit to the next, with where each is
// driving now and a way to them. In the list of who's driving with you, and in Drive with friends
// (friends.js shows both); City Drive's big map has them too (city/main.js).
//
// The Worker's asked once a minute, when there's anyone to hear of, and it's told which room this page is in
// as it's asked, which is all your friends know of you. Exactly where they are is asked only while there's
// somewhere showing it. Nothing's asked with the page out of sight, or without a nickname.

const IDLE = 60000, ALONE = 180000, SHOWN = 30000, WATCHED = 10000;
// After this page goes to another room (ms), and at the soonest after the last ask.
const MOVED = 3000, SOONEST = 5200;
// A friend's "driving now" is said again only this long (ms) after the last time.
const SAID_AGAIN = 600000;
// "Near ..." a known spot this close (m), and where they dropped in only this close to where they are.
const NEAR = 30000;

// Where a friend is, as far as is known: { lat, lon, height, world, city, by, name, exact } or null.
// (name: a known spot's, or where they dropped in; by: that, or the town or country, towns.js's placeNear,
// null till it can say, `then` called once it can.)
export function spotOfFriend( { room, at }, then = null ) {

	const where = parseRoom( room );
	if ( ! where || at?.away ) return null;
	const world = at?.world ?? where.world ?? EARTH, city = at?.place ? at.place.city === true : where.kind === 'near' && isCityRoom( where.cell );
	let spot = null;
	if ( at?.s ) spot = fromFrame( ...at.s.slice( 0, 3 ), world );
	else if ( at?.place ) spot = at.place;
	else if ( where.kind === 'near' ) {

		const { south, north, west, east } = boundsOf( where.cell );
		spot = { lat: ( south + north ) / 2, lon: ( west + east ) / 2, height: 0 };

	}

	if ( ! spot ) return null;
	const { lat, lon, height = 0 } = spot, dropped = at?.place;
	const known = dropped && ! isNameless( dropped.name ) && ( world !== EARTH || metresBetween( lat, lon, dropped.lat, dropped.lon ) < NEAR ) ? dropped.name : null;
	const by = known ? { name: known, near: true } : world === EARTH ? placeNear( lat, lon, then ) : null;
	return { lat, lon, height, world, city, by, name: known ?? ( world === EARTH ? spotNear( lat, lon, NEAR )?.name : null ) ?? '', exact: !! at };

}

// ... in words.
export function whereIsFriend( friend, then = null ) {

	const where = parseRoom( friend.room );
	if ( ! where ) return 'Not driving now';
	if ( friend.at?.away ) return 'On the globe';
	const spot = spotOfFriend( friend, then ), party = where.kind === 'party' ? 'In a party' : null;
	if ( ! spot ) return party ?? 'Driving now';
	const place = spot.world !== EARTH ? onWorld( spot.world ) : `${ spot.city ? 'in City Drive' : 'on the 3D map' }${ spot.by?.name ? `, ${ phraseOf( spot.by ) }` : '' }`;
	return party ? `${ party }, ${ place }` : `Driving ${ place }`;

}

// The player with that name in the room this page is in or going to (live.js's), once it's in and has word of
// where their car is; null if they aren't there, undefined if the room couldn't be got into.
export async function waitFor( live, find, ms = 8000 ) {

	const late = performance.now() + ms;
	let since = null, player = null;
	while ( performance.now() < late && ! live.ended ) {

		if ( live.status === 'live' ) {

			since ??= performance.now();
			player = find( [ ...live.players.values() ] ) ?? null;
			// (Their page says where its car is as it hears someone come: a moment for that.)
			if ( player && ( player.s || player.away ) ) return player;
			if ( performance.now() - since > ( player ? 3000 : 1200 ) ) return player;

		} else since = null;
		await new Promise( done => setTimeout( done, 100 ) );

	}

	return since === null ? undefined : player;

}

export const named = name => players => players.find( p => p.level !== null && p.name === name );

// live: live.js's; player(): this browser's leaderboard player, or null; pickName( name, say ): makes one;
// goTo( friend ): drive to them; canGo( friend ): whether there's a way from this page; stats: the play stats;
// free(): whether this is a time to be told things; origin's link: where friends' links open.
export function createFriendList( { live, player, pickName, goTo, canGo = () => true, stats, free = () => true } ) {

	let friends = [], asked = [], sent = [];
	let known = false, asking = false, askedAt = - Infinity, askNext = performance.now() + 1500, askedAs = null, watched = 0;
	const views = [], changed = new Set(), told = new Map(), saidAsked = new Set();

	const watching = () => watched > 0 || views.some( view => view.watched?.() );
	const seen = () => watching() || views.some( view => view.root.offsetParent !== null );

	async function ask() {

		const me = player();
		if ( asking || ! me ) return;
		asking = true;
		askedAt = performance.now();
		const where = seen();
		const answer = await getFriends( me, { room: live.room, where } );
		asking = false;
		askNext = performance.now() + ( ! answer.ok ? ALONE : watching() ? WATCHED : ! friends.length && ! asked.length && ! sent.length && ! answer.body.friends?.length ? ALONE : where ? SHOWN : IDLE );
		if ( ! answer.ok || player()?.id !== me.id ) return;
		const before = friends, waited = sent;
		const list = value => Array.isArray( value ) ? value.filter( name => typeof name === 'string' ) : [];
		friends = ( Array.isArray( answer.body.friends ) ? answer.body.friends : [] ).filter( one => typeof one?.name === 'string' ).map( one => {

			// (Exactly where they were a moment ago, while it's too soon to have asked again.)
			const was = before.find( other => other.name === one.name );
			return { name: one.name, room: one.room ?? null, at: one.at ?? ( was && was.room === one.room ? was.at : undefined ) };

		} );
		asked = list( answer.body.asked );
		sent = list( answer.body.sent );
		friends.sort( ( a, b ) => ! a.room - ! b.room || a.name.localeCompare( b.name ) );
		tell( waited );
		known = true;
		refresh();

	}

	// What's new since the last answer, in a word: one thing at a time.
	function tell( waited ) {

		if ( ! free() ) return;
		const now = performance.now();
		const wanting = asked.find( name => ! saidAsked.has( name ) );
		if ( wanting ) {

			saidAsked.add( wanting );
			toast( `${ wanting } wants to be friends.`, 15000, { label: 'Say yes', onClick: () => add( wanting ).then( said => toast( said ) ) } );
			return;

		}

		const made = known && friends.find( friend => waited.includes( friend.name ) );
		if ( made ) return void toast( `You and ${ made.name } are friends now.`, 6000 );
		// (Still on its way into a room: they may be in it.)
		if ( live.status === 'connecting' ) return;
		for ( const friend of friends ) {

			// (Nor one who's in this room, whom the page has already said has come.)
			if ( ! friend.room || friend.room === live.room || now - ( told.get( friend.name ) ?? - Infinity ) < SAID_AGAIN ) continue;
			told.set( friend.name, now );
			toast( `${ friend.name } is driving now.`, 9000, canGo( friend ) ? { label: 'Go to', onClick: () => go( friend.name ) } : null );
			return;

		}

	}

	function go( name ) {

		const friend = friends.find( one => one.name === name );
		if ( ! friend?.room || ! canGo( friend ) ) return;
		stats?.add( 'friend', 'go' );
		goTo( friend );

	}

	// Ask to be friends, or say yes: what came of it, in words.
	async function add( name ) {

		const me = player(), clean = String( name ?? '' ).replace( /\s+/g, ' ' ).trim();
		if ( ! me || ! clean ) return 'Type their nickname first.';
		const answer = await addFriend( me, clean );
		if ( ! answer.ok ) return answer.body.error ? `${ answer.body.error }.` : 'That didn\'t get through. Try again in a moment.';
		const { name: theirs, friends: are } = answer.body;
		stats?.add( 'friend', are ? 'made' : 'asked' );
		asked = asked.filter( one => one !== theirs );
		if ( are && ! friends.some( one => one.name === theirs ) ) friends.push( { name: theirs, room: null } );
		else if ( ! are && ! sent.includes( theirs ) ) sent.unshift( theirs );
		if ( are ) sent = sent.filter( one => one !== theirs );
		refresh();
		askSoon();
		return are ? `You and ${ theirs } are friends.` : `Asked ${ theirs }. You'll see each other here once they say yes.`;

	}

	async function remove( name ) {

		const me = player();
		if ( ! me ) return;
		const answer = await removeFriend( me, name );
		if ( ! answer.ok && answer.status !== 404 ) return void toast( 'That didn\'t get through. Try again in a moment.' );
		const not = one => one !== name;
		friends = friends.filter( friend => friend.name !== name );
		asked = asked.filter( not );
		sent = sent.filter( not );
		refresh();

	}

	const askSoon = ( wait = 0 ) => { askNext = Math.min( askNext, Math.max( performance.now() + wait, askedAt + SOONEST ) ); };

	function refresh() {

		for ( const view of views ) view.refresh();
		for ( const fn of changed ) fn();

	}

	live.on( 'welcome', () => { if ( friends.length ) askSoon( MOVED ); } );
	live.on( 'nearby', () => { if ( friends.length ) askSoon( MOVED ); } );
	setInterval( () => {

		if ( document.visibilityState === 'hidden' ) return;
		const me = player()?.id ?? null;
		// (A nickname just picked, or another account's: another list.)
		if ( me !== askedAs ) {

			askedAs = me;
			[ friends, asked, sent, known ] = [ [], [], [], false ];
			askNext = 0;
			refresh();

		}

		if ( watching() && askNext > askedAt + WATCHED ) askNext = askedAt + WATCHED;
		if ( performance.now() >= askNext ) ask();

	}, 500 );

	// A friend's own link (?friend=NAME): their name ready in the box, and a word with the way to say it.
	const address = new URL( location.href ), from = ( address.searchParams.get( 'friend' ) ?? '' ).slice( 0, 16 );
	let ready = from;
	if ( from ) {

		address.searchParams.delete( 'friend' );
		history.replaceState( history.state, '', address );
		setTimeout( () => player() ? toast( `Be friends with ${ from }?`, 30000, { label: 'Add friend', onClick: () => add( from ).then( said => toast( said, 6000 ) ) } )
			: toast( `Pick a nickname under Your friends to add ${ from }.`, 12000 ), 4000 );

	}

	// The list in an element, with the box to add one. watched(): whether it's what's being looked at.
	function show( root, { watched = null, heading = 'h3' } = {} ) {

		root.classList.add( 'pals' );
		const title = Object.assign( document.createElement( heading ), { textContent: 'Your friends' } );
		const rows = document.createElement( 'ul' ), form = document.createElement( 'form' ), said = Object.assign( document.createElement( 'p' ), { className: 'said' } );
		const input = Object.assign( document.createElement( 'input' ), { type: 'text', maxLength: 16, autocomplete: 'off', spellcheck: false } );
		const send = Object.assign( document.createElement( 'button' ), { type: 'submit', className: 'add' } );
		const mine = button( 'Copy my friend link', 'link mine', async () => {

			const link = `${ location.origin }/?friend=${ encodeURIComponent( player()?.name ?? '' ) }`;
			try {

				await navigator.clipboard.writeText( link );
				mine.textContent = 'Copied';

			} catch {

				said.textContent = link;

			}

			setTimeout( () => { mine.textContent = 'Copy my friend link'; }, 2000 );

		} );
		said.setAttribute( 'role', 'status' );
		form.append( input, send );
		form.addEventListener( 'submit', async e => {

			e.preventDefault();
			if ( send.disabled ) return;
			send.disabled = true;
			if ( player() ) {

				said.textContent = await add( input.value );
				if ( /^(You and|Asked)/.test( said.textContent ) ) input.value = ready = '';

			} else if ( await pickName( input.value, text => { said.textContent = text; } ) ) {

				said.textContent = '';
				input.value = '';

			}

			send.disabled = false;
			view.refresh();

		} );
		// (Keys typed here aren't the car's.)
		for ( const type of [ 'keydown', 'keyup' ] ) input.addEventListener( type, e => e.stopPropagation() );
		root.append( title, rows, form, said, mine );
		let key = null, had = null;
		const view = {
			root, watched,
			refresh() {

				const me = player();
				if ( had !== !! me ) {

					had = !! me;
					input.placeholder = me ? 'A friend\'s nickname' : 'Your nickname';
					input.setAttribute( 'aria-label', input.placeholder );
					send.textContent = me ? 'Add friend' : 'Save';
					mine.hidden = ! me;
					if ( ! me ) said.textContent = 'Pick a nickname first: it\'s how friends find you.';
					else if ( ready ) input.value = ready;

				}

				const next = JSON.stringify( [ friends.map( friend => [ friend.name, whereIsFriend( friend, refresh ), !! friend.room && canGo( friend ) ] ), asked, sent ] );
				if ( next === key ) return;
				key = next;
				rows.replaceChildren(
					...asked.map( name => row( name, 'Wants to be friends', [ button( 'Say yes', 'go', () => add( name ) ), button( 'No', 'no', () => remove( name ) ) ] ) ),
					...friends.map( friend => {

						const go_ = friend.room && canGo( friend ) ? [ button( 'Go to', 'go', () => go( friend.name ) ) ] : [];
						return row( friend.name, whereIsFriend( friend, refresh ), [ ...go_, dropper( friend.name ) ], friend.room ? 'on' : '' );

					} ),
					...sent.map( name => row( name, 'Asked, not answered yet', [ button( 'Take back', 'no', () => remove( name ) ) ] ) ),
				);

			},
		};
		views.push( view );
		view.refresh();
		return view;

	}

	// Letting a friend go takes two presses.
	function dropper( name ) {

		const b = button( '✕', 'no drop', () => {

			if ( b.classList.contains( 'sure' ) ) return void remove( name );
			b.classList.add( 'sure' );
			b.textContent = 'Remove?';
			setTimeout( () => { b.classList.remove( 'sure' ); b.textContent = '✕'; }, 4000 );

		} );
		b.setAttribute( 'aria-label', `Remove ${ name } from your friends` );
		return b;

	}

	return {
		show, add, go, ask: () => askSoon(),
		has: name => friends.some( friend => friend.name === name ),
		// Whether there's asking them to be done: a player, not a friend yet nor asked.
		canAdd: name => !! player() && name !== player().name && ! friends.some( friend => friend.name === name ) && ! sent.includes( name ),
		get friends() { return friends; },
		get asked() { return asked; },
		get sent() { return sent; },
		// While something else shows where they are (the big map): fn as it changes. Its return stops it.
		watch( fn ) {

			watched ++;
			changed.add( fn );
			askSoon();
			return () => { if ( changed.delete( fn ) ) watched --; };

		},
	};

}

function row( name, what, buttons, className = '' ) {

	const li = Object.assign( document.createElement( 'li' ), { className } ), who = Object.assign( document.createElement( 'div' ), { className: 'who' } );
	who.append( Object.assign( document.createElement( 'b' ), { textContent: name } ), Object.assign( document.createElement( 'span' ), { className: 'what', textContent: what } ) );
	for ( const b of buttons ) if ( ! b.hasAttribute( 'aria-label' ) ) b.setAttribute( 'aria-label', `${ b.textContent }: ${ name }` );
	li.append( who, ...buttons );
	return li;

}

function button( text, className, onClick ) {

	const b = Object.assign( document.createElement( 'button' ), { type: 'button', className, textContent: text } );
	b.addEventListener( 'click', onClick );
	return b;

}
