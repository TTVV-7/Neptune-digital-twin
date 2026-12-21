import './base-collect.css';
import './colony.css';


// Your Mars colony while driving there (mars-colony.js): the truck's load of ore ("🚚 24 / 60 ore")
// once there's any, the 🏗️ Build button (P) near the colony, and near the lander with ore on, the
// big green Unload button (base-collect.css's, Enter), as the Moon base's Collect is.

// root: the drive's own UI; offer(): mars-colony.js's; unloadNow(); load(): ore on the truck;
// near(): whether the car's by the colony (the Build button shows); plan(): open the planner;
// truck(): how much ore the truck holds.
export function createColonyHud( { root, offer, unloadNow, load, near, plan, truck: truckSize } ) {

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
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'base-collect colony-unload';
	button.hidden = true;
	button.addEventListener( 'click', () => {

		unloadNow();
		button.blur();

	} );
	root.append( bar, button );
	let shown = '';

	return {
		update() {

			const ore = load();
			const one = offer();
			const by = near();
			const most = truckSize();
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
