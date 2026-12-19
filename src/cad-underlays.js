import './cad-underlays.css';
import { BufferAttribute, BufferGeometry, CanvasTexture, Group, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Ray, Raycaster, SRGBColorSpace, Vector2, Vector3 } from 'three';
import { registerKind } from './kinds.js';
import { DxfError, parseDxf } from './dxf.js';

// The most a DWG sent to be converted may be (worker/drive/dwg.js's DWG_BYTES).
const DWG_BYTES = 50 * 1024 * 1024;
// A DWG's first bytes: AC10 and its version's two digits (AC1032: 2018 on).
const isDwg = bytes => bytes.length >= 6 && String.fromCharCode( ...bytes.subarray( 0, 4 ) ) === 'AC10';
import { POINT_MM, PdfError, parsePdf, pdfInMillimetres, pdfScale } from './pdf.js';
import { MAX_SIDE } from './image-underlay-design.js';
import { KIND, MAX_BYTES, UNITS, underlayRoom, decodeLayer, drawingOf, makeUnderlay, normalizeUnderlay, placeUnderlay, saveUnderlay, siteOf, underlayExtentsOnSite, withLayerIds } from './cad-underlay-design.js';
import { addGroupLayers, groupLayers, layerById, removeGroup } from './cad-layers.js';
import { localToEnu } from './geo.js';
import { fromElevation, toElevation } from './datum.js';
import { ownToSite } from './polygon-edit.js';
import { passesHitFilters } from './walk.js';
import { bareGround } from './bare-ground.js';
import { setFromView, worldPerPixel } from './view-ray.js';

// CAD underlays: an AutoCAD drawing (a DXF: dxf.js reads it, cad-underlay-design.js keeps it) laid
// on the site as lines, to plan over and trace: Import in the library (or a .dxf dropped on the
// page) opens a card to set it up (its units, where it goes, which way it's turned, on the ground or
// at a level, and which of its layers come in, with a preview of it and its layers), then it's a
// placed item like any other (kinds.js): moved and turned by dragging it or by its P panel, where
// its units, scale and base point are changed, and its drawing replaced by a newer revision. Each
// of its DXF layers becomes a drawing layer (cad-layers.js) in a group of its own under it in the
// Show panel, to switch off, lock or recolour. Object snaps (snap-view.js) find its lines' ends,
// middles and crossings, its circles' centres and the nearest point on any line, so pits, trenches
// and pours can be traced over it and dimensioned. Print sheets draw it as lines (print-view.js).
// A vector PDF plotted from CAD (pdf.js reads its first page's linework) comes in the same way, its
// card asking its scale (1:100 to start) in place of units: it's kept in millimetres on the site.
//
// It's drawn over the map and under what's placed, as an underlay is in AutoCAD: its lines in their
// layers' colours, one pixel wide at any zoom, and its text flat on the ground at its true height
// (an atlas of the words drawn once). Draped on the ground (up null, "snap to ground" in the P
// panel), it follows the ground under it, read on a grid a few milliseconds a frame, with what
// stands on the map (buildings, conveyors, stacks: up to about 60 m across) taken away
// (bare-ground.js), so its lines stay on the ground beside them; at a level (snap to ground off), it
// lies flat at that height. A click on one of its lines (within a few
// pixels) selects it; anywhere else passes through to what's under it. A layer that's locked
// isn't clicked; one that's off isn't drawn, clicked or snapped to.

// Drawn after the ground and a flatten area's surface (0.5), before placed items (1): over the map,
// under what's placed.
// Lines and lettering are drawn in the see-through pass (opacity 1 still): three draws every solid
// thing before anything see-through, whatever its order, so solid lines went under a picture
// underlay (image-underlays.js, see-through at 0.58) and a traced scan's lines didn't show.
const UNDERLAY_ORDER = 0.6;
// Lines are draped this far (m) over the bare ground under them (bare-ground.js: the map's
// buildings and structures taken away), which is read on a grid every 2 m, at most this many points
// across (4.5 m apart on a drawing 500 m across), and long lines are cut every so far so they follow
// it (the drawing's size over this many).
const LIFT = 0.05;
const DRAPE_CELLS = 112;
const DRAPE_PIECES = 64;
// How long (ms) a frame may spend reading the ground under underlays, and how often (s) it's read
// again while sharper tiles load (for the first READ_AGAIN_FOR seconds after it's moved), and after.
const DRAPE_BUDGET = 4;
const READ_AGAIN = 4;
const READ_AGAIN_FOR = 40;
const READ_AGAIN_LATER = 30;
// A click within this many pixels of a line picks it.
const PICK_PX = 6;
// Text: drawn this big on its atlas (px), its capital letters this tall, each line this tall (px),
// in pages this big, at most this many of them (what doesn't fit is left out); and the next line of
// a note this many heights below.
const FONT_PX = 32;
const CAP_PX = 23;
const LINE_PX = 40;
const BASELINE_PX = 31;
const PAGE_PX = 2048;
const MAX_PAGES = 4;
const LINE_SPACING = 5 / 3;
// A point (POINT) is drawn as a small cross this big (m).
const POINT_SIZE = 0.25;
// The import card's preview, px.
const PREVIEW = [ 396, 220 ];
// Paper: line weight (mm), and words smaller than this (mm on paper) are left off.
const PAPER_WIDTH = 0.18;
const PAPER_MIN_TEXT = 0.6;
const UNIT_OPTIONS = Object.fromEntries( Object.entries( UNITS ).map( ( [ key, u ] ) => [ `${ u.name } (${ key })`, key ] ) );

const _inverse = new Matrix4();
const _ray = new Ray();
const _v = new Vector3();
const _w = new Vector3();
const _ndc = new Vector2();
const DOWN = new Vector3( 0, - 1, 0 );

// What picking needs from the editor (set up below): the camera's canvas, for how far a pixel is.
const view = { canvas: null, camera: null };

// --- drawing it ----------------------------------------------------------------------------------------

// The params' drawing as a group: per DXF layer its lines (one LineSegments, long lines cut so they
// can follow the ground) and its words (quads on a shared atlas), and an invisible mesh over the
// whole drawing that's hit only within a few pixels of a line (its raycast below).
function buildUnderlay( params ) {

	const group = new Group();
	group.name = 'cad-underlay';
	const { min, max } = params.extents;
	const k = metresPerUnitOf( params );
	const size = Math.max( ( max[ 0 ] - min[ 0 ] ) * k, ( max[ 1 ] - min[ 1 ] ) * k, 1 );
	const piece = Math.max( 2, size / DRAPE_PIECES );
	const layers = [];
	const words = [];
	// Laid at its own elevations: each point at its Z (m above the item's up, its Z 0's level).
	const useZ = !! params.useZ;
	let zLow = Infinity, zHigh = - Infinity;

	for ( const [ index, layer ] of params.layers.entries() ) {

		const g = decodeLayer( params, layer );
		// The lines as drawn (for snaps and picking): [ { points: [ [ u, v ] ], closed } ].
		const polylines = [ ...g.lines, ...g.hatch ];
		for ( const c of g.circles ) {

			const n = Math.max( 24, Math.min( 120, Math.ceil( c.radius * 8 ) ) );
			polylines.push( { points: Array.from( { length: n }, ( _, i ) => [ c.centre[ 0 ] + c.radius * Math.cos( i / n * 2 * Math.PI ), c.centre[ 1 ] + c.radius * Math.sin( i / n * 2 * Math.PI ) ] ), closed: true, smooth: Array.from( { length: n }, ( _, i ) => i ), ...c.z !== undefined ? { z: Array( n ).fill( c.z ) } : {} } );

		}

		const crosses = g.points.flatMap( ( [ u, v ], i ) => {

			const z = g.pointZ?.[ i ];
			const zs = z === undefined ? {} : { z: [ z, z ] };
			return [ { points: [ [ u - POINT_SIZE, v ], [ u + POINT_SIZE, v ] ], ...zs }, { points: [ [ u, v - POINT_SIZE ], [ u, v + POINT_SIZE ] ], ...zs } ];

		} );
		const positions = [];
		const flat = [];
		// Each vertex's elevation (m), when the layer has any.
		const heights = [];
		let hasZ = false;
		for ( const line of [ ...polylines, ...crosses ] ) {

			const list = line.points;
			const n = list.length;
			const zs = line.z;
			if ( zs ) hasZ = true;
			for ( let i = 0; i < ( line.closed ? n : n - 1 ); i ++ ) {

				const a = list[ i ], b = list[ ( i + 1 ) % n ];
				const za = zs?.[ i ] ?? 0, zb = zs?.[ ( i + 1 ) % n ] ?? 0;
				const pieces = Math.max( 1, Math.ceil( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / piece ) );
				for ( let s = 0; s < pieces; s ++ ) {

					const t0 = s / pieces, t1 = ( s + 1 ) / pieces;
					const u0 = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t0, v0 = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t0;
					const u1 = a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t1, v1 = a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t1;
					const z0 = za + ( zb - za ) * t0, z1 = za + ( zb - za ) * t1;
					positions.push( u0, useZ ? z0 : 0, - v0, u1, useZ ? z1 : 0, - v1 );
					flat.push( u0, v0, u1, v1 );
					heights.push( z0, z1 );

				}

			}

		}

		if ( hasZ ) for ( const z of heights ) {

			if ( z < zLow ) zLow = z;
			if ( z > zHigh ) zHigh = z;

		}

		const material = new LineBasicMaterial( { color: layer.colour, transparent: true, depthTest: false, depthWrite: false } );
		let lines = null;
		if ( positions.length ) {

			const geometry = new BufferGeometry();
			geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( positions ), 3 ) );
			lines = new LineSegments( geometry, material );
			lines.renderOrder = UNDERLAY_ORDER;
			lines.userData.noCollide = true;
			lines.userData.flat = new Float32Array( flat );
			if ( hasZ ) lines.userData.z = new Float32Array( heights );
			lines.name = layer.name;
			group.add( lines );

		}

		const textGroup = new Group();
		textGroup.name = `${ layer.name } text`;
		group.add( textGroup );
		for ( const text of g.texts ) words.push( { layer: index, text } );
		layers.push( { index, name: layer.name, lines, texts: textGroup, polylines, circles: g.circles, points: g.points, pointZ: g.pointZ ?? null, material, textMaterials: [], visible: true, locked: false } );

	}

	addWords( group, layers, words, useZ );

	// The invisible mesh that's picked: over the drawing's extents, flat.
	const [ u0, v0 ] = [ ( min[ 0 ] - params.base[ 0 ] ) * k, ( min[ 1 ] - params.base[ 1 ] ) * k ];
	const [ u1, v1 ] = [ ( max[ 0 ] - params.base[ 0 ] ) * k, ( max[ 1 ] - params.base[ 1 ] ) * k ];
	const plane = new PlaneGeometry( Math.max( u1 - u0, 0.01 ), Math.max( v1 - v0, 0.01 ) ).rotateX( - Math.PI / 2 ).translate( ( u0 + u1 ) / 2, 0, - ( v0 + v1 ) / 2 );
	const pick = new Mesh( plane, new MeshBasicMaterial( { visible: false } ) );
	pick.name = 'pick';
	pick.userData.noCollide = true;
	pick.userData.layers = layers;
	// useFastRaycast (models.js) gives every mesh the BVH's raycast: this one keeps its own.
	Object.defineProperty( pick, 'raycast', { get: () => pickRaycast, set: () => {} } );
	group.add( pick );

	// Where picking first looks for it (m above its up): the middle of its elevations, laid at them.
	const startY = useZ && Number.isFinite( zLow ) ? ( zLow + zHigh ) / 2 : 0;
	group.userData.underlay = { layers, pick, heightAt: () => 0, index: null, useZ, zOn: useZ, startY };
	return group;

}

