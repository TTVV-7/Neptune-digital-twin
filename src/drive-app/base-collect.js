// The Moon base's Collect button (Tom, 2026-12-12: "there's no clear way to collect coins from like
// the greenhouse"). While driving on the Moon: near a building with something ready, a big green
// button, "🌱 Collect 🪙 24" (a tap, a click or Enter collects it, no need to stop in its ring);
// further off, a small chip naming the nearest ready one and how far it is, an arrow turning to
// point the way. moon-base.js's offer() says what's ready; collectNow() collects it. With nothing
// ready, by the base: the next thing to build and what it takes, a tap opening the coin shop.

import './base-collect.css';

// root: where the button goes (the drive's own UI, hidden off the drive); offer(), collectNow(): the
// Moon base's; heading(): the way the car faces (degrees from north); next(): the next build
// ({ item, need }, base-rules.js's nextBuild) or null; onNext(): its tap.
export function createBaseCollect( { root, offer, collectNow, heading = () => 0, next = () => null, onNext = () => {} } ) {

	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'base-collect';
	button.hidden = true;
	const hint = document.createElement( 'div' );
	hint.className = 'base-ready';
	hint.hidden = true;
	hint.setAttribute( 'role', 'status' );
	const arrow = document.createElement( 'i' );
	arrow.setAttribute( 'aria-hidden', 'true' );
	const words = document.createElement( 'span' );
	hint.append( arrow, words );
	const build = document.createElement( 'button' );
	build.type = 'button';
	build.className = 'base-ready base-next';
	build.hidden = true;
	build.addEventListener( 'click', () => {

		build.blur();
		onNext();

	} );
	root.append( button, hint, build );
	let shown = '';
	let asked = '';
	let wait = 0;
	button.addEventListener( 'click', () => {

		collectNow();
		button.blur();

	} );

	function what( one ) {

		if ( one.id === 'sell' ) return `🧊 Sell ice ×${ one.tanks }`;
		return one.tanks ? `${ one.icon } Pick up 🧊 ×${ one.tanks }` : `${ one.icon } Collect 🪙 ${ one.coins }`;

	}

	return {
		// Every frame.
		update() {

			const one = offer();
			// (Looked up now and then, not every frame.)
			if ( one ) {

				build.hidden = true;
				wait = 0;
				asked = '';

			} else if ( performance.now() > wait ) {

				wait = performance.now() + 700;
				const plan = next();
				const line = ! plan ? '' : plan.need ? `${ plan.item.icon } Next: ${ plan.item.name } · 🪙 ${ plan.need.toLocaleString( 'en' ) } to go` : `🔨 Build ${ plan.item.icon } ${ plan.item.name } · 🪙 ${ plan.item.price.toLocaleString( 'en' ) }`;
				if ( line !== asked ) build.textContent = asked = line;
				build.classList.toggle( 'can', !! plan && ! plan.need );
				build.hidden = ! line;

			}
			if ( one && ! one.near ) arrow.style.transform = `rotate( ${ Math.round( one.bearing - heading() ) }deg )`;
			const key = one ? `${ one.near }|${ what( one ) }|${ one.near ? '' : Math.round( one.d / 10 ) }` : '';
			if ( key === shown ) return;
			shown = key;
			button.hidden = ! one?.near;
			hint.hidden = ! one || one.near;
			if ( ! one ) return;
			if ( one.near ) {

				button.innerHTML = `<span>${ what( one ) }</span><kbd>Enter</kbd>`;
				button.setAttribute( 'aria-label', `${ what( one ) }: ${ one.name }` );

			} else {

				const far = one.d < 1000 ? `${ Math.round( one.d / 10 ) * 10 } m` : `${ ( one.d / 1000 ).toFixed( 1 ) } km`;
				const ready = one.id === 'sell' ? 'Take your ice home to sell it' : `${ one.name } ready: ${ one.tanks ? `🧊 ×${ one.tanks }` : `🪙 ${ one.coins }` }`;
				words.textContent = `${ one.icon } ${ ready } · ${ far }, ${ one.tanks && one.id !== 'sell' ? 'follow its green beam' : 'drive to its green ring' }`;

			}

		},
		// Enter while driving: collect what's offered. True when it took the key.
		key( event ) {

			if ( event.code !== 'Enter' || button.hidden ) return false;
			collectNow();
			return true;

		},
	};

}
