import './markups.css';
import { BoxGeometry, ConeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Ray, Raycaster, ShapeUtils, SphereGeometry, Vector2, Vector3 } from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { registerKind } from './kinds.js';
import { enuToLocal, localToEnu } from './geo.js';
import { isTyping, passesHitFilters } from './walk.js';
import { setFromView, worldPerPixel as metresPerPixel } from './view-ray.js';
import { edgeLabelPlacement } from './polygon-edit.js';
import { BY_LAYER, COLOURS, DEFAULT_COLOUR, MARKUP, MAX_OFFSET, MAX_POINTS, MAX_TEXT, PRECISION, arcThrough, dimensionLine, draftedLines, draftingLabel, formatArea, formatLength, isDrafting, markupName, measure, measureDrafting, normalizeMarkup, offsetFrom, pointCount, saveMarkup, squareTo } from './markup-design.js';
import { NO_LAYER_COLOUR } from './cad-layers.js';

// The pure half (params, saving, what a dimension measures) is markup-design.js; it's handed on
// from here as before.
export { COLOURS, MARKUP, MAX_TEXT, formatLength, markupName, measure, normalizeMarkup, offsetFrom, pointCount, saveMarkup, squareTo };

// Site markups, as on a marked-up drawing (Bluebeam Revu, SketchUp): dimensions, arrows and notes
// drawn over the site in build mode. Each is a placed kind (kinds.js), so it's saved with the
// layout, selected, moved, copied and pasted, hidden, deleted and undone like any item, and the
// Show panel (layers.js) lists them all as Markups.
//
// - Dimension: click A, then B, then where the dimension line goes (it's offset sideways from the
//   measured points, with extension lines back to them). The label is the distance on plan, to a
//   tenth of a metre. Put square off A -> B the line is aligned with them; put above or below
//   them (or beside), it's linear, as AutoCAD's DIMLINEAR: only the east-west (or north-south)
//   distance, its line running that way. The P panel's measures and ends change either, and its
//   ends are ticks or closed arrows. In plan view the figure runs along the line. Shift squares A
//   to B to north or east. A height dimension (the Height tool, or Alt on the second click)
//   measures how much higher one point is than the other.
// - Arrow: click what's called out (the arrowhead goes there), then where the text sits, and type.
// - Note: click a spot and type: a callout pinned there, red (hazard), amber (caution), blue
//   (info), green or white.
//
// And drafting, as a CAD program's basic drawing commands: plain lines in a colour, thin, medium or
// thick, solid or dashed (the P panel), with their length (or area, sides or radius) written on
// them if asked for.
// - Line: click one end, then the other.
// - Polyline: click its points; Enter, a double-click or a click back on the first point finishes
//   it (the last closes it: a polygon, its area worked out). Backspace takes the last point back.
// - Arc: click its start, a point on it, then its end (AutoCAD's three-point ARC).
// - Circle: click its centre, then a point on it.
// - Rectangle: click a corner, then the opposite one: its sides run east-west and north-south.
// Shift squares a line's (or a polyline's next) point to the last one, as a dimension's B. While one
// is drawn its figure follows the pointer: the length so far, or the area once it closes.
//
// Points land on whatever is under the pointer: the ground, or a placed item's surface; near a
// corner, the middle of a side, a crossing or a centre they snap to it, as AutoCAD's object snaps
// do (snap-view.js: F3 turns them off, Ctrl while clicking ignores them). A point put on an item
// (or snapped to one) is pinned to it (the item is given an id: models.js), and follows it when it's moved
// or turned; the markup's other points stay where they are. Moving a markup's own point (or the
// markup) away from the item lets go of it.
//
// A markup's config: { kind: 'markup', name, east, north, up, heading, params } with params
//   type: 'dimension' | 'arrow' | 'note' | 'line' | 'polyline' | 'arc' | 'circle' | 'rectangle'
//   points: [ [ east, north, up ], ... ] metres from its origin (east, north, up above), in its
//           own frame (as if it faced north, heading 0): a dimension's A and B, an arrow's tip and
//           text, a note's spot, a drafted shape's points (markup-design.js says which)
//   text: the arrow's or note's words
//   colour: 'red' | 'amber' | 'blue' | 'green' | 'white'
//   offset: a dimension's line, metres to the left of A -> B (negative: right)
//   vertical: true for a height dimension
//   weight, style, closed, label: a drafted shape's (markup-design.js)
//   attach: [ { item: id, at: [ x, y, z ] } or null, ... ] (only when some point is pinned): the
//           item each point is pinned to and where on it, in the item's own frame
// Its origin is the middle of its points on plan, its up the first point's height, or null to sit
// on the ground (a markup pasted, its lowest point then on the ground, or made by Claude without
// heights: the MCP server's add_markup).
//
// Lines, ticks and arrowheads are drawn over everything, and the labels are HTML over the scene,
// the same size on screen at any distance. Invisible boxes over the lines and labels (sized to the
// screen each frame) make them clickable in build mode.

const COLOUR_NAMES = { 'Red (hazard)': 'red', 'Amber (caution)': 'amber', 'Blue (info)': 'blue', Green: 'green', White: 'white', 'By layer': BY_LAYER };
// What's on a locked drawing layer is drawn this see-through (layers.js): greyed, as AutoCAD fades
// locked layers.
const GREYED = 0.6;
const MEASURES = { 'along the line': 'aligned', 'east-west': 'east', 'north-south': 'north' };
const ENDS = { ticks: 'ticks', arrows: 'arrows' };
const WEIGHT_NAMES = { thin: 'thin', medium: 'medium', thick: 'thick' };
const STYLE_NAMES = { solid: 'solid', dashed: 'dashed' };
// A dimension or arrow shorter than this (m) isn't one: a second click on the first point, say.
const MIN_LENGTH = 0.05;
// A polyline's point clicked this near the first (px) closes it, and two clicks this soon after
// each other (ms) and this near (px) finish it.
const CLOSE_PX = 12;
const DOUBLE_CLICK = 400;
const DOUBLE_PX = 6;

// Pixels, at any distance.
const LINE_WIDTH = 2.5;
const EXTENSION_WIDTH = 1.25;
const TICK_PX = 14;
const HEAD_PX = 18;
const ARROW_PX = 13;
const DOT_PX = 7;
const PICK_PX = 14;
// A drafted line's widths, and a dashed one's dashes and gaps.
const WEIGHT_PX = { thin: 1.5, medium: 2.5, thick: 4.5 };
const DASH_PX = 12;
const GAP_PX = 7;
// Labels hide beyond this (m), and notes sit this far (px) above their spot.
const LABEL_RANGE = 3000;
const NOTE_RISE = 10;
const DRAWN_LAST = 20;

const ICONS = {
	dimension: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M10 44V20M54 44V20" stroke="#9fb0bd" stroke-width="2"/><path d="M10 26h44" stroke="#f4f7fa" stroke-width="3"/><path d="M6 30l8-8M50 30l8-8" stroke="#f4f7fa" stroke-width="3"/><rect x="18" y="33" width="28" height="14" rx="3" fill="#10161c" stroke="#f4f7fa" stroke-width="1.5"/><path d="M23 40h18" stroke="#f4f7fa" stroke-width="2.5"/></svg>',
	height: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><rect x="10" y="28" width="22" height="26" fill="#3b6fc0"/><path d="M10 54h46" stroke="#9fb0bd" stroke-width="2"/><path d="M44 54V16M32 28h16" stroke="#f4f7fa" stroke-width="2.5"/><path d="M40 58l8-8M40 32l8-8" stroke="#f4f7fa" stroke-width="3"/><path d="M44 16l-4 6h8z" fill="#f4f7fa"/></svg>',
	arrow: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M42 20 14 48" stroke="#ff453a" stroke-width="3.5"/><path d="M10 52l4-14 10 10z" fill="#ff453a"/><rect x="30" y="8" width="28" height="14" rx="3" fill="#10161c" stroke="#ff453a" stroke-width="1.5"/><path d="M35 15h18" stroke="#eef2f5" stroke-width="2.5"/></svg>',
	note: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><rect x="10" y="10" width="44" height="30" rx="4" fill="#3d9bff"/><path d="M27 40l5 8 5-8z" fill="#3d9bff"/><circle cx="32" cy="52" r="3" fill="#eef2f5"/><path d="M17 21h30M17 29h20" stroke="#fff" stroke-width="3"/></svg>',
	line: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M12 50 52 14" stroke="#f4f7fa" stroke-width="3"/><rect x="8" y="46" width="8" height="8" fill="none" stroke="#3d9bff" stroke-width="2"/><rect x="48" y="10" width="8" height="8" fill="none" stroke="#3d9bff" stroke-width="2"/></svg>',
	polyline: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M10 50 22 18 42 30 54 12" fill="none" stroke="#f4f7fa" stroke-width="3" stroke-linejoin="round"/><g fill="none" stroke="#3d9bff" stroke-width="2"><rect x="6" y="46" width="8" height="8"/><rect x="18" y="14" width="8" height="8"/><rect x="38" y="26" width="8" height="8"/><rect x="50" y="8" width="8" height="8"/></g></svg>',
	arc: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><path d="M10 48A24 24 0 0 1 54 48" fill="none" stroke="#f4f7fa" stroke-width="3"/><g fill="none" stroke="#3d9bff" stroke-width="2"><rect x="6" y="44" width="8" height="8"/><rect x="28" y="20" width="8" height="8"/><rect x="50" y="44" width="8" height="8"/></g></svg>',
	circle: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><circle cx="32" cy="32" r="20" fill="none" stroke="#f4f7fa" stroke-width="3"/><path d="M32 32h20" stroke="#9fb0bd" stroke-width="1.5" stroke-dasharray="3 2"/><path d="M29 32h6M32 29v6" stroke="#3d9bff" stroke-width="2"/></svg>',
	rectangle: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2a3844"/><rect x="12" y="18" width="40" height="28" fill="none" stroke="#f4f7fa" stroke-width="3"/><g fill="none" stroke="#3d9bff" stroke-width="2"><rect x="8" y="42" width="8" height="8"/><rect x="48" y="14" width="8" height="8"/></g></svg>',
};
const TEXT_ICON = '<path d="M5 6.5V5h14v1.5"/><path d="M12 5v14"/><path d="M9 19h6"/>';

