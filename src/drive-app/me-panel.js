import { isPro, onProChange } from './pro.js';
import './me.css';
import { accountState, fillAccountArea, onAccountChange } from './supporter.js';

// Each Mini game's cover picture across the top of its card (painted by ChatGPT through the Codex CLI,
// 2026-12-17; drive/public/art/covers/). A game without one keeps the plain card.
export const GAME_COVERS = {
	'moon-base': '/art/covers/moon-base.webp',
	'mars-colony': '/art/covers/mars-colony.webp',
	finds: '/art/covers/finds.webp',
	'highway-heist': '/art/covers/highway-heist.webp',
	'hometown-heist': '/art/covers/hometown-heist.webp',
};

// The corner button (since 2026-12-04): "Account and settings", top right on the globe and in the
// driving top bar. Signed out it's a person; signed in, the first letter of the name, in gold for a
// supporter (the pass's mark, in place of the ⭐ there). It opens one panel: the account (signing
// in and out, supporter.js's account area), the Supporter Pass (yours, or a way to see it), and the
// settings. The settings are the pause menu's own block, moved into the panel while it's open and
// back where they were once it's closed, so every switch is wired once (main.js, weather.js,
// flight-stick.js) and the two can't disagree.
//
// buttons: the corner buttons; pause: the pause menu (its .settings); accounts: whether there's
// signing in here (supporter.on); openPass: the pass sheet; beforeOpen: called first (driving, the
// game pauses); garage: { render( element, close ) } for the Your garage part (garage-panel.js);
// games: the Mini games part, a card each, [ { id, icon, name, where, render( element, close ) } ]
// (the Moon base, base-panel.js; the planets' Discoveries; one per world as they come, Tom's plan,
// 2026-12-11); openAchievements, openDiscoveries and openMap: the Achievements grid, the Discoveries
// book and Your map (since 2026-12-06,
// their own section, Your progress, as well as the profile card's buttons), each opened with the panel
// closed, since each is a dialog of its own.
export function setUpMePanel( { buttons, pause, accounts, openPass, openAchievements = null, openDiscoveries = null, openMap = null, garage = null, games = [], beforeOpen = () => {} } ) {

	let dialog = null;
	let home = null;

	function build() {

		dialog = document.createElement( 'dialog' );
		dialog.id = 'me';
		dialog.setAttribute( 'aria-labelledby', 'me-title' );
		dialog.innerHTML = `
			<div class="sheet">
				<button type="button" class="close" aria-label="Close">&times;</button>
				<h2 id="me-title">Account &amp; settings</h2>
				<section class="part">
					<h3>Account</h3>
					<div class="account"></div>
					<p class="small off" hidden>Signing in isn't available here.</p>
				</section>
				<section class="part progress-part" hidden>
					<h3>Your progress</h3>
					<div class="progress-buttons">
						<button type="button" class="achievements-go"><span aria-hidden="true">🏅</span> Achievements</button>
						<button type="button" class="discoveries-go"><span aria-hidden="true">🔭</span> Discoveries</button>
						<button type="button" class="map-go"><span aria-hidden="true">🗺️</span> Your map</button>
					</div>
				</section>
				<section class="part garage-part" hidden>
					<h3>Your garage</h3>
					<div class="garage-summary"></div>
				</section>
				<section class="part games-part" hidden>
					<h3>Mini games</h3>
					<p class="small muted">The ones on other worlds earn coins. More are on the way.</p>
					<div class="games"></div>
				</section>
				<section class="part">
					<h3>Supporter Pass</h3>
					<p class="pass-line"></p>
				</section>
				<section class="part settings-part">
					<h3>Settings</h3>
				</section>
			</div>`;
		// Your progress: each button closes the panel and opens its own dialog.
		for ( const [ selector, go ] of [ [ '.achievements-go', openAchievements ], [ '.discoveries-go', openDiscoveries ], [ '.map-go', openMap ] ] ) {

			const button = dialog.querySelector( selector );
			button.hidden = ! go;
			button.addEventListener( 'click', () => {

				dialog.close();
				go();

			} );

		}

		dialog.querySelector( '.progress-part' ).hidden = ! openAchievements && ! openDiscoveries && ! openMap;
		if ( accounts ) fillAccountArea( dialog.querySelector( '.account' ) );
		else dialog.querySelector( '.off' ).hidden = false;
		dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
		dialog.addEventListener( 'click', e => e.target === dialog && dialog.close() );
		// Keys pressed here are the panel's, not the game's: Esc closes it rather than driving on.
		dialog.addEventListener( 'keydown', e => e.stopPropagation() );
		// The settings go back to the pause menu, where they were.
		dialog.addEventListener( 'close', () => {

			const settings = dialog.querySelector( '.settings' );
			if ( settings && home ) home.parent.insertBefore( settings, home.next );
			home = null;

		} );
		document.body.append( dialog );

	}

	function passLine() {

		const line = dialog.querySelector( '.pass-line' );
		if ( isPro() ) {

			line.textContent = '⭐ Supporter Pass: yours. Thanks for keeping World Drive running.';
			return;

		}

		const see = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'primary', textContent: 'See the Supporter Pass' } );
		see.addEventListener( 'click', () => {

			dialog.close();
			openPass();

		} );
		line.replaceChildren( see );

	}

	function open() {

		beforeOpen();
		if ( ! dialog ) build();
		passLine();
		// Your garage (garage-panel.js) and the Mini games, a card each with its status and a way in.
		const close = () => dialog.close();
		const garagePart = dialog.querySelector( '.garage-part' );
		garagePart.hidden = ! garage;
		garage?.render( garagePart.querySelector( '.garage-summary' ), close );
		const gamesPart = dialog.querySelector( '.games-part' );
		gamesPart.hidden = ! games.length;
		gamesPart.querySelector( '.games' ).replaceChildren( ...games.map( game => {

			const card = document.createElement( 'article' );
			card.className = `game game-${ game.id }`;
			card.innerHTML = '<header><span class="game-icon" aria-hidden="true"></span><span class="game-name"></span><span class="game-where"></span></header><div class="game-body"></div>';
			const cover = GAME_COVERS[ game.id ];
			if ( cover ) card.prepend( Object.assign( document.createElement( 'img' ), { className: 'game-cover', src: cover, alt: '', loading: 'lazy', decoding: 'async' } ) );
			card.querySelector( '.game-icon' ).textContent = game.icon;
			card.querySelector( '.game-name' ).textContent = game.name;
			card.querySelector( '.game-where' ).textContent = game.where;
			game.render( card.querySelector( '.game-body' ), close );
			// Its all-time board (mini-games.js), under what render draws (which it redraws).
			if ( game.board ) {

				const board = Object.assign( document.createElement( 'button' ), { type: 'button', className: 'link game-board', textContent: '🏆 Leaderboard' } );
				board.addEventListener( 'click', () => {

					close();
					game.board();

				} );
				card.append( board );

			}
			return card;

		} ) );
		const settings = pause.querySelector( '.settings' );
		if ( settings ) {

			home = { parent: settings.parentNode, next: settings.nextSibling };
			dialog.querySelector( '.settings-part' ).append( settings );

		}

		if ( ! dialog.open ) dialog.showModal();
		dialog.querySelector( '.close' ).focus();

	}

	// The buttons: a person signed out, the initial signed in, gold for a supporter.
	function show() {

		const state = accountState();
		const initial = state?.signedIn ? ( [ ...String( state.name ).trim() ][ 0 ] ?? '' ).toUpperCase() : '';
		for ( const button of buttons ) {

			button.querySelector( '.initial' ).textContent = initial;
			button.classList.toggle( 'signed-in', !! initial );
			button.classList.toggle( 'supporter', !! initial && isPro() );

		}

	}

	for ( const button of buttons ) button.addEventListener( 'click', open );
	onAccountChange( show );
	onProChange( () => {

		show();
		if ( dialog?.open ) passLine();

	} );
	show();
	return { open, get isOpen() { return !! dialog?.open; } };

}