// A line's arcs (runs of its points along a curve, between two of its own corners) that are round:
// [ { centre: [ u, v ], mid: [ u, v ] } ]. A whole circle has none (its centre comes with it); a
// spline isn't round.
export function arcsOf( line ) {

	const n = line.points.length;
	if ( ! line.smooth?.length || line.smooth.length >= n ) return [];
	const curved = new Set( line.smooth );
	const out = [];
	for ( let i = 0; i < n; i ++ ) {

		// The start of a run: a corner followed by a point along the curve.
		if ( curved.has( i ) || ! curved.has( ( i + 1 ) % n ) || ( ! line.closed && i === n - 1 ) ) continue;
		let j = i + 1;
		while ( curved.has( j % n ) && j < i + n ) j ++;
		if ( ! line.closed && j >= n ) break;
		const run = [];
		for ( let k = i; k <= j; k ++ ) run.push( line.points[ k % n ] );
		const arc = roundArc( run );
		if ( arc ) out.push( arc );

	}

	return out;

}

// The centre and middle of points that lie round a circle, or null.
function roundArc( run ) {

	const A = run[ 0 ], B = run.at( - 1 ), M = run[ Math.floor( run.length / 2 ) ];
	const d = 2 * ( A[ 0 ] * ( M[ 1 ] - B[ 1 ] ) + M[ 0 ] * ( B[ 1 ] - A[ 1 ] ) + B[ 0 ] * ( A[ 1 ] - M[ 1 ] ) );
	if ( Math.abs( d ) < 1e-12 ) return null;
	const sq = p => p[ 0 ] * p[ 0 ] + p[ 1 ] * p[ 1 ];
	const cx = ( sq( A ) * ( M[ 1 ] - B[ 1 ] ) + sq( M ) * ( B[ 1 ] - A[ 1 ] ) + sq( B ) * ( A[ 1 ] - M[ 1 ] ) ) / d;
	const cy = ( sq( A ) * ( B[ 0 ] - M[ 0 ] ) + sq( M ) * ( A[ 0 ] - B[ 0 ] ) + sq( B ) * ( M[ 0 ] - A[ 0 ] ) ) / d;
	const r = Math.hypot( A[ 0 ] - cx, A[ 1 ] - cy );
	// Round: every point on the circle (to a hundredth of its radius, or 5 mm).
	if ( run.some( p => Math.abs( Math.hypot( p[ 0 ] - cx, p[ 1 ] - cy ) - r ) > Math.max( r / 100, 0.005 ) ) ) return null;
	let nx = A[ 0 ] + B[ 0 ] - 2 * cx, ny = A[ 1 ] + B[ 1 ] - 2 * cy;
	let length = Math.hypot( nx, ny );
	if ( length < r * 1e-6 ) {

		// A half circle: across the chord, towards its middle point.
		[ nx, ny ] = [ - ( B[ 1 ] - A[ 1 ] ), B[ 0 ] - A[ 0 ] ];
		length = Math.hypot( nx, ny );

	}

	const [ ux, uy ] = [ nx / length, ny / length ];
	const one = [ cx + ux * r, cy + uy * r ], other = [ cx - ux * r, cy - uy * r ];
	const mid = Math.hypot( one[ 0 ] - M[ 0 ], one[ 1 ] - M[ 1 ] ) <= Math.hypot( other[ 0 ] - M[ 0 ], other[ 1 ] - M[ 1 ] ) ? one : other;
	return { centre: [ cx, cy ], mid };

}

function metresPerUnitOf( params ) {

	return ( UNITS[ params.units ]?.metres ?? 1 ) * ( params.scale > 0 ? params.scale : 1 );

}

// The words, on atlas pages (a canvas each, white on clear, tinted by their layer's colour): a quad
// a line, flat in the drawing's plane, at their height and turn.
function addWords( group, layers, words, useZ = false ) {

	if ( ! words.length || typeof document === 'undefined' ) return;
	const canvas = document.createElement( 'canvas' );
	const context = canvas.getContext( '2d' );
	const font = `${ FONT_PX }px "Helvetica Neue", Arial, sans-serif`;
	context.font = font;
	// Shelf-packed: each line of each text, its place on a page.
	const pages = [];
	let page = null, x = 0, y = 0;
	const placed = [];
	outer: for ( const word of words ) {

		const lines = word.text.text.split( '\n' );
		const rects = [];
		for ( const line of lines ) {

			const width = Math.min( PAGE_PX - 4, Math.ceil( context.measureText( line ).width ) + 4 );
			if ( ! page || x + width > PAGE_PX ) {

				x = 0;
				y += LINE_PX;

			}

			if ( ! page || y + LINE_PX > PAGE_PX ) {

				if ( pages.length >= MAX_PAGES ) break outer;
				page = { canvas: document.createElement( 'canvas' ), lines: [] };
				page.canvas.width = page.canvas.height = PAGE_PX;
				pages.push( page );
				x = 0;
				y = 0;

			}

			rects.push( { page: pages.length - 1, x, y, width, text: line } );
			page.lines.push( { x, y, text: line } );
			x += width;

		}

		placed.push( { ...word, rects } );

	}

	const textures = pages.map( p => {

		const c = p.canvas.getContext( '2d' );
		c.font = font;
		c.fillStyle = '#ffffff';
		c.textBaseline = 'alphabetic';
		for ( const line of p.lines ) c.fillText( line.text, line.x + 2, line.y + BASELINE_PX );
		const texture = new CanvasTexture( p.canvas );
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 4;
		return texture;

	} );

	// Per layer and page: one mesh of quads.
	const quads = new Map(); // `${ layer }:${ page }` -> { positions, uvs }
	for ( const { layer, text, rects } of placed ) {

		const scale = text.height / CAP_PX;
		const r = text.rotation * Math.PI / 180;
		const dir = [ Math.cos( r ), Math.sin( r ) ], up = [ - Math.sin( r ), Math.cos( r ) ];
		const count = text.text.split( '\n' ).length;
		const step = text.height * LINE_SPACING;
		// The first line's baseline, from the anchor (m, up the text): by its vertical alignment.
		const first = text.valign === 'top' ? - text.height : text.valign === 'middle' ? ( count - 1 ) * step / 2 - text.height / 2 : text.valign === 'bottom' ? ( count - 1 ) * step + ( LINE_PX - BASELINE_PX ) * scale : 0;
		for ( const [ i, rect ] of rects.entries() ) {

			const w = rect.width * scale;
			const along = text.align === 'center' ? - w / 2 : text.align === 'right' ? - w : 0;
			const base = first - i * step;
			const bottom = base - ( LINE_PX - BASELINE_PX ) * scale, top = base + BASELINE_PX * scale;
			const at = ( a, b ) => [ text.at[ 0 ] + dir[ 0 ] * a + up[ 0 ] * b, text.at[ 1 ] + dir[ 1 ] * a + up[ 1 ] * b ];
			const corners = [ at( along, bottom ), at( along + w, bottom ), at( along + w, top ), at( along, top ) ];
			const key = `${ layer }:${ rect.page }`;
			if ( ! quads.has( key ) ) quads.set( key, { layer, page: rect.page, positions: [], uvs: [], index: [], z: [] } );
			const q = quads.get( key );
			const n = q.positions.length / 3;
			const z = text.z ?? 0;
			for ( const [ u, v ] of corners ) {

				q.positions.push( u, useZ ? z : 0, - v );
				q.z.push( z );

			}
			const s0 = rect.x / PAGE_PX, s1 = ( rect.x + rect.width ) / PAGE_PX;
			const t0 = 1 - ( rect.y + LINE_PX ) / PAGE_PX, t1 = 1 - rect.y / PAGE_PX;
			q.uvs.push( s0, t0, s1, t0, s1, t1, s0, t1 );
			q.index.push( n, n + 1, n + 2, n, n + 2, n + 3 );

		}

	}

	for ( const q of quads.values() ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( q.positions ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( q.uvs ), 2 ) );
		geometry.setIndex( q.index );
		const layer = layers[ q.layer ];
		const material = new MeshBasicMaterial( { map: textures[ q.page ], color: layer.material.color.clone(), alphaTest: 0.35, transparent: true, depthTest: false, depthWrite: false } );
		const mesh = new Mesh( geometry, material );
		mesh.renderOrder = UNDERLAY_ORDER;
		mesh.userData.noCollide = true;
		if ( q.z.some( z => z !== 0 ) ) mesh.userData.z = new Float32Array( q.z );
		// Words aren't clicked: only lines pick the drawing.
		Object.defineProperty( mesh, 'raycast', { get: () => () => {}, set: () => {} } );
		layer.texts.add( mesh );
		layer.textMaterials.push( material );

	}

	group.userData.droppedWords = words.length - placed.length;

}

