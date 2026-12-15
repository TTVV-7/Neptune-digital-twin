import { Vector3 } from 'three';
import { getKind, resizeShape } from './kinds.js';
import { toScreen } from './handles.js';

// The selection toolbar (sidebar.js): a row of buttons over the selected item that follows it on
// screen, to turn it, type in an area's size, drive it, lock it, open its settings, hide it or
// delete it. Locked (sidebar.js), it only has Unlock, Edit (its settings, read-only) and Hide.
// Hiding and deleting show an Undo toast for a few seconds instead of asking first. Hidden items
// stay in the plan, listed in the Show panel (layers.js) to show them again. Other modules add
// buttons of their own with addButton() (a row of an item, rows.js).

// A press held this long (ms) on a turn button turns it by a right angle.
const HOLD_TIME = 450;
const UNDO_TIME = 5000;
// Pixels between the toolbar and what it sits over, and from the edges of the screen.
const GAP = 12;
const MARGIN = 8;
// Labels floating over placed things (earthworks.js, laydown.js), which the toolbar goes above.
const LABELS = '.earthworks-labels .label, .laydown-label, .markup-label';
// The Show and Controls panels on the right (layers.js, legend.js), or their buttons, which the
// toolbar keeps beside, as it does the P panel.
const PANELS = '#layers > :not([hidden]), #legend > :not([hidden])';

