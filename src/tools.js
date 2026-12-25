// The tool bar (left edge, with the library open or something selected, but not while drawing), Shapr3D's way: one tool at a time, and only that
// tool's handles over what's selected (handles.js TOOL_HANDLES), so nothing moves by accident.
//   Select (Esc): click to select, Shift+click for more. No handles; dragging moves nothing.
//   Move (J): the east, north and up arrows and the turning ring; drag the item itself to slide it.
//   Push/Pull (K): click a face (a side, its top or bottom) for its arrow; the corner and edge grips,
//     a pit's depth, a row's points and the lengths of an outline's edges.
//   Measure (M): the Measure tool (measure-tool.js); ending it goes back to Select.
// With the library closed it comes and goes with the selection, at the left edge of the screen, and
// its keys with it; M measures either way.
// (The number keys are the view cube's views.) Esc goes back to Select, as it lets go of what's
// selected. The tool isn't kept between visits: each
// visit starts on Select. (window.WD_TOOL, set before the page loads, starts it on another, such
// as 'all', every handle at once as before there were tools: the older UI tests use that.)

import { TOOL_HANDLES } from './handles.js';

const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ paths }</svg>`;

export const TOOLS = [
	{ name: 'select', text: 'Select', key: 'Esc', title: 'Select (Esc): click to select, Shift+click for more. Nothing moves', icon: icon( '<path d="M5 3.5l13 7.2-5.6 1.4 3.4 6.4-2.4 1.3-3.4-6.4L5.5 17z"/>' ) },
	{ name: 'move', text: 'Move', key: 'J', title: 'Move (J): drag the arrows, or the item, to move it; the ring turns it. Click an arrow to type how far', icon: icon( '<path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>' ) },
	{ name: 'push', text: 'Push/Pull', key: 'K', title: 'Push/Pull (K): click a face, then drag its arrow (or click it to type how far). Corners and edges resize', icon: icon( '<path d="M4 15l8 4 8-4-8-4z"/><path d="M12 11V3M9 6l3-3 3 3"/>' ) },
	{ name: 'measure', text: 'Measure', key: 'M', title: 'Measure (M): distances, paths, areas and offsets. Esc ends it', icon: icon( '<path d="M3 16.5 16.5 3 21 7.5 7.5 21z"/><path d="M7 12.5l2 2M10 9.5l1.5 1.5M13 6.5l2 2"/>' ) },
];

// handles: sidebar.handles (setTool). sidebar: for whether building is open, and the Measure tool
// (getTool, cancelDrawing). measure: measure-tool.js's api, or null. isDriving(): in a vehicle.
// isWalking(): walking (player.js), where K picks the next character instead. isLooking(): the pointer
// is captured to look around, when nothing's handles show.
export function setUpTools( { handles, sidebar, measure = null, isDriving = () => false, isWalking = () => false, isLooking = () => false, onUpdate } ) {

	const start = typeof window.WD_TOOL === 'string' && ( window.WD_TOOL === 'all' || TOOL_HANDLES[ window.WD_TOOL ] ) ? window.WD_TOOL : 'select';
	let tool = start;
	handles.setTool( tool === 'measure' ? 'select' : tool );
	// The tool before Measure, to go back to when measuring ends.
	let beforeMeasure = tool === 'measure' ? 'select' : tool;

	const root = document.createElement( 'div' );
	root.className = 'tool-bar';
	root.setAttribute( 'role', 'toolbar' );
	root.setAttribute( 'aria-label', 'Tools' );
	root.setAttribute( 'aria-orientation', 'vertical' );
	root.hidden = true;
	document.body.append( root );
	const buttons = {};
	for ( const { name, text, key, title, icon: svg } of TOOLS ) {

		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = name;
		button.dataset.tool = name;
		button.title = title;
		button.setAttribute( 'aria-label', text );
		button.innerHTML = `${ svg }<span class="key">${ key }</span>`;
		button.addEventListener( 'click', () => {

			button.blur();
			set( name );

		} );
		root.append( button );
		buttons[ name ] = button;

	}
	// Wheel over it still zooms the scene.
	root.addEventListener( 'wheel', e => {

		e.preventDefault();
		document.querySelector( '#app canvas' )?.dispatchEvent( new WheelEvent( 'wheel', e ) );

	}, { passive: false } );

	const measuring = () => !! measure && sidebar.getTool() === measure.tool;
	// Whether there's something for the tools to work on: the library open (building), or closed with
	// something selected or being measured.
	const inUse = () => ! isDriving() && ( sidebar.isOpen() || measuring() || ( sidebar.getSelection().length > 0 && ! isLooking() ) );

	function set( name ) {

		if ( name !== 'all' && ! TOOL_HANDLES[ name ] ) return;
		if ( name === 'measure' ) {

			if ( ! measure ) return;
			if ( tool !== 'measure' ) beforeMeasure = tool;
			tool = 'measure';
			handles.setTool( 'select' );
			if ( ! measuring() ) measure.tool.card.click();
			show();
			return;

		}

		if ( measuring() ) sidebar.cancelDrawing();
		tool = name;
		handles.setTool( name );
		show();

	}

	function show() {

		for ( const [ name, button ] of Object.entries( buttons ) ) button.setAttribute( 'aria-pressed', String( name === tool ) );

	}

	show();

	window.addEventListener( 'keydown', e => {

		if ( e.ctrlKey || e.metaKey || e.altKey || e.repeat || isDriving() || typing( e ) ) return;
		// Esc goes back to Select whether or not the bar's still there: with the library closed, the same
		// Esc has just let go of what was selected (sidebar.js), and Move left on would slide the next
		// thing pressed.
		if ( e.code === 'Escape' ) {

			if ( ( tool === 'move' || tool === 'push' ) && ! handles.busy && ! e.defaultPrevented ) set( 'select' );
			return;

		}

		if ( ! inUse() ) return;
		// (M is the Measure tool's own key: the bar follows it. Walking, K is the next character's.)
		if ( e.code === 'KeyK' && isWalking() ) return;
		if ( e.code === 'KeyJ' ) set( 'move' );
		else if ( e.code === 'KeyK' ) set( 'push' );

	} );

	onUpdate( () => {

		// Out of the way while a drawing tool (a wall, a footing, a markup) takes the clicks: its
		// points may go anywhere on the map.
		const shown = inUse() && ( ! sidebar.getTool() || measuring() );
		if ( root.hidden === shown ) root.hidden = ! shown;
		// Just right of the library, where it runs down the left; by the edge with it closed (handles.css).
		if ( shown ) {

			const library = document.getElementById( 'library' );
			const sheet = library && ! library.hidden ? library.getBoundingClientRect() : null;
			const left = sheet && sheet.top <= 0 && sheet.right < window.innerWidth / 2 ? `${ Math.round( sheet.right + 12 ) }px` : '';
			if ( root.style.left !== left ) root.style.left = left;

		}
		// Measuring ended (Esc, its card's close, another tool picked): back to the tool before it.
		// Started another way (M, its card): Measure lit.
		if ( tool === 'measure' && ! measuring() ) {

			tool = beforeMeasure;
			handles.setTool( tool );
			show();

		} else if ( tool !== 'measure' && measuring() ) {

			beforeMeasure = tool;
			tool = 'measure';
			handles.setTool( 'select' );
			show();

		}

	} );

	return {
		root,
		get tool() {

			return tool;

		},
		set,
	};

}

function typing( e ) {

	const t = e.target;
	return t instanceof HTMLElement && ( t.isContentEditable || [ 'INPUT', 'TEXTAREA', 'SELECT' ].includes( t.tagName ) );

}
