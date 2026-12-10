import './coin-shop.css';
import { DECOR, DRIVES_HELD, DRIVE_PRICE, EARTH_DRIVE, LOOKS, canBuy, coinText, itemOf } from './coins-rules.js';
import { buy, drivesWaiting, onCoinsChange, ownedItems, refreshCoins } from './coins.js';
import { coinWhy } from './coin-words.js';

// The coin shop (docs/world-drive.md, "Coins and your garage"): the coins you have, how they're
// earned, and what they buy: a bonus Earth drive, your garage's decorations (home-garage.js draws
// them on the Moon), and the level track's Garage looks before their level (in the Garage, where
// they can be tried on). Opened from the profile card on the globe, the pause menu, and by driving
// into your garage on the Moon. "Go to my garage" drops in at it from anywhere.
//
// coins(): the balance shown; player(): the leaderboard player or null; supporter(): has the pass;
// onHome(): go to the garage; atHome(): in it now; onGarage(): open the Garage (looks);
// onNickname(): where a nickname is picked; count( key ): a play stat (stats-protocol.js's coins).
export function createCoinShop( { coins, player, supporter = () => false, onHome = () => {}, atHome = () => false, onGarage = () => {}, onNickname = () => {}, count = () => {}, beforeOpen = () => {} } ) {

	let dialog = null;
	let note = null;

	function build() {

		dialog = document.createElement( 'dialog' );
		dialog.id = 'coin-shop';
		dialog.setAttribute( 'aria-labelledby', 'coin-shop-title' );
		dialog.innerHTML = `
			<header>
				<h2 id="coin-shop-title">🪙 Coins</h2>
				<button type="button" class="close" aria-label="Close">×</button>
			</header>
			<p class="balance"><b class="coin-count"></b> <span class="small muted">coins to spend</span></p>
			<p class="small muted how">Driving earns them: 1 coin for every 5 XP. New areas, famous start spots and Discoveries pay the most. <span class="pass-rate"></span></p>
			<p class="note small" role="status" hidden></p>
			<p class="nickname small" hidden>Pick a nickname to spend your coins: what you buy is kept with it. <button type="button" class="link">Pick one</button></p>
			<section class="home-part">
				<h3>Your garage on the Moon</h3>
				<p class="small muted">Your own garage near Tranquility Base, where Apollo 11 landed. Drive in to open this shop, and decorate it below. The Moon is free to drive any time.</p>
				<button type="button" class="primary go-home">🚀 Go to my garage</button>
			</section>
			<section class="drive-part">
				<h3>Bonus Earth drive</h3>
				<p class="small muted">One more drive on the real 3D Earth after today's free one is used. One bonus drive a day, and you can keep up to ${ DRIVES_HELD } waiting.</p>
				<div class="items drives"></div>
			</section>
			<section>
				<h3>Garage decorations</h3>
				<div class="items decor"></div>
			</section>
			<section>
				<h3>Paint, rims and boosts early</h3>
				<p class="small muted">Looks that come with levels can be bought before you reach the level: <span class="look-range"></span>. Pick one in the Garage to buy it.</p>
				<button type="button" class="open-garage">🎨 Open the Garage</button>
			</section>`;
		document.body.append( dialog );
		note = dialog.querySelector( '.note' );
		dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
		dialog.addEventListener( 'click', event => {

			const r = dialog.getBoundingClientRect();
			if ( event.target === dialog && ( event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom ) ) dialog.close();

		} );
		// Keys here are the shop's, never the game's.
		dialog.addEventListener( 'keydown', event => event.stopPropagation() );
		dialog.querySelector( '.go-home' ).addEventListener( 'click', () => {

			count( 'home' );
			dialog.close();
			onHome();

		} );
		dialog.querySelector( '.open-garage' ).addEventListener( 'click', () => {

			dialog.close();
			onGarage();

		} );
		dialog.querySelector( '.nickname button' ).addEventListener( 'click', () => {

			dialog.close();
			onNickname();

		} );
		const prices = LOOKS.map( look => look.price );
		dialog.querySelector( '.look-range' ).textContent = `🪙 ${ coinText( Math.min( ...prices ) ) } to ${ coinText( Math.max( ...prices ) ) }`;
		onCoinsChange( () => dialog?.open && render() );

	}

	function card( item, state, { owned = false, extra = '' } = {} ) {

		const node = document.createElement( 'div' );
		node.className = 'item';
		node.dataset.item = item.id;
		const can = canBuy( state, item.id );
		node.innerHTML = `
			<span class="icon" aria-hidden="true"></span>
			<span class="words"><b></b><span class="small muted"></span></span>
			<button type="button" class="price"></button>`;
		node.querySelector( '.icon' ).textContent = item.icon ?? '🚗';
		node.querySelector( 'b' ).textContent = item.name;
		node.querySelector( '.words .small' ).textContent = extra || item.does || '';
		const button = node.querySelector( '.price' );
		if ( owned ) {

			button.textContent = '✓ Yours';
			button.disabled = true;
			node.classList.add( 'owned' );

		} else {

			button.textContent = `🪙 ${ coinText( item.price ) }`;
			button.classList.toggle( 'poor', can === 'poor' );
			button.disabled = can === 'full';
			button.addEventListener( 'click', () => purchase( item ) );

		}

		return node;

	}

	async function purchase( item ) {

		const have = coins();
		const state = { coins: have, owned: ownedItems(), drives: drivesWaiting() };
		const can = canBuy( state, item.id );
		if ( can === 'poor' ) {

			count( 'poor' );
			say( `${ item.name } is 🪙 ${ coinText( item.price ) }: you have 🪙 ${ coinText( have ) }. Keep driving!` );
			return;

		}

		for ( const button of dialog.querySelectorAll( '.price' ) ) button.disabled = true;
		const result = await buy( player(), item.id, have );
		if ( result.ok ) {

			count( item.id === EARTH_DRIVE ? 'buy_drive' : 'buy_decor' );
			say( item.id === EARTH_DRIVE ? 'Bonus Earth drive bought. It\'s used once today\'s free drive is gone.' : `${ item.name } is on your garage now.` );

		} else {

			if ( result.reason === 'poor' ) count( 'poor' );
			say( coinWhy( result.reason ) );

		}

		render();

	}

	function say( text ) {

		note.textContent = text;
		note.hidden = ! text;

	}

	function render() {

		const have = coins() ?? 0;
		const owned = ownedItems();
		const state = { coins: have, owned, drives: drivesWaiting() };
		dialog.querySelector( '.coin-count' ).textContent = `🪙 ${ coinText( have ) }`;
		dialog.querySelector( '.pass-rate' ).textContent = supporter() ? 'Your Supporter Pass earns you 1.5×.' : 'The Supporter Pass earns 1.5×.';
		dialog.querySelector( '.nickname' ).hidden = !! player();
		dialog.querySelector( '.go-home' ).hidden = atHome();
		// A supporter's Earth drives are their own already: no bonus to buy.
		dialog.querySelector( '.drive-part' ).hidden = supporter();
		const waiting = drivesWaiting();
		const drive = itemOf( EARTH_DRIVE );
		dialog.querySelector( '.drives' ).replaceChildren( card( { ...drive, icon: '🌍', does: waiting ? `${ waiting } waiting for you` : `About 30 minutes of driving (🪙 ${ coinText( DRIVE_PRICE ) })` }, state ) );
		dialog.querySelector( '.decor' ).replaceChildren( ...DECOR.map( item => card( item, state, { owned: owned.has( item.id ) } ) ) );

	}

	function open() {

		beforeOpen();
		if ( ! dialog ) build();
		say( '' );
		render();
		count( 'shop_open' );
		if ( ! dialog.open ) dialog.showModal();
		refreshCoins( player() ).then( () => dialog?.open && render() );

	}

	return {
		open,
		close: () => dialog?.open && dialog.close(),
		get isOpen() {

			return !! dialog?.open;

		},
	};

}
