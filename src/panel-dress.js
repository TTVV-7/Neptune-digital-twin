// World Drive Build's look for the P panel (placement.js): the lil-gui rows dressed as Tom's Figma
// design (Dec 2026). A number's unit moves out of its label into its box ("Height (m)" -> Height,
// [ 1.000 m ]); a choice of a few short options shows them all as buttons to tap (Made by:
// Extrude | Revolve | Sweep) instead of a dropdown; read-only figures and buttons get classes of
// their own to be styled by (build-theme.css). Safe to run again (each refresh): what it's already
// dressed it leaves, and it dresses rows that came since (lil-gui's options() makes a new one).
//
// Lengths follow the units button (units.js): with ft-in on, a box in metres ("(m)", "(m down)")
// shows feet and inches (12'-6 1/2") and takes them typed, a bare number as feet ("12.5", 12' 6",
// 3.5 m and 600 mm work too). The value kept is still metres, so saves, the MCP and undo don't change.

import { feetInches, isImperial, onUnits, parseLength } from './units.js';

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
	if ( controller._lengthUnit ) inUnits( controller );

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
	// A length in metres: "m", or "m down" / "m, as up" (what the length is from).
	controller._lengthUnit = unit && /^m(?:$|[\s,])/.test( unit[ 1 ] ) ? unit[ 1 ] : null;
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

		showUnit( controller, unit[ 1 ] );

	} else {

		span?.remove();
		row.classList.remove( 'has-unit' );

	}

}

// The unit in the box: as given, or for a length in feet and inches only what it's from ("down",
// "as up"), since 12'-6" says its own unit.
function showUnit( controller, given = controller.domElement.dataset.unit ) {

	const row = controller.domElement;
	const span = controller.$widget?.querySelector( ':scope > .unit' );
	if ( ! span || given === undefined ) return;
	row.dataset.unit = given;
	const text = controller._lengthUnit && isImperial() ? given.replace( /^m[\s,]*/, '' ) : given;
	span.textContent = text;
	row.classList.toggle( 'has-unit', !! text );
	row.style.setProperty( '--unit-chars', String( text.length ) );

}

// --- lengths in feet and inches ------------------------------------------------------------------

// The length boxes dressed so far, shown again when the units change (those gone from the page
// dropped then).
const lengthBoxes = new Set();
let listening = false;

function inUnits( controller ) {

	if ( ! controller.$input ) return;
	if ( ! listening ) {

		listening = true;
		onUnits( () => {

			for ( const c of lengthBoxes ) {

				if ( ! c.domElement.isConnected ) {

					lengthBoxes.delete( c );
					continue;

				}

				showUnit( c );
				c.updateDisplay();

			}

		} );

	}

	lengthBoxes.add( controller );
	if ( controller._feetInches ) return;
	controller._feetInches = true;
	const input = controller.$input;
	const row = controller.domElement;
	// Shown in feet and inches (lil-gui writes the number, then this its feet and inches over it).
	const update = controller.updateDisplay.bind( controller );
	controller.updateDisplay = function () {

		update();
		if ( isImperial() && ! controller._inputFocused && Number.isFinite( controller.getValue() ) ) input.value = feetInches( controller.getValue() );
		return controller;

	};

	// Typed: lil-gui reads the box with parseFloat as it's typed ("12'" would be 12 m), so in
	// imperial what's typed is only read once it's finished (Enter, or leaving the box). These
	// listen on the row in the capture phase, so they come before lil-gui's own on the box.
	const finish = () => {

		// Left as shown (to the 1/16"), it keeps its exact value rather than the rounded one.
		if ( input.value.trim() === feetInches( controller.getValue() ) ) return;
		const metres = parseLength( input.value, 'imperial' );
		if ( ! Number.isFinite( metres ) ) return;
		// Not snapped to its step: a step in metres (0.01) would round 4'-6" to 4'-5 15/16".
		const value = controller._clamp( metres );
		if ( value !== controller.getValue() ) controller.setValue( value );

	};
	const nudge = inches => {

		controller.setValue( controller._clamp( controller.getValue() + inches * 0.0254 ) );
		input.value = feetInches( controller.getValue() );

	};
	row.addEventListener( 'input', e => {

		if ( isImperial() && e.target === input ) e.stopPropagation();

	}, true );
	row.addEventListener( 'keydown', e => {

		if ( ! isImperial() || e.target !== input ) return;
		if ( e.key === 'Enter' ) finish();
		if ( e.code === 'ArrowUp' || e.code === 'ArrowDown' ) {

			// An inch a press, a foot with Shift.
			e.preventDefault();
			e.stopPropagation();
			finish();
			nudge( ( e.code === 'ArrowUp' ? 1 : - 1 ) * ( e.shiftKey ? 12 : 1 ) );

		}

	}, true );
	row.addEventListener( 'wheel', e => {

		if ( ! isImperial() || e.target !== input || ! controller._inputFocused ) return;
		e.preventDefault();
		e.stopPropagation();
		nudge( e.deltaY < 0 ? 1 : - 1 );

	}, { capture: true, passive: false } );
	// blur doesn't bubble, but it does pass the row in the capture phase.
	row.addEventListener( 'blur', e => {

		if ( isImperial() && e.target === input ) finish();

	}, true );
	if ( isImperial() ) controller.updateDisplay();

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
