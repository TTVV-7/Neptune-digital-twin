// Your Moon base in Account & settings (me-panel.js; Tom, 2026-12-11: the base should be a bigger part
// of the game, with a home in the account section): the base's level and how near the next one is,
// what's ready to collect, what it's paid today, the next build to aim for, and buttons to go there
// or open the shop. Collecting still means driving there (base.js, moon-base.js).

import { BASE, LOG, MK_OF, baseBlock, baseItem, levelNamed, levelOf, logProgress, mkName, mkOf, rankOf, timeText } from './base-rules.js';
import { coinText } from './coins-rules.js';

// Into `root`: the summary for `owned` (a Set of ids) and `base` (base.js's baseNow(), or null).
// go(): drop in at the garage; shop(): open the coin shop; claim( goal ): claim a base log goal.
export function renderBasePanel( root, { owned, base, go, shop, claim = null } ) {

	const level = levelOf( owned );
	const share = level.next ? ( level.worth - level.from ) / ( level.next.from - level.from ) : 1;
	const rows = ( base?.producers ?? [] ).map( one => {

		const item = baseItem( one.id );
		const have = Math.floor( one.stock );
		const mk = MK_OF.includes( one.id ) ? mkOf( one.id, owned ) : 1;
		const name = `${ item.name.replace( /, .*/, '' ) }${ mk > 1 ? ` ${ mkName( mk ) }` : '' }`;
		const what = one.carrying ? 'A tank is on your car'
			: one.drill ? have ? `${ have } tank${ have === 1 ? '' : 's' } ready` : `next tank in ${ timeText( ( 1 - one.stock % 1 ) / one.rate * 3600000 ) }`
				: have ? `🪙 ${ coinText( have ) } ready` : 'growing';
		return { icon: item.icon, name: item.crater === 'far' ? `${ name } (Deep crater)` : item.crater === 'near' ? `${ name } (East crater)` : name, what, ready: have >= 1 && ! one.carrying };

	} );
	// The next build: the cheapest one that can be bought now, else the first one a level up.
	const left = BASE.filter( item => ! owned.has( item.id ) );
	const next = left.filter( item => ! baseBlock( owned, item.id ) ).sort( ( a, b ) => a.price - b.price )[ 0 ]
		?? left.filter( item => baseBlock( owned, item.id ) === 'level' ).sort( ( a, b ) => a.level - b.level || a.price - b.price )[ 0 ];

	root.replaceChildren();
	const head = element( 'div', 'base-level-row' );
	head.append( element( 'span', 'base-badge', `${ level.icon } Lv ${ level.n } · ${ level.name }` ), element( 'span', 'small muted', `Built 🪙 ${ coinText( level.worth ) }` ) );
	const bar = element( 'div', 'base-bar' );
	const fill = element( 'i' );
	fill.style.width = `${ Math.round( Math.min( 1, share ) * 100 ) }%`;
	bar.append( fill );
	root.append( head, bar, element( 'p', 'small muted base-to-next', level.next ? `🪙 ${ coinText( level.next.from - level.worth ) } more to build to reach ${ level.next.icon } ${ level.next.name }` : 'Your base is as big as it gets, for now.' ) );
	if ( rows.length ) {

		// Not 'base-ready': that's base-collect.css's floating drive chip (fixed, round, green), and it
		// drew this list as a circle over the whole Account & settings sheet (Tom, 2026-12-14).
		const list = element( 'ul', 'base-ready-list' );
		for ( const row of rows ) {

			const item = element( 'li', row.ready ? 'ready' : '' );
			item.append( element( 'span', '', `${ row.icon } ${ row.name }` ), element( 'b', '', row.what ) );
			list.append( item );

		}

		root.append( list, element( 'p', 'small', `Today the base has paid 🪙 ${ coinText( base.today ) }.` ) );

	} else root.append( element( 'p', 'small', owned.size && base ? 'Nothing making coins yet.' : 'Build a greenhouse by your garage on the Moon and it grows coins while you\'re away.' ) );

	if ( next ) {

		const at = next.level && baseBlock( owned, next.id ) === 'level' ? levelNamed( next.level ) : null;
		root.append( element( 'p', 'base-next small', `Next build: ${ next.icon } ${ next.name }, 🪙 ${ coinText( next.price ) }${ at ? ` (opens at ${ at.name })` : '' }` ) );

	}

	if ( owned.size && base?.log ) root.append( renderBaseLog( owned, base, claim ) );
	const buttons = element( 'div', 'base-buttons' );
	const there = element( 'button', 'primary', '🌕 Go to my base' );
	const open = element( 'button', '', '🪙 Base shop' );
	there.type = open.type = 'button';
	there.addEventListener( 'click', go );
	open.addEventListener( 'click', shop );
	buttons.append( there, open );
	root.append( buttons );

}

// The base log and Commander rank (base-rules.js's LOG, RANKS): the rank, goals done and ready to
// claim (a Claim button each, if claim is given), and the nearest few still to do.
export function renderBaseLog( owned, base, claim, { more = 3 } = {} ) {

	const part = element( 'div', 'base-log' );
	const claimed = new Set( base.log.claimed );
	const rank = rankOf( claimed.size );
	const head = element( 'div', 'base-level-row' );
	head.append( element( 'span', 'base-badge base-rank', `${ rank.icon } ${ rank.name }` ), element( 'span', 'small muted', `Base log: ${ claimed.size } of ${ LOG.length } goals${ rank.next ? ` · ${ rank.next.from - claimed.size } more to ${ rank.next.name }` : '' }` ) );
	part.append( head );
	const open = LOG.filter( one => ! claimed.has( one.id ) ).map( one => ( { one, ...logProgress( one, owned, base.log ) } ) );
	const ready = open.filter( goal => goal.have >= goal.need );
	const todo = open.filter( goal => goal.have < goal.need ).sort( ( a, b ) => b.have / b.need - a.have / a.need ).slice( 0, more );
	const list = element( 'ul', 'base-ready-list base-goals' );
	for ( const goal of [ ...ready, ...todo ] ) {

		const done = goal.have >= goal.need;
		const row = element( 'li', done ? 'ready' : '' );
		const words = element( 'span', '', `${ goal.one.icon } ${ goal.one.name }: ${ goal.one.does }` );
		if ( done && claim ) {

			const button = element( 'button', 'primary base-claim', `Claim 🪙 ${ coinText( goal.one.coins ) }` );
			button.type = 'button';
			button.dataset.goal = goal.one.id;
			button.addEventListener( 'click', () => {

				button.disabled = true;
				claim( goal.one.id );

			} );
			row.append( words, button );

		} else {

			const shown = goal.one.goal.level ? `${ goal.have } / ${ goal.need }` : `${ coinText( Math.min( goal.have, goal.need ) ) } / ${ coinText( goal.need ) }`;
			row.append( words, element( 'b', '', done ? `🪙 ${ coinText( goal.one.coins ) } ready` : `${ shown } · 🪙 ${ coinText( goal.one.coins ) }` ) );

		}

		list.append( row );

	}

	if ( list.children.length ) part.append( list );
	return part;

}

function element( tag, className = '', text = '' ) {

	const node = document.createElement( tag );
	if ( className ) node.className = className;
	if ( text ) node.textContent = text;
	return node;

}