// The pick mesh's raycast: where the ray meets the drawing's plane (at the height of the ground under
// it, where it's draped), a hit if a line of a layer that's shown and not locked is within PICK_PX
// pixels there.
function pickRaycast( raycaster, intersects ) {

	const data = this.parent?.userData.underlay;
	if ( ! data ) return;
	const index = data.index ??= indexOf( data.layers );
	_inverse.copy( this.matrixWorld ).invert();
	_ray.copy( raycaster.ray ).applyMatrix4( _inverse );
	if ( Math.abs( _ray.direction.y ) < 1e-6 ) return;
	// Laid at its elevations: first at their middle, then at the line found's own height.
	let y = data.zOn ? data.startY : 0;
	let found = null;
	// Twice (three times at its elevations): again at the height of the line (or ground) found.
	for ( let pass = 0; pass < ( data.zOn ? 3 : 2 ); pass ++ ) {

		const t = ( y - _ray.origin.y ) / _ray.direction.y;
		if ( t < 0 ) return;
		const u = _ray.origin.x + _ray.direction.x * t, v = - ( _ray.origin.z + _ray.direction.z * t );
		_w.set( _ray.origin.x + _ray.direction.x * t, y, _ray.origin.z + _ray.direction.z * t ).applyMatrix4( this.matrixWorld );
		const camera = raycaster.camera ?? view.camera;
		const reach = PICK_PX * ( camera ? worldPerPixel( camera, _w, view.canvas?.clientHeight ?? 800 ) : 0.1 );
		found = nearestLine( index, data.layers, u, v, reach );
		const next = found ? found.y : data.zOn ? y : data.heightAt( u, v );
		if ( Math.abs( next - y ) < 0.05 ) break;
		y = next;

	}

	if ( ! found ) return;
	_v.set( found.u, found.y, - found.v ).applyMatrix4( this.matrixWorld );
	const distance = raycaster.ray.origin.distanceTo( _v );
	if ( distance < raycaster.near || distance > raycaster.far ) return;
	intersects.push( { distance, point: _v.clone(), object: this } );

}

// The segments of the drawing in a grid of cells, to find those near a point quickly:
// { cell, x0, z0, nx, nz, cells: Map( k -> [ [ layer, offset ] ] ) }.
function indexOf( layers ) {

	let x0 = Infinity, z0 = Infinity, x1 = - Infinity, z1 = - Infinity, count = 0;
	for ( const layer of layers ) {

		const flat = layer.lines?.userData.flat;
		if ( ! flat ) continue;
		for ( let i = 0; i < flat.length; i += 2 ) {

			x0 = Math.min( x0, flat[ i ] );
			x1 = Math.max( x1, flat[ i ] );
			z0 = Math.min( z0, flat[ i + 1 ] );
			z1 = Math.max( z1, flat[ i + 1 ] );

		}

		count += flat.length / 4;

	}

	if ( ! count ) return { cells: new Map(), cell: 1, x0: 0, z0: 0, nx: 1, nz: 1 };
	const cell = Math.max( 0.5, Math.max( x1 - x0, z1 - z0 ) / Math.max( 8, Math.min( 256, Math.sqrt( count ) ) ) );
	const nx = Math.max( 1, Math.ceil( ( x1 - x0 ) / cell ) + 1 ), nz = Math.max( 1, Math.ceil( ( z1 - z0 ) / cell ) + 1 );
	const cells = new Map();
	for ( const [ li, layer ] of layers.entries() ) {

		const flat = layer.lines?.userData.flat;
		if ( ! flat ) continue;
		for ( let i = 0; i < flat.length; i += 4 ) {

			const ia = Math.floor( ( Math.min( flat[ i ], flat[ i + 2 ] ) - x0 ) / cell ), ib = Math.floor( ( Math.max( flat[ i ], flat[ i + 2 ] ) - x0 ) / cell );
			const ja = Math.floor( ( Math.min( flat[ i + 1 ], flat[ i + 3 ] ) - z0 ) / cell ), jb = Math.floor( ( Math.max( flat[ i + 1 ], flat[ i + 3 ] ) - z0 ) / cell );
			for ( let a = ia; a <= ib; a ++ ) for ( let b = ja; b <= jb; b ++ ) {

				const key = b * nx + a;
				if ( ! cells.has( key ) ) cells.set( key, [] );
				cells.get( key ).push( li, i );

			}

		}

	}

	return { cells, cell, x0, z0, nx, nz };

}

// The nearest point on a line (of a layer shown and not locked) within reach of (u, v), or null.
function nearestLine( index, layers, u, v, reach ) {

	const { cells, cell, x0, z0, nx, nz } = index;
	const ia = Math.max( 0, Math.floor( ( u - reach - x0 ) / cell ) ), ib = Math.min( nx - 1, Math.floor( ( u + reach - x0 ) / cell ) );
	const ja = Math.max( 0, Math.floor( ( v - reach - z0 ) / cell ) ), jb = Math.min( nz - 1, Math.floor( ( v + reach - z0 ) / cell ) );
	let best = null;
	for ( let a = ia; a <= ib; a ++ ) for ( let b = ja; b <= jb; b ++ ) {

		const list = cells.get( b * nx + a );
		if ( ! list ) continue;
		for ( let k = 0; k < list.length; k += 2 ) {

			const layer = layers[ list[ k ] ];
			if ( ! layer.visible || layer.locked ) continue;
			const f = layer.lines.userData.flat, i = list[ k + 1 ];
			const ax = f[ i ], ay = f[ i + 1 ], bx = f[ i + 2 ], by = f[ i + 3 ];
			const dx = bx - ax, dy = by - ay;
			const l2 = dx * dx + dy * dy;
			const t = l2 > 0 ? Math.max( 0, Math.min( 1, ( ( u - ax ) * dx + ( v - ay ) * dy ) / l2 ) ) : 0;
			const px = ax + dx * t, py = ay + dy * t;
			const d = Math.hypot( px - u, py - v );
			if ( d <= reach && ( ! best || d < best.d ) ) {

				// Its height as drawn now (draped, flat or at its elevations): the segment's ends'.
				const position = layer.lines.geometry.getAttribute( 'position' ), s = i / 2;
				const ya = position.getY( s ), yb = position.getY( s + 1 );
				best = { u: px, v: py, d, y: ya + ( yb - ya ) * t };

			}

		}

	}

	return best;

}

// --- the editor ------------------------------------------------------------------------------------------

