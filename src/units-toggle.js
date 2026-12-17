import { getUnits, onUnits, setUnits } from './units.js';

// The units button beside the snaps (m or ft-in): what lengths are shown in, and a bare typed number
// is taken as (units.js). Markups' labels are drawn again in the new units.
export function setUpUnitsToggle( { bar, models } ) {

	const button = document.createElement( 'button' );
	button.type = 'button';
	button.id = 'units-toggle';
	const show = units => {

		button.textContent = units === 'imperial' ? 'ft-in' : 'm';
		button.title = units === 'imperial'
			? 'Feet and inches (a bare number typed is feet; 12\' 6", 3.5 m or 600 mm work too). Click for metres'
			: 'Metres (a bare number typed is metres; 600 mm or 12\' 6" work too). Click for feet and inches';
		button.setAttribute( 'aria-label', `Units: ${ units === 'imperial' ? 'feet and inches' : 'metres' }` );

	};

	show( getUnits() );
	button.addEventListener( 'click', () => setUnits( getUnits() === 'imperial' ? 'metric' : 'imperial' ) );
	onUnits( units => {

		show( units );
		// Labels drawn into the scene (a dimension's length) are made when it's built.
		for ( const entry of models.entries ) if ( entry.kind === 'markup' && ! entry.placing ) models.setParams( entry, {} );

	} );
	bar?.append( button );
	return { button };

}
