import { EARTH_ONCE } from './earth-free.js';
import './coin-shop.css';
import { DECOR, DRIVES_HELD, DRIVE_PRICE, EARTH_DRIVE, HOMES, LOOKS, PETS, WEAR, canBuy, coinText, homeOf, itemOf, petAge } from './coins-rules.js';
import { petSettings, setPet } from './pets.js';
import { buy, drivesWaiting, onCoinsChange, ownedItems, refreshCoins } from './coins.js';
import { coinWhy } from './coin-words.js';
import { BASE, MK_OF, baseItem, levelNamed, levelOf, mkId, mkName, mkOf, timeText } from './base-rules.js';
import { renderBaseLog } from './base-panel.js';
import { baseNow, onBaseChange, refreshBase, takeBase } from './base.js';
import { fillIcon } from './art-icons.js';

// The coin shop (docs/world-drive.md, "Coins and your garage"): the coins you have, how they're
// earned, and what they buy: a bonus Earth drive, your garage's decorations (home-garage.js draws
// them on the Moon), and the level track's Garage looks before their level (in the Garage, where
// they can be tried on). Opened from the profile card on the globe, the pause menu, and by driving
// into your garage on the Moon. "Go to my garage" drops in at it from anywhere.
//
// coins(): the balance shown; player(): the leaderboard player or null; supporter(): has the pass;
// onHome(): go to the garage; atHome(): in it now; onGarage(): open the Garage (looks);
// onNickname(): where a nickname is picked; count( key ): a play stat (stats-protocol.js's coins).
export function createCoinShop( { coins, player, level = () => 1, onPets = () => {}, supporter = () => false, onHome = () => {}, atHome = () => false, onGarage = () => {}, onNickname = () => {}, count = () => {}, onLevelUp = () => {}, beforeOpen = () => {}, onClaim = async () => {} } ) {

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
				<p class="small muted">One more drive on the real 3D Earth once your free ${ EARTH_ONCE ? 'try' : 'drive' } is used. One bonus drive a day, and you can keep up to ${ DRIVES_HELD } waiting.</p>
				<div class="items drives"></div>
			</section>
			<section class="base-part">
				<h3>Your Moon base</h3>
				<p class="small muted">Buildings by your garage that make coins while you're away. Drive into the green ring round one to collect it, and drive ice from the drills home to your garage to sell it. Storage fills in about 12 hours, so come back to collect. Everything you build here levels your base up, and each level opens bigger builds.</p>
				<p class="base-level"><b></b> <span class="small muted"></span></p>
				<p class="small base-today" hidden></p>
				<div class="base-summary base-log-here"></div>
				<div class="items base"></div>
			</section>
			<section>
				<h3>Garage upgrades</h3>
				<p class="small muted">Swap your shed for a bigger building. Your decorations move with it.</p>
				<div class="items homes"></div>
			</section>
			<section>
				<h3>Garage decorations</h3>
				<div class="items decor"></div>
			</section>
			<section>
				<h3>Pets</h3>
				<p class="small muted pet-age"></p>
				<div class="items pets"></div>
				<h3 class="wear-title">Pet clothes</h3>
				<div class="items wear"></div>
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
		onBaseChange( () => dialog?.open && render() );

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
		fillIcon( node.querySelector( '.icon' ), item.id, item.icon ?? '🚗' );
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
			button.disabled = can === 'full' || can === 'needs' || can === 'level';
			if ( can === 'needs' ) button.textContent = `Needs ${ baseItem( item.needs )?.name ?? 'more' }`;
			if ( can === 'level' ) {

				const at = levelNamed( item.level );
				button.textContent = `🔒 ${ at.name }`;
				node.classList.add( 'locked' );
				node.querySelector( '.words .small' ).textContent = `${ item.does }. Unlocks when your base reaches ${ at.icon } ${ at.name } (🪙 ${ coinText( item.price ) }).`;

			}
			button.addEventListener( 'click', () => purchase( item, button ) );

		}

		return node;

	}

	// One buy at a time: a second tap while the first waits on the server isn't sent.
	let buying = false;

	async function purchase( item, pressed ) {

		if ( buying ) return false;
		const have = coins();
		const state = { coins: have, owned: ownedItems(), drives: drivesWaiting() };
		const can = canBuy( state, item.id );
		if ( can === 'poor' ) {

			count( 'poor' );
			say( `${ item.name } is 🪙 ${ coinText( item.price ) }: you have 🪙 ${ coinText( have ) }. Keep driving!` );
			return false;

		}

		for ( const button of dialog.querySelectorAll( '.price' ) ) button.disabled = true;
		// Said on the button pressed, so a wait for the server reads as one (render() puts it back).
		if ( pressed ) pressed.textContent = itemOf( item.id )?.kind === 'base' ? 'Building…' : 'Buying…';
		const levelBefore = levelOf( state.owned ).n;
		buying = true;
		const result = await buy( player(), item.id, have ).finally( () => {

			buying = false;

		} );
		if ( result.ok ) {

			const kind = itemOf( item.id )?.kind;
			count( kind === 'drive' ? 'buy_drive' : kind === 'pet' ? 'buy_pet' : kind === 'wear' ? 'buy_wear' : kind === 'base' ? 'buy_base' : kind === 'home' ? 'buy_home' : 'buy_decor' );
			// The answer has the base after the build (asked for only if it hasn't).
			if ( kind === 'base' ) {

				if ( result.base ) takeBase( result.base );
				else refreshBase( player() );

			}
			say( kind === 'base' && item.mkOf ? `Upgraded: ${ item.name }. It makes more from now on.`
				: kind === 'base' ? `${ item.name } built by your garage on the Moon.${ item.makes ? ' It starts making now.' : '' }`
				: kind === 'drive' ? `Bonus Earth drive bought. It's used the next time you pick the real 3D Earth after ${ EARTH_ONCE ? 'your free try' : 'the day\'s free drive' }.`
				: kind === 'pet' ? `${ item.name } adopted! It lives by your garage on the Moon. Give it a name below.`
					: kind === 'wear' ? `${ item.name } bought. Pick which pet wears it below.`
						: kind === 'home' ? `Your ${ item.name } is built on the Moon. Go and see it!`
						: `${ item.name } is on your garage now.` );
			if ( kind === 'pet' || kind === 'wear' ) onPets();
			const levelNow = levelOf( ownedItems() );
			if ( kind === 'base' && levelNow.n > levelBefore ) {

				count( 'base_level' );
				say( `Base level up! Your base is a ${ levelNow.name } now: new builds are open below.` );
				onLevelUp( levelNow );

			}

		} else {

			if ( result.reason === 'poor' ) count( 'poor' );
			say( coinWhy( result.reason ) );

		}

		render();
		return result.ok ? true : result.reason;

	}

	// Pets: adopt one (the pup's free), name it, and pick what it wears.
	function renderPets( state ) {

		const age = petAge( level() );
		const any = PETS.some( pet => state.owned.has( pet.id ) );
		dialog.querySelector( '.pet-age' ).textContent = `They live by your garage and grow up as you level up. ${ any ? `Yours are ${ age.word === 'baby' ? 'babies' : age.word }` : `They'd start as ${ age.word === 'baby' ? 'babies' : age.word }` }${ age.next ? `, and grow to ${ age.next.word } at level ${ age.next.level }.` : '.' }`;
		const settings = petSettings();
		const wearOwned = WEAR.filter( item => state.owned.has( item.id ) );
		dialog.querySelector( '.pets' ).replaceChildren( ...PETS.map( pet => {

			const mine = state.owned.has( pet.id );
			const node = card( { ...pet, price: pet.price }, state, { owned: mine } );
			if ( ! mine && pet.price === 0 ) node.querySelector( '.price' ).textContent = 'Adopt free';
			if ( mine ) {

				const edit = document.createElement( 'div' );
				edit.className = 'pet-edit small';
				const input = Object.assign( document.createElement( 'input' ), { type: 'text', maxLength: 16, value: settings[ pet.kind ].name, className: 'pet-name' } );
				input.setAttribute( 'aria-label', `${ pet.name }'s name` );
				input.addEventListener( 'change', () => {

					setPet( pet.kind, { name: input.value.trim() } );
					onPets();

				} );
				const select = document.createElement( 'select' );
				select.setAttribute( 'aria-label', `What ${ pet.name } wears` );
				select.append( new Option( 'Nothing on', '' ), ...wearOwned.map( item => new Option( item.name, item.id ) ) );
				select.value = settings[ pet.kind ].wear;
				select.hidden = ! wearOwned.length;
				select.addEventListener( 'change', () => {

					setPet( pet.kind, { wear: select.value } );
					onPets();

				} );
				edit.append( 'Name ', input, select );
				node.querySelector( '.words' ).append( edit );

			}

			return node;

		} ) );
		dialog.querySelector( '.wear' ).replaceChildren( ...WEAR.map( item => card( item, state, { owned: state.owned.has( item.id ) } ) ) );

	}

	// The base: what's for sale, and for what's built, how it's doing.
	function renderBase( state ) {

		const base = baseNow();
		const level = levelOf( state.owned );
		dialog.querySelector( '.base-level b' ).textContent = `${ level.icon } Level ${ level.n }: ${ level.name }`;
		dialog.querySelector( '.base-level span' ).textContent = level.next ? `Built 🪙 ${ coinText( level.worth ) } of 🪙 ${ coinText( level.next.from ) } to reach ${ level.next.name }` : `Built 🪙 ${ coinText( level.worth ) }`;
		const today = dialog.querySelector( '.base-today' );
		today.hidden = ! base?.producers.length;
		if ( base ) today.textContent = `Today the base has paid 🪙 ${ coinText( base.today ) }.`;
		// The base log, with Claim buttons (base-panel.js), once there's a base.
		const logHere = dialog.querySelector( '.base-log-here' );
		logHere.replaceChildren( ...( base?.log && BASE.some( item => state.owned.has( item.id ) ) ? [ renderBaseLog( state.owned, base, goal => onClaim( goal ).then( () => dialog?.open && render() ) ) ] : [] ) );
		// Mk upgrades aren't cards of their own: a built producer's card has its next Mk's button.
		dialog.querySelector( '.base' ).replaceChildren( ...BASE.filter( item => ! item.mkOf ).map( item => {

			const mine = state.owned.has( item.id );
			const one = base?.producers.find( producer => producer.id === item.id );
			let extra = item.does;
			if ( mine && one ) {

				const have = Math.floor( one.stock );
				extra = one.carrying ? 'A tank is on your car: drive it home to sell it'
					: one.drill ? `${ have } of ${ one.hold } tanks ready${ have < one.hold ? `, next in ${ timeText( ( 1 - one.stock % 1 ) / one.rate * 3600000 ) }` : '' } · 🪙 ${ one.pays } a tank`
						: `🪙 ${ have } of ${ one.hold } ready${ have < one.hold ? `, full in ${ timeText( one.full ) }` : ': full!' }`;

			}

			const node = card( MK_OF.includes( item.id ) && mine && mkOf( item.id, state.owned ) > 1 ? { ...item, name: `${ item.name } ${ mkName( mkOf( item.id, state.owned ) ) }` } : item, state, { owned: mine, extra } );
			if ( mine && MK_OF.includes( item.id ) ) node.querySelector( '.words' ).append( upgradeRow( item.id, state ) );
			return node;

		} ) );

	}

	// A built producer's next Mk: its price button, or why it can't be bought yet.
	function upgradeRow( of, state ) {

		const row = document.createElement( 'span' );
		row.className = 'mk-row small';
		const mk = mkOf( of, state.owned );
		if ( mk >= 5 ) {

			row.textContent = `⭐ ${ mkName( 5 ) }: fully upgraded`;
			return row;

		}

		const next = baseItem( mkId( of, mk + 1 ) );
		const can = canBuy( state, next.id );
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'price mk-buy';
		button.classList.toggle( 'poor', can === 'poor' );
		if ( can === 'level' ) {

			const at = levelNamed( next.level );
			button.disabled = true;
			button.textContent = `🔒 ${ mkName( mk + 1 ) } at ${ at.name }`;

		} else {

			button.textContent = `⬆️ ${ mkName( mk + 1 ) } · 🪙 ${ coinText( next.price ) }`;
			button.addEventListener( 'click', () => purchase( next, button ) );

		}

		row.append( `${ mkName( mk ) } · `, button );
		row.title = next.does;
		return row;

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
		const standing = homeOf( owned );
		dialog.querySelector( '.homes' ).replaceChildren( ...HOMES.map( item => card( item, state, { owned: owned.has( item.id ), extra: owned.has( item.id ) && standing?.id !== item.id ? `${ item.does } (your ${ standing.name } stands instead)` : '' } ) ) );
		dialog.querySelector( '.decor' ).replaceChildren( ...DECOR.map( item => card( item, state, { owned: owned.has( item.id ) } ) ) );
		renderPets( state );
		renderBase( state );

	}

	function open() {

		beforeOpen();
		if ( ! dialog ) build();
		say( '' );
		render();
		count( 'shop_open' );
		if ( ! dialog.open ) dialog.showModal();
		refreshCoins( player() ).then( () => dialog?.open && render() );
		refreshBase( player() );

	}

	return {
		open,
		// Buys an item without the shop open (the Moon base's Build button, on the plan of it):
		// { ok, words (what the shop would say) }.
		async buyNow( item ) {

			if ( ! dialog ) build();
			const done = await purchase( item );
			return { ok: done === true, words: note.textContent };

		},
		close: () => dialog?.open && dialog.close(),
		get isOpen() {

			return !! dialog?.open;

		},
	};

}
