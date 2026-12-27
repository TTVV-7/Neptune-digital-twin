import './measure.css';
import { Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { enuToLocal } from './geo.js';
import { isTyping } from './walk.js';
import { worldPerPixel } from './view-ray.js';
import { SNAP_PX, nearestSegment } from './snaps.js';
import { areaReading, distanceReading, heightReading, levelsText, offsetReading, pathReading, readingText } from './measure.js';
import { formatLength } from './markup-design.js';
import { formatArea } from './units.js';
import { elevationText } from './datum.js';

// The Measure tool (M, or its card among the tools): a tape on the drawing that leaves nothing
// behind, as AutoCAD's MEASUREGEOM. Four ways (the buttons on its card):
// - Distance: two clicks. The distance on plan and on the slope, how far east, north and up, the
//   bearing and the grade.
// - Path: clicks along a line; the running total and each segment. Backspace takes the last point
//   back; Enter or a double-click ends it.
// - Area: clicks round a shape; its area and perimeter. A click on the first point (or Enter)
//   closes it; a shape whose sides cross is refused, as an outline's is (polygon-edit.js).
// - Offset: click a line (a side of an item or a pit, a trench's path, a dimension), then a point:
//   how far the point is off the line, square to it, and how far along it.
// Points snap as the markups' do (snap-view.js). The card (top left, over the library) reads it
// out; Copy puts the figures on the clipboard as text, and Keep makes them markups (a dimension, a
// chain of them, or a note with the area), one undo step. Esc, or another tool, ends it and nothing
// is kept. It opens in the way it was last used.
// In an elevation (the view cube's, plan-view.js) a distance is a height: how far up, how far
// across the view, the slope, and both points' levels (EL with a datum); Keep makes it a height
// dimension (or, flatter than 45°, a dimension along the slope). In 3D, a distance between points
// snapped to items gives their levels too.

export const MODES = [ 'distance', 'path', 'area', 'offset' ];
const MODE_NAMES = { distance: 'Distance', path: 'Path', area: 'Area', offset: 'Offset' };
const KEEP_NAMES = { distance: 'Keep as dimension', path: 'Keep as dimensions', area: 'Keep as note', offset: 'Keep as dimension' };
// Its line's colour (a surveyor's tape: not the markups' white), and its sizes on screen (px).
const COLOUR = 0x38d9ff;
const LINE_WIDTH = 2;
const DOT_PX = 6;
const DRAWN_LAST = 21;
// Two clicks this close (m) are one: a double-click.
const SAME = 0.01;
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><g transform="rotate(-30 32 32)"><rect x="6" y="24" width="52" height="16" rx="2" fill="#ffd60a"/><path d="M12 24v7M18 24v4M24 24v7M30 24v4M36 24v7M42 24v4M48 24v7M54 24v4" stroke="#10161c" stroke-width="2"/></g><path d="M10 54h44" stroke="#38d9ff" stroke-width="3"/><path d="M10 49v10M54 49v10" stroke="#38d9ff" stroke-width="2.5"/></svg>';

const _v = new Vector3();

// camera, canvas, scene, sidebar, snaps (snap-view.js), markups (markups.js, for Keep), onUpdate,
// toast: the editor's; layers (layers.js): the precision lengths are written to.
export function setUpMeasureTool( { camera, canvas, scene, sidebar, snaps, markups, onUpdate, toast, layers = null, getPlanView = () => null, getDatum = () => null, isDriving = () => false } ) {

	// Lengths to the drawing settings' precision (the Show panel's Dimensions to, layers.js).
	const precision = () => layers?.precision ?? undefined;
	// The way across an elevation ([ east, north, 0 ]) while one's on, else null (plan view and
	// looking up measure on plan).
	const elevation = () => {

		const plan = getPlanView?.();
		return plan?.elevation && plan.face !== 'bottom' ? plan.basis.right : null;

	};

	let mode = 'distance';
	// What's picked: points [ { east, north, up, attach } ], and for an offset the line { a, b, of }
	// first; done once a reading is complete (the next click starts afresh); cursor: the point under
	// the pointer.
	let points = [];
	let line = null;
	let done = false;
	let cursor = null;
	let active = false;

	// --- what's drawn in the scene ----------------------------------------------------------

	const group = new Group();
	group.name = 'measure';
	group.visible = false;
	scene.add( group );
	const material = new LineMaterial( { color: COLOUR, linewidth: LINE_WIDTH, transparent: true, depthTest: false, depthWrite: false } );
	const dashed = new LineMaterial( { color: COLOUR, linewidth: LINE_WIDTH * 0.75, transparent: true, opacity: 0.7, dashed: true, dashSize: 0.6, gapSize: 0.4, depthTest: false, depthWrite: false } );
	const solid = new MeshBasicMaterial( { color: COLOUR, transparent: true, depthTest: false, depthWrite: false } );
	const dotGeometry = new SphereGeometry( 0.5, 12, 8 );
	let dots = [];

	function draw() {

		for ( const child of [ ...group.children ] ) {

			group.remove( child );
			if ( child.isLine2 ) child.geometry.dispose();

		}

		dots = [];
		const at = p => enuToLocal( p.east, p.north, p.up ?? 0 );
		const polyline = ( list, lineMaterial = material ) => {

			if ( list.length < 2 ) return;
			const geometry = new LineGeometry().setPositions( list.flatMap( p => at( p ).toArray() ) );
			const object = new Line2( geometry, lineMaterial );
			if ( lineMaterial.dashed ) object.computeLineDistances();
			object.renderOrder = DRAWN_LAST;
			object.raycast = () => {};
			group.add( object );

		};
		const dot = p => {

			const mesh = new Mesh( dotGeometry, solid );
			mesh.position.copy( at( p ) );
			mesh.renderOrder = DRAWN_LAST;
			mesh.raycast = () => {};
			group.add( mesh );
			dots.push( mesh );

		};

		const live = ! done && cursor ? [ ...points, cursor ] : points;
		if ( mode === 'offset' ) {

			if ( line ) {

				polyline( [ line.a, line.b ] );
				const p = done ? points[ 0 ] : cursor;
				if ( p ) {

					const r = offsetReading( [ line.a.east, line.a.north ], [ line.b.east, line.b.north ], [ p.east, p.north ] );
					const foot = { east: r.foot[ 0 ], north: r.foot[ 1 ], up: p.up };
					// The line carried on to the foot, if it's past an end.
					const end = r.along < 0 ? line.a : r.along > Math.hypot( line.b.east - line.a.east, line.b.north - line.a.north ) ? line.b : null;
					if ( end ) polyline( [ end, foot ], dashed );
					polyline( [ p, foot ] );
					dot( foot );
					dot( p );

				}

			}

		} else {

			polyline( live );
			// An area's closing side, dashed until it's closed.
			if ( mode === 'area' && live.length > 2 ) polyline( [ live.at( - 1 ), live[ 0 ] ], done ? material : dashed );
			for ( const p of points ) dot( p );

		}

		group.visible = active && group.children.length > 0;

	}

	onUpdate( () => {

		if ( ! group.visible ) return;
		for ( const mesh of dots ) {

			mesh.getWorldPosition( _v );
			mesh.scale.setScalar( DOT_PX * worldPerPixel( camera, _v, canvas.clientHeight ) );

		}

	} );

	// --- the card ---------------------------------------------------------------------------

	const card = document.createElement( 'section' );
	card.className = 'measure-card';
	card.hidden = true;
	card.setAttribute( 'aria-label', 'Measure' );
	card.innerHTML = `
		<header>
			<span class="title">Measure</span>
			<span class="modes" role="radiogroup" aria-label="What to measure">${ MODES.map( m => `<button type="button" role="radio" data-mode="${ m }">${ MODE_NAMES[ m ] }</button>` ).join( '' ) }</span>
			<button type="button" class="close" title="Close (Esc)" aria-label="Close">×</button>
		</header>
		<p class="hint"></p>
		<ol class="lines"></ol>
		<footer>
			<button type="button" class="copy" disabled>Copy</button>
			<button type="button" class="keep" disabled></button>
		</footer>`;
	document.body.append( card );
	const hint = card.querySelector( '.hint' );
	const lines = card.querySelector( '.lines' );
	const copyButton = card.querySelector( '.copy' );
	const keepButton = card.querySelector( '.keep' );
	// The main figure beside the pointer, as AutoCAD's dynamic input shows it.
	const tip = document.createElement( 'div' );
	tip.className = 'measure-tip';
	tip.hidden = true;
	document.body.append( tip );

	for ( const button of card.querySelectorAll( '.modes button' ) ) button.addEventListener( 'click', () => {

		setMode( button.dataset.mode );
		button.blur();

	} );
	card.querySelector( '.close' ).addEventListener( 'click', () => sidebar.cancelDrawing() );
	copyButton.addEventListener( 'click', () => copy() );
	keepButton.addEventListener( 'click', () => keep() );

	// The reading so far: with the pointer as the next point while it's still being picked.
	function reading() {

		const live = ! done && cursor ? [ ...points, cursor ] : points;
		const flat = live.map( p => [ p.east, p.north, p.up ?? null ] );
		const right = elevation();
		if ( mode === 'distance' && right ) return flat.length >= 2 ? heightReading( flat[ 0 ], flat[ 1 ], right ) : null;
		if ( mode === 'distance' ) return flat.length >= 2 ? distanceReading( flat[ 0 ], flat[ 1 ] ) : null;
		if ( mode === 'path' ) return flat.length >= 2 ? pathReading( flat ) : null;
		if ( mode === 'area' ) return flat.length >= 3 ? areaReading( flat ) : null;
		const p = done ? points[ 0 ] : cursor;
		return line && p ? offsetReading( [ line.a.east, line.a.north ], [ line.b.east, line.b.north ], [ p.east, p.north ] ) : null;

	}

	function say() {

		const r = reading();
		const text = r ? readingText( r, precision(), getDatum() ) : [];
		// In 3D, the levels of points snapped to items.
		if ( r?.type === 'distance' ) {

			const live = ! done && cursor ? [ ...points, cursor ] : points;
			if ( live.slice( 0, 2 ).some( p => p.attach ) ) text.push( levelsText( live.slice( 0, 2 ).map( p => p.up ?? 0 ), getDatum() ) );

		} else if ( ! r && mode === 'distance' && ( points[ 0 ] ?? cursor )?.up != null && ( elevation() || ( points[ 0 ] ?? cursor ).attach ) ) {

			// The first point's level before there's a second.
			text.push( `Level ${ elevationText( ( points[ 0 ] ?? cursor ).up, getDatum() ) }` );

		}

		lines.replaceChildren( ...text.map( words => {

			const li = document.createElement( 'li' );
			li.textContent = words;
			return li;

		} ) );
		lines.classList.toggle( 'error', !! r?.error );
		lines.classList.toggle( 'live', ! done );
		hint.textContent = hintText();
		const complete = done && r && ! r.error;
		copyButton.disabled = ! complete;
		keepButton.disabled = ! complete;
		keepButton.textContent = r?.type === 'height' ? ( keptHeight( r ) ? 'Keep as height' : KEEP_NAMES[ mode ] ) : KEEP_NAMES[ mode ];
		for ( const button of card.querySelectorAll( '.modes button' ) ) button.setAttribute( 'aria-checked', String( button.dataset.mode === mode ) );
		// The main figure by the pointer while picking.
		const main = r && ! r.error && ! done ? ( mode === 'area' ? formatArea( r.area ) : r.type === 'height' ? `↕ ${ formatLength( Math.abs( r.dup ), precision() ) }` : formatLength( mode === 'distance' ? r.plan : mode === 'path' ? r.total : r.distance, precision() ) ) : '';
		tip.hidden = ! main || ! pointer;
		if ( main ) tip.textContent = main;

	}

	function hintText() {

		if ( mode === 'distance' ) return done ? 'Click to start another' : points.length ? 'Click the second point' : 'Click the first point';
		if ( mode === 'path' ) return done ? 'Click to start another' : points.length ? 'Click the next point · Enter or double-click ends · Backspace takes one back' : 'Click the first point';
		if ( mode === 'area' ) return done ? 'Click to start another' : points.length > 2 ? 'Click the next point · click the first point or Enter to close' : points.length ? 'Click the next point' : 'Click the first corner';
		return done ? 'Click to start another' : line ? `From ${ line.of }: click the point to measure to` : 'Click a line: a side of an item or a pit, a trench, a dimension';

	}

	// --- picking --------------------------------------------------------------------------

	let pointer = null;

	// The point a pointer event picks: snapped, or what's under it.
	function pick( e ) {

		const from = points.length && ! done ? points.at( - 1 ) : null;
		const snapped = snaps.snap( e, { from, levels: true } );
		const point = snapped ?? snaps.pointAt( e.clientX, e.clientY );
		if ( ! point ) return null;
		const entry = snapped?.entry;
		// Pinned, if kept, to the item it snapped to (as the markups' own clicks are).
		const attach = entry && entry.kind !== 'markup' && ! entry.inConfig && ! entry.driving ? { entry, at: entry.pivot.worldToLocal( enuToLocal( point.east, point.north, point.up ) ).toArray().map( v => Math.round( v * 1000 ) / 1000 ) } : null;
		return { east: point.east, north: point.north, up: point.up ?? null, attach };

	}

	// The line under the pointer, for an offset: { a, b, of } with a and b points on the site.
	function pickLine( e ) {

		const under = snaps.pointAt( e.clientX, e.clientY );
		if ( ! under ) return null;
		const reach = SNAP_PX * worldPerPixel( camera, enuToLocal( under.east, under.north, under.up, _v ), canvas.clientHeight );
		const found = nearestSegment( snaps.candidates(), [ under.east, under.north ], reach );
		if ( ! found ) return null;
		const end = p => ( { east: p[ 0 ], north: p[ 1 ], up: p[ 2 ] ?? under.up } );
		return { a: end( found.a ), b: end( found.b ), of: found.of };

	}

	function reset() {

		points = [];
		line = null;
		done = false;

	}

	function setMode( next ) {

		if ( ! MODES.includes( next ) ) return;
		mode = next;
		reset();
		draw();
		say();

	}

	function move( e ) {

		pointer = { x: e.clientX, y: e.clientY };
		tip.style.transform = `translate( ${ e.clientX + 16 }px, ${ e.clientY + 14 }px )`;
		if ( mode === 'offset' && ! line ) {

			// The line that would be picked, picked out.
			snaps.clear();
			cursor = null;
			const found = pickLine( e );
			hint.textContent = found ? `Click to measure from ${ found.of }` : hintText();
			return;

		}

		cursor = pick( e );
		draw();
		say();

	}

	function press( e ) {

		e.preventDefault();
		if ( done ) reset();
		if ( mode === 'offset' && ! line ) {

			line = pickLine( e );
			if ( ! line ) toast( 'Click a line to measure from: a side of an item or a pit, a trench, a dimension' );
			draw();
			say();
			return;

		}

		const point = pick( e );
		if ( ! point ) return;
		const last = points.at( - 1 );
		const same = last && Math.hypot( point.east - last.east, point.north - last.north, ( point.up ?? 0 ) - ( last.up ?? 0 ) ) < SAME;
		if ( mode === 'path' && same ) return finish();
		if ( mode === 'area' ) {

			const first = points[ 0 ];
			const closing = points.length > 2 && ( same || nearOnScreen( first, e ) );
			if ( closing ) return finish();
			if ( same ) return;

		}

		if ( same ) return;
		points.push( point );
		if ( mode === 'distance' && points.length === 2 ) done = true;
		if ( mode === 'offset' ) done = true;
		cursor = done ? null : point;
		draw();
		say();

	}

	// Whether a point on the site is within snapping reach of the pointer on screen.
	function nearOnScreen( p, e ) {

		const rect = canvas.getBoundingClientRect();
		const v = enuToLocal( p.east, p.north, p.up ?? 0, _v ).project( camera );
		const x = rect.left + ( v.x + 1 ) / 2 * rect.width;
		const y = rect.top + ( 1 - v.y ) / 2 * rect.height;
		return Math.hypot( x - e.clientX, y - e.clientY ) <= SNAP_PX;

	}

	// A path or an area ended (Enter, a double-click, the first point clicked again).
	function finish() {

		if ( mode === 'path' && points.length < 2 ) return;
		if ( mode === 'area' ) {

			if ( points.length < 3 ) return;
			const r = areaReading( points.map( p => [ p.east, p.north ] ) );
			if ( r.error ) {

				toast( r.error );
				return;

			}

		}

		done = true;
		cursor = null;
		draw();
		say();

	}

	// Backspace: the last point back.
	function takeBack() {

		if ( done || ! points.length ) return;
		points.pop();
		draw();
		say();

	}

	// --- copying and keeping ----------------------------------------------------------------

	async function copy() {

		const r = reading();
		if ( ! r ) return;
		const text = [ r.type === 'height' ? 'Height' : `${ MODE_NAMES[ mode ] }`, ...readingText( r, precision(), getDatum() ) ].join( '\n' );
		try {

			await navigator.clipboard.writeText( text );
			toast( 'Copied' );

		} catch {

			toast( 'Could not copy: the browser didn\'t allow it' );

		}

	}

	// Whether a height is kept as a height dimension: steeper than 45°.
	function keptHeight( r ) {

		return Math.abs( r.dup ) >= Math.abs( r.across ) && Math.abs( r.dup ) >= 0.001;

	}

	// Make it markups, as one undo step, and end the tool.
	async function keep() {

		const r = reading();
		if ( ! r || r.error || ! done ) return;
		let specs = [];
		if ( r.type === 'height' && keptHeight( r ) ) specs = [ { type: 'dimension', vertical: true, points: points.slice( 0, 2 ), offset: 0 } ];
		else if ( mode === 'distance' ) specs = [ { type: 'dimension', points: points.slice( 0, 2 ), offset: 0 } ];
		else if ( mode === 'path' ) specs = points.slice( 1 ).map( ( p, i ) => ( { type: 'dimension', points: [ points[ i ], p ], offset: 0 } ) );
		else if ( mode === 'offset' ) {

			const p = points[ 0 ];
			specs = [ { type: 'dimension', points: [ { east: r.foot[ 0 ], north: r.foot[ 1 ], up: p.up }, p ], offset: 0 } ];

		} else {

			// A note in the middle of the area (the middle of its box), saying how big it is.
			const middle = [ 'east', 'north' ].map( k => ( Math.min( ...points.map( p => p[ k ] ) ) + Math.max( ...points.map( p => p[ k ] ) ) ) / 2 );
			const up = Math.min( ...points.map( p => p.up ?? 0 ) );
			specs = [ { type: 'note', colour: 'white', text: `${ formatArea( r.area ) } (${ formatLength( r.perimeter, precision() ) } round)`, points: [ { east: middle[ 0 ], north: middle[ 1 ], up } ] } ];

		}

		const label = specs.length > 1 ? `add ${ specs.length } dimensions` : `add ${ specs[ 0 ].type === 'note' ? 'note' : specs[ 0 ].vertical ? 'height' : 'dimension' }`;
		sidebar.cancelDrawing();
		await markups.add( specs.map( spec => ( { ...spec, points: spec.points.map( p => ( { east: p.east, north: p.north, up: p.up ?? 0, attach: p.attach ?? null } ) ) } ) ), label );

	}

	// --- the tool -----------------------------------------------------------------------------

	const tool = sidebar.addTool( {
		name: 'Measure',
		hint: 'Distance, path, area, offset (M)',
		title: 'Measure on the drawing without leaving anything (M): a distance with its bearing and grade, a path\'s length, an area, or how far a point is off a line. Points snap to corners, middles and crossings. Copy the figures, or keep them as dimensions. Esc ends it',
		icon: ICON,
		mode: 'custom',
		snaps: true,
		onStart: () => start(),
		onPress: e => press( e ),
		onMove: e => move( e ),
		onCancel: () => stop(),
		legend: ( { click, mouse } ) => legend( click, mouse ),
	} );

	function start() {

		active = true;
		reset();
		cursor = null;
		card.hidden = false;
		document.body.classList.add( 'measuring' );
		draw();
		say();

	}

	function stop() {

		active = false;
		reset();
		cursor = null;
		pointer = null;
		card.hidden = true;
		tip.hidden = true;
		snaps.clear();
		document.body.classList.remove( 'measuring' );
		draw();

	}

	function legend( click, mouse ) {

		const tap = [ `~${ click }` ];
		const rows = [ [ tap, mode === 'offset' && ! line ? 'A line to measure from' : 'A point' ] ];
		if ( mode === 'path' || mode === 'area' ) rows.push( [ [ 'Enter' ], mode === 'area' ? 'Close the shape' : 'End the path' ], [ [ 'Backspace' ], 'Take the last point back' ] );
		return { title: `Measure: ${ MODE_NAMES[ mode ].toLowerCase() }`, rows: [
			...rows,
			[ [ 'Esc' ], 'Stop measuring' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
		], note: 'Nothing is kept unless you press Keep on its card. Points snap (F3).' };

	}

	// M opens it (or ends it), with the library open or closed; Enter and Backspace while it's on.
	window.addEventListener( 'keydown', e => {

		if ( isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		if ( e.code === 'KeyM' && ! e.repeat ) {

			if ( isDriving() ) return;
			if ( sidebar.getTool() === tool ) sidebar.cancelDrawing();
			else tool.card.click();
			return;

		}

		if ( sidebar.getTool() !== tool ) return;
		if ( e.code === 'Enter' || e.code === 'NumpadEnter' ) {

			e.preventDefault();
			finish();

		} else if ( e.code === 'Backspace' ) {

			e.preventDefault();
			takeBack();

		}

	} );

	const api = {
		tool,
		setMode,
		get mode() {

			return mode;

		},
		// What it reads now (for tests): the reading, and whether it's complete.
		get reading() {

			return reading();

		},
		get done() {

			return done;

		},
		get lines() {

			return [ ...lines.children ].map( li => li.textContent );

		},
	};
	if ( window.twin ) window.twin.measure = api;
	return api;

}