const X_AXIS = new Vector3( 1, 0, 0 );
const Y_AXIS = new Vector3( 0, 1, 0 );
const _a = new Vector3();
const _b = new Vector3();
const _v = new Vector3();
const _up = new Vector3();
const _quaternion = new Quaternion();
const _parent = new Quaternion();
const _ndc = new Vector2();
const _ray = new Ray();
const _inverse = new Matrix4();

// --- the kind ------------------------------------------------------------------------------

const round = ( v, places = 2 ) => Math.round( v * 10 ** places ) / 10 ** places;

const toLocal = ( p, target = new Vector3() ) => target.set( p[ 0 ], p[ 2 ], - p[ 1 ] );
// What dimensions' lengths are written to (m): the drawing settings' (layers.js), set up below.
let precision = PRECISION;

function buildMarkup( params ) {

	const group = new Group();
	group.name = 'markup';
	// By layer, white until it's painted its layer's colour (setUpMarkups' paint).
	const colour = COLOURS[ params.colour ] ?? NO_LAYER_COLOUR;
	const parts = { picks: [], scaled: [], labels: [], lines: [], dashes: [] };
	group.userData.markup = parts;
	const material = new LineMaterial( { color: colour, linewidth: LINE_WIDTH, transparent: true, depthTest: false, depthWrite: false } );
	const thin = new LineMaterial( { color: colour, linewidth: EXTENSION_WIDTH, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false } );
	const solid = new MeshBasicMaterial( { color: colour, transparent: true, depthTest: false, depthWrite: false } );
	parts.materials = [ material, thin, solid ];
	const pickMaterial = new MeshBasicMaterial( { visible: false } );
	const pickBox = new BoxGeometry( 1, 1, 1 );

	const pick = ( data, parent = group ) => {

		const mesh = new Mesh( pickBox, pickMaterial );
		mesh.userData.markupPick = true;
		parent.add( mesh );
		parts.picks.push( { mesh, ...data } );

	};

	const line = ( a, b, lineMaterial = material, pickable = true ) => {

		const geometry = new LineGeometry().setPositions( [ a.x, a.y, a.z, b.x, b.y, b.z ] );
		const object = new Line2( geometry, lineMaterial );
		object.renderOrder = DRAWN_LAST;
		group.add( object );
		parts.lines.push( object );
		if ( pickable ) pick( { type: 'segment', a: a.clone(), b: b.clone() } );

	};

	// A short slash across an end of a dimension line, the same size on screen at any distance.
	const tick = ( at, along, side ) => {

		const holder = new Group();
		holder.position.copy( at );
		const dir = along.clone().add( side ).normalize().multiplyScalar( 0.5 );
		const geometry = new LineGeometry().setPositions( [ - dir.x, - dir.y, - dir.z, dir.x, dir.y, dir.z ] );
		const object = new Line2( geometry, material );
		object.renderOrder = DRAWN_LAST;
		holder.add( object );
		parts.lines.push( object );
		group.add( holder );
		parts.scaled.push( { object: holder, px: TICK_PX } );

	};

	// A closed arrowhead at a dimension line's end, pointing out along it, the same size on screen at
	// any distance.
	const arrowhead = ( at, outward ) => {

		const holder = new Group();
		holder.position.copy( at );
		holder.quaternion.setFromUnitVectors( Y_AXIS, outward.lengthSq() > 1e-8 ? outward.clone().normalize() : Y_AXIS );
		const cone = new ConeGeometry( 0.26, 1, 12 );
		cone.translate( 0, - 0.5, 0 );
		const head = new Mesh( cone, solid );
		head.renderOrder = DRAWN_LAST;
		head.userData.dimensionArrow = true;
		holder.add( head );
		group.add( holder );
		parts.scaled.push( { object: holder, px: ARROW_PX } );

	};

	// A dimension line's two ends: ticks (architectural, as always) or closed arrows (ends: 'arrows').
	const ends = ( a2, b2, along, side ) => {

		if ( params.ends === 'arrows' ) {

			arrowhead( a2, a2.clone().sub( b2 ) );
			arrowhead( b2, b2.clone().sub( a2 ) );
			return;

		}

		tick( a2, along, side );
		tick( b2, along, side );

	};

	// along: the dimension line's ends, which a label in plan view is turned to run along.
	const label = ( at, text, className, align = 'center', along = null ) => {

		parts.labels.push( { at: at.clone(), text, className, align, along: along && along.map( p => p.clone() ) } );
		pick( { type: 'label', index: parts.labels.length - 1 } );

	};

	if ( params.type === 'dimension' ) {

		const [ a, b ] = params.points;
		if ( params.vertical ) {

			const [ low, high ] = a[ 2 ] <= b[ 2 ] ? [ a, b ] : [ b, a ];
			const foot = toLocal( [ high[ 0 ], high[ 1 ], low[ 2 ] ] );
			const top = toLocal( high );
			const bottom = toLocal( low );
			line( foot, top );
			if ( foot.distanceTo( bottom ) > 0.01 ) line( bottom, foot, thin );
			const along = Y_AXIS.clone();
			const side = foot.distanceTo( bottom ) > 0.01 ? bottom.clone().sub( foot ).normalize() : X_AXIS.clone();
			tick( foot, along, side );
			tick( top, along, side );
			label( foot.clone().lerp( top, 0.5 ), formatLength( measure( params ), precision ), 'dimension height' );

		} else if ( params.axis ) {

			// A linear dimension: its line runs east-west (or north-south) `offset` north (or east) of
			// A and B's middle, with extension lines square to it from each point.
			const k = params.axis === 'east' ? 0 : 1;
			const across = 1 - k;
			const at = ( a[ across ] + b[ across ] ) / 2 + params.offset;
			const onLine = p => {

				const q = [ ...p ];
				q[ across ] = at;
				return q;

			};
			const a2 = toLocal( onLine( a ) );
			const b2 = toLocal( onLine( b ) );
			line( a2, b2 );
			for ( const p of [ a, b ] ) {

				const d = at - p[ across ];
				if ( Math.abs( d ) <= 0.01 ) continue;
				const q = [ ...p ];
				q[ across ] = at + Math.sign( d ) * Math.min( 0.5, Math.abs( d ) * 0.2 );
				line( toLocal( p ), toLocal( q ), thin, false );

			}

			const along = toLocal( k === 0 ? [ 1, 0, 0 ] : [ 0, 1, 0 ] );
			const side = toLocal( k === 0 ? [ 0, 1, 0 ] : [ 1, 0, 0 ] );
			ends( a2, b2, along, side );
			label( a2.clone().lerp( b2, 0.5 ), formatLength( measure( params ), precision ), 'dimension', 'center', [ a2, b2 ] );

		} else {

			const de = b[ 0 ] - a[ 0 ];
			const dn = b[ 1 ] - a[ 1 ];
			const length = Math.hypot( de, dn ) || 1;
			const left = [ - dn / length, de / length ];
			const off = params.offset;
			const at = p => toLocal( [ p[ 0 ] + left[ 0 ] * off, p[ 1 ] + left[ 1 ] * off, p[ 2 ] ] );
			const a2 = at( a );
			const b2 = at( b );
			line( a2, b2 );
			if ( Math.abs( off ) > 0.01 ) {

				// Extension lines from the points to a little past the dimension line.
				const past = Math.sign( off ) * Math.min( 0.5, Math.abs( off ) * 0.2 );
				const beyond = p => toLocal( [ p[ 0 ] + left[ 0 ] * ( off + past ), p[ 1 ] + left[ 1 ] * ( off + past ), p[ 2 ] ] );
				line( toLocal( a ), beyond( a ), thin, false );
				line( toLocal( b ), beyond( b ), thin, false );

			}

			const along = b2.clone().sub( a2 ).normalize();
			if ( along.lengthSq() === 0 ) along.copy( X_AXIS );
			const side = toLocal( [ left[ 0 ], left[ 1 ], 0 ] );
			ends( a2, b2, along, side );
			label( a2.clone().lerp( b2, 0.5 ), formatLength( measure( params ), precision ), 'dimension', 'center', [ a2, b2 ] );

		}

	} else if ( isDrafting( params.type ) ) {

		// Its lines at their points' heights, in its weight, solid or dashed (the dashes sized to the
		// screen each frame, as the ticks are), each stretch clickable.
		const dashed = params.style === 'dashed';
		const stroke = new LineMaterial( { color: colour, linewidth: WEIGHT_PX[ params.weight ] ?? WEIGHT_PX.medium, transparent: true, depthTest: false, depthWrite: false, dashed } );
		parts.materials.push( stroke );
		const shapes = draftedLines( params );
		for ( const { points, closed } of shapes ) {

			const list = ( closed ? [ ...points, points[ 0 ] ] : points ).map( p => toLocal( p ) );
			const geometry = new LineGeometry().setPositions( list.flatMap( v => [ v.x, v.y, v.z ] ) );
			const object = new Line2( geometry, stroke );
			object.renderOrder = DRAWN_LAST;
			if ( dashed ) object.computeLineDistances();
			group.add( object );
			parts.lines.push( object );
			for ( let i = 1; i < list.length; i ++ ) if ( list[ i ].distanceToSquared( list[ i - 1 ] ) > 1e-8 ) pick( { type: 'segment', a: list[ i - 1 ], b: list[ i ] } );

		}

		if ( dashed ) {

			const all = shapes.flatMap( s => s.points );
			parts.dashes.push( { material: stroke, at: toLocal( all.reduce( ( m, p ) => m.map( ( v, k ) => v + p[ k ] / all.length ), [ 0, 0, 0 ] ) ) } );

		}
		if ( params.label && shapes.length ) {

			const { points, closed } = shapes[ 0 ];
			if ( params.type === 'circle' ) label( toLocal( params.points[ 0 ] ), draftingLabel( params, precision ), 'drafting' );
			else if ( params.type === 'arc' ) {

				// Inside its bulge, halfway from its middle to the middle of its chord, clear of the dot
				// on its middle point.
				const middle = points[ Math.floor( points.length / 2 ) ];
				const [ a, c ] = [ points[ 0 ], points.at( - 1 ) ];
				label( toLocal( middle.map( ( v, k ) => ( v + ( a[ k ] + c[ k ] ) / 2 ) / 2 ) ), draftingLabel( params, precision ), 'drafting' );

			} else if ( closed ) {

				// In the middle of a closed one (its corners' middle).
				const middle = points.reduce( ( m, p ) => [ m[ 0 ] + p[ 0 ] / points.length, m[ 1 ] + p[ 1 ] / points.length, m[ 2 ] + p[ 2 ] / points.length ], [ 0, 0, 0 ] );
				label( toLocal( middle ), draftingLabel( params, precision ), 'drafting' );

			} else {

				// Halfway along an open one, along the stretch it's on in plan view.
				const half = measureDrafting( params ).length / 2;
				let gone = 0;
				for ( let i = 1; i < points.length; i ++ ) {

					const [ a, b ] = [ points[ i - 1 ], points[ i ] ];
					const run = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
					if ( gone + run < half - 1e-9 && i < points.length - 1 ) {

						gone += run;
						continue;

					}

					const t = run > 1e-9 ? Math.min( 1, ( half - gone ) / run ) : 0;
					const [ a3, b3 ] = [ toLocal( a ), toLocal( b ) ];
					label( a3.clone().lerp( b3, t ), draftingLabel( params, precision ), 'drafting', 'center', run > 1e-6 ? [ a3, b3 ] : null );
					break;

				}

			}

		}

	} else if ( params.type === 'arrow' ) {

		const [ tip, end ] = params.points.map( p => toLocal( p ) );
		line( end, tip );
		const holder = new Group();
		holder.position.copy( tip );
		const dir = tip.clone().sub( end );
		holder.quaternion.setFromUnitVectors( Y_AXIS, dir.lengthSq() > 1e-8 ? dir.normalize() : Y_AXIS );
		// The cone's tip at the holder's origin, its base back along the line.
		const cone = new ConeGeometry( 0.32, 1, 14 );
		cone.translate( 0, - 0.5, 0 );
		const head = new Mesh( cone, solid );
		head.renderOrder = DRAWN_LAST;
		holder.add( head );
		group.add( holder );
		parts.scaled.push( { object: holder, px: HEAD_PX } );
		if ( params.text ) label( end, params.text, 'arrow' );

	} else {

		const spot = toLocal( params.points[ 0 ] );
		const dot = new Mesh( new SphereGeometry( 0.5, 12, 8 ), solid );
		dot.position.copy( spot );
		dot.renderOrder = DRAWN_LAST;
		group.add( dot );
		parts.scaled.push( { object: dot, px: DOT_PX } );
		label( spot, params.text || 'Note', 'note', 'above' );

	}

	return group;

}

