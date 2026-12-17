import './snap-view.css';
import { Box3, Matrix4, Raycaster, Vector2, Vector3 } from 'three';
import { getKind } from './kinds.js';
import { enuToLocal, localToEnu } from './geo.js';
import { gridSteps } from './plan-grid.js';
import { ownToSite } from './polygon-edit.js';
import { markupSnapShapes } from './markup-design.js';
import { SNAP_KINDS, SNAP_NAMES, SNAP_PX, candidatesFor, nearestSnap } from './snaps.js';
import { SNAP_WORDS, snapMove, splitCandidates } from './precision.js';
import { isTyping, passesHitFilters } from './walk.js';
import { setFromView, worldPerPixel } from './view-ray.js';
import { fromView, gridAxis, gridSnap, toView, viewRect } from './view-cube-design.js';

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
//
// In an elevation (or looking up: the view cube's, plan-view.js) what's snapped to is what's seen
// that way: every mesh of every item shown (an item with more than ELEVATION_MESHES of them, its
// whole box) as the rectangle it makes on the view, so a footing's and a pedestal's tops and
// bottoms, a dowel's or an anchor rod's top, are corners and middles to click, and the markups'
// points; all in the view's own terms (across and up the screen, view-cube-design.js), the same
// sums then finding the nearest. Grid snap lands on the elevation's grid (levels, EL with a datum).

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
	// Lined up with (a move's guide, precision.js): a small diamond.
	align: '<path d="M6.5 1.5 L11.5 6.5 L6.5 11.5 L1.5 6.5 Z"/>',
};
// How far (px) the magnet button sits over Plan O: clear of the edit bar's top edge.
const ABOVE_PLAN = 22;
const MAGNET = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 6h4M14 6h4" stroke="currentColor" stroke-width="2"/></svg>';

const _ndc = new Vector2();
const _v = new Vector3();
const _corner = new Vector3();
const _meshBox = new Box3();
// An item with more meshes than this is snapped to as its whole box in an elevation (tool default:
// a footing's concrete, bars and forms are each their own; a library model's hundred parts aren't).
const ELEVATION_MESHES = 60;
const DOWN = new Vector3( 0, - 1, 0 );
const IDENTITY = new Matrix4();

