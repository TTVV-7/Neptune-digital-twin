import { DATUM_RANGE, normaliseDatum, saveDatum } from './datum.js';

// The project's datum in the editor (datum.js): the site point's geodetic EL, typed in the Show
// panel's header beside the drawing settings ("EL of 0.00"), saved with the layout as the `datum`
// extra and shown on its share link. While it's set the P panels show and take levels as EL (a
// pour's bottom, an existing structure's top) and section drawings label their levels in EL. One
// step to undo, through the sidebar's history once it's there.
//
// { get el(), set( el ), onChange( fn ) }: el null with none set.

export function setUpDatum( { layout, getSidebar = () => null, toast = null } ) {

	let el = null;
	const listeners = [];
	const input = Object.assign( document.createElement( 'input' ), {
		type: 'text',
		className: 'datum',
		placeholder: 'datum EL',
		inputMode: 'decimal',
		title: 'The project\'s datum: the site point\'s geodetic elevation (EL of level 0.00). Set, levels in the P panels and on sections read as EL. Empty for none.',
	} );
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

	input.addEventListener( 'change', () => {

		const typed = input.value.trim().replace( /^EL\s*/i, '' );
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
		onChange: fn => listeners.push( fn ),
	};

}
