import { Vector3 } from 'three';
import { parseTyped } from './lift.js';
import { clearances as findClearances } from './precision.js';
import { formatFigure, isImperial } from './units.js';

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
const LOCK = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><rect x="2" y="5.5" width="8" height="5.5" rx="1" fill="currentColor"/><path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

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
			// Its figure, and a lock to keep it (keep.js).
			button.innerHTML = `<span class="value"></span><span class="keep" title="Keep this distance when the other moves">${ LOCK }</span>`;
			button.addEventListener( 'pointerdown', e => e.stopPropagation() );
			button.addEventListener( 'click', e => {

				e.stopPropagation();
				const found = shown[ Number( button.dataset.index ) ];
				if ( ! found || ! cache?.entry ) return;
				if ( e.target.closest( '.keep' ) ) toggleKept( cache.entry, found );
				else open( cache.entry, found, button );

			} );
			root.append( button );
			labels.push( button );

		}

		return labels[ i ];

	}

	function open( entry, found, button ) {

		typing = { entry, found };
		input.value = isImperial() ? formatFigure( found.distance ) : found.distance.toFixed( 3 );
		input.title = `How far from ${ found.of } (m). Enter to move it there, Esc to leave it`;
		input.style.transform = button.style.transform;
		input.classList.remove( 'refused' );
		input.hidden = false;
		input.focus();
		input.select();

	}

	// Whether `found` (a clearance of entry's) is one it keeps.
	const isKept = ( entry, found ) => {

		const kept = source?.keep?.keptOn( entry, found.side );
		return !! kept && !! found.ref && kept.to === found.ref.id;

	};

	function toggleKept( entry, found ) {

		const keep = source?.keep;
		if ( ! keep || ! found.ref ) return;
		if ( isKept( entry, found ) ) keep.setKept( entry, found.side, null );
		else keep.setKept( entry, found.side, found.ref, Math.round( found.distance * 1000 ) / 1000 );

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
			const text = formatFigure( found.distance );
			const value = label.firstChild;
			if ( value.textContent !== text ) value.textContent = text;
			const kept = isKept( entry, found );
			label.classList.toggle( 'kept', kept );
			label.lastChild.title = kept ? `Kept ${ found.distance.toFixed( 3 ) } m from ${ found.of }: click to stop keeping it` : `Keep ${ found.distance.toFixed( 3 ) } m from ${ found.of } when it moves`;
			label.title = `${ found.distance.toFixed( 3 ) } m to ${ found.of }${ kept ? ' (kept)' : '' }: click to type the distance`;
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
		shown: () => shown.map( found => ( { side: found.side, distance: found.distance, of: found.of, kept: cache?.entry ? isKept( cache.entry, found ) : false, screen: { ...found.screen } } ) ),
		get typing() {

			return !! typing;

		},
	};

}