// --- setting up ----------------------------------------------------------------------------

export function setUpMarkups( { camera, canvas, models, sidebar, layout, getGround, onUpdate, toast, snaps = null, layers = null } ) {

	const history = sidebar.history;
	const raycaster = new Raycaster();
	// content (the built group) -> its label elements; entries drawn last frame.
	const drawn = new Map(); // entry -> { content, elements: [ { element, width, height } ] }
	const root = document.createElement( 'div' );
	root.className = 'markup-labels';
	document.getElementById( 'app' ).after( root );

	registerKind( MARKUP, {
		label: 'Markup',
		layer: 'Markups',
		build: buildMarkup,
		normalize: normalizeMarkup,
		save: saveMarkup,
		snap: 'median',
		// Snapped (pasted, or made without heights), its origin goes on the ground just there.
		snapRect: () => ( { width: 0.5, length: 0.5 } ),
		solid: false,
		pasted: params => {

			// Pinned to items where it was copied from, not where it's pasted.
			delete params.attach;
			// Its origin goes on the ground where it's pasted, so its lowest point sits there and the
			// rest keep their heights above it (not below the ground, from a first point up on an item).
			const low = Math.min( ...params.points.map( pt => pt[ 2 ] ) );
			if ( Number.isFinite( low ) && low !== 0 ) params.points = params.points.map( pt => [ pt[ 0 ], pt[ 1 ], round( pt[ 2 ] - low ) ] );
			return params;

		},
		fields: [
			{ key: 'text', label: 'text', type: 'text', when: p => p.type !== 'dimension' && ! isDrafting( p.type ) },
			{ key: 'colour', label: 'colour', options: COLOUR_NAMES },
			// A drafted line's weight and style, whether a polyline is closed (a polygon) and whether
			// its figure is written on it. One undo step each.
			{ key: 'weight', label: 'line weight', options: WEIGHT_NAMES, get: p => p.weight ?? 'medium', patch: value => ( { weight: value === 'medium' ? undefined : value } ), undoable: true, when: p => isDrafting( p.type ) },
			{ key: 'style', label: 'line style', options: STYLE_NAMES, get: p => p.style ?? 'solid', patch: value => ( { style: value === 'dashed' ? 'dashed' : undefined } ), undoable: true, when: p => isDrafting( p.type ) },
			{ key: 'closed', label: 'closed (a polygon)', type: 'boolean', get: p => p.closed === true, patch: on => ( { closed: on ? true : undefined } ), undoable: true, when: p => p.type === 'polyline' && p.points.length > 2 },
			{ key: 'label', label: p => `show its ${ p.type === 'rectangle' ? 'sides' : p.type === 'circle' ? 'radius' : p.closed ? 'area' : 'length' }`, type: 'boolean', get: p => p.label === true, patch: on => ( { label: on ? true : undefined } ), undoable: true, when: p => isDrafting( p.type ) },
			{ key: 'offset', label: 'offset (m)', step: 0.1, min: - MAX_OFFSET, max: MAX_OFFSET, when: p => p.type === 'dimension' && ! p.vertical },
			// What it measures, and how: aligned (along A -> B) or linear (only east-west or
			// north-south, AutoCAD's DIMLINEAR); and its ends: architectural ticks or closed arrows. One
			// undo step each.
			{ key: 'axis', label: p => p.type === 'dimension' ? `measures ${ formatLength( measure( p ), precision ) }` : 'measures', options: MEASURES, get: p => p.axis ?? 'aligned', patch: value => ( { axis: value === 'aligned' ? undefined : value } ), undoable: true, when: p => p.type === 'dimension' && ! p.vertical },
			{ key: 'ends', label: 'ends', options: ENDS, get: p => p.ends ?? 'ticks', patch: value => ( { ends: value === 'arrows' ? 'arrows' : undefined } ), undoable: true, when: p => p.type === 'dimension' },
		],
		readouts: [
			// A dimension's figure is beside how it measures, among the fields; a height's is here.
			{ label: 'measures', get: entry => entry.params.type === 'dimension' && entry.params.vertical ? formatLength( measure( entry.params ), precision ) : '' },
			// A drafted one's length (round it, closed), area, sides and radius, on plan.
			{ label: 'length', get: entry => isDrafting( entry.params.type ) ? formatLength( measureDrafting( entry.params ).length, precision ) : '' },
			{ label: 'area', get: entry => {

				const m = measureDrafting( entry.params );
				return m?.area != null ? formatArea( m.area, precision ) : '';

			} },
			{ label: 'sides', get: entry => entry.params.type === 'rectangle' ? draftingLabel( entry.params, precision ) : '' },
			{ label: 'radius', get: entry => {

				const m = measureDrafting( entry.params );
				return m?.radius != null ? formatLength( m.radius, precision ) : '';

			} },
			{ label: 'pinned to', get: entry => pinnedTo( entry ) },
		],
		resize: {
			shape: 'points',
			// Always as many points, but a polyline's: a plus between two to add one, a double-click
			// on one to take it out (handles.js).
			fixed: params => params.type !== 'polyline',
			// A dot dragged lands on an object snap near the pointer (snap-view.js).
			snaps: true,
			live: true,
			// The handles' line through the dots only where it's the markup's own (not an arc's
			// three points, a circle's radius or a rectangle's diagonal).
			path: params => ! [ 'arc', 'circle', 'rectangle' ].includes( params.type ) && ! params.closed,
			points: params => params.points.map( ( [ e, n ] ) => [ e, n ] ),
			withPoints: ( params, list, { moved = - 1, inserted = - 1, removed = - 1 } = {} ) => {

				// Each point's height and pin, with one added halfway between two (or taken out).
				let ups = params.points.map( p => p[ 2 ] );
				let pins = params.attach ? [ ...params.attach ] : null;
				if ( inserted >= 0 ) {

					ups.splice( inserted + 1, 0, ( ups[ inserted ] + ( ups[ inserted + 1 ] ?? ups[ inserted ] ) ) / 2 );
					pins?.splice( inserted + 1, 0, null );

				} else if ( removed >= 0 ) {

					ups = ups.filter( ( _, i ) => i !== removed );
					pins = pins?.filter( ( _, i ) => i !== removed ) ?? null;

				}

				const out = { ...params, points: list.map( ( [ e, n ], i ) => [ e, n, ups[ i ] ?? 0 ] ), attach: pins && pins.some( Boolean ) ? pins : undefined };
				// A point dragged off the item it was pinned to lets go of it.
				if ( out.attach && moved >= 0 ) out.attach = out.attach.map( ( a, i ) => i === moved ? null : a );
				return out;

			},
			heights: entry => entry.params.points.map( p => p[ 2 ] ),
			label: params => params.type === 'dimension' ? formatLength( measure( params ), precision ) : isDrafting( params.type ) ? draftingLabel( params, precision ) : markupName( params ),
		},
	} );

	const markups = () => models.entries.filter( entry => entry.kind === MARKUP );

	function pinnedTo( entry ) {

		const names = ( entry.params.attach ?? [] ).filter( Boolean ).map( a => byId( a.item )?.state.name ).filter( Boolean );
		return [ ...new Set( names ) ].join( ', ' );

	}

	// --- items by id, for what's pinned ------------------------------------------------------

	let ids = null;
	const byId = id => {

		if ( ! ids ) ids = new Map( models.entries.filter( e => e.id ).map( e => [ e.id, e ] ) );
		return ids.get( id ) ?? null;

	};
	for ( const type of [ 'add', 'remove', 'id' ] ) models.addEventListener( type, () => {

		ids = null;

	} );

	// --- drawing: picking points -----------------------------------------------------------

	// What's under the pointer: the ground or a placed item (not a markup), as a point on the site
	// with what it's pinned to, if it's on an item: { east, north, up, attach }.
	function pointAt( x, y ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( [ ...getGround(), models.group ], true ).find( h => {

			if ( ! h.object.isMesh || ! visible( h.object ) || ! passesHitFilters( h ) ) return false;
			const entry = models.entryFor( h.object );
			return ! entry || ( entry.kind !== MARKUP && ! entry.placing );

		} );
		if ( ! hit ) return null;
		const { east, north, up } = localToEnu( hit.point );
		const entry = models.entryFor( hit.object );
		// Pinned only to what's saved with the layout (not models from config.js).
		const attach = entry && ! entry.inConfig && ! entry.driving ? { entry, at: entry.pivot.worldToLocal( hit.point.clone() ).toArray().map( v => round( v, 3 ) ) } : null;
		return { east: round( east ), north: round( north ), up: round( up ), attach };

	}

	// The point a press or a move picks: snapped (snap-view.js) to a corner, a middle, a crossing...
	// near the pointer, pinned to the item it's on, or else what's under the pointer. from: the last
	// point picked, for a perpendicular to a side from it.
	function pickPoint( e, from = null ) {

		const point = pointAt( e.clientX, e.clientY );
		const snapped = snaps?.snap( e, { from, at: point } );
		if ( ! snapped ) return point;
		const entry = snapped.entry;
		const world = enuToLocal( snapped.east, snapped.north, snapped.up );
		// Pinned only to what's saved with the layout (not models from config.js), and not to a markup.
		const attach = entry && entry.kind !== MARKUP && ! entry.inConfig && ! entry.driving ? { entry, at: entry.pivot.worldToLocal( world ).toArray().map( v => round( v, 3 ) ) } : null;
		return { east: snapped.east, north: snapped.north, up: snapped.up, attach };

	}

	// Where markup points are on the site: [ { east, north, up } ].
	function sitePoints( entry ) {

		const { east, north, up, heading } = entry.state;
		const rad = heading * Math.PI / 180;
		const cos = Math.cos( rad );
		const sin = Math.sin( rad );
		return entry.params.points.map( ( [ e, n, u ] ) => ( { east: east + e * cos + n * sin, north: north - e * sin + n * cos, up: up + u } ) );

	}

	// Put a markup's points at these places on the site (and anything else in `params`): its
	// origin goes to their middle on plan, at the first one's height, facing north.
	function placeAt( entry, points, params = {} ) {

		const east = round( ( Math.min( ...points.map( p => p.east ) ) + Math.max( ...points.map( p => p.east ) ) ) / 2 );
		const north = round( ( Math.min( ...points.map( p => p.north ) ) + Math.max( ...points.map( p => p.north ) ) ) / 2 );
		const up = round( points[ 0 ].up );
		Object.assign( entry.state, { east, north, up, heading: 0, snap: false } );
		// To the millimetre, so a point snapped to a corner is on the corner.
		models.setParams( entry, { ...params, points: points.map( p => [ round( p.east - east, 3 ), round( p.north - north, 3 ), round( p.up - up, 3 ) ] ) } );

	}

	// The markup being drawn: { type, vertical, points: [ site points ], entry, pending, cursor }.
	let draft = null;
	// Set while a finished markup ends the tool (sidebar.cancelDrawing calls onCancel).
	let finishing = false;

	const tools = {};
	for ( const [ key, name, hint, title ] of [
		[ 'dimension', 'Dimension', 'Measure between two points', 'Click a point, then another, then where the dimension line goes: square off them it\'s aligned and shows the distance on plan; above, below or beside them it\'s linear (DIMLINEAR) and shows only the east-west or north-south distance. Shift squares it to north or east; Alt on the second click measures height instead. Points snap to corners and middles (F3), and follow the item if it moves. Esc cancels' ],
		[ 'height', 'Height', 'Measure how much higher', 'Click a low point and a high one (on an item, the ground, a pile): it shows the difference in height. Esc cancels' ],
		[ 'arrow', 'Arrow', 'Point something out', 'Click what to point at (the arrowhead goes there), then where the words go, and type them. Esc cancels' ],
		[ 'note', 'Note', 'Pin a note to a spot', 'Click a spot and type the note; pick red for a hazard, amber for caution or blue for information. Double-click a note (or Text on its toolbar) to change it' ],
		[ 'line', 'Line', 'Draw a straight line', 'Click one end, then the other. Shift squares it to north or east. Its colour, weight, solid or dashed and its length are in the P panel. Points snap to corners and middles (F3). Esc cancels' ],
		[ 'polyline', 'Polyline', 'Draw lines point to point', 'Click its points; Enter or a double-click finishes it, and a click on the first point closes it into a polygon (its area in the P panel). Backspace takes the last point back, Shift squares the next one to north or east. Esc cancels' ],
		[ 'arc', 'Arc', 'Draw an arc through three points', 'Click its start, a point on it, then its end (AutoCAD\'s three-point arc). Esc cancels' ],
		[ 'circle', 'Circle', 'Draw a circle', 'Click its centre, then a point on it. Its radius, round it and area are in the P panel. Esc cancels' ],
		[ 'rectangle', 'Rectangle', 'Draw a rectangle', 'Click a corner, then the opposite one: its sides run east-west and north-south. Its sides and area are in the P panel. Esc cancels' ],
	] ) {

		tools[ key ] = sidebar.addTool( {
			name,
			hint,
			title,
			icon: ICONS[ key ],
			mode: 'custom',
			markup: key,
			snaps: true,
			onStart: () => start( key ),
			onPress: e => press( e ),
			onMove: e => move( e ),
			onCancel: () => cancel(),
			legend: ( { click, mouse } ) => legend( key, click, mouse ),
		} );

	}

	// What the Controls panel (legend.js) says while a markup is drawn, step by step.
	function legend( key, click, mouse ) {

		const step = draft?.points.length ?? 0;
		const tap = [ `~${ click }` ];
		if ( isDrafting( key ) ) return draftingLegend( key, step, tap, mouse );
		const rows = key === 'note' ? [ [ tap, 'A spot: pin the note there, then type it' ] ]
			: key === 'arrow' ? [ [ tap, step ? 'Where the words go, then type them' : 'What to point at: the arrowhead goes there' ] ]
				: key === 'height' ? [ [ tap, step ? 'The second point, higher or lower' : 'The first point (on the ground or an item)' ] ]
					: step === 0 ? [ [ tap, 'The first point (on the ground or an item)' ] ]
						: step === 1 ? [ [ tap, 'The second point' ], [ [ 'Shift' ], 'Square it to north or east' ], [ [ 'Alt', '+', `~${ click }` ], 'Measure the height instead' ] ]
							: [ [ tap, 'Where the dimension line goes' ] ];
		return { title: `New ${ key === 'height' ? 'height dimension' : key }`, rows: [
			...rows,
			[ [ 'Esc' ], 'Cancel' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			[ [ 'W', 'A', 'S', 'D' ], 'Move' ],
		], note: 'Points snap to corners and middles (F3), and follow an item that moves.' };

	}

	// The same for a drafted shape, with what it comes to so far (a polyline's length, or its area
	// once it closes).
	function draftingLegend( key, step, tap, mouse ) {

		const first = 'The first point (on the ground or an item)';
		const square = [ [ 'Shift' ], 'Square it to north or east' ];
		const rows = key === 'line' ? ( step ? [ [ tap, 'The other end' ], square ] : [ [ tap, first ] ] )
			: key === 'arc' ? [ [ tap, step === 0 ? 'Where the arc starts' : step === 1 ? 'A point on the arc' : 'Where it ends' ] ]
				: key === 'circle' ? [ [ tap, step ? 'A point on the circle: its radius' : 'Its centre' ] ]
					: key === 'rectangle' ? [ [ tap, step ? 'The opposite corner' : 'A corner' ] ]
						: step === 0 ? [ [ tap, first ] ] : [
							[ tap, 'The next point' ],
							square,
							...step > 1 ? [ [ [ 'Enter' ], 'Finish it' ], [ [ mouse ? '~Double-click' : '~Double-tap' ], 'Finish it there' ] ] : [],
							...step > 2 ? [ [ tap, 'The first point: close it' ] ] : [],
							[ [ 'Backspace' ], 'Take the last point back' ],
						];
		const params = draft?.entry?.params;
		const so = params && step > 0 ? draftingLabel( params, precision ) : '';
		return { title: `New ${ key }${ so ? `: ${ so }` : '' }`, rows: [
			...rows,
			[ [ 'Esc' ], 'Cancel' ],
			...mouse ? [ [ [ '~Right-drag' ], 'Look around' ] ] : [],
			[ [ 'W', 'A', 'S', 'D' ], 'Move' ],
		], note: 'Points snap to corners and middles (F3), and follow an item that moves.' };

	}

	function start( key ) {

		draft = { type: key === 'height' ? 'dimension' : key, vertical: key === 'height', points: [], entry: null, pending: null };
		document.body.classList.add( 'markup-drawing' );

	}

	function cancel() {

		snaps?.clear();
		document.body.classList.remove( 'markup-drawing' );
		const was = draft;
		draft = null;
		if ( finishing || ! was ) return;
		was.cancelled = true;
		if ( was.entry ) models.remove( was.entry );

	}

	// The first click makes the markup (following the pointer until it's finished), so it's drawn
	// with its label while the rest are picked.
	async function begin( d, point ) {

		d.points.push( point );
		const name = markupName( { type: d.type, vertical: d.vertical } );
		const count = pointCount( d.type );
		// On a drawing layer of your own (the current one, layers.js), by layer; else its type's colour.
		// A drafted one's figure is written on it while it's drawn (what it comes to so far).
		const params = { type: d.type, vertical: d.vertical, colour: models.currentLayer ? BY_LAYER : DEFAULT_COLOUR[ d.type ], text: '', points: Array( count ).fill( [ 0, 0, 0 ] ), label: isDrafting( d.type ) || undefined };
		d.pending = models.load( { kind: MARKUP, name, params, east: point.east, north: point.north, up: point.up, heading: 0, placing: true } );
		const entry = await d.pending;
		if ( d.cancelled ) {

			models.remove( entry );
			return null;

		}

		d.entry = entry;
		follow( d );
		return entry;

	}

	// Draw the draft as far as it's picked, the next point at the pointer.
	function follow( d, e = null ) {

		if ( ! d.entry ) return;
		const count = pointCount( d.type );
		const cursor = d.cursor ?? d.points[ d.points.length - 1 ];
		const points = [ ...d.points ];
		if ( d.type === 'polyline' ) {

			// The next point at the pointer, or, on the first point, closed.
			const closing = d.closing = points.length > 2 && closesAt( d, e );
			if ( ! closing ) points.push( nextPoint( d, cursor, e?.shiftKey ) );
			placeAt( d.entry, points, { closed: closing || undefined } );
			return;

		}

		// Its line where the pointer is: square off A -> B aligned, above or beside linear.
		let line = { axis: null, offset: 0 };
		if ( d.type === 'dimension' && points.length === 2 && ! d.vertical ) line = dimensionLine( points[ 0 ], points[ 1 ], cursor );
		else while ( points.length < count ) points.push( nextPoint( d, cursor, e?.shiftKey ) );
		// Alt on the second point makes it a height dimension.
		const vertical = d.points.length === 1 ? d.vertical || !! e?.altKey : d.vertical;
		placeAt( d.entry, points, d.type === 'dimension' ? { offset: round( line.offset ), vertical, axis: line.axis ?? undefined } : {} );

	}

	// The point a perpendicular snap is from: the last one picked, while the next is a point of the
	// markup (not a dimension's line).
	function fromPoint( d ) {

		if ( d.type === 'polyline' || d.type === 'arc' ) return d.points.at( - 1 ) ?? null;
		return d.points.length === 1 ? d.points[ 0 ] : null;

	}

	// The second point of a dimension or a line at the pointer, or a polyline's next: squared to the
	// last with Shift.
	function nextPoint( d, cursor, shift ) {

		const squares = d.type === 'polyline' ? d.points.length > 0 : ( d.type === 'dimension' || d.type === 'line' ) && d.points.length === 1;
		return squares && shift ? squareTo( d.points.at( - 1 ), cursor ) : cursor;

	}

	// Whether the pointer (a pointer event's) is on a polyline's first point on screen, with two
	// more clicked after it: a click there closes it.
	function closesAt( d, e ) {

		if ( ! e || d.points.length < 3 ) return false;
		const rect = canvas.getBoundingClientRect();
		const [ first ] = d.points;
		_v.copy( enuToLocal( first.east, first.north, first.up ) ).project( camera );
		if ( _v.z > 1 ) return false;
		const x = rect.left + ( _v.x + 1 ) / 2 * rect.width;
		const y = rect.top + ( 1 - _v.y ) / 2 * rect.height;
		return Math.hypot( x - e.clientX, y - e.clientY ) <= CLOSE_PX;

	}

	function move( e ) {

		const d = draft;
		if ( ! d ) return;
		// Before the first click too, so the marker shows where it will land.
		const point = pickPoint( e, fromPoint( d ) );
		if ( ! point || ! d.entry ) return;
		d.cursor = point;
		follow( d, e );

	}

	async function press( e ) {

		// Not a press the page acts on (focus moving off the note being typed, say).
		e.preventDefault();
		const d = draft;
		if ( ! d || d.pending && ! d.entry ) return;
		const point = pickPoint( e, fromPoint( d ) );
		if ( ! point ) return;
		if ( d.points.length === 0 ) {

			d.click = { x: e.clientX, y: e.clientY, time: performance.now() };
			if ( ! await begin( d, point ) ) return;
			if ( d.type === 'note' ) typeWords( d );

			return;

		}

		if ( isDrafting( d.type ) ) {

			pressDrafting( d, point, e );
			return;

		}

		if ( d.type === 'dimension' && d.points.length === 1 ) {

			const b = nextPoint( d, point, e.shiftKey );
			// Squared, the point isn't on what was under the pointer any more.
			if ( b !== point ) b.attach = null;
			const vertical = d.vertical || e.altKey;
			const a = d.points[ 0 ];
			if ( vertical ? Math.abs( b.up - a.up ) < 0.01 : Math.hypot( b.east - a.east, b.north - a.north ) < MIN_LENGTH ) {

				toast( vertical ? 'Click a point higher or lower than the first' : 'Click a second point away from the first' );
				return;

			}

			d.vertical = vertical;
			d.points.push( b );
			d.cursor = b;
			follow( d, e );
			// A height dimension is done; a dimension's line goes where the next click is.
			if ( vertical ) done( d );
			return;

		}

		if ( d.type === 'dimension' ) {

			d.cursor = point;
			follow( d, e );
			done( d );
			return;

		}

		// An arrow: where the words go, away from its tip.
		const tip = d.points[ 0 ];
		if ( Math.hypot( point.east - tip.east, point.north - tip.north, ( point.up ?? 0 ) - ( tip.up ?? 0 ) ) < MIN_LENGTH ) {

			toast( 'Click where the words go, away from the tip' );
			return;

		}

		d.points.push( point );
		d.cursor = point;
		follow( d, e );
		typeWords( d );

	}

	// A drafted shape's second click on: a line's other end, a circle's radius or a rectangle's
	// opposite corner finishes it; an arc's second is a point on it and its third its end; a
	// polyline's are points until a double-click, or a click on its first point, which closes it.
	function pressDrafting( d, point, e ) {

		const now = performance.now();
		const click = d.click;
		d.click = { x: e.clientX, y: e.clientY, time: now };
		if ( d.type === 'polyline' ) {

			if ( closesAt( d, e ) ) {

				d.closing = true;
				finishPolyline( d );
				return;

			}

			// The second click of a double-click finishes it where the first put its last point.
			if ( click && now - click.time < DOUBLE_CLICK && Math.hypot( e.clientX - click.x, e.clientY - click.y ) < DOUBLE_PX ) {

				d.click = null;
				finishPolyline( d );
				return;

			}

		}

		const next = nextPoint( d, point, e.shiftKey );
		// Squared, the point isn't on what was under the pointer any more.
		if ( next !== point ) next.attach = null;
		const last = d.points.at( - 1 );
		if ( Math.hypot( next.east - last.east, next.north - last.north ) < MIN_LENGTH ) {

			// A polyline's second click on its last point is a double-click done slowly: nothing.
			if ( d.type !== 'polyline' ) toast( d.type === 'circle' ? 'Click a point on the circle, away from its centre' : 'Click a point away from the last one' );
			return;

		}

		if ( d.type === 'arc' && d.points.length === 2 && ! arcThrough( ...[ ...d.points, next ].map( p => [ p.east, p.north ] ) ) ) {

			toast( 'Click where the arc ends, off the line through its first two points' );
			return;

		}

		if ( d.type === 'rectangle' && ( Math.abs( next.east - last.east ) < MIN_LENGTH || Math.abs( next.north - last.north ) < MIN_LENGTH ) ) {

			toast( 'Click the opposite corner, across from the first' );
			return;

		}

		if ( d.type === 'polyline' && d.points.length >= MAX_POINTS ) {

			finishPolyline( d );
			return;

		}

		d.points.push( next );
		d.cursor = next;
		follow( d, e );
		if ( d.type !== 'polyline' && d.points.length === pointCount( d.type ) ) done( d );

	}

	// Finish a polyline being drawn (Enter, a double-click, or a click on its first point, which
	// closes it): at least two points, else it says so.
	function finishPolyline( d ) {

		if ( d.points.length < 2 || ! d.entry ) {

			toast( 'Click at least two points, then Enter' );
			return;

		}

		done( d );

	}

	// While a polyline is drawn: Enter finishes it, Backspace (or Delete) takes its last point back
	// (the first too, starting it again).
	window.addEventListener( 'keydown', e => {

		const d = draft;
		if ( d?.type !== 'polyline' || isTyping( e ) || e.ctrlKey || e.metaKey || e.altKey ) return;
		if ( e.code === 'Enter' || e.code === 'NumpadEnter' ) {

			e.preventDefault();
			finishPolyline( d );

		} else if ( e.code === 'Backspace' || e.code === 'Delete' ) {

			e.preventDefault();
			if ( d.points.length > 1 ) {

				d.points.pop();
				d.click = null;
				follow( d );

			} else if ( d.entry ) {

				models.remove( d.entry );
				Object.assign( d, { points: [], entry: null, pending: null, click: null } );

			}

		}

	} );

	// An arrow or a note drawn: the tool ends, and its words are typed. It's put down when they are,
	// pinned to what its points were picked on.
	function typeWords( d ) {

		picks.set( d.entry, d.points.map( p => p.attach ) );
		finishTool();
		editText( d.entry, { creating: true } );

	}

	// End the tool, keeping the markup.
	function finishTool() {

		finishing = true;
		sidebar.cancelDrawing();
		finishing = false;

	}

	// Put down the markup as drawn: pinned to what its points were picked on, saved, an undo step,
	// and selected.
	function done( d, { select = true } = {} ) {

		if ( draft === d ) finishTool();
		const entry = d.entry;
		if ( ! entry || ! models.entries.includes( entry ) ) return null;
		const attach = d.points.map( p => p.attach ? { item: models.idOf( p.attach.entry ), at: p.attach.at } : null );
		const params = { ...entry.params, attach: attach.some( Boolean ) ? attach : undefined };
		if ( d.type === 'dimension' && ! d.vertical && d.points.length === 2 ) {

			const line = dimensionLine( d.points[ 0 ], d.points[ 1 ], d.cursor ?? d.points[ 1 ] );
			params.offset = round( line.offset );
			params.axis = line.axis ?? undefined;

		}
		// A drafted one's figure was written on it while it was drawn; it's the P panel's to show now.
		// A polyline is as many points as were clicked, closed if the last click was on its first.
		if ( isDrafting( d.type ) ) params.label = undefined;
		if ( d.type === 'polyline' ) params.closed = d.closing && d.points.length > 2 ? true : undefined;
		entry.placing = false;
		entry.state.name = entry.pivot.name = markupName( params );
		placeAt( entry, d.type === 'polyline' ? d.points : d.points.slice( 0, pointCount( d.type ) ), params );
		recordAdded( [ entry ] );
		if ( select ) sidebar.select( entry );
		return entry;

	}

	// --- undo steps ----------------------------------------------------------------------------

	// Adding markups (one, or several in one go): undone, they're taken away; redone, they're loaded
	// again as they were.
	function recordAdded( list, label = `add ${ list[ 0 ].state.name.toLowerCase() }` ) {

		let current = [ ...list ];
		let configs = null;
		history.push( {
			label,
			undo() {

				const now = current.map( e => history.resolve( e ) ).filter( Boolean );
				if ( ! now.length ) return;
				configs = now.map( e => models.toConfig( e ) );
				current = now;
				if ( sidebar.getSelection().some( e => now.includes( e ) ) ) sidebar.deselect();
				for ( const e of now ) models.remove( e );

			},
			async redo() {

				if ( ! configs ) return;
				const epoch = history.epoch;
				const loaded = await Promise.all( configs.map( config => models.load( config ) ) );
				if ( history.epoch !== epoch ) {

					for ( const e of loaded ) models.remove( e );
					return;

				}

				current.forEach( ( e, i ) => history.replace( e, loaded[ i ] ) );
				current = loaded;
				sidebar.select( loaded.at( - 1 ) );

			},
		} );

	}

	// Markups made in one go from points on the site (the Measure tool's Keep, measure-tool.js):
	// specs [ { type, points: [ { east, north, up, attach } ], text, colour, offset, ... } ], pinned to
	// what their points were picked on, as one undo step (label), the last one selected.
	async function add( specs, label ) {

		const entries = [];
		for ( const { points, ...rest } of specs ) {

			// On the current drawing layer (layers.js), as anything drawn is.
			const params = { colour: DEFAULT_COLOUR[ rest.type ], text: '', ...rest };
			const entry = await models.load( { kind: MARKUP, name: markupName( params ), params: { ...params, points: points.map( () => [ 0, 0, 0 ] ) }, east: points[ 0 ].east, north: points[ 0 ].north, up: points[ 0 ].up, heading: 0, ...models.currentLayer ? { layer: models.currentLayer } : {} } );
			const attach = points.map( p => p.attach ? { item: models.idOf( p.attach.entry ), at: p.attach.at } : null );
			placeAt( entry, points, { ...params, attach: attach.some( Boolean ) ? attach : undefined } );
			entries.push( entry );

		}

		if ( ! entries.length ) return entries;
		recordAdded( entries, label );
		sidebar.select( entries.at( - 1 ) );
		return entries;

	}

	function recordEdit( entry, before, after ) {

		const ref = entry;
		const put = params => {

			const e = history.resolve( ref );
			if ( e ) models.setParams( e, params );

		};
		history.push( { label: `edit ${ entry.state.name.toLowerCase() }`, undo: () => put( before ), redo: () => put( after ) } );

	}

	// --- typing an arrow's or a note's words ------------------------------------------------

	const editor = createEditor();
	let editing = null; // { entry, before, creating }

	// Open the editor on a markup's words (and colour). Creating: Esc takes the new markup away;
	// otherwise it puts the words back. Enter (or clicking away) keeps them, as an undo step.
	function editText( entry, { creating = false } = {} ) {

		if ( ! entry || entry.params.type === 'dimension' || isDrafting( entry.params.type ) ) return;
		// Locked in the editor (sidebar.js): its words stay as they are.
		if ( entry.locked && ! creating ) {

			toast( 'Locked: unlock it to change its words' );
			return;

		}

		closeEditor( true );
		const before = { text: entry.params.text, colour: entry.params.colour };
		editing = { entry, before, creating };
		editor.open( {
			text: entry.params.text,
			colour: entry.params.colour,
			placeholder: entry.params.type === 'note' ? 'Note' : 'Label (optional)',
			onInput: ( text, colour ) => {

				if ( models.entries.includes( entry ) ) models.setParams( entry, { text, colour } );

			},
		} );

	}

	function closeEditor( keep ) {

		if ( ! editing ) return;
		const { entry, before, creating } = editing;
		editing = null;
		const value = editor.close();
		if ( ! models.entries.includes( entry ) ) return;
		if ( ! keep ) {

			if ( creating ) models.remove( entry );
			else models.setParams( entry, before );
			return;

		}

		const after = { text: value.text.trim().slice( 0, MAX_TEXT ), colour: value.colour };
		if ( creating ) {

			models.setParams( entry, after );
			done( { type: entry.params.type, entry, points: sitePoints( entry ).map( ( p, i ) => ( { ...p, attach: pinnedPick( entry, i ) } ) ) } );
			return;

		}

		models.setParams( entry, after );
		if ( after.text !== before.text || after.colour !== before.colour ) recordEdit( entry, before, after );

	}

	// While a markup is drawn, its points' pins are kept with the draft; for an arrow or a note, typed
	// after the tool ended, they're kept here.
	const picks = new WeakMap(); // entry -> [ { entry, at } or null ]
	function pinnedPick( entry, i ) {

		return picks.get( entry )?.[ i ] ?? null;

	}

	editor.onDone = keep => closeEditor( keep );

	// --- keeping up: pins, labels and click targets -----------------------------------------

	// Item -> where it was last frame, to tell an item moved from a markup moved off it.
	const seen = new WeakMap();
	const itemKey = item => {

		const { east, north, up, heading, scale } = item.state;
		return `${ east },${ north },${ up },${ heading },${ scale },${ item.parked?.pitch ?? 0 },${ item.parked?.roll ?? 0 }`;

	};

	// A pinned point follows its item when the item moves; a point (or the markup) moved off its item
	// lets go of it. Items that haven't loaded yet (or are deleted) leave their points where they are.
	function followPins( list ) {

		const moved = new Map();
		const movedItem = item => {

			if ( ! moved.has( item ) ) moved.set( item, seen.get( item ) !== itemKey( item ) );
			return moved.get( item );

		};
		for ( const entry of list ) {

			const attach = entry.params.attach;
			if ( ! attach || entry.placing ) continue;
			const points = sitePoints( entry );
			let changed = false;
			const next = attach.map( ( a, i ) => {

				if ( ! a ) return null;
				const item = byId( a.item );
				if ( ! item ) return a;
				item.pivot.updateWorldMatrix( true, false );
				const want = localToEnu( item.pivot.localToWorld( _v.fromArray( a.at ) ) );
				const p = points[ i ];
				if ( Math.hypot( want.east - p.east, want.north - p.north, want.up - p.up ) < 0.02 ) return a;
				changed = true;
				if ( ! movedItem( item ) ) return null;
				points[ i ] = want;
				return a;

			} );
			if ( ! changed ) continue;
			// The markup stays where it is; only its points move.
			models.setParams( entry, { attach: next.some( Boolean ) ? next : undefined, points: points.map( p => framePoint( entry, p ) ) } );

		}

		for ( const entry of models.entries ) if ( entry.id ) seen.set( entry, itemKey( entry ) );

	}

	// A point on the site in a markup's own frame.
	function framePoint( entry, p ) {

		const { east, north, up, heading } = entry.state;
		const rad = heading * Math.PI / 180;
		const de = p.east - east;
		const dn = p.north - north;
		return [ round( de * Math.cos( rad ) - dn * Math.sin( rad ), 3 ), round( de * Math.sin( rad ) + dn * Math.cos( rad ), 3 ), round( p.up - up, 3 ) ];

	}

	// A new or rebuilt markup: its labels made afresh, and only its click targets clickable, in
	// build mode (so walking doesn't bump into them).
	function track( entry ) {

		const content = entry.pivot.children[ 0 ];
		const parts = content?.userData.markup;
		if ( ! parts ) return;
		const old = drawn.get( entry );
		if ( old?.content === content ) return;
		for ( const { element } of old?.elements ?? [] ) element.remove();
		for ( const object of parts.lines ) object.raycast = () => {};
		content.traverse( o => {

			if ( o.isMesh && ! o.userData.markupPick ) o.raycast = () => {};

		} );
		for ( const { mesh } of parts.picks ) {

			const raycast = mesh.raycast;
			mesh.raycast = function ( ray, intersects ) {

				if ( models.buildMode ) raycast.call( this, ray, intersects );

			};

		}

		const colour = colourOf( entry );
		const elements = parts.labels.map( ( { text, className } ) => {

			const element = document.createElement( 'div' );
			element.className = `markup-label ${ className }`;
			element.style.setProperty( '--colour', colour );
			element.textContent = text;
			element.dataset.type = entry.params.type;
			element.dataset.colour = entry.params.colour;
			root.append( element );
			return { element, width: 0, height: 0 };

		} );
		drawn.set( entry, { content, elements } );
		paint( entry );

	}

	// The colour a markup is drawn in: its own, or its drawing layer's when it's by layer.
	function colourOf( entry ) {

		if ( entry.params.colour !== BY_LAYER ) return COLOURS[ entry.params.colour ];
		return layers?.layerColourOf( entry ) ?? NO_LAYER_COLOUR;

	}

	// Its lines and labels in its colour, greyed while its layer (or kind) is locked.
	function paint( entry ) {

		const shown = drawn.get( entry );
		const parts = shown?.content.userData.markup;
		if ( ! parts ) return;
		const colour = colourOf( entry );
		const greyed = !! layers?.isGreyed( entry );
		for ( const material of parts.materials ?? [] ) {

			material.color.set( colour );
			material.opacity = ( material.userData.opacity ??= material.opacity ) * ( greyed ? GREYED : 1 );

		}

		for ( const { element } of shown.elements ) {

			element.style.setProperty( '--colour', colour );
			element.classList.toggle( 'greyed', greyed );

		}

	}

	// The drawing layers changed how some are drawn: their colour or greying (painted again), or the
	// precision lengths are written to (drawn again, their labels with them).
	if ( layers ) {

		precision = layers.precision;
		layers.onDrawingChange( entries => {

			const rewrite = precision !== layers.precision;
			precision = layers.precision;
			for ( const entry of rewrite ? markups() : entries.filter( e => e.kind === MARKUP ) ) {

				if ( rewrite ) models.setParams( entry, {} );
				else paint( entry );

			}

		} );

	}

	models.addEventListener( 'add', ( { entry } ) => {

		if ( entry.kind === MARKUP ) track( entry );

	} );
	models.addEventListener( 'change', ( { entry } ) => {

		if ( entry.kind === MARKUP ) track( entry );

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		const old = drawn.get( entry );
		if ( ! old ) return;
		for ( const { element } of old.elements ) element.remove();
		drawn.delete( entry );
		if ( editing?.entry === entry ) {

			editing = null;
			editor.close();

		}

	} );

	// Metres a pixel covers at a point in the scene.
	function worldPerPixel( point ) {

		return metresPerPixel( camera, point, canvas.clientHeight );

	}

	function place() {

		const rect = canvas.getBoundingClientRect();
		_up.set( 0, 1, 0 ).applyQuaternion( camera.quaternion );
		for ( const [ entry, { content, elements } ] of drawn ) {

			const parts = content.userData.markup;
			const shown = visible( entry.pivot ) && ! entry.pivot.userData.hidden;
			content.updateWorldMatrix( true, false );
			content.getWorldQuaternion( _parent ).invert();

			for ( const { object, px } of parts.scaled ) {

				object.getWorldPosition( _v );
				object.scale.setScalar( px * worldPerPixel( _v ) );

			}

			// Dashes and gaps the same on screen at any distance (as they are at its middle).
			for ( const { material, at } of parts.dashes ) {

				const wpp = worldPerPixel( content.localToWorld( _v.copy( at ) ) );
				material.dashSize = DASH_PX * wpp;
				material.gapSize = GAP_PX * wpp;

			}

			parts.labels.forEach( ( label, i ) => {

				const item = elements[ i ];
				content.localToWorld( _a.copy( label.at ) );
				_v.copy( _a ).project( camera );
				const inView = shown && _v.z < 1 && Math.abs( _v.x ) < 1.2 && Math.abs( _v.y ) < 1.2 && camera.position.distanceTo( _a ) < LABEL_RANGE;
				if ( item.element.hidden !== ! inView ) item.element.hidden = ! inView;
				if ( ! inView ) return;
				if ( item.width === 0 ) {

					item.width = item.element.offsetWidth;
					item.height = item.element.offsetHeight;

				}

				const x = rect.left + ( _v.x + 1 ) / 2 * rect.width;
				const y = rect.top + ( 1 - _v.y ) / 2 * rect.height;
				const above = label.align === 'above';
				// In plan view a dimension's figure runs along its line, as on a drawing, read from the
				// bottom or the right (never upside down); in 3D it faces the screen.
				const turn = label.along && camera.userData.plan ? alongScreen( content, label.along ) : 0;
				item.element.style.transform = `translate( ${ x.toFixed( 1 ) }px, ${ ( above ? y - NOTE_RISE : y ).toFixed( 1 ) }px ) translate( -50%, ${ above ? '-100%' : '-50%' } )${ turn ? ` rotate( ${ turn.toFixed( 1 ) }deg )` : '' }`;

			} );

			for ( const pick of parts.picks ) {

				const { mesh } = pick;
				if ( pick.type === 'segment' ) {

					content.localToWorld( _a.copy( pick.a ) );
					content.localToWorld( _b.copy( pick.b ) );
					const length = _a.distanceTo( _b );
					_v.addVectors( _a, _b ).multiplyScalar( 0.5 );
					const across = PICK_PX * worldPerPixel( _v );
					mesh.position.copy( pick.a ).add( pick.b ).multiplyScalar( 0.5 );
					_b.copy( pick.b ).sub( pick.a );
					if ( _b.lengthSq() > 1e-10 ) mesh.quaternion.setFromUnitVectors( X_AXIS, _b.normalize() );
					mesh.scale.set( Math.max( length, across ), across, across );

				} else {

					const item = elements[ pick.index ];
					const label = parts.labels[ pick.index ];
					content.localToWorld( _a.copy( label.at ) );
					const wpp = worldPerPixel( _a );
					const rise = label.align === 'above' ? ( NOTE_RISE + item.height / 2 ) * wpp : 0;
					_a.addScaledVector( _up, rise );
					mesh.position.copy( content.worldToLocal( _a ) );
					mesh.quaternion.copy( _parent ).multiply( camera.quaternion );
					mesh.scale.set( Math.max( 1, item.width ) * wpp, Math.max( 1, item.height ) * wpp, Math.max( 1, item.height ) * wpp );

				}

			}

		}

		editor.place();

	}

	// The angle on screen (degrees clockwise, as CSS turns things) that text along a line from a to b
	// (in a markup's own content) runs at, turned so it never reads upside down.
	function alongScreen( content, [ a, b ] ) {

		content.localToWorld( _a.copy( a ) ).project( camera );
		content.localToWorld( _b.copy( b ) ).project( camera );
		const aspect = canvas.clientWidth / ( canvas.clientHeight || 1 );
		// edgeLabelPlacement's angle is anticlockwise, with y up, -90 to 90; a line straight up or
		// down the screen reads from the right (up the screen) whichever way it was drawn.
		const angle = edgeLabelPlacement( [ _a.x * aspect, _a.y ], [ _b.x * aspect, _b.y ] ).angle;
		return Math.abs( Math.abs( angle ) - 90 ) < 0.05 ? - 90 : - angle;

	}

	onUpdate( () => {

		const list = markups();
		if ( list.some( e => e.params.attach ) ) followPins( list );
		place();

	} );

	// --- a click inside a closed outline ------------------------------------------------------

	// Content -> its inside as triangles ({ corners, faces }), or null for what has none (a line, an
	// arc, a dimension...). A changed markup is built afresh, so this is too.
	const insides = new WeakMap();
	function insideOf( entry ) {

		const content = entry.pivot.children[ 0 ];
		if ( ! content?.userData.markup ) return null;
		if ( ! insides.has( content ) ) {

			const shape = draftedLines( entry.params ).find( s => s.closed );
			const faces = shape ? ShapeUtils.triangulateShape( shape.points.map( p => new Vector2( p[ 0 ], p[ 1 ] ) ), [] ) : [];
			insides.set( content, faces.length ? { corners: shape.points.map( p => toLocal( p ) ), faces } : null );

		}

		return insides.get( content );

	}

	// The closed outline (a rectangle, a circle, a polyline closed into a polygon) a ray goes through
	// the inside of: { entry, point, area (m² on plan) }, or null. The smallest, where one is drawn
	// within another. As outlines are drawn over everything, ground in front doesn't matter. Not a
	// locked one, so a boundary round the whole site can be locked out of the way of clicks.
	function insideAt( ray ) {

		if ( ! models.buildMode ) return null;
		let best = null;
		for ( const entry of markups() ) {

			if ( entry.placing || entry.locked || models.isLayerLocked( entry ) || models.isHidden( entry ) || ! visible( entry.pivot ) ) continue;
			const inside = insideOf( entry );
			if ( ! inside ) continue;
			const area = measureDrafting( entry.params ).area * entry.state.scale ** 2;
			if ( best && best.area <= area ) continue;
			const content = entry.pivot.children[ 0 ];
			content.updateWorldMatrix( true, false );
			_ray.copy( ray ).applyMatrix4( _inverse.copy( content.matrixWorld ).invert() );
			const hit = inside.faces.some( ( [ a, b, c ] ) => _ray.intersectTriangle( inside.corners[ a ], inside.corners[ b ], inside.corners[ c ], false, _v ) );
			if ( hit ) best = { entry, point: content.localToWorld( _v.clone() ), area };

		}

		return best;

	}

	sidebar.setInsidePick?.( insideAt );

	// --- changing the words afterwards -----------------------------------------------------

	sidebar.toolbar.addButton( {
		name: 'markup-text',
		text: 'Text',
		title: 'Change the words (or double-click them)',
		icon: TEXT_ICON,
		shown: entry => entry.kind === MARKUP && entry.params.type !== 'dimension' && ! isDrafting( entry.params.type ),
		run: entry => editText( entry ),
	} );

	canvas.addEventListener( 'dblclick', e => {

		if ( ! models.buildMode || sidebar.getTool() ) return;
		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( e.clientX - rect.left ) / rect.width * 2 - 1, - ( e.clientY - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( [ ...getGround(), models.group ], true ).find( h => h.object.isMesh && visible( h.object ) && passesHitFilters( h ) );
		const entry = hit && models.entryFor( hit.object );
		if ( entry?.kind === MARKUP && entry.params.type !== 'dimension' && ! isDrafting( entry.params.type ) ) editText( entry );

	} );

	// --- the editor ------------------------------------------------------------------------

	function createEditor() {

		const element = document.createElement( 'div' );
		element.className = 'markup-editor';
		element.hidden = true;
		const area = document.createElement( 'textarea' );
		area.rows = 2;
		area.maxLength = MAX_TEXT;
		area.setAttribute( 'aria-label', 'Markup text' );
		const swatches = document.createElement( 'div' );
		swatches.className = 'swatches';
		const buttons = Object.entries( COLOUR_NAMES ).filter( ( [ , key ] ) => COLOURS[ key ] ).map( ( [ title, key ] ) => {

			const button = document.createElement( 'button' );
			button.type = 'button';
			button.title = title;
			button.dataset.colour = key;
			button.style.setProperty( '--colour', COLOURS[ key ] );
			// Keeps the focus in the text.
			button.addEventListener( 'pointerdown', e => e.preventDefault() );
			button.addEventListener( 'click', () => {

				colour = key;
				mark();
				options?.onInput( area.value, colour );
				area.focus();

			} );
			swatches.append( button );
			return button;

		} );
		const hint = document.createElement( 'div' );
		hint.className = 'hint';
		hint.textContent = 'Enter to finish · Shift+Enter new line · Esc to cancel';
		element.append( area, swatches, hint );
		document.body.append( element );

		let options = null;
		let colour = 'blue';
		const mark = () => buttons.forEach( b => b.setAttribute( 'aria-pressed', String( b.dataset.colour === colour ) ) );

		area.addEventListener( 'input', () => options?.onInput( area.value, colour ) );
		area.addEventListener( 'keydown', e => {

			// Nothing else acts on keys typed here (walk.js isTyping keeps the camera still too).
			e.stopPropagation();
			if ( e.key === 'Enter' && ! e.shiftKey && ! e.isComposing ) {

				e.preventDefault();
				api.onDone?.( true );

			} else if ( e.key === 'Escape' ) {

				e.preventDefault();
				api.onDone?.( false );

			}

		} );
		// Pressing anywhere else keeps what's typed.
		document.addEventListener( 'pointerdown', e => {

			if ( options && ! element.contains( e.target ) ) api.onDone?.( true );

		}, true );

		const api = {
			onDone: null,
			element,
			open( opts ) {

				options = opts;
				colour = opts.colour;
				area.value = opts.text;
				area.placeholder = opts.placeholder;
				mark();
				element.hidden = false;
				api.place();
				// Again once the press that opened it is over: its mousedown moves the focus.
				const focus = () => {

					if ( options !== opts || document.activeElement === area ) return;
					area.focus();
					area.select();

				};
				focus();
				requestAnimationFrame( focus );
				setTimeout( focus, 100 );

			},
			close() {

				const value = { text: area.value, colour };
				options = null;
				element.hidden = true;
				if ( document.activeElement === area ) area.blur();
				return value;

			},
			// Under the markup's label.
			place() {

				if ( ! options || ! editing ) return;
				const label = drawn.get( editing.entry )?.elements[ 0 ]?.element;
				const r = label && ! label.hidden ? label.getBoundingClientRect() : null;
				const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
				const y = r ? r.bottom + 8 : window.innerHeight / 2;
				const width = element.offsetWidth;
				const left = Math.max( 8, Math.min( window.innerWidth - width - 8, x - width / 2 ) );
				const top = Math.max( 8, Math.min( window.innerHeight - element.offsetHeight - 8, y ) );
				element.style.transform = `translate( ${ left.toFixed( 0 ) }px, ${ top.toFixed( 0 ) }px )`;

			},
		};
		return api;

	}

	const api = {
		tools,
		editText,
		add,
		// What's being typed, if anything (for tests).
		get editing() {

			return editing?.entry ?? null;

		},
		get drawing() {

			return draft;

		},
	};
	// For tests and the browser console.
	if ( window.twin ) window.twin.markups = api;
	return api;

}

function visible( object ) {

	for ( let o = object; o; o = o.parent ) if ( ! o.visible ) return false;
	return true;

}
