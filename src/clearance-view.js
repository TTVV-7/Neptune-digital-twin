import { Vector3 } from 'three';
import { parseTyped } from './lift.js';
import { clearances as findClearances } from './precision.js';

// Revit's temporary dimensions in the editor: with one item selected (the Select and Move tools),
// how far each of its sides is from the nearest thing straight out from it, along its own axes
// (precision.js clearances), drawn as dimension lines on the ground with the distance on each. A
// click on a distance opens a box to type the one wanted: Enter moves the item along that line so
// it's exactly that far (one step to undo), Esc leaves it.
//
// root: the handles' layer (handles.js); move( entry, [ de, dn ] ): moves it, as one step.

// How far to look from each side (m), and how often (ms) to look again while nothing changes.
const REACH = 30;
const STALE = 400;
// A distance shorter than this on screen (px) isn't drawn: there's no room to read it.
const MIN_PX = 28;
const SVG = 'http://www.w3.org/2000/svg';

export function createClearances( { root, camera, canvas, move } ) {

	let source = null;
	const layer = document.createElementNS( SVG, 'svg' );
	layer.classList.add( 'clearance-lines' );
	layer.setAttribute( 'aria-hidden', 'true' );
	root.prepend( layer );
	const labels = [];
	const input = document.createElement( 'input' );
	input.className = 'clearance-input';
	input.inputMode = 'decimal';
	input.hidden = true;
	root.append( input );

	// The item and what was found for it: { entry, key, at, found }.
	let cache = null;
	// While a distance is typed: { entry, found }.
	let typing = null;
	let shown = [];
	const _a = new Vector3();
	const _b = new Vector3();

	function labelAt( i ) {

		while ( labels.length <= i ) {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.className = 'clearance';
			button.hidden = true;
			button.addEventListener( 'pointerdown', e => e.stopPropagation() );
			button.addEventListener( 'click', e => {

				e.stopPropagation();
				const found = shown[ Number( button.dataset.index ) ];
				if ( found && cache?.entry ) open( cache.entry, found, button );

			} );
			root.append( button );
			labels.push( button );

		}

		return labels[ i ];

	}

	function open( entry, found, button ) {

		typing = { entry, found };
		input.value = found.distance.toFixed( 3 );
		input.title = `How far from ${ found.of } (m). Enter to move it there, Esc to leave it`;
		input.style.transform = button.style.transform;
		input.classList.remove( 'refused' );
		input.hidden = false;
		input.focus();
		input.select();

	}

	function close() {

		if ( ! typing ) return;
		typing = null;
		input.hidden = true;
		if ( document.activeElement === input ) input.blur();

	}

	input.addEventListener( 'keydown', e => {

		e.stopPropagation();
		if ( e.key === 'Escape' ) {

			e.preventDefault();
			close();
			return;

		}

		if ( e.key !== 'Enter' || ! typing ) return;
		e.preventDefault();
		const value = parseTyped( input.value );
		if ( ! Number.isFinite( value ) || value < 0 ) {

			input.classList.add( 'refused' );
			return;

		}

		const { entry, found } = typing;
		// Further away is back along the way out from its side.
		const by = found.distance - value;
		close();
		move( entry, [ found.dir[ 0 ] * by, found.dir[ 1 ] * by ] );
		cache = null;

	} );
	input.addEventListener( 'keyup', e => e.stopPropagation() );
	input.addEventListener( 'pointerdown', e => e.stopPropagation() );
	input.addEventListener( 'blur', () => setTimeout( () => document.activeElement !== input && close(), 0 ) );

	function hide() {

		if ( layer.childElementCount ) layer.replaceChildren();
		for ( const label of labels ) label.hidden = true;
		shown = [];

	}

	// Each frame: entry, the item selected (or null: none shown); base, the level (the scene's y) of
	// its base, where the lines are drawn.
	function update( entry, base ) {

		if ( typing && typing.entry !== entry ) close();
		if ( ! entry || entry.group || ! source?.on() ) {

			hide();
			return;

		}

		const { east, north, heading } = entry.state;
		const key = `${ east },${ north },${ heading },${ JSON.stringify( entry.params ?? null ) }`;
		const now = performance.now();
		if ( cache?.entry !== entry || cache.key !== key || now - cache.at > STALE ) {

			const { own, others } = source.split( [ entry ] );
			cache = { entry, key, at: now, found: findClearances( own, others, heading, REACH ) };

		}

		const rect = canvas.getBoundingClientRect();
		const screen = ( [ e, n ], v ) => {

			v.set( - e, base, n ).project( camera );
			return v.z < 1 ? [ rect.left + ( v.x + 1 ) / 2 * rect.width, rect.top + ( 1 - v.y ) / 2 * rect.height ] : null;

		};
		const lines = [];
		shown = [];
		for ( const found of cache.found ) {

			const a = screen( found.from, _a );
			const b = screen( found.to, _b );
			if ( ! a || ! b || Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) < MIN_PX ) continue;
			const line = document.createElementNS( SVG, 'line' );
			line.setAttribute( 'x1', a[ 0 ].toFixed( 1 ) );
			line.setAttribute( 'y1', a[ 1 ].toFixed( 1 ) );
			line.setAttribute( 'x2', b[ 0 ].toFixed( 1 ) );
			line.setAttribute( 'y2', b[ 1 ].toFixed( 1 ) );
			lines.push( line );
			// Ticks across each end.
			const len = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			const [ tx, ty ] = [ - ( b[ 1 ] - a[ 1 ] ) / len * 5, ( b[ 0 ] - a[ 0 ] ) / len * 5 ];
			for ( const [ x, y ] of [ a, b ] ) {

				const tick = document.createElementNS( SVG, 'line' );
				tick.setAttribute( 'x1', ( x - tx ).toFixed( 1 ) );
				tick.setAttribute( 'y1', ( y - ty ).toFixed( 1 ) );
				tick.setAttribute( 'x2', ( x + tx ).toFixed( 1 ) );
				tick.setAttribute( 'y2', ( y + ty ).toFixed( 1 ) );
				lines.push( tick );

			}

			const label = labelAt( shown.length );
			const text = `${ found.distance.toFixed( 3 ) }`;
			if ( label.textContent !== text ) label.textContent = text;
			label.title = `${ found.distance.toFixed( 3 ) } m to ${ found.of }: click to type the distance`;
			label.dataset.index = String( shown.length );
			label.dataset.side = found.side;
			const mid = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
			label.style.transform = `translate( ${ mid[ 0 ].toFixed( 1 ) }px, ${ mid[ 1 ].toFixed( 1 ) }px ) translate( -50%, -50% )`;
			label.hidden = typing?.found.side === found.side;
			shown.push( { ...found, screen: { x: mid[ 0 ], y: mid[ 1 ] } } );

		}

		for ( let i = shown.length; i < labels.length; i ++ ) labels[ i ].hidden = true;
		layer.replaceChildren( ...lines );

	}

	return {
		update,
		hide,
		close,
		setSource( value ) {

			source = value;

		},
		// What's shown now (for tests): [ { side, distance, of, screen } ].
		shown: () => shown.map( ( { side, distance, of, screen } ) => ( { side, distance, of, screen: { ...screen } } ) ),
		get typing() {

			return !! typing;

		},
	};

}