// The editor's: camera, canvas, models, layout, sidebar, panel, layers (the Show panel), getGround,
// getPlayer, getPlanView, onUpdate, toast, showBanner.
export function setUpCadUnderlays( { camera, canvas, models, layout, sidebar, panel, layers, snaps = null, getGround, getPlayer, getPlanView, onUpdate, toast, showBanner, getDatum = () => null, setDatum = null } ) {

	// The project's datum (datum.js: the site point's EL), or null: levels shown and typed as EL.
	const datumEl = () => getDatum() ?? null;

	view.camera = camera;
	view.canvas = canvas;
	const history = sidebar.history;
	const raycaster = new Raycaster();
	raycaster.firstHitOnly = true;
	// group id -> its drawing layers as they were when the underlay was deleted (for undo).
	const removed = new Map();
	// entry -> its ground grid, read a few at a time ({ key, nodes, heights, next, done, finished,
	// reads, grid }).
	const drapes = new Map();
	let clock = 0;
	let wasLoading = layout.loading;
	// What's waiting for a pick on the map (the P panel's Pick base point): its entry.
	let picking = null;
	let justPicked = false;

	const isUnderlay = entry => entry?.kind === KIND;
	const underlays = () => models.entries.filter( e => isUnderlay( e ) && ! e.placing );
	const dataOf = entry => entry.pivot.children[ 0 ]?.userData.underlay ?? null;

	registerKind( KIND, {
		label: 'CAD underlay',
		layer: 'CAD underlays',
		build: buildUnderlay,
		normalize: normalizeUnderlay,
		save: saveUnderlay,
		solid: false,
		// A copy pasted is a drawing of its own, with layers of its own.
		pasted: params => ( { ...params, layers: params.layers.map( ( { id, ...layer } ) => layer ) } ),
		snapShapes: entry => snapShapes( entry ),
		paper: ( entry, sheet ) => onPaper( entry, sheet ),
		// Its level in the P panel: as an EL to the millimetre with the datum set, as the concrete's.
		level: {
			name: entry => entry?.params?.useZ ? ( datumEl() === null ? 'its Z 0 at (m)' : 'its Z 0 at EL (m)' ) : datumEl() === null ? 'up (m)' : 'level EL (m)',
			step: () => datumEl() === null ? 0.05 : 0.001,
			toShown: up => up === null || up === undefined ? up : round( toElevation( up, datumEl() ), 3 ),
			fromShown: value => fromElevation( value, datumEl() ),
		},
		fields: [
			{ key: 'units', label: 'drawing units', options: UNIT_OPTIONS, undoable: true, section: 'Drawing' },
			{ key: 'scale', label: 'scale (× units)', min: 0.0001, step: 0.001, undoable: true, section: 'Drawing' },
			{ key: 'baseX', label: 'base point x', step: 0.001, get: p => round( p.base[ 0 ] ), patch: ( v, p ) => ( { base: [ Number( v ) || 0, p.base[ 1 ] ] } ), undoable: true, section: 'Drawing' },
			{ key: 'baseY', label: 'base point y', step: 0.001, get: p => round( p.base[ 1 ] ), patch: ( v, p ) => ( { base: [ p.base[ 0 ], Number( v ) || 0 ] } ), undoable: true, section: 'Drawing' },
		],
		readouts: [
			{ label: 'file', get: entry => entry.params.file },
			{ label: 'layers', get: entry => `${ entry.params.layers.length } (Show panel)` },
			{ label: 'size', get: entry => sizeText( entry ) },
			{ label: 'elevations', get: entry => zText( entry ) },
			{ label: 'note', note: true, get: entry => entry.params.dropped?.length || entry.params.tolerance ? `Left out to keep the project small enough to save: ${ [ ...( entry.params.dropped ?? [] ).map( d => d === 'hatch' ? 'hatch outlines' : 'text' ), ...entry.params.tolerance ? [ `detail under ${ Math.round( entry.params.tolerance * 1000 ) } mm` ] : [] ].join( ', ' ) }` : '' },
		],
		actionsSection: 'Drawing',
		actions: [
			{ label: 'Lay at its own elevations (Z)', run: entry => layAtZ( entry, true ), when: ( params, entry ) => !! params.zRange && ( ! params.useZ || entry.state.snap ) },
			{ label: 'Drape on the ground (Z left out)', run: entry => layAtZ( entry, false ), when: ( params, entry ) => !! params.useZ && ! entry.state.snap },
			{ label: 'Base point to the site point', run: entry => place( entry, { east: 0, north: 0 }, 'move the base point to the site point' ) },
			{ label: 'Zoom to the drawing', run: entry => zoomTo( entry ) },
			{ label: 'Replace drawing…', run: entry => chooseFile( entry ) },
		],
	} );

	// --- its layers -----------------------------------------------------------------------------

	// Every underlay's drawing layers there, made for any that don't have them (just imported, put
	// back by undo, pasted, or loaded with layers missing), as they were if they were deleted.
	function reconcile() {

		if ( layout.loading ) return;
		let state = layers.drawing;
		let changed = false;
		for ( const entry of underlays() ) {

			const group = models.idOf( entry );
			const missing = entry.params.layers.filter( l => layerById( state, l.id )?.group !== group );
			if ( ! missing.length ) continue;
			const kept = removed.get( group ) ?? [];
			removed.delete( group );
			const specs = missing.map( l => {

				const was = kept.find( k => k.id === l.id ) ?? kept.find( k => k.name === l.name );
				return { name: l.name, colour: was?.colour ?? l.colour, shown: was ? was.shown : ! l.off, locked: was?.locked ?? false };

			} );
			const added = addGroupLayers( state, group, specs );
			state = added.state;
			const ids = new Map( missing.map( ( l, i ) => [ l, added.ids[ i ] ] ) );
			const params = { ...entry.params, layers: entry.params.layers.map( l => ids.has( l ) ? { ...l, id: ids.get( l ) } : l ) };
			changed = true;
			entry.params = params;

		}

		if ( changed ) {

			layers.setDrawing( state, { save: true } );
			layout.changed();

		}

	}

	// An underlay deleted: its drawing layers go, kept here in case it's put back.
	function forget( entry ) {

		const group = entry.id;
		if ( ! group || layout.loading ) return;
		const state = layers.drawing;
		const own = groupLayers( state, group );
		if ( ! own.length ) return;
		removed.set( group, own );
		layers.setDrawing( removeGroup( state, group ), { save: true } );

	}

	// Each layer's lines and words drawn as its drawing layer says: shown, its colour, greyed while
	// locked (and not clicked).
	function paint( entry ) {

		const data = dataOf( entry );
		if ( ! data ) return;
		const state = layers.drawing;
		for ( const layer of data.layers ) {

			const spec = entry.params.layers[ layer.index ];
			const own = layerById( state, spec?.id );
			layer.visible = own ? own.shown : ! spec?.off;
			layer.locked = !! own?.locked;
			const colour = own?.colour ?? spec?.colour ?? '#ffffff';
			layer.material.color.set( colour );
			if ( layer.locked ) layer.material.color.multiplyScalar( 0.55 );
			for ( const m of layer.textMaterials ) m.color.copy( layer.material.color );
			if ( layer.lines ) layer.lines.visible = layer.visible;
			layer.texts.visible = layer.visible;

		}

	}

	function paintAll() {

		for ( const entry of underlays() ) paint( entry );
		// What snaps find has changed (snap-view.js gathers again on this).
		models.dispatchEvent( { type: 'visibility' } );

	}

	layers.onLayersChange( () => {

		reconcile();
		paintAll();

	} );
	// The Show panel lists an underlay's layers under its name, with what's on each.
	layers.setGroups?.( {
		nameOf: group => {

			const entry = underlays().find( e => e.id === group );
			return entry ? entry.state.name : null;

		},
		countOf: layer => {

			for ( const entry of underlays() ) {

				const spec = entry.params.layers.find( l => l.id === layer.id );
				if ( spec ) return spec.n.reduce( ( a, b ) => a + b, 0 );

			}

			return 0;

		},
	} );

	models.addEventListener( 'add', ( { entry } ) => {

		if ( ! isUnderlay( entry ) || entry.placing ) return;
		reconcile();
		paint( entry );

	} );
	models.addEventListener( 'remove', ( { entry } ) => {

		if ( ! isUnderlay( entry ) ) return;
		drapes.delete( entry );
		forget( entry );

	} );
	let painted = new WeakSet();
	models.addEventListener( 'change', ( { entry } ) => {

		if ( ! isUnderlay( entry ) ) return;
		// Built again (its units, scale or base changed): painted, and draped on what was read.
		const content = entry.pivot.children[ 0 ];
		if ( content && ! painted.has( content ) ) {

			painted.add( content );
			reconcile();
			paint( entry );
			const job = drapes.get( entry );
			if ( job?.grid && entry.state.snap ) drape( entry, job );

		}

	} );

	// --- draping ----------------------------------------------------------------------------------

	// Where the ground under an underlay is read (in its own frame: x east, z south of its base point)
	// and what changes it: its place, turn and size.
	function drapeKey( entry ) {

		const { min, max } = entry.footprint;
		const { east, north, heading, snap } = entry.state;
		return [ east, north, heading, snap, min.x, max.x, min.z, max.z ].map( v => typeof v === 'number' ? Math.round( v * 100 ) : v ).join();

	}

	function newJob( entry, key ) {

		const { min, max } = entry.footprint;
		const nx = Math.max( 2, Math.min( DRAPE_CELLS, Math.ceil( ( max.x - min.x ) / 2 ) + 1 ) );
		const nz = Math.max( 2, Math.min( DRAPE_CELLS, Math.ceil( ( max.z - min.z ) / 2 ) + 1 ) );
		const dx = ( max.x - min.x ) / ( nx - 1 ) || 1, dz = ( max.z - min.z ) / ( nz - 1 ) || 1;
		return { key, x0: min.x, z0: min.z, nx, nz, dx, dz, heights: new Float64Array( nx * nz ).fill( NaN ), next: 0, done: false, finished: clock, started: clock, grid: drapes.get( entry )?.key === key ? drapes.get( entry ).grid : null };

	}

	// A few milliseconds a frame: the ground read under each underlay that's draped.
	function readGround() {

		const end = performance.now() + DRAPE_BUDGET;
		const ground = getGround();
		for ( const entry of underlays() ) {

			if ( ! entry.state.snap ) {

				// At a level: flat.
				if ( drapes.has( entry ) ) {

					drapes.delete( entry );
					flatten( entry );

				}

				continue;

			}

			const key = drapeKey( entry );
			let job = drapes.get( entry );
			const age = clock - ( job?.started ?? 0 );
			const again = job?.done && clock - job.finished > ( age < READ_AGAIN_FOR ? READ_AGAIN : READ_AGAIN_LATER );
			if ( ! job || job.key !== key || again ) {

				const fresh = newJob( entry, key );
				if ( job && job.key === key ) fresh.started = job.started;
				job = fresh;
				drapes.set( entry, job );

			}

			if ( job.done ) continue;
			entry.pivot.updateMatrixWorld();
			while ( job.next < job.nx * job.nz ) {

				const i = job.next % job.nx, j = Math.floor( job.next / job.nx );
				entry.pivot.localToWorld( raycaster.ray.origin.set( job.x0 + i * job.dx, 0, job.z0 + j * job.dz ) );
				raycaster.ray.origin.y = 4000;
				raycaster.ray.direction.copy( DOWN );
				const hit = raycaster.intersectObjects( ground, true ).find( h => h.object.isMesh && passesHitFilters( h ) );
				job.heights[ job.next ++ ] = hit ? hit.point.y : NaN;
				if ( job.next % 8 === 0 && performance.now() > end ) return;

			}

			job.done = true;
			job.finished = clock;
			job.grid = groundGrid( job );
			if ( job.grid ) drape( entry, job );
			if ( performance.now() > end ) return;

		}

	}

	// The bare ground under it (bare-ground.js): what's read, with the buildings, conveyors, stacks
	// and trees in the map taken away and gaps filled; null if nothing was read.
	function groundGrid( job ) {

		const h = bareGround( job.heights, job.nx, job.nz, job.dx, job.dz );
		return h && { x0: job.x0, z0: job.z0, nx: job.nx, nz: job.nz, dx: job.dx, dz: job.dz, h };

	}

	// The ground's height (world y) at (x, z) in the underlay's frame, between the grid's nodes.
	function gridAt( g, x, z ) {

		const fx = Math.max( 0, Math.min( g.nx - 1, ( x - g.x0 ) / g.dx ) ), fz = Math.max( 0, Math.min( g.nz - 1, ( z - g.z0 ) / g.dz ) );
		const i = Math.min( g.nx - 2, Math.floor( fx ) ), j = Math.min( g.nz - 2, Math.floor( fz ) );
		const s = fx - i, t = fz - j;
		const k = j * g.nx + i;
		return ( g.h[ k ] * ( 1 - s ) + g.h[ k + 1 ] * s ) * ( 1 - t ) + ( g.h[ k + g.nx ] * ( 1 - s ) + g.h[ k + g.nx + 1 ] * s ) * t;

	}

	// Its lines and words lifted onto the ground read.
	function drape( entry, job ) {

		const data = dataOf( entry );
		if ( ! data || ! job.grid ) return;
		const base = entry.pivot.getWorldPosition( _v ).y;
		const g = job.grid;
		const heightAt = ( u, v ) => gridAt( g, u, - v ) - base + LIFT;
		lift( entry, heightAt );

	}

	function flatten( entry ) {

		lift( entry, () => 0 );

	}

	// Its lines and words at heightAt( u, v ) (m above its up), and draped or not, each point at its
	// own elevation too while it's laid at them (useZ, not snapped to the ground).
	function lift( entry, heightAt ) {

		const data = dataOf( entry );
		if ( ! data ) return;
		data.heightAt = heightAt;
		data.zOn = data.useZ && ! entry.state.snap;
		for ( const layer of data.layers ) {

			const objects = [ layer.lines, ...layer.texts.children ].filter( Boolean );
			for ( const object of objects ) {

				const position = object.geometry.getAttribute( 'position' );
				const zs = data.zOn ? object.userData.z : null;
				for ( let i = 0; i < position.count; i ++ ) position.setY( i, heightAt( position.getX( i ), - position.getZ( i ) ) + ( zs ? zs[ i ] : 0 ) );
				position.needsUpdate = true;
				object.geometry.computeBoundingSphere();
				object.geometry.computeBoundingBox();

			}

		}

		models.dispatchEvent( { type: 'visibility' } );

	}

	onUpdate( dt => {

		clock += dt;
		// A layout just finished loading: its underlays' layers there, and drawn as they say.
		if ( wasLoading && ! layout.loading ) {

			reconcile();
			paintAll();

		}

		wasLoading = layout.loading;
		readGround();

	} );

	// --- snaps and paper ------------------------------------------------------------------------------

	// Its lines, circles and points as snaps.js takes them, on the site (only layers shown).
	function snapShapes( entry ) {

		const data = dataOf( entry );
		const polylines = [];
		const circles = [];
		if ( ! data ) return { polylines, circles };
		const spots = [];
		const { up } = entry.state;
		// At its elevations: each point's own Z on top.
		const zOf = z => data.zOn ? z ?? 0 : 0;
		const site = ( [ u, v ], z ) => [ ...ownToSite( entry.state, [ u, v ] ), up + data.heightAt( u, v ) + zOf( z ) ];
		for ( const layer of data.layers ) {

			if ( ! layer.visible ) continue;
			const name = `${ entry.state.name } · ${ layer.name }`;
			for ( const line of layer.polylines ) {

				polylines.push( { name, ref: entry, points: line.points.map( ( p, i ) => site( p, line.z?.[ i ] ) ), closed: line.closed, smooth: line.smooth ?? null } );
				// Its arcs' middles and centres, as AutoCAD snaps to them.
				for ( const arc of arcsOf( line ) ) for ( const [ kind, at ] of [ [ 'mid', arc.mid ], [ 'centre', arc.centre ] ] ) spots.push( { name, ref: entry, kind, at: ownToSite( entry.state, at ), up: up + data.heightAt( ...at ) + zOf( line.z?.[ 0 ] ) } );

			}

			for ( const c of layer.circles ) circles.push( { name, ref: entry, centre: ownToSite( entry.state, c.centre ), radius: c.radius, up: up + data.heightAt( ...c.centre ) + zOf( c.z ) } );
			for ( const [ i, p ] of layer.points.entries() ) circles.push( { name, ref: entry, centre: ownToSite( entry.state, p ), up: up + data.heightAt( ...p ) + zOf( layer.pointZ?.[ i ] ) } );

		}

		return { polylines, circles, spots };

	}

	// On a print sheet: its lines and words (print-view.js), in its layers' colours made dark enough
	// for white paper. sheet: { lines, texts, mm (m on the ground a mm on paper) }.
	function onPaper( entry, { lines, texts, mm } ) {

		const data = dataOf( entry );
		if ( ! data ) return;
		const site = p => ownToSite( entry.state, p );
		for ( const layer of data.layers ) {

			if ( ! layer.visible ) continue;
			const colour = paperColour( `#${ layer.material.color.getHexString() }` );
			for ( const line of layer.polylines ) lines.push( { points: line.points.map( site ), closed: line.closed, width: PAPER_WIDTH, colour } );
			for ( const p of layer.points ) lines.push( { points: [ site( [ p[ 0 ] - POINT_SIZE, p[ 1 ] ] ), site( [ p[ 0 ] + POINT_SIZE, p[ 1 ] ] ) ], width: PAPER_WIDTH, colour }, { points: [ site( [ p[ 0 ], p[ 1 ] - POINT_SIZE ] ), site( [ p[ 0 ], p[ 1 ] + POINT_SIZE ] ) ], width: PAPER_WIDTH, colour } );
			const spec = entry.params.layers[ layer.index ];
			for ( const text of decodeLayer( entry.params, spec ).texts ) {

				const size = text.height / mm;
				if ( size < PAPER_MIN_TEXT ) continue;
				const r = text.rotation * Math.PI / 180;
				const rows = text.text.split( '\n' );
				const step = text.height * LINE_SPACING;
				const first = text.valign === 'top' ? - text.height : text.valign === 'middle' ? ( rows.length - 1 ) * step / 2 - text.height / 2 : text.valign === 'bottom' ? ( rows.length - 1 ) * step : 0;
				for ( const [ i, row ] of rows.entries() ) {

					const b = first - i * step;
					const at = site( [ text.at[ 0 ] - Math.sin( r ) * b, text.at[ 1 ] + Math.cos( r ) * b ] );
					texts.push( { at, text: row, size, colour, align: text.align === 'center' ? 'center' : text.align === 'right' ? 'right' : 'left', angle: text.rotation - entry.state.heading } );

				}

			}

		}

	}

	// --- the P panel's actions ------------------------------------------------------------------------

	// Move it (and change its params) as one step to undo.
	function place( entry, { east = entry.state.east, north = entry.state.north, heading = entry.state.heading, params = null }, label ) {

		const before = { east: entry.state.east, north: entry.state.north, heading: entry.state.heading, params: entry.params };
		const after = { east, north, heading, params: params ?? entry.params };
		const put = value => {

			const target = history.resolve( entry );
			if ( ! target ) return;
			Object.assign( target.state, { east: value.east, north: value.north, heading: value.heading } );
			if ( value.params !== target.params ) models.setParams( target, value.params );
			else models.apply( target );
			panel.refresh?.( target );

		};
		history.push( { label, refs: [ entry ], undo: () => put( before ), redo: () => put( after ) } );
		put( after );

	}

	// Its elevations in words, for the P panel.
	function zText( entry ) {

		const p = entry.params;
		if ( ! p.zRange ) return 'none (a 2D drawing)';
		const k = UNITS[ p.units ]?.metres ?? 1;
		const range = `Z ${ fmt( p.zRange.min * k ) } to ${ fmt( p.zRange.max * k ) } m`;
		if ( ! p.useZ || entry.state.snap ) return `${ range } (not used: ${ entry.state.snap ? 'draped on the ground' : 'flat at a level' })`;
		return datumEl() === null ? `${ range }, as levels above its Z 0` : `${ range }, read as EL against the datum`;

	}

	// The level its Z 0 goes at, laid at its elevations: EL 0 with the project's datum (so its Zs
	// are ELs), else its lowest Z on the site point's level (level 0: the ground there on the map).
	function zeroLevel( params ) {

		const el = datumEl();
		if ( el !== null ) return fromElevation( 0, el );
		return - ( params.zRange?.min ?? 0 ) * ( UNITS[ params.units ]?.metres ?? 1 );

	}

	// Laid at its own elevations (Z), or draped on the ground: one step to undo.
	function layAtZ( entry, on ) {

		// (useZ given either way: setParams keeps what isn't given.)
		const before = { up: entry.state.up, snap: entry.state.snap, params: { ...entry.params, useZ: !! entry.params.useZ } };
		const after = on ? { up: zeroLevel( entry.params ), snap: false, params: { ...entry.params, useZ: true } } : { up: null, snap: true, params: { ...entry.params, useZ: false } };
		const put = value => {

			const target = history.resolve( entry );
			if ( ! target ) return;
			Object.assign( target.state, { up: value.up ?? target.state.up, snap: value.snap } );
			models.setParams( target, value.params );
			panel.refresh?.( target );

		};
		history.push( { label: on ? `lay ${ entry.state.name } at its elevations` : `drape ${ entry.state.name } on the ground`, refs: [ entry ], undo: () => put( before ), redo: () => put( after ) } );
		put( after );
		if ( on && datumEl() === null ) toast( 'No datum set: its lowest Z is on the site point\'s ground. Set the site point\'s EL (the datum, in the Show panel) to put its Zs at their true elevations' );

	}

	// The next click on the map (snapping) is the drawing's new base point: it stays where it is.
	function startPick( entry ) {

		picking = entry;
		document.body.classList.add( 'cad-picking' );
		toast( 'Click the point on the drawing to be its base point (snaps work). Esc cancels' );

	}

	function stopPick() {

		picking = null;
		document.body.classList.remove( 'cad-picking' );

	}

	// Before the editor's own clicks (on the window, as it's caught first).
	window.addEventListener( 'pointerdown', e => {

		if ( ! picking || e.button !== 0 || e.target !== canvas ) return;
		e.stopImmediatePropagation();
		e.preventDefault();
		const entry = history.resolve( picking );
		stopPick();
		justPicked = true;
		if ( ! entry ) return;
		const snapped = snaps?.snap( e ) ?? null;
		const at = snapped ?? groundAt( e.clientX, e.clientY );
		if ( ! at ) return toast( 'Nothing there to pick: click on the drawing' );
		const base = drawingOf( entry.params, entry.state, [ at.east, at.north ] ).map( v => round( v ) );
		place( entry, { east: round( at.east ), north: round( at.north ), params: { ...entry.params, base } }, 'pick the drawing\'s base point' );
		toast( `Base point: ${ base[ 0 ] }, ${ base[ 1 ] } in the drawing, at ${ round( at.east ) } m east, ${ round( at.north ) } m north` );

	}, true );
	// The press that picked doesn't also click or drag what's under it.
	for ( const type of [ 'pointerup', 'click' ] ) window.addEventListener( type, e => {

		if ( e.target === canvas && justPicked ) {

			e.stopImmediatePropagation();
			if ( type === 'click' || type === 'pointerup' ) justPicked = type === 'pointerup';

		}

	}, true );
	window.addEventListener( 'keydown', e => {

		if ( picking && e.key === 'Escape' ) {

			stopPick();
			toast( 'Base point not changed' );

		}

	} );

	function groundAt( x, y ) {

		const rect = canvas.getBoundingClientRect();
		_ndc.set( ( x - rect.left ) / rect.width * 2 - 1, - ( y - rect.top ) / rect.height * 2 + 1 );
		setFromView( raycaster, _ndc, camera );
		const hit = raycaster.intersectObjects( [ ...getGround(), models.group ], true ).find( h => h.object.isMesh && passesHitFilters( h ) );
		return hit ? localToEnu( hit.point ) : null;

	}

	function zoomTo( entry ) {

		const box = underlayExtentsOnSite( entry.params, entry.state );
		const plan = getPlanView();
		if ( ! plan ) return;
		const at = { east: ( box.east0 + box.east1 ) / 2, north: ( box.north0 + box.north1 ) / 2, halfHeight: Math.max( 10, Math.max( box.north1 - box.north0, ( box.east1 - box.east0 ) * canvas.clientHeight / Math.max( 1, canvas.clientWidth ) ) * 0.6 ) };
		if ( plan.on ) plan.exit();
		plan.enter( at );

	}

	function sizeText( entry ) {

		const { min, max } = entry.params.extents;
		const k = metresPerUnitOf( entry.params );
		const kb = Math.round( JSON.stringify( entry.params ).length / 1000 );
		return `${ round( ( max[ 0 ] - min[ 0 ] ) * k, 1 ) } × ${ round( ( max[ 1 ] - min[ 1 ] ) * k, 1 ) } m, ${ kb } kB`;

	}

	// --- importing ------------------------------------------------------------------------------------

	const fileInput = Object.assign( document.createElement( 'input' ), { type: 'file', accept: '.dxf,.dwg,.pdf', hidden: true } );
	document.body.append( fileInput );
	let replacing = null;
	fileInput.addEventListener( 'change', () => {

		const file = fileInput.files[ 0 ];
		fileInput.value = '';
		if ( file ) openFile( file, { replace: replacing } );

	} );

	function chooseFile( entry = null ) {

		replacing = entry;
		fileInput.click();

	}

	const card = document.createElement( 'section' );
	card.className = 'cad-import-card';
	card.hidden = true;
	card.setAttribute( 'role', 'dialog' );
	card.setAttribute( 'aria-label', 'Import a CAD drawing' );
	document.body.append( card );
	// The drawing being set up: { name, drawing, report, replace }.
	let pending = null;

	// A file chosen (Import, a drop, or Replace drawing): read, and its card opened. A DWG is converted
	// to DXF on the server first (convertDwg) and then opened as the DXF it became; a binary DXF is
	// refused, saying how to get an ASCII one.
	async function openFile( file, { replace = null } = {} ) {

		try {

			const bytes = new Uint8Array( await file.arrayBuffer() );
			if ( /\.dwg$/i.test( file.name ) || isDwg( bytes ) ) openDrawing( parseDxf( await convertDwg( file, bytes ) ), file.name, { replace } );
			else if ( /\.pdf$/i.test( file.name ) || /^%PDF-/.test( String.fromCharCode( ...bytes.subarray( 0, 5 ) ) ) ) {

				let raw;
				try {

					raw = await parsePdf( bytes );

				} catch ( err ) {

					// A scan: no linework to trace, so it's drawn as a picture and laid as an image underlay.
					if ( err instanceof PdfError && err.scanned && ! replace && api.openImage ) return await openScan( file.name, bytes );
					throw err;

				}

				openPdf( raw, file.name, { replace } );

			} else openDrawing( parseDxf( bytes ), file.name, { replace } );

		} catch ( err ) {

			showBanner( err instanceof DxfError ? err.message : err instanceof PdfError ? `${ file.name }: ${ err.message }` : `Could not read ${ file.name }: ${ err.message }`, 12000 );

		}

	}

	// A scanned PDF (its first page has no linework, only a picture): each page drawn by pdf.js
	// (pdf-render.js, loaded now) at the most dots an inch a picture is kept at, and opened in the
	// image import card (image-underlays.js) scaled as a scan at that dpi: its drawing's scale
	// (1:100) sets its size on the ground, and its page can be changed there.
	async function openScan( name, bytes ) {

		showBanner( `${ name } is a scanned drawing: reading it as a picture…`, 60000 );
		const { openScannedPdf } = await import( './pdf-render.js' );
		const scan = await openScannedPdf( bytes );
		const base = name.replace( /\.pdf$/i, '' );
		// Kept for this visit: Trace into CAD lines (trace-tool.js) draws its page again sharper.
		api.lastScan = { base, name, bytes, pages: scan.pages, pdf: true };
		const show = async ( page, ratio = '1:100' ) => {

			const drawn = await scan.render( page, MAX_SIDE );
			const file = new File( [ drawn.blob ], `${ base }${ scan.pages > 1 ? ` p${ page }` : '' }.png`, { type: 'image/png' } );
			return api.openImage( file, { scan: { dpi: drawn.dpi, page, pages: scan.pages, ratio, turnTo: show } } );

		};
		if ( await show( 1 ) !== false ) showBanner( `${ name } is a scanned drawing: it comes in as an image underlay. Set its scale (1:100) to size it, or calibrate it by two points once it's placed.`, 8000 );

	}

	// A DWG's bytes sent to the server (worker/drive/dwg.js: CloudConvert, or AutoCAD in Autodesk's cloud, saves it as
	// DXF), and the DXF's bytes back. What's stored is the underlay made from the DXF, as for any DXF.
	// Where DWG import isn't set up (no converter's keys, or a server without the route), it says how to
	// convert it instead.
	async function convertDwg( file, bytes ) {

		const convertIt = `In AutoCAD use Save As and pick a DXF type (AutoCAD 2018 DXF is fine), or convert it with a free DWG to DXF converter (ODA File Converter), then import the .dxf.`;
		if ( ! isDwg( bytes ) ) throw new DxfError( `${ file.name } isn't a DWG (a DWG starts with AC10): is it another kind of file renamed? ${ convertIt }` );
		if ( bytes.length > DWG_BYTES ) throw new DxfError( `${ file.name } is ${ Math.round( bytes.length / 1048576 ) } MB, more than the ${ DWG_BYTES / 1048576 } MB a DWG can be here. Purge it and leave out what isn't needed (or bind fewer xrefs), or save it as DXF: ${ convertIt }` );
		showBanner( `Converting ${ file.name }… this can take up to a minute`, 240000 );
		let res;
		try {

			res = await fetch( new URL( `api/dwg-to-dxf?name=${ encodeURIComponent( file.name ) }`, document.baseURI ), { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: bytes, credentials: 'same-origin' } );

		} catch {

			throw new DxfError( `${ file.name } couldn't be sent to be converted: are you online? Try again, or: ${ convertIt }` );

		}

		if ( res.ok ) {

			showBanner( `${ file.name } converted to DXF`, 2500 );
			return new Uint8Array( await res.arrayBuffer() );

		}

		const said = await res.json().catch( () => ( {} ) );
		const reason = said.reason ?? ( res.status === 401 ? 'sign-in' : res.status === 404 || res.status === 405 ? 'off' : 'failed' );
		const why = {
			off: `${ file.name } is a DWG, AutoCAD's own format. DWG import is coming; until then: ${ convertIt }`,
			'sign-in': `Sign in to import a DWG (it's converted to DXF on the server), or: ${ convertIt }`,
			'too-big': `${ file.name } is too big to convert (${ said.error ?? `over ${ DWG_BYTES / 1048576 } MB` }). Purge it, or: ${ convertIt }`,
			'not-dwg': `${ file.name } isn't a DWG that can be read. ${ convertIt }`,
			busy: `${ file.name } wasn't converted: ${ said.error ?? 'too many at once' }.`,
		}[ reason ] ?? `${ file.name } wasn't converted: ${ said.error ?? `the server answered ${ res.status }` }.${ /DXF/.test( said.error ?? '' ) ? '' : ` ${ convertIt }` }`;
		throw new DxfError( why );

	}

	// A PDF's page read (pdf.js, in points) into the card at 1:ratio, in millimetres on the site.
	function openPdf( raw, name, { replace = null, ratio = 100 } = {} ) {

		openDrawing( pdfInMillimetres( raw, POINT_MM * ratio ), name, { replace, pdf: { raw, ratio } } );

	}

	// A drawing read (dxf.js, or pdf.js scaled) into the card.
	function openDrawing( drawing, name, { replace = null, pdf = null } = {} ) {

		if ( ! drawing.lines.length && ! drawing.texts.length && ! drawing.points.length ) throw new DxfError( `${ name } has nothing in it that can be drawn (lines, arcs, polylines, text...). Is everything in it 3D solids, or in paper space? Explode or flatten it in AutoCAD, or export the model space, and import that.` );
		const replaceEntry = replace ? history.resolve( replace ) : null;
		const included = new Set( drawing.layers.map( l => l.name ) );
		const room = roomFor( replaceEntry );
		const first = makeUnderlay( drawing, { name, units: pdf ? 'mm' : replaceEntry?.params.units ?? null, maxBytes: room } );
		pending = { name, drawing, report: first.report, params: first.params, units: first.params.units, included, replace: replaceEntry, room, pdf };
		renderCard();
		card.hidden = false;

	}

	// The room (bytes) the project has for an underlay (cad-underlay-design.js underlayRoom): 1 MB
	// less the project as it is, without the one it replaces, less a margin.
	function roomFor( replace = null ) {

		const data = layout.getData?.();
		if ( ! data ) return MAX_BYTES;
		let bytes = JSON.stringify( data ).length;
		if ( replace ) bytes -= JSON.stringify( models.toConfig( replace ) ).length + 1;
		return underlayRoom( bytes );

	}

	function closeCard() {

		card.hidden = true;
		pending = null;

	}

	// The card: what the drawing is (its extents and layers, with what's on each), its units, where
	// it goes, its turn and level, a preview; Import or Cancel.
	function renderCard() {

		const p = pending;
		const { min, max } = p.drawing.extents ?? { min: [ 0, 0 ], max: [ 0, 0 ] };
		const w = max[ 0 ] - min[ 0 ], h = max[ 1 ] - min[ 1 ];
		const counts = name => p.report.layers.find( l => l.name === name ) ?? { lines: 0, circles: 0, texts: 0, points: 0, hatch: 0 };
		const layerRows = p.drawing.layers.filter( l => p.report.layers.some( r => r.name === l.name ) ).map( l => {

			const c = counts( l.name );
			const what = [ c.lines + c.circles ? `${ c.lines + c.circles } line${ c.lines + c.circles === 1 ? '' : 's' }` : '', c.texts ? `${ c.texts } text` : '', c.points ? `${ c.points } point${ c.points === 1 ? '' : 's' }` : '', c.hatch ? `${ c.hatch } hatch` : '' ].filter( Boolean ).join( ', ' );
			return `<label class="layer${ ! l.on || l.frozen ? ' off' : '' }"><input type="checkbox" data-layer="${ attr( l.name ) }" ${ p.included.has( l.name ) ? 'checked' : '' }><span class="swatch" style="background:${ l.colour }"></span><span class="name">${ html( l.name ) }</span><span class="what">${ what }${ ! l.on ? ' · off' : l.frozen ? ' · frozen' : '' }</span></label>`;

		} ).join( '' );
		const replacing = !! p.replace;
		card.innerHTML = `
			<header><span class="title">${ replacing ? 'Replace drawing' : 'Import CAD drawing' }</span><button type="button" class="close" title="Cancel" aria-label="Cancel">×</button></header>
			<p class="file"><b>${ html( p.name ) }</b> · ${ p.pdf ? `PDF ${ html( p.drawing.version ?? '' ) } · page 1 of ${ p.pdf.raw.page.count } · ${ fmt( p.pdf.raw.page.width * POINT_MM ) } × ${ fmt( p.pdf.raw.page.height * POINT_MM ) } mm sheet` : `${ p.drawing.version ? `DXF ${ html( versionName( p.drawing.version ) )}` : 'DXF' } · ${ fmt( w ) } × ${ fmt( h ) } drawing units` }</p>
			<canvas class="preview" width="${ PREVIEW[ 0 ] * 2 }" height="${ PREVIEW[ 1 ] * 2 }" aria-label="Preview of the drawing"></canvas>
			<div class="grid">
				${ p.pdf ? `<label>Scale <input class="pdf-scale" type="text" value="1:${ round( p.pdf.ratio, 3 ) }" title="1:50, or 1/4&quot; = 1'-0&quot;"></label>` : `<label>Drawing units <select class="units">${ Object.entries( UNITS ).map( ( [ key, u ] ) => `<option value="${ key }" ${ key === p.units ? 'selected' : '' }>${ u.name }</option>` ).join( '' ) }</select></label>` }
				<span class="hint units-hint">${ unitsHint() }</span>
			</div>
			${ replacing ? '<p class="hint">The new drawing goes where this one is: the same base point, turn, scale and level. Layers with the same names keep their colour, and whether they\'re shown or locked.</p>' : `
			<fieldset class="where"><legend>Where it goes</legend>
				<label><input type="radio" name="cad-where" value="centre" checked><span>Its middle in the middle of the view</span></label>
				<label><input type="radio" name="cad-where" value="origin"><span>Its coordinates are east and north of the site point: its 0, 0 on the site point (a drawing surveyed from it)</span></label>
				<label><input type="radio" name="cad-where" value="point"><span>This point of the drawing on the site point: <span class="xy">x <input class="px" type="number" step="any" value="${ round( ( min[ 0 ] + max[ 0 ] ) / 2, 3 ) }"> y <input class="py" type="number" step="any" value="${ round( ( min[ 1 ] + max[ 1 ] ) / 2, 3 ) }"></span></span></label>
			</fieldset>
			<div class="grid">
				<label>Turn (° clockwise) <input class="turn" type="number" step="any" value="0"></label>
				<label>Lies <select class="lies">${ p.drawing.zRange ? '<option value="z" selected>at its own elevations (Z)</option>' : '' }<option value="ground">draped on the ground</option><option value="level">flat at a level</option></select></label>
				<label class="level-field" hidden>${ datumEl() === null ? 'Level (m above the site point)' : 'Level EL (m)' } <input class="level" type="number" step="any" value="${ datumEl() === null ? 0 : round( datumEl(), 3 ) }"></label>
			</div>
			${ p.drawing.zRange ? `<div class="z-field">
				<p class="hint z-range"></p>
				${ datumEl() === null ? `<label>Site point EL (m) <input class="site-el" type="number" step="any" placeholder="the ground's EL there"></label>
				<p class="hint">Its Zs are elevations. This project has no datum yet: give the EL of the site point (its ground) and it's set, so the drawing sits at its true elevations. Left empty, its lowest Z goes on the site point's ground.</p>` : `<p class="hint">Its Zs read as EL against the project's datum (site point = EL ${ round( datumEl(), 3 ) }).</p>` }
			</div>` : '' }` }
			<div class="layers"><div class="layers-head"><span>Layers (${ p.report.layers.length })</span><button type="button" class="all">All</button><button type="button" class="none">None</button></div>${ layerRows }</div>
			<p class="size"></p>
			<footer><button type="button" class="cancel">Cancel</button><button type="button" class="go primary">${ replacing ? 'Replace' : 'Import' }</button></footer>`;
		card.querySelector( '.close' ).addEventListener( 'click', closeCard );
		card.querySelector( '.cancel' ).addEventListener( 'click', closeCard );
		card.querySelector( '.go' ).addEventListener( 'click', () => finish() );
		card.querySelector( '.units' )?.addEventListener( 'change', e => {

			p.units = e.target.value;
			card.querySelector( '.units-hint' ).innerHTML = unitsHint();
			const z = card.querySelector( '.z-range' );
			if ( z ) z.textContent = zRangeText();

		} );
		// A PDF's scale: its drawing made again at it (and the point fields with its middle).
		card.querySelector( '.pdf-scale' )?.addEventListener( 'change', e => {

			const ratio = pdfScale( e.target.value.trim() );
			e.target.classList.toggle( 'invalid', ratio === null );
			if ( ratio === null ) return;
			p.pdf.ratio = ratio;
			p.drawing = pdfInMillimetres( p.pdf.raw, POINT_MM * ratio );
			( { report: p.report, params: p.params } = makeUnderlay( p.drawing, { name: p.name, units: 'mm', maxBytes: p.room } ) );
			const e2 = p.drawing.extents;
			const [ px, py ] = [ card.querySelector( '.px' ), card.querySelector( '.py' ) ];
			if ( px && py ) [ px.value, py.value ] = [ round( ( e2.min[ 0 ] + e2.max[ 0 ] ) / 2, 3 ), round( ( e2.min[ 1 ] + e2.max[ 1 ] ) / 2, 3 ) ];
			card.querySelector( '.units-hint' ).innerHTML = unitsHint();
			refreshSize();
			drawPreview();

		} );
		card.querySelector( '.lies' )?.addEventListener( 'change', e => {

			card.querySelector( '.level-field' ).hidden = e.target.value !== 'level';
			const z = card.querySelector( '.z-field' );
			if ( z ) z.hidden = e.target.value !== 'z';

		} );
		const zRange = card.querySelector( '.z-range' );
		if ( zRange ) zRange.textContent = zRangeText();
		const tickAll = on => {

			p.included = new Set( on ? p.report.layers.map( l => l.name ) : [] );
			for ( const box of card.querySelectorAll( '[data-layer]' ) ) box.checked = on;
			refreshSize();
			drawPreview();

		};
		card.querySelector( '.all' ).addEventListener( 'click', () => tickAll( true ) );
		card.querySelector( '.none' ).addEventListener( 'click', () => tickAll( false ) );
		card.querySelector( '.layers' ).addEventListener( 'change', e => {

			const name = e.target.dataset?.layer;
			if ( name === undefined ) return;
			if ( e.target.checked ) p.included.add( name );
			else p.included.delete( name );
			refreshSize();
			drawPreview();

		} );
		// Keys typed in the card don't drive the camera.
		card.addEventListener( 'keydown', e => {

			e.stopPropagation();
			if ( e.key === 'Escape' ) closeCard();

		} );
		refreshSize();
		drawPreview();

	}

	// The drawing's elevations at the units chosen.
	function zRangeText() {

		const p = pending;
		const r = p?.drawing.zRange;
		if ( ! r ) return '';
		const k = UNITS[ p.units ]?.metres ?? 1;
		return `Its elevations: Z ${ fmt( r.min * k ) } to ${ fmt( r.max * k ) } m (3D polylines and lines, contours' and blocks' elevations).`;

	}

	// What the units make the drawing, and where they came from.
	function unitsHint() {

		const p = pending;
		const { min, max } = p.drawing.extents ?? { min: [ 0, 0 ], max: [ 0, 0 ] };
		const k = UNITS[ p.units ].metres;
		if ( p.pdf ) return `At 1:${ round( p.pdf.ratio, 3 ) } its linework is ${ fmt( ( max[ 0 ] - min[ 0 ] ) * k ) } × ${ fmt( ( max[ 1 ] - min[ 1 ] ) * k ) } m (1:50, or 1/4" = 1'-0")`;
		const from = p.drawing.units ? `From the file: ${ p.drawing.units.name }` : p.report.guessedUnits === 'mm' ? 'Not in the file: it\'s big, so probably millimetres' : 'Not in the file: taken as metres';
		return `${ html( from ) }. ${ fmt( ( max[ 0 ] - min[ 0 ] ) * k ) } × ${ fmt( ( max[ 1 ] - min[ 1 ] ) * k ) } m`;

	}

	// The drawing with only the layers ticked.
	function chosenDrawing() {

		const p = pending;
		const keep = item => p.included.has( item.layer );
		return { ...p.drawing, lines: p.drawing.lines.filter( keep ), circles: p.drawing.circles.filter( keep ), texts: p.drawing.texts.filter( keep ), points: p.drawing.points.filter( keep ) };

	}

	// How big it'll be in the project, and what will be left out to keep it small enough to save.
	function refreshSize() {

		const p = pending;
		const element = card.querySelector( '.size' );
		const chosen = p.report.layers.filter( l => p.included.has( l.name ) );
		const all = p.report.layers.length;
		// The first make's size, in proportion to the lines kept (made again for real on Import).
		const share = all ? chosen.reduce( ( n, l ) => n + l.lines + l.circles + l.texts + l.hatch + l.points + 1, 0 ) / Math.max( 1, p.report.layers.reduce( ( n, l ) => n + l.lines + l.circles + l.texts + l.hatch + l.points + 1, 0 ) ) : 0;
		const kb = Math.round( p.report.bytes * share / 1000 );
		const notes = [ ...p.drawing.warnings ];
		// Too big even at its coarsest (for all its layers): what's ticked may fit.
		const over = ! p.report.fits && p.report.bytes * share > p.room;
		if ( over ) notes.push( p.report.warnings.find( w => /^Too big/.test( w ) ) );
		else if ( p.report.dropped.length ) notes.push( `To keep the project under 1 MB: ${ p.report.warnings.filter( w => /left out|simplified/i.test( w ) ).join( '; ' ).toLowerCase() }. Untick layers you don't need to keep more of the rest.` );
		element.innerHTML = `${ chosen.length } of ${ all } layers, about ${ kb.toLocaleString( 'en-CA' ) } kB in the project (room for ${ Math.round( p.room / 1000 ).toLocaleString( 'en-CA' ) } kB).${ notes.length ? `<br><span class="warn">${ notes.map( html ).join( '<br>' ) }</span>` : '' }`;
		card.querySelector( '.go' ).disabled = chosen.length === 0 || over;

	}

	function drawPreview() {

		const p = pending;
		const element = card.querySelector( '.preview' );
		const c = element.getContext( '2d' );
		const [ W, H ] = [ element.width, element.height ];
		c.fillStyle = '#0b1015';
		c.fillRect( 0, 0, W, H );
		const e = p.drawing.extents;
		if ( ! e ) return;
		const pad = 16;
		const s = Math.min( ( W - 2 * pad ) / Math.max( 1e-9, e.max[ 0 ] - e.min[ 0 ] ), ( H - 2 * pad ) / Math.max( 1e-9, e.max[ 1 ] - e.min[ 1 ] ) );
		const ox = ( W - ( e.max[ 0 ] - e.min[ 0 ] ) * s ) / 2, oy = ( H - ( e.max[ 1 ] - e.min[ 1 ] ) * s ) / 2;
		const at = ( [ x, y ] ) => [ ox + ( x - e.min[ 0 ] ) * s, H - oy - ( y - e.min[ 1 ] ) * s ];
		const colours = new Map( p.drawing.layers.map( l => [ l.name, l.colour ] ) );
		const off = new Set( p.drawing.layers.filter( l => ! l.on || l.frozen ).map( l => l.name ) );
		c.lineWidth = 1.5;
		let drawn = 0;
		for ( const line of p.drawing.lines ) {

			if ( ! p.included.has( line.layer ) ) continue;
			if ( ++ drawn > 60000 ) break;
			c.strokeStyle = colours.get( line.layer ) ?? '#ffffff';
			c.globalAlpha = off.has( line.layer ) ? 0.3 : 1;
			c.beginPath();
			line.points.forEach( ( q, i ) => {

				const [ x, y ] = at( q );
				if ( i ) c.lineTo( x, y );
				else c.moveTo( x, y );

			} );
			if ( line.closed ) c.closePath();
			c.stroke();

		}

		c.globalAlpha = 1;
		c.strokeStyle = 'rgba( 255, 214, 10, 0.6 )';
		c.setLineDash( [ 6, 6 ] );
		c.strokeRect( ...at( [ e.min[ 0 ], e.max[ 1 ] ] ), ( e.max[ 0 ] - e.min[ 0 ] ) * s, ( e.max[ 1 ] - e.min[ 1 ] ) * s );
		c.setLineDash( [] );

	}

	// Import (or Replace): made at the units chosen, from the layers ticked, and placed.
	async function finish() {

		const p = pending;
		const read = selector => card.querySelector( selector );
		const { params, report } = makeUnderlay( chosenDrawing(), { name: p.name, units: p.units, maxBytes: p.room } );
		// Too big for the project even at its coarsest: refused, the card left open to untick layers.
		if ( ! report.fits ) {

			showBanner( `${ p.name }: ${ report.warnings.find( w => /^Too big/.test( w ) ) }`, 12000 );
			return null;

		}

		if ( p.replace ) {

			replaceDrawing( p.replace, params, report );
			closeCard();
			return;

		}

		const where = card.querySelector( 'input[name="cad-where"]:checked' )?.value ?? 'centre';
		const centre = viewCentre();
		const placed = placeUnderlay( params, where, { centre, point: [ Number( read( '.px' ).value ), Number( read( '.py' ).value ) ] } );
		// Typed as an EL with the datum set; kept above the site point.
		const lies = read( '.lies' ).value;
		let level = lies === 'level' ? fromElevation( Number( read( '.level' ).value ) || 0, datumEl() ) : null;
		if ( lies === 'z' && placed.params.zRange ) {

			// At its own elevations: the site point's EL typed sets the project's datum first.
			const typed = read( '.site-el' )?.value.trim();
			if ( datumEl() === null && typed && Number.isFinite( Number( typed ) ) && setDatum ) setDatum( Number( typed ) );
			placed.params = { ...placed.params, useZ: true };
			level = zeroLevel( placed.params );
			if ( datumEl() === null ) toast( 'No datum set: its lowest Z is on the site point\'s ground. Set the site point\'s EL (the datum, in the Show panel) to put its Zs at their true elevations' );

		}

		const name = p.name.replace( /\.(dxf|dwg|pdf)$/i, '' );
		const config = { kind: KIND, name, east: placed.east, north: placed.north, up: level, heading: ( ( Number( read( '.turn' ).value ) || 0 ) % 360 + 360 ) % 360, scale: 1, params: placed.params };
		closeCard();
		try {

			const entry = await models.load( config );
			const step = {
				label: `import ${ p.name }`,
				refs: [ entry ],
				undo: () => {

					const target = history.resolve( entry );
					if ( target ) {

						step.config = models.toConfig( target );
						models.remove( target );

					}

				},
				redo: async () => {

					const back = await models.load( step.config ?? config );
					step.refs = [ back ];

				},
			};
			history.push( step );
			sidebar.select?.( entry );
			const notes = report.dropped.length || report.tolerance > 0.002 ? ` (${ report.warnings.filter( w => /left out|simplified/i.test( w ) ).join( '; ' ).toLowerCase() })` : '';
			toast( `${ p.name }: ${ params.layers.length } layers imported${ notes }. Its layers are in the Show panel` );
			if ( where !== 'centre' ) zoomTo( entry );
			return entry;

		} catch ( err ) {

			showBanner( `Could not import ${ p.name }: ${ err.message }`, 10000 );
			return null;

		}

	}

	// A new revision put in place of an underlay's drawing: the same base point, turn, scale and
	// level; layers of the same name keep theirs; new ones come in, gone ones go. One step to undo.
	function replaceDrawing( entry, params, report ) {

		const group = models.idOf( entry );
		const before = { params: entry.params, layers: layers.drawing };
		let state = layers.drawing;
		const old = groupLayers( state, group );
		const ids = [];
		const fresh = [];
		for ( const layer of params.layers ) {

			const same = old.find( l => l.name === layer.name );
			if ( same ) ids.push( same.id );
			else {

				ids.push( null );
				fresh.push( layer );

			}

		}

		const keep = new Set( ids.filter( Boolean ) );
		state = { ...state, layers: state.layers.filter( l => l.group !== group || keep.has( l.id ) ) };
		const added = addGroupLayers( state, group, fresh.map( l => ( { name: l.name, colour: l.colour, shown: ! l.off } ) ) );
		state = added.state;
		let n = 0;
		const next = withLayerIds( { ...params, base: entry.params.base, scale: entry.params.scale, ...entry.params.useZ && params.zRange ? { useZ: true } : {} }, ids.map( id => id ?? added.ids[ n ++ ] ) );
		// Its units as they were set, if the new file says nothing else.
		const after = { params: next, layers: state };
		const put = value => {

			const target = history.resolve( entry );
			if ( ! target ) return;
			layers.setDrawing( value.layers, { save: true } );
			models.setParams( target, value.params );

		};
		history.push( { label: `replace ${ entry.state.name }'s drawing`, refs: [ entry ], undo: () => put( before ), redo: () => put( after ) } );
		put( after );
		toast( `Drawing replaced with ${ params.file }: ${ params.layers.length } layers${ report.dropped.length ? ' (some left out to keep it small enough to save)' : '' }` );

	}

	// Where the view looks: the plan view's middle, or in front of the camera on the ground.
	function viewCentre() {

		const plan = getPlanView();
		if ( plan?.on ) return { east: round( plan.view.east, 1 ), north: round( plan.view.north, 1 ) };
		const player = getPlayer();
		return { east: round( player.east, 1 ), north: round( player.north, 1 ) };

	}

	// The library's Import button takes .dxf, .dwg (converted on the server) and .pdf.
	sidebar.addImporter?.( file => /\.(dxf|dwg|pdf)$/i.test( file.name ), file => openFile( file ) );

	const api = {
		openFile,
		// For tests and the console: a DXF's text opened in the card as if it were a file.
		openText: ( text, name = 'drawing.dxf', options ) => openDrawing( parseDxf( text ), name, options ),
		finish,
		close: closeCard,
		get pending() {

			return pending ? { name: pending.name, units: pending.units, layers: pending.report.layers.map( l => l.name ), included: [ ...pending.included ], bytes: pending.report.bytes, fits: pending.report.fits, room: pending.room } : null;

		},
		card,
		underlays,
		siteOf: ( entry, point ) => siteOf( entry.params, entry.state, point ),
		drapeOf: entry => drapes.get( entry ) ?? null,
		snapShapes,
		layAtZ,
		zoomTo,
		startPick,
		maxBytes: MAX_BYTES,
		roomFor,
		// The image import's openFile (image-underlays.js), set by main.js: a scanned PDF goes there.
		openImage: null,
	};
	if ( window.twin ) window.twin.cadUnderlays = api;
	return api;

}

