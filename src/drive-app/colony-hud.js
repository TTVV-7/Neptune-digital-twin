import './base-collect.css';
import './colony.css';


// Your Mars colony while driving there (mars-colony.js): the truck's load of ore ("🚚 24 / 60 ore")
// once there's any, the 🏗️ Build button (P) near the colony, and near the lander with ore on, the
// big green Unload button (base-collect.css's, Enter), as the Moon base's Collect is; and an arrow
// to where to drive next, with how far it is (colony-rules.js's driveTo).

// root: the drive's own UI; offer(): mars-colony.js's; unloadNow(); load(): ore on the truck;
// near(): whether the car's by the colony (the Build button shows); plan(): open the planner;
// truck(): how much ore the truck holds; next(): where to drive ({ icon, text, d (m), turn
// (degrees, from the way the car faces), build }) or null.
export function createColonyHud( { root, offer, unloadNow, load, near, plan, truck: truckSize, next = () => null } ) {

	const bar = document.createElement( 'div' );
	bar.className = 'colony-hud';
	bar.hidden = true;
	const truck = document.createElement( 'span' );
	truck.className = 'truck';
	truck.setAttribute( 'role', 'status' );
	const build = document.createElement( 'button' );
	build.type = 'button';
	build.className = 'plan';
	build.innerHTML = '<span class="hud-icon" data-hud-icon="build">🏗️</span> Build<kbd>P</kbd>';
	build.addEventListener( 'click', () => {

		plan();
		build.blur();

	} );
	bar.append( truck, build );
	const way = document.createElement( 'div' );
	way.className = 'colony-way';
	way.hidden = true;
	way.setAttribute( 'role', 'status' );
	const arrow = document.createElement( 'i' );
	arrow.setAttribute( 'aria-hidden', 'true' );
	const words = document.createElement( 'span' );
	way.append( arrow, words );
	let said = '';
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'base-collect colony-unload';
	button.hidden = true;
	button.addEventListener( 'click', () => {

		unloadNow();
		button.blur();

	} );
	root.append( bar, way, button );
	let shown = '';

	return {
		update() {

			const ore = load();
			const one = offer();
			const by = near();
			const most = truckSize();
			// (Home already, by the Build button: it says to press it.)
			const to = next();
			const here = to?.build && by;
			way.hidden = ! to || !! one?.near;
			if ( ! way.hidden ) {

				arrow.hidden = !! here;
				arrow.style.transform = `rotate( ${ Math.round( to.turn ) }deg )`;
				const far = to.d < 1000 ? `${ Math.round( to.d / 10 ) * 10 } m` : `${ ( to.d / 1000 ).toFixed( 1 ) } km`;
				const line = here ? `${ to.icon } Tap Build above: ${ to.text.split( ': ' )[ 1 ] }` : `${ to.icon } ${ to.text } · ${ far }`;
				if ( line !== said ) words.textContent = said = line;

			}
			build.classList.toggle( 'ready', !! here );
			const key = `${ ore }|${ most }|${ by }|${ one?.near ?? '' }`;
			if ( key === shown ) return;
			shown = key;
			truck.hidden = ! ore;
			truck.className = `truck${ ore > most - 8 ? ' full' : '' }`;
			truck.textContent = `🚚 ${ ore } / ${ most } cargo${ ore > most - 8 ? ': full, unload at the lander' : '' }`;
			build.hidden = ! by;
			bar.hidden = ! ore && ! by;
			button.hidden = ! one?.near;
			if ( one?.near ) button.innerHTML = `<span><span class="hud-icon" data-hud-icon="ore">🪨</span> Unload ${ one.ore } cargo</span><kbd>Enter</kbd>`;

		},
		// Keys while driving: Enter unloads, P opens the planner near the colony. True when taken.
		key( event ) {

			if ( event.code === 'Enter' && ! button.hidden ) {

				unloadNow();
				return true;

			}

			if ( event.code === 'KeyP' && ! build.hidden && ! bar.hidden ) {

				plan();
				return true;

			}

			return false;

		},
	};

}
