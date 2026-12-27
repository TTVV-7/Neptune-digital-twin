// Your garage in Account & settings (me-panel.js; Tom, 2026-12-11: the account page as the hub of
// the game, with the garage on it): the coins to spend, the building that stands on the Moon, its
// decorations, the pets, the looks bought early and the ride, with buttons to the Garage (cars and
// looks), the coin shop and the garage itself. Only what coins.js already knows: nothing's asked of
// the Worker here.

import { DECOR, PETS, coinText, homeOf } from './coins-rules.js';

// Into `root`: the summary for `coins` (the balance), `owned` (a Set of ids bought) and `ride` (the
// vehicle's name, or ''). looks(): the Garage; shop(): the coin shop; go(): drop in at the garage.
export function renderGaragePanel( root, { coins, owned, ride = '', looks, shop, go } ) {

	const home = homeOf( owned );
	const decor = DECOR.filter( item => owned.has( item.id ) ).length;
	const pets = PETS.filter( pet => owned.has( pet.id ) );
	const early = [ ...owned ].filter( id => String( id ).startsWith( 'look:' ) ).length;

	root.replaceChildren();
	const head = element( 'div', 'garage-coins' );
	head.append( element( 'b', '', `🪙 ${ coinText( coins ) }` ), element( 'span', 'small muted', 'coins to spend' ) );
	const list = element( 'ul', 'garage-rows' );
	for ( const [ what, value ] of [
		[ `${ home?.icon ?? '🏚️' } Building`, home?.name ?? 'Starter shed' ],
		[ '🪧 Decorations', `${ decor } of ${ DECOR.length }` ],
		[ '🐾 Pets', pets.length ? pets.map( pet => pet.icon ).join( ' ' ) : 'None yet (the Moon pup is free)' ],
		[ '🎨 Looks bought early', String( early ) ],
		...ride ? [ [ '🚗 Driving', ride ] ] : [],
	] ) {

		const row = element( 'li' );
		row.append( element( 'span', '', what ), element( 'b', '', value ) );
		list.append( row );

	}

	const buttons = element( 'div', 'panel-buttons' );
	for ( const [ text, fn, primary ] of [ [ '🎨 Cars & looks', looks, true ], [ '🪙 Coin shop', shop ], [ '🏠 Go to my garage', go ] ] ) {

		const button = element( 'button', primary ? 'primary' : '', text );
		button.type = 'button';
		button.addEventListener( 'click', fn );
		buttons.append( button );

	}

	root.append( head, list, buttons );

}

// A planet's Discoveries (finds.js) as a mini game: found of all there are, what each pays, and the
// book. `have` and `of`: counts over every world; open(): the Discoveries book.
export function renderFindsGame( root, { have, of, open } ) {

	root.replaceChildren();
	const share = of ? have / of : 0;
	const bar = element( 'div', 'game-bar' );
	const fill = element( 'i' );
	fill.style.width = `${ Math.round( Math.min( 1, share ) * 100 ) }%`;
	bar.append( fill );
	const button = element( 'button', 'primary', '🔭 Open Discoveries' );
	button.type = 'button';
	button.addEventListener( 'click', open );
	const buttons = element( 'div', 'panel-buttons' );
	buttons.append( button );
	root.append(
		element( 'p', 'small', `Found ${ have } of ${ of } on the planets and moons. Each new one pays 🪙 20, plus its own reward.` ),
		bar,
		buttons,
	);

}

// A game with a page of its own (the 2D heists): what it is, and the way in.
export function renderPageGame( root, { text, go } ) {

	const button = element( 'button', 'primary', '▶ Play' );
	button.type = 'button';
	button.addEventListener( 'click', go );
	const buttons = element( 'div', 'panel-buttons' );
	buttons.append( button );
	root.replaceChildren( element( 'p', 'small', text ), buttons );

}

export function element( tag, className = '', text = '' ) {

	const node = document.createElement( tag );
	if ( className ) node.className = className;
	if ( text ) node.textContent = text;
	return node;

}