// White and the palest colours print black on white paper (as AutoCAD plots colour 7); the rest
// darker by a third so they read.
function paperColour( hex ) {

	const [ r, g, b ] = [ 1, 3, 5 ].map( k => parseInt( hex.slice( k, k + 2 ), 16 ) );
	const light = ( 0.2126 * r + 0.7152 * g + 0.0722 * b ) / 255;
	if ( light > 0.85 ) return '#000000';
	if ( light < 0.6 ) return hex;
	return `#${ [ r, g, b ].map( v => Math.round( v * 0.66 ).toString( 16 ).padStart( 2, '0' ) ).join( '' ) }`;

}

function versionName( version ) {

	return { AC1009: 'R12', AC1012: 'R13', AC1014: 'R14', AC1015: '2000', AC1018: '2004', AC1021: '2007', AC1024: '2010', AC1027: '2013', AC1032: '2018' }[ version ] ?? version;

}

function fmt( v ) {

	const a = Math.abs( v );
	return ( Math.round( v * ( a >= 100 ? 1 : a >= 1 ? 100 : 1000 ) ) / ( a >= 100 ? 1 : a >= 1 ? 100 : 1000 ) ).toLocaleString( 'en-CA' );

}

function round( v, places = 3 ) {

	return Math.round( v * 10 ** places ) / 10 ** places;

}

function html( s ) {

	return String( s ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );

}

const attr = html;
