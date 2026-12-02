import './snap-view.css';
import { Raycaster, Vector2, Vector3 } from 'three';
import { getKind } from './kinds.js';
import { enuToLocal, localToEnu } from './geo.js';
import { gridSteps } from './plan-grid.js';
import { ownToSite } from './polygon-edit.js';
import { SNAP_KINDS, SNAP_NAMES, SNAP_PX, candidatesFor, nearestSnap } from './snaps.js';
import { isTyping, passesHitFilters } from './walk.js';
import { setFromView, worldPerPixel } from './view-ray.js';

// Object snaps in the editor (snaps.js does the sums): while a drawing tool that uses them is on
// (a markup's, the Measure tool's), a point picked near the corner of an item, the middle of a
// side, a crossing, a centre, the foot of a perpendicular or a point on a side lands on it, and
// AutoCAD's marker for it is drawn there in yellow with a tooltip naming it ("Endpoint: Shipping
// container (20 ft)"). F3 turns object snaps on and off (AutoCAD's OSNAP key), F9 the grid snap in
// plan view (its SNAP key): a click lands on the plan grid's minor step. N and Shift+N do the same,
// for a Mac or a laptop whose F keys are media keys unless Fn is held. Both are also the magnet
// button beside Plan O, with a menu of the kinds to turn each on or off, remembered in this
// browser (with the Measure tool's button beside them: measure-tool.js). Holding Ctrl (Cmd on a Mac) while clicking ignores snaps for that click.
//
// What there is to snap to is gathered from what's placed and shown, as plain shapes on plan:
// each item's box turned with it (its top's corners and the middles of its sides, and its
// middle), the outline of an area, a pit or a trench drawn by its points, a pit's floor (named
// "<pit> floor", at its level), a stockpile's middle, the points of the markups already drawn, and a
// CAD underlay's lines, circles and points (its kind's snapShapes, cad-underlays.js). It's gathered
// again only after something changes.

// Remembered in this browser: 'off' turns object snaps off (tests set it before the app loads to
// click where they mean to); the grid snap; the kinds turned off, as a list.
const STORAGE_KEY = 'twin.snaps';
const GRID_KEY = 'twin.snaps.grid';
const KINDS_KEY = 'twin.snaps.off';
// The kinds the menu lists (grid snap has its own row and key).
const OBJECT_KINDS = SNAP_KINDS.filter( kind => kind !== 'grid' );
// AutoCAD's markers, in a 13 x 13 box (an 11 px glyph with a 2 px line: tool default).
const GLYPHS = {
	end: '<rect x="1.5" y="1.5" width="10" height="10"/>',
	mid: '<path d="M6.5 1.5 L11.5 11 H1.5 Z"/>',
	centre: '<circle cx="6.5" cy="6.5" r="5"/>',
	intersection: '<path d="M1.5 1.5 L11.5 11.5 M11.5 1.5 L1.5 11.5"/>',
	perpendicular: '<path d="M1.5 1.5 V11.5 H11.5 M1.5 6.5 H6.5 V11.5"/>',
	nearest: '<path d="M1.5 1.5 H11.5 L1.5 11.5 H11.5 Z"/>',
	grid: '<path d="M6.5 0.5 V12.5 M0.5 6.5 H12.5"/>',
};
// How far (px) the magnet button sits over Plan O: clear of the edit bar's top edge.
const ABOVE_PLAN = 22;
const MAGNET = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 6h4M14 6h4" stroke="currentColor" stroke-width="2"/></svg>';

const _ndc = new Vector2();
const _v = new Vector3();
const _corner = new Vector3();
const DOWN = new Vector3( 0, - 1, 0 );