const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ paths }</svg>`;
const ICONS = {
	left: icon( '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5"/><path d="M4 3.5v5h5"/>' ),
	right: icon( '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>' ),
	size: icon( '<path d="M14 4h6v6"/><path d="M10 20H4v-6"/><path d="M20 4l-6.5 6.5"/><path d="M4 20l6.5-6.5"/>' ),
	drive: icon( '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.5 11h6.5M14 11h6.5M12 14v6.5"/>' ),
	edit: icon( '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>' ),
	hide: icon( '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20 20 4"/>' ),
	remove: icon( '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 12.5h9l1-12.5"/><path d="M10 11v5M14 11v5"/>' ),
	copy: icon( '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>' ),
	duplicate: icon( '<rect x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M14.5 12.5v5M12 15h5"/>' ),
	lock: icon( '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/><path d="M12 15v2"/>' ),
	unlock: icon( '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.7-1.5"/><path d="M12 15v2"/>' ),
};
const MOD = /Mac|iPhone|iPad/.test( navigator.platform ?? '' ) ? '⌘' : 'Ctrl+';

const _anchor = new Vector3();

// rotate( degrees ) turns the selected item, select( entry ) selects one, drive( entry ) gets in,
// canDrive( entry ) says whether it's a vehicle or a machine, hide( entry ) hides it, and
// deleteItems( entries ) deletes them (with Undo), copy() and duplicate() copy or duplicate what's
// selected, edit( entry ) opens its settings in the P panel, and lock() locks what's selected, or
// unlocks it when it's all locked.
//
// Several things selected together (sidebar.js) show as one: an entry with `group: true` and its
// `members`, which the toolbar sits over with how many there are and what can be done to them all:
// rotate, copy, duplicate, lock, edit (the P panel's "N items"), hide and delete.
export function createToolbar( { camera, canvas, models, panel, select, rotate, drive, canDrive, hide, deleteItems, copy, duplicate, edit, lock } ) {

	const root = document.createElement( 'div' );
	root.className = 'selection-toolbar';
	root.hidden = true;
	root.setAttribute( 'role', 'toolbar' );
	root.setAttribute( 'aria-label', 'Selected item' );
	document.body.append( root );
	const row = document.createElement( 'div' );
	row.className = 'row';
	root.append( row );
	// How many are selected, when it's more than one.
	const count = document.createElement( 'span' );
	count.className = 'count';
	count.hidden = true;
	row.append( count );
	// A long press on touch would otherwise bring up the browser's menu.
	root.addEventListener( 'contextmenu', e => e.preventDefault() );
	// Wheel over the toolbar still reaches the scene.
	root.addEventListener( 'wheel', e => {

		e.preventDefault();
		canvas.dispatchEvent( new WheelEvent( 'wheel', e ) );

	}, { passive: false } );

	const button = ( name, text, title ) => {

		const element = document.createElement( 'button' );
		element.type = 'button';
		element.className = name;
		element.title = title;
		element.innerHTML = `${ ICONS[ name ] }<span>${ text }</span>`;
		row.append( element );
		return element;

	};
	const buttons = {
		left: button( 'left', 'Rotate left', 'Rotate left 15° (Shift+R). Hold, or Shift+click, for 90°' ),
		right: button( 'right', 'Rotate right', 'Rotate right 15° (R). Hold, or Shift+click, for 90°' ),
		size: button( 'size', 'Size', 'Type in the size' ),
		drive: button( 'drive', 'Drive', 'Get in and drive it (V)' ),
		copy: button( 'copy', 'Copy', 'Copy them (Ctrl+C), to paste here or in another project (Ctrl+V)' ),
		duplicate: button( 'duplicate', 'Duplicate', 'Duplicate them beside themselves (Ctrl+D)' ),
		edit: button( 'edit', 'Edit', 'All its settings (P)' ),
		lock: button( 'lock', 'Lock', '' ),
		hide: button( 'hide', 'Hide', 'Hide it: it stays in the plan, and the Show panel (bottom right) shows it again' ),
		remove: button( 'remove', 'Delete', 'Delete it (Delete key). You can undo it for a few seconds' ),
	};

	let entry = null;
	// Buttons other modules added: [ { element, shown( entry ) } ].
	const extras = [];

	// A click turns by 15°, Shift+click or a held press by 90°.
	for ( const [ element, sign ] of [ [ buttons.left, - 1 ], [ buttons.right, 1 ] ] ) {

		let timer = null;
		let held = false;
		element.addEventListener( 'pointerdown', e => {

			if ( e.pointerType === 'mouse' && e.button !== 0 ) return;
			held = false;
			clearTimeout( timer );
			timer = setTimeout( () => {

				held = true;
				rotate( sign * 90 );

			}, HOLD_TIME );

		} );
		for ( const type of [ 'pointerup', 'pointerleave', 'pointercancel' ] ) element.addEventListener( type, () => clearTimeout( timer ) );
		element.addEventListener( 'click', e => {

			done( element );
			// The held press has turned it already.
			if ( held ) held = false;
			else rotate( sign * ( e.shiftKey ? 90 : 15 ) );

		} );

	}

	buttons.drive.addEventListener( 'click', () => {

		done( buttons.drive );
		if ( entry ) drive( entry );

	} );
	buttons.edit.addEventListener( 'click', () => {

		done( buttons.edit );
		if ( ! entry ) return;
		// Unfolded too, if it was folded away by its title.
		panel.gui.open();
		edit( entry );

	} );
	buttons.copy.addEventListener( 'click', () => {

		done( buttons.copy );
		copy();

	} );
	buttons.duplicate.addEventListener( 'click', () => {

		done( buttons.duplicate );
		duplicate();

	} );
	buttons.lock.addEventListener( 'click', () => {

		done( buttons.lock );
		lock();

	} );
	buttons.hide.addEventListener( 'click', () => {

		done( buttons.hide );
		if ( entry ) hideTarget( entry );

	} );

	// Hide an entry, or all of several selected together, with an Undo toast that shows them again.
	function hideTarget( target ) {

		const members = target.group ? [ ...target.members ] : [ target ];
		for ( const member of members ) hide( member );
		offerUndo( `Hid ${ target.state.name }`, () => {

			for ( const member of members ) if ( models.entries.includes( member ) ) models.setHidden( member, false );
			const shown = members.filter( member => models.entries.includes( member ) && ! models.isHidden( member ) );
			if ( shown.length ) select( shown.length === 1 ? shown[ 0 ] : shown );

		} );

	}
	buttons.remove.addEventListener( 'click', () => {

		done( buttons.remove );
		if ( entry ) remove( entry );

	} );
	buttons.size.addEventListener( 'click', () => {

		if ( editor.hidden ) openEditor();
		else closeEditor();

	} );

	// Leave the keyboard to the scene after a click, so Space or Enter don't press the button again.
	function done( element ) {

		element.blur();

	}

	// A button of another module's, before Edit: { name, text, title, icon (SVG paths in a 24 x 24
	// box), shown( entry ), run( entry ), groups (also shown for several selected together) }.
	function addButton( { name, text, title, icon: paths, shown, run, groups = false } ) {

		const element = document.createElement( 'button' );
		element.type = 'button';
		element.className = name;
		element.title = title;
		element.innerHTML = `${ icon( paths ) }<span>${ text }</span>`;
		element.hidden = true;
		row.insertBefore( element, buttons.edit );
		element.addEventListener( 'click', () => {

			done( element );
			if ( entry ) run( entry );

		} );
		extras.push( { element, shown, groups } );
		return element;

	}

	// --- the size editor ---------------------------------------------------------------------

	const editor = document.createElement( 'form' );
	editor.className = 'size-editor';
	editor.hidden = true;
	root.append( editor );
	let editing = null; // { params, keys } the fields were filled from
	editor.addEventListener( 'submit', e => {

		e.preventDefault();
		if ( ! entry ) return;
		const values = {};
		for ( const input of editor.querySelectorAll( 'input' ) ) {

			const value = Number( input.value );
			if ( input.value.trim() !== '' && Number.isFinite( value ) ) values[ input.name ] = value;

		}

		// Choices (a row's spacing) are their options' values, in the order they're listed.
		for ( const select of editor.querySelectorAll( 'select' ) ) values[ select.name ] = choices( select.name )[ select.selectedIndex ];

		models.setParams( entry, values );
		// Show what it became (sizes are kept within each kind's limits).
		fillEditor( true );

	} );
	editor.addEventListener( 'keydown', e => {

		if ( e.key !== 'Escape' ) return;
		e.preventDefault();
		closeEditor();

	} );

	// An area's fields marked as its size (kinds.js) that apply to it as it is now: numbers, and
	// choices marked for the editor too (a row's spacing), which apply as soon as one is picked.
	function sizeFields( target ) {

		const kind = getKind( target?.kind );
		if ( ! kind ) return [];
		return kind.fields.filter( f => f.size && ! f.type && ( ! f.options || f.editor ) && ( ! f.when || f.when( target.params ) ) );

	}

	function openEditor() {

		buttons.size.setAttribute( 'aria-pressed', 'true' );
		editor.hidden = false;
		fillEditor( true );
		const input = editor.querySelector( 'input' );
		input?.focus();
		input?.select();
		if ( ! input ) editor.querySelector( 'select' )?.focus();

	}

	function closeEditor() {

		buttons.size.setAttribute( 'aria-pressed', 'false' );
		if ( editor.contains( document.activeElement ) ) document.activeElement.blur();
		editor.hidden = true;
		editing = null;

	}

	// Fill the fields from the entry's params; unless `all`, leave alone the one being typed in.
	function fillEditor( all ) {

		const fields = sizeFields( entry );
		const keys = fields.map( f => f.key ).join();
		if ( keys !== editing?.keys ) {

			editor.replaceChildren();
			for ( const field of fields ) {

				const label = document.createElement( 'label' );
				const name = document.createElement( 'span' );
				name.textContent = field.label ?? field.key;
				label.append( name, field.options ? choice( field ) : number( field ) );
				editor.append( label );

			}

			const apply = document.createElement( 'button' );
			apply.type = 'submit';
			apply.textContent = 'Apply';
			editor.append( apply );
			all = true;

		}

		for ( const input of editor.querySelectorAll( 'input' ) ) {

			if ( all || input !== document.activeElement ) input.value = String( entry.params[ input.name ] );

		}

		for ( const select of editor.querySelectorAll( 'select' ) ) select.selectedIndex = Math.max( 0, choices( select.name ).indexOf( entry.params[ select.name ] ) );
		editing = { params: entry.params, keys };

	}

	function number( field ) {

		const input = document.createElement( 'input' );
		Object.assign( input, { type: 'number', name: field.key, step: 'any', inputMode: 'decimal' } );
		if ( field.min !== undefined ) input.min = field.min;
		if ( field.max !== undefined ) input.max = field.max;
		return input;

	}

	// A dropdown of a field's options ({ label: value }), applied as soon as one is picked.
	function choice( field ) {

		const select = document.createElement( 'select' );
		select.name = field.key;
		for ( const text of Object.keys( field.options ) ) select.append( Object.assign( document.createElement( 'option' ), { textContent: text } ) );
		select.addEventListener( 'change', () => editor.requestSubmit() );
		return select;

	}

	// The values of a choice's options, in the order its dropdown lists them.
	function choices( key ) {

		return Object.values( sizeFields( entry ).find( f => f.key === key )?.options ?? {} );

	}

	// --- deleting and hiding, with undo -----------------------------------------------------------------

	let undoToast = null;

	// Remove an entry, or the items selected together, with an Undo toast that puts them back
	// (deleteItems, in sidebar.js, which makes it a step to undo with Ctrl+Z as well).
	function remove( target ) {

		deleteItems( target.group ? [ ...target.members ] : [ target ] );

	}

	// A toast saying what was done, with an Undo button for a few seconds.
	function offerUndo( text, undo ) {

		undoToast?.dismiss();
		const element = document.createElement( 'div' );
		element.className = 'toast undo-toast';
		element.setAttribute( 'role', 'status' );
		const message = document.createElement( 'span' );
		message.textContent = text;
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.textContent = 'Undo';
		element.append( message, button );
		document.body.append( element );
		const toast = {
			dismiss() {

				clearTimeout( timer );
				element.remove();
				if ( undoToast === toast ) undoToast = null;

			},
		};
		const timer = setTimeout( toast.dismiss, UNDO_TIME );
		undoToast = toast;
		button.addEventListener( 'click', () => {

			toast.dismiss();
			undo();

		} );

	}

	// --- following the selection -------------------------------------------------------------

	const point = { x: 0, y: 0, visible: false };
	const library = document.getElementById( 'library' );
	let size = null;
	new ResizeObserver( () => {

		size = null;

	} ).observe( root );

	// Show the toolbar over `target` (null hides it), whose bounding box in the scene is `box`,
	// above any of `avoid` ({ x, y, r } on screen, e.g. the handles) under it.
	function update( target, box, avoid = [] ) {

		if ( target !== entry ) {

			entry = target;
			closeEditor();

		}

		const shown = !! entry && toScreen( box.getCenter( _anchor ).setY( box.max.y ), camera, canvas.getBoundingClientRect(), point ).visible;
		// Not under the library, on the left or (on a phone) at the bottom.
		let left = MARGIN;
		let floor = window.innerHeight;
		if ( shown && ! library.hidden ) {

			const sheet = library.getBoundingClientRect();
			if ( sheet.top <= 0 ) left = sheet.right + MARGIN;
			else floor = sheet.top;

		}

		const visible = shown && point.x > left && point.y < floor;
		if ( root.hidden !== ! visible ) root.hidden = ! visible;
		if ( ! visible ) return;

		const kind = getKind( entry.kind );
		const group = !! entry.group;
		// Locked: it, or every one of several. Then what would change it is left off.
		const locked = group ? entry.members.every( member => member.locked ) : !! entry.locked;
		setHidden( count, ! group );
		if ( group && count.textContent !== entry.state.name ) count.textContent = entry.state.name;
		setHidden( buttons.left, locked || resizeShape( kind, entry.params ) === 'circle' );
		setHidden( buttons.right, locked || resizeShape( kind, entry.params ) === 'circle' );
		setHidden( buttons.size, locked || group || sizeFields( entry ).length === 0 );
		setHidden( buttons.drive, locked || group || ! canDrive( entry ) );
		setHidden( buttons.copy, ! group );
		setHidden( buttons.duplicate, ! group );
		setHidden( buttons.remove, locked );
		for ( const { element, shown, groups } of extras ) setHidden( element, locked || ( group && ! groups ) || ! shown( entry ) );
		showLock( locked, group );
		if ( locked && ! editor.hidden ) closeEditor();
		if ( ! editor.hidden && entry.params !== editing?.params ) fillEditor( false );

		// Measured again only when it changes size (other buttons, the size editor).
		size ??= { width: root.offsetWidth, height: root.offsetHeight };
		const { width, height } = size;
		// Beside the P panel and the panels at the bottom right rather than under or over them, where
		// there's room (on a phone there isn't).
		let right = window.innerWidth - MARGIN;
		for ( const element of [ panel.gui.domElement, ...document.querySelectorAll( PANELS ) ] ) {

			const r = element.getBoundingClientRect();
			if ( r.width === 0 || r.left > right ) continue;
			if ( r.left - MARGIN - left >= width && r.bottom > point.y - GAP - height * 2 && r.top < point.y ) right = r.left - MARGIN;

		}

		const x = Math.max( Math.min( point.x - width / 2, right - width ), left );
		// Up above whatever it would cover: the handles, and labels over the item (a pile's volume).
		const obstacles = [
			...avoid.map( p => ( { left: p.x - p.r, right: p.x + p.r, top: p.y - p.r, bottom: p.y + p.r } ) ),
			...[ ...document.querySelectorAll( LABELS ) ].filter( label => ! label.hidden ).map( label => label.getBoundingClientRect() ),
		];
		let bottom = Math.min( point.y - GAP, floor - MARGIN );
		for ( let i = 0; i < 4; i ++ ) {

			const top = bottom - height;
			const hit = obstacles.find( o => o.right > x && o.left < x + width && o.top < bottom && o.bottom > top );
			if ( ! hit ) break;
			bottom = hit.top - 4;

		}

		const y = Math.max( MARGIN, bottom - height );
		root.style.transform = `translate( ${ Math.round( x ) }px, ${ Math.round( y ) }px )`;

	}

	// Lock, or Unlock (pressed, with a closed padlock) when it's locked.
	let lockShown = null;
	function showLock( locked, group ) {

		const key = `${ locked } ${ group }`;
		if ( key === lockShown ) return;
		lockShown = key;
		buttons.lock.setAttribute( 'aria-pressed', String( locked ) );
		buttons.lock.innerHTML = `${ ICONS[ locked ? 'lock' : 'unlock' ] }<span>${ locked ? 'Unlock' : 'Lock' }</span>`;
		const it = group ? 'them' : 'it';
		buttons.lock.title = locked
			? `Locked: unlock ${ it } (${ MOD }L) to move, turn, resize, change or delete ${ it } again`
			: `Lock ${ it } (${ MOD }L), so ${ it } can't be moved, turned, resized, changed or deleted by accident`;

	}

	return {
		update,
		remove,
		hideTarget,
		addButton,
		// The text of the buttons added with addButton() that show for an entry.
		labels: target => extras.filter( ( { shown } ) => shown( target ) ).map( ( { element } ) => element.textContent ),
		// A toast saying what was done, with Undo: offerUndo( text, undo ).
		offerUndo,
		// Esc in the size editor, and for tests.
		closeEditor,
		get editorOpen() {

			return ! editor.hidden;

		},
	};

}

function setHidden( element, hidden ) {

	if ( element.hidden !== hidden ) element.hidden = hidden;

}
