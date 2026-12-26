import { TIMES, WEATHERS } from './sky-pick-rules.js';

// The pause menu's choice of the time of day and the weather on the real 3D Earth, for pass holders
// (docs/world-drive.md, "Picking the time and the weather"): sunset, night, rain or snow anywhere, in
// place of what it is there now (daylight.js and weather.js draw it). For this visit only; the real
// ones are a tap away. In a challenge's run it's the real ones for everyone, so no run's in fog.
//
// before: the element it goes in front of; allowed(): theirs to pick; openPass(): the pass's sheet,
// for one picked without it; running(): a challenge's run is on; stats.
export function createSkyPick( { before, allowed, openPass, running, stats } ) {

	const picked = { time: 'live', weather: 'live' };
	const root = document.createElement( 'div' );
	root.className = 'sky-pick';
	root.hidden = true;
	const rows = {};
	for ( const [ kind, title, choices ] of [ [ 'time', 'Time of day', TIMES ], [ 'weather', 'Weather', WEATHERS ] ] ) {

		const row = document.createElement( 'div' );
		row.className = 'sky-row';
		row.setAttribute( 'role', 'radiogroup' );
		row.setAttribute( 'aria-label', title );
		const name = document.createElement( 'h3' );
		name.textContent = title;
		const star = document.createElement( 'span' );
		star.className = 'sky-star';
		star.title = 'With the Supporter Pass';
		star.textContent = ' ⭐';
		name.append( star );
		row.append( name, ...choices.map( choice => {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.dataset.pick = choice.id;
			button.setAttribute( 'role', 'radio' );
			button.textContent = choice.name;
			button.addEventListener( 'click', () => pick( kind, choice.id ) );
			return button;

		} ) );
		rows[ kind ] = row;
		root.append( row );

	}

	before.before( root );
	show();

	function show() {

		for ( const [ kind, row ] of Object.entries( rows ) ) for ( const button of row.querySelectorAll( 'button' ) ) button.setAttribute( 'aria-checked', String( button.dataset.pick === picked[ kind ] ) );

	}

	function pick( kind, id ) {

		if ( id !== 'live' && ! allowed() ) return void openPass();
		if ( picked[ kind ] === id ) return;
		picked[ kind ] = id;
		if ( id !== 'live' ) stats.add( 'earth', kind === 'time' ? 'pick_time' : 'pick_weather' );
		show();

	}

	const live = () => running() || ! allowed();
	return {
		// Each frame: whether they're somewhere on the Earth it can be picked for.
		update( here ) {

			if ( root.hidden === here ) root.hidden = ! here;
			const mine = allowed();
			if ( root.classList.contains( 'locked' ) === mine ) root.classList.toggle( 'locked', ! mine );

		},
		// The time picked (sky-pick-rules.js's id), or null for the real one.
		get time() {

			return picked.time === 'live' || live() ? null : picked.time;

		},
		// The weather picked, or null for the real one.
		get weather() {

			return picked.weather === 'live' || live() ? null : WEATHERS.find( w => w.id === picked.weather );

		},
	};

}
