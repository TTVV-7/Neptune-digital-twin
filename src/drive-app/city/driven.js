import { getDriven, postStreets } from '../api.js';
import { ASKED, BLOCKS, CELL, CELLS, GAP } from '../city-streets.js';
import { storage } from '../places.js';
import { pack, unpack } from './uncover-rules.js';

// The streets driven in City Drive, on their way to their boards (city-streets.js; the Worker's
// streets.js): kept in this browser until the Worker has them, so ones from before there was a
// nickname, or with no connection, go up later. And the other way: the ones driven on another device,
// asked for as their streets are come to. Nothing here may get in the way of driving.

// { posts: [ { key, area, town, metres, blocks: { [ block ]: cells } } ]: still to go up; by: the player
// this browser's streets have gone up for }.
const KEY = 'world-drive.city-streets';
// Posts kept for later, and how often one goes up while driving (ms).
// (A longer name than NAME isn't shown: the Worker's names.js.)
const NAME = 60;
const HELD = 50, EVERY = 30000, RETRY = 60000, TRIES = 4;

/**
 * @param player () => leaderboard.js's player, or null
 * @param visit () => this visit's token, or null
 * @param onPosted ( answer ) => void, the Worker's
 */
export function createDriven( { player, visit, onPosted = () => {}, post = postStreets, ask = getDriven } ) {

	let sending = null, timer = 0, next = 0, failures = 0, over = null, made = 0;
	// Driven since they were last put by: { area, town, metres, cells: { [ block ]: Set } } by area.
	const fresh = new Map();
	let forget = () => {}, onDriven = () => {}, asking = false;
	const wanted = new Set(), had = new Set();

	// (Read afresh each time: another tab's may have been added.)
	let memory = null;
	function read() {

		const kept = storage( () => JSON.parse( localStorage.getItem( KEY ) ) ) ?? memory;
		return { posts: Array.isArray( kept?.posts ) ? kept.posts : [], by: kept?.by ?? null };

	}

	function change( fn ) {

		const kept = read();
		fn( kept );
		memory = kept;
		storage( () => localStorage.setItem( KEY, JSON.stringify( kept ) ) );

	}

	// What's been driven, put by: on to its area's last post while there's room in it.
	function keep() {

		if ( ! fresh.size ) return;
		change( kept => {

			for ( const { area, town, metres, cells } of fresh.values() ) {

				const all = Object.entries( cells ).flatMap( ( [ block, set ] ) => [ ...set ].map( cell => [ block, cell ] ) ), each = metres / all.length;
				let post = null, size = 0;
				const open = kept.posts.findLast( one => ( one.area?.[ 0 ] ?? null ) === ( area?.[ 0 ] ?? null ) && one.key !== sending );
				const blocks = new Map();
				const seal = () => { if ( post ) for ( const [ block, set ] of blocks ) post.blocks[ block ] = pack( set ); };
				const start = one => {

					seal();
					blocks.clear();
					post = one;
					for ( const [ block, text ] of Object.entries( one.blocks ) ) blocks.set( block, unpack( text ) );
					size = [ ...blocks.values() ].reduce( ( sum, set ) => sum + set.size, 0 );

				};
				if ( open ) start( open );
				for ( const [ block, cell ] of all ) {

					if ( ! post || size >= CELLS || ! blocks.has( block ) && blocks.size >= BLOCKS ) {

						const one = { key: `${ Date.now().toString( 36 ) }.${ made ++ }`, area, town, metres: 0, blocks: {} };
						kept.posts.push( one );
						start( one );

					}

					if ( ! blocks.has( block ) ) blocks.set( block, new Set() );
					if ( blocks.get( block ).has( cell ) ) continue;
					blocks.get( block ).add( cell );
					size ++;
					post.metres = Math.min( size * CELL, post.metres + each );

				}

				seal();

			}

			kept.posts.splice( 0, kept.posts.length - HELD );

		} );
		fresh.clear();

	}

	function schedule( wait = 1500 ) {

		if ( timer || sending ) return;
		timer = setTimeout( () => {

			timer = 0;
			send();

		}, Math.max( wait, next - Date.now() ) );

	}

	async function send() {

		const who = player(), token = visit();
		if ( sending || ! who || ! token || over === token ) return keep();
		keep();
		const one = read().posts[ 0 ];
		if ( ! one ) return;
		sending = one.key;
		const answer = await post( { id: who.id, secret: who.secret, visit: token, area: one.area, town: one.town, metres: Math.max( 1, Math.round( one.metres * 10 ) / 10 ), blocks: one.blocks } );
		sending = null;
		next = Date.now() + ( GAP + 1 ) * 1000;
		if ( answer.ok || answer.status === 400 ) {

			// (A 400 won't ever be taken: not tried again.)
			failures = 0;
			change( now => { now.posts = now.posts.filter( other => other.key !== one.key ); } );
			if ( answer.ok ) onPosted( answer.body, one );

		} else if ( answer.status === 429 ) {

			if ( answer.retryAfter > 60 ) return void ( over = token );
			next = Date.now() + Math.max( GAP, answer.retryAfter ) * 1000;

		} else if ( answer.status === 403 ) {

			// The visit's run out, or the player's gone: the leaderboard says so (leaderboard.js).
			over = token;
			return;

		} else if ( ++ failures < TRIES ) next = Date.now() + RETRY;
		else return;
		if ( read().posts.length || fresh.size ) schedule( read().posts.length > 1 ? 1500 : EVERY );

	}

	// Which streets were driven on another device, for the blocks wanted so far.
	async function askFor() {

		const who = player();
		if ( asking || ! who || ! wanted.size ) return;
		const blocks = [ ...wanted ].slice( 0, ASKED );
		asking = true;
		for ( const block of blocks ) { wanted.delete( block ); had.add( block ); }
		const answer = await ask( who, blocks );
		asking = false;
		if ( player()?.id !== who.id ) return askFor();
		// (Not tried again this time: they're asked for at the next opening.)
		if ( ! answer.ok ) return;
		const found = Object.entries( answer.body.blocks ?? {} ).map( ( [ block, cells ] ) => [ block, unpack( cells ) ] );
		if ( found.length ) onDriven( found );
		askFor();

	}

	return {
		// uncover.js's: forget() what this browser holds as driven, for it's someone else driving now;
		// onDriven( [ [ block, Set of cells ] ] ), driven on another device.
		listen( heard ) { ( { forget, onDriven } = heard ); },
		// Street driven for the first time: area { id, label, town: { id, name } | null } or null where the
		// map's names aren't known; pieces [ { block, cell, length } ].
		drove( area, pieces ) {

			const id = area?.id ?? '';
			let one = fresh.get( id );
			if ( ! one ) fresh.set( id, one = { area: area && [ area.id, ( area.label.length <= NAME ? area.label : area.name ).slice( 0, NAME ) ], town: area?.town ? [ area.town.id, area.town.name.slice( 0, NAME ) ] : null, metres: 0, cells: {} } );
			for ( const { block, cell, length } of pieces ) {

				( one.cells[ block ] ??= new Set() ).add( cell );
				one.metres += length;

			}

			schedule( EVERY );

		},
		// These blocks' streets are here now.
		want( blocks ) {

			for ( const block of blocks ) if ( ! had.has( block ) ) wanted.add( block );
			askFor();

		},
		// There's a player, or a visit, that there wasn't; or another player.
		changed() {

			over = null;
			failures = 0;
			const who = player();
			if ( who && read().by !== who.id ) {

				const first = read().by === null;
				change( kept => { kept.by = who.id; } );
				if ( ! first ) {

					forget();
					for ( const block of had ) wanted.add( block );
					had.clear();

				}

			}

			askFor();
			clearTimeout( timer );
			timer = 0;
			if ( read().posts.length || fresh.size ) schedule();

		},
		keep,
	};

}
