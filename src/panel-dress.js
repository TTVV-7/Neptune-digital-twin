// World Drive Build's look for the P panel (placement.js): the lil-gui rows dressed as Tom's Figma
// design (Dec 2026). A number's unit moves out of its label into its box ("Height (m)" -> Height,
// [ 1.000 m ]); a choice of a few short options shows them all as buttons to tap (Made by:
// Extrude | Revolve | Sweep) instead of a dropdown; read-only figures and buttons get classes of
// their own to be styled by (build-theme.css). Safe to run again (each refresh): what it's already
// dressed it leaves, and it dresses rows that came since (lil-gui's options() makes a new one).

// "(m)", "(m³)", "(°)", "(× units)": short enough to sit in the box as its unit.
const UNIT = /\s*\(([^()]{1,8})\)\s*$/;
// Any other words in brackets at the end ("(east, north; ... or w x l, ød)"): the row's tooltip.
const HINT = /\s*\(([^()]+)\)\s*$/;

// At most this many options, none longer than SEGMENT_CHARS, for buttons in a row; more, or
// longer, stay a dropdown.
const MAX_SEGMENTS = 4;
const SEGMENT_CHARS = 16;
const ROW_CHARS = 34;

export function dressFolder( folder ) {

	for ( const controller of folder.controllersRecursive() ) dressController( controller );

}

export function dressController( controller ) {

	const row = controller.domElement;
	const isAction = row.classList.contains( 'lil-function' );
	row.classList.toggle( 'action', isAction );
	if ( ! isAction ) labelAndUnit( controller );
	if ( controller.$select ) segmented( controller );

}

// The label without its unit or hint; the unit in the number's box, the hint as the row's tooltip.
// lil-gui keeps the full name (controller._name) for the tests and for name() to compare with.
function labelAndUnit( controller ) {

	const name = controller._name;
	if ( typeof name !== 'string' || controller.$name.dataset.dressed === name ) return;
	const row = controller.domElement;
	const isNumber = row.classList.contains( 'lil-number' );
	const unit = isNumber ? name.match( UNIT ) : null;
	const hint = unit ? null : name.match( HINT );
	const label = ( unit ? name.replace( UNIT, '' ) : hint ? name.replace( HINT, '' ) : name ).trim();
	controller.$name.textContent = label;
	controller.$name.dataset.dressed = name;
	if ( hint ) row.title = hint[ 1 ];
	const widget = controller.$widget;
	if ( ! widget ) return;
	let span = widget.querySelector( ':scope > .unit' );
	if ( unit ) {

		if ( ! span ) {

			span = document.createElement( 'span' );
			span.className = 'unit';
			widget.append( span );

		}

		span.textContent = unit[ 1 ];
		row.classList.add( 'has-unit' );
		row.style.setProperty( '--unit-chars', String( unit[ 1 ].length ) );

	} else {

		span?.remove();
		row.classList.remove( 'has-unit' );

	}

}

// A few short options as buttons in a row, the chosen one lit; the dropdown stays (hidden) as
// lil-gui's own, so setValue, onChange and the tests go on working through it.
function segmented( controller ) {

	const names = controller._names ?? [];
	const values = controller._values ?? [];
	const row = controller.domElement;
	const fits = names.length >= 2 && names.length <= MAX_SEGMENTS
		&& names.every( n => String( n ).length <= SEGMENT_CHARS )
		&& names.reduce( ( sum, n ) => sum + String( n ).length, 0 ) <= ROW_CHARS;
	const key = names.join( '\u0000' );
	let group = row.querySelector( ':scope .segmented' );
	if ( ! fits ) {

		group?.remove();
		row.classList.remove( 'is-segmented' );
		return;

	}

	if ( ! group || group.dataset.key !== key ) {

		group?.remove();
		group = document.createElement( 'div' );
		group.className = 'segmented';
		group.dataset.key = key;
		group.setAttribute( 'role', 'radiogroup' );
		names.forEach( ( name, i ) => {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.textContent = name;
			button.setAttribute( 'role', 'radio' );
			button.addEventListener( 'click', () => {

				if ( controller._disabled ) return;
				controller.setValue( values[ i ] );
				// Back to the scene, as the dropdown does after a choice.
				button.blur();

			} );
			group.append( button );

		} );
		controller.$widget.append( group );

	}

	row.classList.add( 'is-segmented' );
	if ( ! controller._dressedDisplay ) {

		const update = controller.updateDisplay.bind( controller );
		controller.updateDisplay = function () {

			update();
			light( controller );
			return controller;

		};
		controller._dressedDisplay = true;

	}

	light( controller );

}

function light( controller ) {

	const group = controller.domElement.querySelector( '.segmented' );
	if ( ! group ) return;
	const at = controller._values.indexOf( controller.getValue() );
	[ ...group.children ].forEach( ( button, i ) => {

		button.setAttribute( 'aria-checked', String( i === at ) );
		button.disabled = !! controller._disabled;

	} );

}
