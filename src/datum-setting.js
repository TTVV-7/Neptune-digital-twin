import { DATUM_RANGE, normaliseDatum, saveDatum } from './datum.js';
import { ESTIMATE_WITHIN } from './geoid.js';

// The project's datum in the editor (datum.js): the site point's geodetic EL, typed in the Show
// panel's header beside the drawing settings ("EL of 0.00"), saved with the layout as the `datum`
// extra and shown on its share link. While it's set the P panels show and take levels as EL (a
// pour's bottom, an existing structure's top) and section drawings label their levels in EL. One
// step to undo, through the sidebar's history once it's there.
//
// On a map site the map gives an estimate (main.js: the measured ground at the site point less the
// geoid, geoid.js), shown in the empty box as "≈ EL 2.0" and in its tooltip; Enter on the empty box
// (or typing "map") takes it, to be replaced by the surveyed EL from the drawings when there is one.
//
// { get el(), set( el ), get estimate(), setEstimate( el ), onChange( fn ) }: el null with none set.

export function setUpDatum( { layout, getSidebar = () => null, toast = null } ) {

	let el = null;
	// The map's estimate of the site point's EL (m), or null (a blank site, or not known yet).
	let estimate = null;
	const listeners = [];
	const input = Object.assign( document.createElement( 'input' ), {
		type: 'text',
		className: 'datum',
		placeholder: 'EL',
		inputMode: 'decimal',
	} );
	const TITLE = 'The project\'s datum: the site point\'s elevation, the EL of level 0.00 (on a map site, the ground at the site point). Set, levels in the P panels and on sections read as EL. Empty for none.';
	const words = () => {

		input.placeholder = estimate === null ? 'EL' : `≈ EL ${ estimate.toFixed( 1 ) }`;
		input.title = estimate === null ? TITLE : `${ TITLE }\nFrom the map, the site point is about EL ${ estimate.toFixed( 1 ) } (Google's ground over the EGM96 geoid: within ${ ESTIMATE_WITHIN } m or so). Enter on the empty box to use it; type the surveyed EL from the drawings when you have it.`;

	};
	words();
	input.setAttribute( 'aria-label', 'The site point\'s geodetic elevation (datum)' );
	document.querySelector( '#layers .drawing-settings' )?.prepend( input );
	const show = () => {

		const words = el === null ? '' : el.toFixed( 3 );
		if ( document.activeElement !== input ) input.value = words;

	};

	function set( value, { save = true, record = true } = {} ) {

		const next = normaliseDatum( { el: value } ).el;
		if ( next === el ) return show();
		const was = el;
		el = next;
		show();
		if ( record ) getSidebar()?.history?.push( { label: 'datum', undo: () => set( was, { record: false } ), redo: () => set( next, { record: false } ) } );
		if ( save ) layout.changed();
		for ( const fn of listeners ) fn( el );

	}

	// Enter handles the box itself (keydown, below), then blurs it, which fires the browser's own
	// change for the same text: taken once.
	let last = null;
	input.addEventListener( 'change', () => {

		if ( last && last.value === input.value && performance.now() - last.at < 250 ) return;
		last = { value: input.value, at: performance.now() };
		const typed = input.value.trim().replace( /^EL\s*/i, '' );
		// The map's estimate: Enter on the empty box with no datum set, or "map".
		if ( estimate !== null && ( ( typed === '' && el === null ) || /^map$/i.test( typed ) ) ) {

			input.blur();
			set( estimate );
			toast?.( `Datum from the map: the site point is about EL ${ estimate.toFixed( 1 ) } (within ${ ESTIMATE_WITHIN } m or so). Type the surveyed EL when you have it` );
			return;

		}

		if ( typed !== '' && /^map$/i.test( typed ) ) {

			toast?.( 'No map estimate here: type the site point\'s EL, in metres' );
			show();
			return;

		}

		if ( typed !== '' && ! Number.isFinite( Number( typed ) ) ) {

			toast?.( 'The datum is a number: the site point\'s EL, in metres' );
			show();
			return;

		}

		// Past the range: refused, the datum kept as it was (not cleared).
		if ( typed !== '' && Math.abs( Number( typed ) ) > DATUM_RANGE ) {

			toast?.( `The datum is between -${ DATUM_RANGE } and ${ DATUM_RANGE } m: ${ typed } isn't a site point's EL${ el === null ? '' : ` (still EL ${ el.toFixed( 3 ) })` }` );
			input.blur();
			show();
			return;

		}

		set( typed === '' ? null : Number( typed ) );
		input.blur();
		toast?.( el === null ? 'No datum: levels are above the site point' : `Datum: the site point is EL ${ el.toFixed( 3 ) }` );

	} );
	input.addEventListener( 'keydown', e => {

		e.stopPropagation();
		if ( e.key === 'Enter' ) input.dispatchEvent( new Event( 'change' ) );
		if ( e.key === 'Escape' ) {

			show();
			input.blur();

		}

	} );

	layout.registerExtra( 'datum', {
		save: () => saveDatum( { el } ),
		// Imported into a layout with a datum of its own: that one's kept.
		load: ( data, { merge = false } = {} ) => {

			if ( merge && el !== null ) return;
			set( normaliseDatum( data ).el, { save: false, record: false } );

		},
		clear: () => set( null, { save: false, record: false } ),
	} );

	return {
		get el() {

			return el;

		},
		set: value => set( value ),
		get estimate() {

			return estimate;

		},
		// The map's estimate of the site point's EL, or null.
		setEstimate( value ) {

			estimate = Number.isFinite( value ) && Math.abs( value ) <= DATUM_RANGE ? Math.round( value * 10 ) / 10 : null;
			words();

		},
		onChange: fn => listeners.push( fn ),
	};

}