// camera, canvas, models, getGround: the editor's. getPlanView: plan view (plan-view.js), for the
// grid snap. getSidebar: the library sidebar, for the tool in use. toast: says F3's and F9's
// changes, as AutoCAD's command line does.
export function setUpSnapView( { camera, canvas, models, getGround, getPlanView, getSidebar, toast, getDatum = () => null } ) {

	const raycaster = new Raycaster();
	const down = new Raycaster();
	down.firstHitOnly = true;
	let on = read( STORAGE_KEY ) !== 'off';
	let grid = read( GRID_KEY ) === 'on';
	const off = new Set( list( read( KINDS_KEY ) ).filter( kind => OBJECT_KINDS.includes( kind ) ) );

	// --- what there is to snap to ---------------------------------------------------------

	let candidates = null;
	// An elevation's, and the view (its face and front) they were gathered for.
	let seen = null;
	for ( const type of [ 'add', 'remove', 'change', 'hide', 'visibility' ] ) models.addEventListener( type, () => {

		candidates = null;
		shapes = null;
		seen = null;

	} );

	// The view an elevation's snaps are in: { key, basis } while one is on (or the bottom view), else null.
	function sideView() {

		const plan = getPlanView?.();
		if ( ! plan?.ortho || plan.on ) return null;
		const v = plan.view;
		const middle = toView( plan.basis, [ v.east, v.north, v.up ] )[ 2 ];
		const section = plan.section;
		return { key: `${ plan.face },${ plan.front },${ middle.toFixed( 2 ) },${ section }`, basis: plan.basis, middle, section };

	}

	// What there is to snap to in an elevation: each item's meshes as the rectangles they make on the
	// view ([ across, height ] corners, their depth as `up`), and the markups' points.
	function gatherSeen( side ) {

		if ( seen?.key === side.key ) return seen.candidates;
		const footprints = [];
		const polylines = [];
		const corner = ( m, x, y, z ) => {

			const p = localToEnu( _corner.set( x, y, z ).applyMatrix4( m ) );
			return [ p.east, p.north, p.up ];

		};
		const boxCorners = ( box, m ) => {

			const out = [];
			for ( const x of [ box.min.x, box.max.x ] ) for ( const y of [ box.min.y, box.max.y ] ) for ( const z of [ box.min.z, box.max.z ] ) out.push( corner( m, x, y, z ) );
			return out;

		};
		const rectOf = ( name, entry, corners ) => {

			const r = viewRect( corners, side.basis );
			if ( ! r || ( r.a1 - r.a0 < 1e-3 && r.b1 - r.b0 < 1e-3 ) ) return;
			// Cut away by the section: not seen, so not snapped to.
			if ( side.section != null && ( r.far < side.middle - side.section || r.near > side.middle + side.section ) ) return;
			// To a tenth of a millimetre: a mesh's corners are single precision.
			const [ a0, a1, b0, b1 ] = [ r.a0, r.a1, r.b0, r.b1 ].map( v => Math.round( v * 1e4 ) / 1e4 );
			footprints.push( { name, ref: entry, corners: [ [ a0, b0 ], [ a1, b0 ], [ a1, b1 ], [ a0, b1 ] ], up: r.depth, centre: [ ( a0 + a1 ) / 2, ( b0 + b1 ) / 2 ] } );

		};
		for ( const entry of models.entries ) {

			if ( entry.placing || entry.driving || models.isHidden?.( entry ) || ! shown( entry.pivot ) ) continue;
			const name = entry.state.name;
			if ( entry.kind === 'markup' ) {

				const site = ( [ u, v ] ) => ownToSite( entry.state, [ u, v ] );
				const { up } = entry.state;
				// A drafted one's lines (markup-design.js), as they're seen from the side.
				for ( const line of markupSnapShapes( entry.params ).lines ) polylines.push( { name, ref: entry, closed: !! line.closed, smooth: line.smooth ?? null, points: line.points.map( p => {

					const [ e, n ] = site( p );
					const [ a, b, d ] = toView( side.basis, [ e, n, up + p[ 2 ] ] );
					return [ a, b, d ];

				} ) } );
				continue;

			}

			const meshes = [];
			entry.pivot.updateWorldMatrix( true, true );
			entry.pivot.traverse( o => {

				// Not a plan view's aids: a pour's cap, drawn just over its top, isn't the pour.
				if ( o.isMesh && ! o.userData.markupPick && ! ( o.userData.noCollide && o.userData.buildOnly ) && o.material?.visible !== false && shown( o ) ) meshes.push( o );

			} );
			const boxOf = mesh => {

				if ( mesh.isInstancedMesh ) {

					if ( ! mesh.boundingBox ) mesh.computeBoundingBox();
					return mesh.boundingBox;

				}

				if ( ! mesh.geometry.boundingBox ) mesh.geometry.computeBoundingBox();
				return mesh.geometry.boundingBox;

			};
			if ( meshes.length > ELEVATION_MESHES ) {

				_meshBox.makeEmpty();
				for ( const mesh of meshes ) _meshBox.union( boxOf( mesh ).clone().applyMatrix4( mesh.matrixWorld ) );
				if ( ! _meshBox.isEmpty() ) rectOf( name, entry, boxCorners( _meshBox, IDENTITY ) );

			} else for ( const mesh of meshes ) {

				const box = boxOf( mesh );
				if ( box && ! box.isEmpty() ) rectOf( name, entry, boxCorners( box, mesh.matrixWorld ) );

			}

		}

		seen = { key: side.key, candidates: candidatesFor( { footprints, polylines } ) };
		return seen.candidates;

	}

	function gather() {

		if ( candidates ) return candidates;
		candidates = candidatesFor( shapesNow() );
		return candidates;

	}

	// What's placed and shown as shapes on plan (site east, north): { footprints: [ { name, ref,
	// corners, centre, up } ], polylines: [ { name, ref, points, closed } ], circles: [ { name, ref,
	// centre, radius } ], spots }. What the snaps snap to, and what a plan's drawn from (DXF export).
	let shapes = null;
	function shapesNow() {

		if ( shapes ) return shapes;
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

				// A markup's own points, at their heights (a note's spot is one end); a drafted one's
				// lines, round its curves, and its centre (markup-design.js).
				const { up } = entry.state;
				const at = p => [ ...site( p ), up + p[ 2 ] ];
				const shapes = markupSnapShapes( entry.params );
				for ( const line of shapes.lines ) polylines.push( { name, ref: entry, points: line.points.map( at ), closed: !! line.closed, smooth: line.smooth ?? null } );
				for ( const p of shapes.centres ) spots.push( { name, ref: entry, kind: 'centre', at: site( p ), up: up + p[ 2 ] } );
				for ( const p of shapes.mids ) spots.push( { name, ref: entry, kind: 'mid', at: site( p ), up: up + p[ 2 ] } );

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

				circles.push( { name, ref: entry, centre: [ entry.state.east, entry.state.north ], radius: resize.radius?.( entry.params ) ?? null } );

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

		shapes = { footprints, polylines, circles, spots };
		return shapes;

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
		if ( hit ) return Object.assign( localToEnu( hit.point ), { entry: models.entryFor( hit.object ) ?? null } );
		// In an elevation, the open air on the plane through the middle of the view: a level to
		// measure to.
		const plan = getPlanView?.();
		return plan?.ortho && ! plan.on ? plan.pointAt( x, y ) : null;

	}

	// The level nearest `up` (within reach, m) of a top or a bottom of an item's meshes: `up` if none.
	function levelOn( entry, up, reach ) {

		let best = null, off = reach;
		entry.pivot.updateWorldMatrix( true, true );
		entry.pivot.traverse( o => {

			if ( ! o.isMesh || ( o.userData.noCollide && o.userData.buildOnly ) || ! shown( o ) ) return;
			if ( ! o.geometry.boundingBox ) o.geometry.computeBoundingBox();
			_meshBox.copy( o.geometry.boundingBox ).applyMatrix4( o.matrixWorld );
			for ( const y of [ _meshBox.min.y, _meshBox.max.y ] ) if ( Math.abs( y - up ) <= off ) [ best, off ] = [ y, Math.abs( y - up ) ];

		} );
		return best === null ? up : Math.round( best * 1e4 ) / 1e4;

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
	// skip: a placed item not to snap to (a markup whose dot is being dragged), or a list of them.
	// levels: in 3D, a point on an item's side or top at the level of the box it's on (the Measure
	// tool's: a pedestal's top corner at its top, not on the ground under it).
	function snap( e, { from = null, at = null, skip = null, levels = false } = {} ) {

		const gridOn = grid && !! getPlanView?.()?.ortho;
		if ( ( ! on && ! gridOn ) || e.ctrlKey || e.metaKey ) return clear();
		const pointer = at ?? pointAt( e.clientX, e.clientY );
		if ( ! pointer ) return clear();
		const side = sideView();
		if ( side ) return snapSeen( side, pointer, { from, skip, gridOn } );
		const reach = SNAP_PX * worldPerPixel( camera, enuToLocal( pointer.east, pointer.north, pointer.up ?? 0, _v ), canvas.clientHeight );
		const modes = on ? OBJECT_KINDS.filter( kind => ! off.has( kind ) ) : [];
		if ( gridOn ) modes.push( 'grid' );
		const step = gridOn ? gridSteps( getPlanView().metresPerPixel() ).minor : null;
		const all = gather();
		const candidates = skipped( all, skip );
		const found = nearestSnap( candidates, [ pointer.east, pointer.north ], reach, { modes, from: from ? [ from.east, from.north ] : null, grid: step } );
		if ( ! found ) return clear();
		const [ east, north ] = found.at;
		let up = found.up ?? null;
		if ( up === null && levels && ! getPlanView?.()?.ortho && pointer.entry && pointer.entry === found.ref ) up = levelOn( pointer.entry, pointer.up, reach );
		up ??= groundUp( east, north ) ?? pointer.up ?? 0;
		const result = { east, north, up, kind: found.kind, of: found.of, entry: found.ref ?? null };
		show( result );
		return result;

	}

	// The candidates without those of `skip` (an item, or a list or Set of them).
	function skipped( all, skip ) {

		if ( ! skip ) return all;
		const out = skip instanceof Set ? skip : new Set( [ skip ].flat() );
		return { points: all.points.filter( p => ! out.has( p.ref ) ), segments: all.segments.filter( s => ! out.has( s.ref ) ) };

	}

	// An elevation's snap: as snap(), in the view's own terms.
	function snapSeen( side, pointer, { from, skip, gridOn } ) {

		const { basis } = side;
		const reach = SNAP_PX * getPlanView().metresPerPixel();
		const modes = on ? OBJECT_KINDS.filter( kind => ! off.has( kind ) ) : [];
		const all = gatherSeen( side );
		const candidates = skipped( all, skip );
		const [ a, b, d ] = toView( basis, [ pointer.east, pointer.north, pointer.up ?? 0 ] );
		const last = from ? toView( basis, [ from.east, from.north, from.up ?? 0 ] ) : null;
		let found = modes.length ? nearestSnap( candidates, [ a, b ], reach, { modes, from: last ? [ last[ 0 ], last[ 1 ] ] : null } ) : null;
		if ( ! found && gridOn ) {

			const step = gridSteps( getPlanView().metresPerPixel() ).minor;
			const el = getDatum?.();
			const at = gridSnap( [ a, b ], step, { right: gridAxis( basis.right ), up: gridAxis( basis.up, Number.isFinite( el ) ? el : null ) } );
			found = { kind: 'grid', at, up: null, of: `${ step } m grid`, ref: null };

		}

		if ( ! found ) return clear();
		const [ east, north, up ] = fromView( basis, [ found.at[ 0 ], found.at[ 1 ], found.up ?? d ] );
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
		const words = result.words ?? `${ SNAP_NAMES[ result.kind ] }: ${ result.of }`;
		if ( tip.textContent !== words ) tip.textContent = words;
		marker.dataset.kind = result.kind;
		marker.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ y.toFixed( 1 ) }px )`;
		marker.hidden = false;
		marked = result;

	}

	function clear() {

		marker.hidden = true;
		marked = null;
		clearGuides();
		return null;

	}

	// --- a dragged item's snaps (precision.js) ---------------------------------------------
	// Dashed guides from a dragged item's point to what it's lined up with, over the canvas.
	const guideLayer = document.createElementNS( 'http://www.w3.org/2000/svg', 'svg' );
	guideLayer.id = 'snap-guides';
	guideLayer.setAttribute( 'aria-hidden', 'true' );
	document.body.append( guideLayer );
	function clearGuides() {

		if ( guideLayer.childElementCount ) guideLayer.replaceChildren();

	}

	function drawGuides( guides, up ) {

		const rect = canvas.getBoundingClientRect();
		const screen = ( [ e, n ] ) => {

			const v = enuToLocal( e, n, up, _v ).project( camera );
			return v.z > 1 ? null : [ rect.left + ( v.x + 1 ) / 2 * rect.width, rect.top + ( 1 - v.y ) / 2 * rect.height ];

		};
		const lines = [];
		for ( const g of guides ) {

			const a = screen( g.from );
			const b = screen( g.to );
			if ( ! a || ! b ) continue;
			const line = document.createElementNS( 'http://www.w3.org/2000/svg', 'line' );
			line.setAttribute( 'x1', a[ 0 ].toFixed( 1 ) );
			line.setAttribute( 'y1', a[ 1 ].toFixed( 1 ) );
			line.setAttribute( 'x2', b[ 0 ].toFixed( 1 ) );
			line.setAttribute( 'y2', b[ 1 ].toFixed( 1 ) );
			lines.push( line );

		}

		guideLayer.replaceChildren( ...lines );

	}

	// What's being dragged (entries) split from what's around, where they were when the drag began:
	// { own, others } (precision.js), for moveSnap.
	function startMove( entries ) {

		return splitCandidates( gather(), new Set( entries ), { isMarkup: ref => ref?.kind === 'markup' } );

	}

	// The move a drag across the ground makes, snapped (object snaps on, no Alt held, nor Ctrl or Cmd):
	// `delta` [ de, dn ] from where it began, `at` the pointer on the ground ({ east, north, up }).
	// { delta, snap }, the marker shown on what it snapped to (and dashed guides for lined up).
	function moveSnap( move, delta, e, at ) {

		if ( ! on || e.ctrlKey || e.metaKey || e.altKey || ! move || sideView() ) {

			clear();
			return { delta, snap: null };

		}

		const reach = SNAP_PX * worldPerPixel( camera, enuToLocal( at.east, at.north, at.up ?? 0, _v ), canvas.clientHeight );
		const result = snapMove( move.own, move.others, delta, reach );
		const { snap } = result;
		if ( ! snap ) {

			clear();
			return result;

		}

		const up = groundUp( snap.to[ 0 ], snap.to[ 1 ] ) ?? at.up ?? 0;
		const words = snap.kind === 'align'
			? `In line ${ snap.axes === 'both' ? 'both ways' : snap.axes } with ${ snap.of }`
			: `${ cap( SNAP_WORDS[ snap.own ] ) } to ${ SNAP_WORDS[ snap.kind ] }: ${ snap.of }`;
		show( { east: snap.to[ 0 ], north: snap.to[ 1 ], up, kind: snap.kind, of: snap.of, words } );
		if ( snap.guides.length ) drawGuides( snap.guides, up );
		else clearGuides();
		return result;

	}

	// Other tools that keep the marker while they're on (transform-tool.js): functions, true while on.
	const keepers = [];

	// The marker goes when the tool (or the drag of a dot) that asked for it ends.
	function update() {

		const sidebar = getSidebar?.();
		if ( marked && ! sidebar?.getTool()?.snaps && ! sidebar?.handles?.busy && ! sidebar?.moving && ! keepers.some( fn => fn() ) ) clear();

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
		startMove,
		moveSnap,
		groundUp,
		keepMarkerWhile: fn => keepers.push( fn ),
		shapes: () => shapesNow(),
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
		// What there is to snap to now (for tests): in an elevation, in its own terms.
		candidates: () => {

			const side = sideView();
			return side ? gatherSeen( side ) : gather();

		},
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

const cap = word => word.charAt( 0 ).toUpperCase() + word.slice( 1 );