// camera, canvas, models, getGround: the editor's. getPlanView: plan view (plan-view.js), for the
// grid snap. getSidebar: the library sidebar, for the tool in use. toast: says F3's and F9's
// changes, as AutoCAD's command line does.
export function setUpSnapView( { camera, canvas, models, getGround, getPlanView, getSidebar, toast } ) {

	const raycaster = new Raycaster();
	const down = new Raycaster();
	down.firstHitOnly = true;
	let on = read( STORAGE_KEY ) !== 'off';
	let grid = read( GRID_KEY ) === 'on';
	const off = new Set( list( read( KINDS_KEY ) ).filter( kind => OBJECT_KINDS.includes( kind ) ) );

	// --- what there is to snap to ---------------------------------------------------------

	let candidates = null;
	for ( const type of [ 'add', 'remove', 'change', 'hide', 'visibility' ] ) models.addEventListener( type, () => {

		candidates = null;

	} );

	function gather() {

		if ( candidates ) return candidates;
		const footprints = [];
		const polylines = [];
		const circles = [];
		const spots = [];
		for ( const entry of models.entries ) {

			if ( entry.placing || entry.driving || models.isHidden?.( entry ) || ! shown( entry.pivot ) ) continue;
			const name = entry.state.name;
			const kind = getKind( entry.kind );
			const resize = kind?.resize;
			const shape = typeof resize?.shape === 'function' ? resize.shape( entry.params ) : resize?.shape;
			const site = ( [ u, v ] ) => ownToSite( entry.state, [ u, v ] );
			if ( kind?.snapShapes ) {

				// A kind that says what it has to snap to (a CAD underlay's lines and circles).
				const shapes = kind.snapShapes( entry );
				// (One at a time: a big drawing has more than a spread can take.)
				for ( const line of shapes.polylines ?? [] ) polylines.push( line );
				for ( const spot of shapes.spots ?? [] ) spots.push( spot );
				for ( const circle of shapes.circles ?? [] ) circles.push( circle );

			} else if ( entry.kind === 'markup' ) {

				// A markup's own points, at their heights (a note's spot is one end).
				const { up } = entry.state;
				polylines.push( { name, ref: entry, points: entry.params.points.map( p => [ ...site( p ), up + p[ 2 ] ] ) } );

			} else if ( shape === 'points' && resize.points ) {

				const points = resize.points( entry.params ).map( site );
				if ( points.length > 1 ) polylines.push( { name, ref: entry, points, closed: !! resize.closed } );
				// A shaped pit's floor too, every piece of it, at its level.
				const floorUp = floorLevel( entry );
				if ( resize.outlines ) for ( const loop of resize.outlines( entry.params ).floorLoops ?? [] ) if ( loop.length > 2 ) polylines.push( { name: `${ name } floor`, ref: entry, points: loop.map( p => [ ...site( p ), floorUp ] ), closed: true } );

			} else if ( resize?.outlines ) {

				// A pit: the top of its cut, and its floor (where a sloped or benched pit is dimensioned
				// from) at its level.
				const { top, floor } = resize.outlines( entry.params );
				const corners = r => [ [ r.u0, r.v0 ], [ r.u1, r.v0 ], [ r.u1, r.v1 ], [ r.u0, r.v1 ] ].map( site );
				if ( top ) footprints.push( { name, ref: entry, corners: corners( top ), centre: [ entry.state.east, entry.state.north ] } );
				if ( floor ) footprints.push( { name: `${ name } floor`, ref: entry, corners: corners( floor ), up: floorLevel( entry ) } );

			} else if ( shape === 'circle' ) {

				circles.push( { name, ref: entry, centre: [ entry.state.east, entry.state.north ] } );

			} else if ( shape === 'rect' && Number.isFinite( entry.params?.width ) && Number.isFinite( entry.params?.length ) ) {

				const w = entry.params.width / 2, l = entry.params.length / 2;
				footprints.push( { name, ref: entry, corners: [ [ - w, - l ], [ w, - l ], [ w, l ], [ - w, l ] ].map( site ), centre: [ entry.state.east, entry.state.north ] } );

			} else if ( entry.footprint && ! entry.footprint.isEmpty() ) {

				// An item's box, turned with it: the corners of its top.
				const box = entry.footprint;
				entry.pivot.updateWorldMatrix( true, false );
				const corners = [ [ box.min.x, box.min.z ], [ box.max.x, box.min.z ], [ box.max.x, box.max.z ], [ box.min.x, box.max.z ] ].map( ( [ x, z ] ) => {

					const p = localToEnu( entry.pivot.localToWorld( _corner.set( x, box.max.y, z ) ) );
					return [ p.east, p.north, p.up ];

				} );
				footprints.push( { name, ref: entry, corners: corners.map( c => [ c[ 0 ], c[ 1 ] ] ), up: corners[ 0 ][ 2 ], centre: [ ( corners[ 0 ][ 0 ] + corners[ 2 ][ 0 ] ) / 2, ( corners[ 0 ][ 1 ] + corners[ 2 ][ 1 ] ) / 2 ] } );

			}

		}

		candidates = candidatesFor( { footprints, polylines, circles, spots } );
		return candidates;

	}

	// A pit's floor level (m, as the editor's up): its rim (where its content stands: earthworks.js)
	// less its depth, or null if it has none.
	function floorLevel( entry ) {

		const depth = entry.params?.depth;
		if ( ! Number.isFinite( depth ) ) return null;
		const content = entry.pivot.children[ 0 ];
		return entry.state.up + ( content?.position.y ?? 0 ) - depth;

	}

	// --- the pointer ----------------------------------------------------------------------

	// What's under a point on screen (client pixels): the ground or a placed item that isn't a
	// markup, as { east, north, up }, or null.
	function pointAt( x, y ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( [ ...getGround(), models.group ], true ).find( h => {

			if ( ! h.object.isMesh || ! shown( h.object ) || ! passesHitFilters( h ) ) return false;
			const entry = models.entryFor( h.object );
			return ! entry || ( entry.kind !== 'markup' && ! entry.placing );

		} );
		return hit ? localToEnu( hit.point ) : null;

	}

	// The ground's height (up) at a point on plan, or null.
	function groundUp( east, north ) {

		enuToLocal( east, north, 0, down.ray.origin );
		down.ray.origin.y = camera.position.y + 10000;
		down.ray.direction.copy( DOWN );
		const hit = down.intersectObjects( getGround(), true ).find( h => h.object.isMesh && shown( h.object ) );
		return hit ? localToEnu( hit.point ).up : null;

	}

	// The snap for a pointer event: { east, north, up, kind, of, entry } (entry: the item it's on,
	// or null), drawing its marker and tooltip; or null (nothing in reach, snaps off, or Ctrl held),
	// with the marker taken away. from: the last point picked ({ east, north }), for a
	// perpendicular; at: what's under the pointer if the caller has it already ({ east, north, up });
	// skip: a placed item not to snap to (a markup whose dot is being dragged).
	function snap( e, { from = null, at = null, skip = null } = {} ) {

		const gridOn = grid && !! getPlanView?.()?.on;
		if ( ( ! on && ! gridOn ) || e.ctrlKey || e.metaKey ) return clear();
		const pointer = at ?? pointAt( e.clientX, e.clientY );
		if ( ! pointer ) return clear();
		const reach = SNAP_PX * worldPerPixel( camera, enuToLocal( pointer.east, pointer.north, pointer.up ?? 0, _v ), canvas.clientHeight );
		const modes = on ? OBJECT_KINDS.filter( kind => ! off.has( kind ) ) : [];
		if ( gridOn ) modes.push( 'grid' );
		const step = gridOn ? gridSteps( getPlanView().metresPerPixel() ).minor : null;
		const all = gather();
		const candidates = skip ? { points: all.points.filter( p => p.ref !== skip ), segments: all.segments.filter( s => s.ref !== skip ) } : all;
		const found = nearestSnap( candidates, [ pointer.east, pointer.north ], reach, { modes, from: from ? [ from.east, from.north ] : null, grid: step } );
		if ( ! found ) return clear();
		const [ east, north ] = found.at;
		const up = found.up ?? groundUp( east, north ) ?? pointer.up ?? 0;
		const result = { east, north, up, kind: found.kind, of: found.of, entry: found.ref ?? null };
		show( result );
		return result;

	}

	// --- the marker and its tooltip -------------------------------------------------------

	const marker = document.createElement( 'div' );
	marker.id = 'snap-marker';
	marker.hidden = true;
	marker.setAttribute( 'aria-hidden', 'true' );
	const glyph = document.createElementNS( 'http://www.w3.org/2000/svg', 'svg' );
	glyph.setAttribute( 'viewBox', '0 0 13 13' );
	glyph.setAttribute( 'width', '13' );
	glyph.setAttribute( 'height', '13' );
	const tip = document.createElement( 'div' );
	tip.className = 'tip';
	marker.append( glyph, tip );
	document.body.append( marker );
	let marked = null;

	function show( result ) {

		const rect = canvas.getBoundingClientRect();
		const v = enuToLocal( result.east, result.north, result.up, _v ).project( camera );
		if ( v.z > 1 ) return clear();
		const x = rect.left + ( v.x + 1 ) / 2 * rect.width;
		const y = rect.top + ( 1 - v.y ) / 2 * rect.height;
		if ( marked?.kind !== result.kind ) glyph.innerHTML = GLYPHS[ result.kind ];
		const words = `${ SNAP_NAMES[ result.kind ] }: ${ result.of }`;
		if ( tip.textContent !== words ) tip.textContent = words;
		marker.dataset.kind = result.kind;
		marker.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px )`;
		marker.hidden = false;
		marked = result;

	}

	function clear() {

		marker.hidden = true;
		marked = null;
		return null;

	}

	// The marker goes when the tool (or the drag of a dot) that asked for it ends.
	function update() {

		const sidebar = getSidebar?.();
		if ( marked && ! sidebar?.getTool()?.snaps && ! sidebar?.handles?.busy ) clear();

	}

	// --- turning them on and off ----------------------------------------------------------

	const group = document.createElement( 'div' );
	group.id = 'snap-tools';
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.id = 'snap-toggle';
	button.title = 'Object snaps: corners, middles, crossings, centres, perpendiculars and nearest points, for the markup and Measure tools (F3 or N; Fn+F3 on a Mac); grid snap in plan view (F9 or Shift+N). Ctrl while clicking ignores them';
	button.setAttribute( 'aria-label', 'Object snaps' );
	button.innerHTML = `${ MAGNET }<kbd>F3</kbd>`;
	const more = document.createElement( 'button' );
	more.type = 'button';
	more.id = 'snap-more';
	more.title = 'Which snaps';
	more.setAttribute( 'aria-haspopup', 'true' );
	more.setAttribute( 'aria-expanded', 'false' );
	more.innerHTML = '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 3.5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
	const menu = document.createElement( 'div' );
	menu.id = 'snap-menu';
	menu.hidden = true;
	menu.setAttribute( 'role', 'menu' );
	const row = ( key, words, glyphKind ) => {

		const label = document.createElement( 'label' );
		const box = document.createElement( 'input' );
		box.type = 'checkbox';
		box.dataset.kind = key;
		label.innerHTML = `<svg viewBox="0 0 13 13" width="13" height="13" aria-hidden="true">${ GLYPHS[ glyphKind ] }</svg>`;
		label.prepend( box );
		label.append( words );
		menu.append( label );
		return box;

	};
	const boxes = OBJECT_KINDS.map( kind => row( kind, SNAP_NAMES[ kind ], kind ) );
	const gridBox = row( 'grid', 'Grid, in plan view (F9 or Shift+N)', 'grid' );
	const pair = document.createElement( 'div' );
	pair.className = 'pair';
	pair.append( button, more );
	group.append( pair, menu );
	document.body.append( group );

	function mark() {

		button.setAttribute( 'aria-pressed', String( on ) );
		for ( const box of boxes ) box.checked = ! off.has( box.dataset.kind );
		gridBox.checked = grid;
		group.classList.toggle( 'grid', grid );

	}

	function setOn( value, say = true ) {

		on = !! value;
		write( STORAGE_KEY, on ? 'on' : 'off' );
		if ( ! on ) clear();
		mark();
		if ( say ) toast?.( on ? 'Object snaps on (F3)' : 'Object snaps off (F3)' );

	}

	function setGrid( value, say = true ) {

		grid = !! value;
		write( GRID_KEY, grid ? 'on' : 'off' );
		mark();
		if ( say ) toast?.( grid ? `Grid snap on (F9)${ getPlanView?.()?.on ? '' : ': in plan view' }` : 'Grid snap off (F9)' );

	}

	function setKind( kind, value ) {

		if ( value ) off.delete( kind );
		else off.add( kind );
		write( KINDS_KEY, JSON.stringify( [ ...off ] ) );
		mark();

	}

	button.addEventListener( 'click', () => {

		setOn( ! on );
		button.blur();

	} );
	more.addEventListener( 'click', () => {

		menu.hidden = ! menu.hidden;
		more.setAttribute( 'aria-expanded', String( ! menu.hidden ) );

	} );
	menu.addEventListener( 'change', e => {

		const kind = e.target.dataset?.kind;
		if ( kind === 'grid' ) setGrid( e.target.checked, false );
		else if ( kind ) setKind( kind, e.target.checked );

	} );
	document.addEventListener( 'pointerdown', e => {

		if ( ! menu.hidden && ! group.contains( e.target ) ) {

			menu.hidden = true;
			more.setAttribute( 'aria-expanded', 'false' );

		}

	}, true );

	// F3 and F9, while not typing: the browser's find-next has no use while the editor has focus. On
	// a Mac and most laptops those are media keys unless Fn is held, so N and Shift+N do the same.
	window.addEventListener( 'keydown', e => {

		const letter = e.code === 'KeyN' && models.buildMode !== false;
		if ( ( e.code !== 'F3' && e.code !== 'F9' && ! letter ) || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		e.preventDefault();
		if ( e.repeat ) return;
		if ( e.code === 'F3' || ( letter && ! e.shiftKey ) ) setOn( ! on );
		else setGrid( ! grid );

	}, true );

	// Over Plan O, wherever that is (it moves with the library, and above it on a phone), and higher
	// than the edit bar along the bottom (edit-bar.js), which can run under Plan O's right end.
	function besidePlan() {

		const plan = document.getElementById( 'plan-toggle' );
		const r = plan?.getBoundingClientRect();
		if ( ! r || r.width === 0 ) return;
		group.style.left = `${ Math.round( r.left ) }px`;
		group.style.bottom = `${ Math.round( window.innerHeight - r.top + ABOVE_PLAN ) }px`;

	}

	window.addEventListener( 'resize', besidePlan );
	new MutationObserver( () => requestAnimationFrame( besidePlan ) ).observe( document.body, { attributes: true, attributeFilter: [ 'class' ] } );
	const plan = document.getElementById( 'plan-toggle' );
	if ( plan && typeof ResizeObserver === 'function' ) new ResizeObserver( besidePlan ).observe( plan );
	besidePlan();
	mark();

	const api = {
		snap,
		clear,
		update,
		pointAt,
		groundUp,
		// The row the magnet button is in, for the Measure tool's button.
		bar: group,
		get on() {

			return on;

		},
		get grid() {

			return grid;

		},
		// The kinds turned on (the menu's ticks).
		get kinds() {

			return OBJECT_KINDS.filter( kind => ! off.has( kind ) );

		},
		setOn: value => setOn( value, false ),
		setGrid: value => setGrid( value, false ),
		setKind,
		// What there is to snap to now (for tests).
		candidates: () => gather(),
		// The marker shown, if any: { kind, of, east, north, up } (for tests).
		get marked() {

			return marked && ! marker.hidden ? { kind: marked.kind, of: marked.of, east: marked.east, north: marked.north, up: marked.up } : null;

		},
	};
	return api;

}

function shown( object ) {

	for ( let o = object; o; o = o.parent ) if ( ! o.visible ) return false;
	return true;

}

function read( key ) {

	try {

		return localStorage.getItem( key );

	} catch {

		return null;

	}

}

function write( key, value ) {

	try {

		localStorage.setItem( key, value );

	} catch {

		// Not remembered (storage blocked): it still works for this visit.

	}

}

function list( text ) {

	try {

		const value = JSON.parse( text );
		return Array.isArray( value ) ? value : [];

	} catch {

		return [];

	}

}
