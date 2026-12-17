// A CAD underlay as plain data: a DXF drawing (dxf.js) stored compactly in a placed item's params,
// and where it goes on the site. No three.js and no page, so Node tests and the MCP server
// (worker/drive/mcp.js) can import it; cad-underlays.js draws it and its import card.
//
// The item's config: { kind: 'cad-underlay', name, east, north, up, heading, params }: east and
// north are where the drawing's base point is on the site (metres east and north of the site
// point), heading turns it (degrees clockwise, as any item's), and up is null for a drawing draped
// on the ground or the level it lies flat at (m above the site point); with useZ, the level its Z 0
// is at, each point raised by its own Z (so with the project's datum, up = -datum: its Zs are ELs).
// params:
//   file: the DXF's file name
//   units: what a drawing unit is ('mm', 'm', 'ft' ...: UNITS), changeable after; importUnits: what
//          it was read as, which the stored geometry is in
//   scale: a further factor (1), for a drawing at the wrong scale
//   base: [ x, y ] the base point in drawing units (the point that sits at east, north)
//   origin: [ x, y ] in drawing units: what the stored geometry is relative to
//   extents: { min: [ x, y ], max: [ x, y ] } the drawing's, in drawing units
//   layers: [ { name, colour, id?, off?, lines, circles?, points?, texts?, hatch?, n } ] each DXF
//          layer with anything on it: its colour as the DXF has it, the id of the drawing layer
//          made for it (cad-layers.js, in the underlay's group), off: true when it was off or frozen
//          in the DXF; lines, circles, points and hatch packed (encodeNumbers: millimetres at the
//          import units, each step from the one before), texts [ [ x, y, height (mm), rotation
//          (tenths of a degree), words, alignment ] ]; n: [ lines, circles, texts, points, hatch ]
//          as imported
//   dropped: [ 'hatch', 'text' ] what was left out to keep it small, tolerance: how far (m) lines
//          were simplified, when more than SIMPLIFY[ 0 ]
//   zRange: { min, max } the drawing's elevations (Z, drawing units at the import units), when it
//          has any: then each layer with any has z, every point's Z packed (millimetres at the
//          import units, each a step from the one before) in order: its lines' points, its hatch's,
//          its circles' centres, its points; and its texts a seventh value, their Z (mm)
//   useZ: true while it's laid at its own elevations (the item's up its Z 0's level, not draped)
//   traced: true when it was traced from a scanned drawing (trace-tool.js), not read from a file:
//          then Export DXF takes its lines with the plan's, as there's no file of them to go back to
//
// A project can be saved at up to 1 MB (worker/drive/build.js), so a drawing is kept under the room
// the project has left for it (underlayRoom: 1 MB less the rest of the project, less a margin, and
// MAX_BYTES at the most): hatches' boundaries are left out first, then text, then lines are
// simplified further (to SIMPLIFY's steps) until it fits. One that doesn't fit even then is
// reported so (report.fits false), and not imported.

import { aciColour } from './dxf.js';
import { groupLayers, layerById } from './cad-layers.js';

export const KIND = 'cad-underlay';
// Drawing units, as metres.
export const UNITS = {
	mm: { name: 'millimetres', metres: 0.001 },
	cm: { name: 'centimetres', metres: 0.01 },
	dm: { name: 'decimetres', metres: 0.1 },
	m: { name: 'metres', metres: 1 },
	km: { name: 'kilometres', metres: 1000 },
	in: { name: 'inches', metres: 0.0254 },
	ft: { name: 'feet', metres: 0.3048 },
	'us-ft': { name: 'US survey feet', metres: 1200 / 3937 },
	yd: { name: 'yards', metres: 0.9144 },
	mi: { name: 'miles', metres: 1609.344 },
};
// The most a project saves at (bytes: worker/drive/build.js's LAYOUT_BYTES).
export const LAYOUT_BYTES = 1024 * 1024;
// How big (bytes, as saved) an underlay is kept under at the most, in an empty project.
export const MAX_BYTES = 750000;
// Room kept for the rest of the project beside it (bytes): the items placed after it, its layers.
export const ROOM_MARGIN = 32000;

// The room (bytes) a project of projectBytes (as saved, without the underlay, or the one it
// replaces) has for an underlay.
export function underlayRoom( projectBytes ) {

	return Math.max( 0, Math.min( MAX_BYTES, LAYOUT_BYTES - projectBytes - ROOM_MARGIN ) );

}
// How far (m) lines are simplified: the first always, the rest in turn until it fits.
export const SIMPLIFY = [ 0.002, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1 ];
// A unitless drawing this many units across (or more) is taken to be in millimetres.
const MM_ACROSS = 5000;
// Text alignments, as stored: horizontal and vertical together.
const ALIGNS = [ 'left', 'center', 'right' ];
const VALIGNS = [ 'baseline', 'bottom', 'middle', 'top' ];
const DEG = Math.PI / 180;

// --- packing numbers -----------------------------------------------------------------------------

// Whole numbers as a short string: zigzag (so small negatives are small), then 5 bits a character
// with a sixth saying more follow, in the URL-safe base64 alphabet. 1000 takes 3 characters.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map( [ ...ALPHABET ].map( ( c, i ) => [ c, i ] ) );

export function encodeNumbers( values ) {

	let out = '';
	for ( const v of values ) {

		let z = v >= 0 ? v * 2 : - v * 2 - 1;
		do {

			const digit = z % 32;
			z = Math.floor( z / 32 );
			out += ALPHABET[ digit + ( z > 0 ? 32 : 0 ) ];

		} while ( z > 0 );

	}

	return out;

}

export function decodeNumbers( text ) {

	const out = [];
	let z = 0, place = 1;
	for ( const c of text ?? '' ) {

		const v = VALUE.get( c );
		if ( v === undefined ) continue;
		z += ( v % 32 ) * place;
		if ( v >= 32 ) {

			place *= 32;
			continue;

		}

		out.push( z % 2 ? - ( z + 1 ) / 2 : z / 2 );
		z = 0;
		place = 1;

	}

	return out;

}

// --- simplifying ---------------------------------------------------------------------------------

// A line with the points that are within `tolerance` of the line through their neighbours taken out
// (Ramer-Douglas-Peucker). A closed one keeps its first point and the one farthest from it. A
// point's fourth value, when it has one, is its elevation: measured in 3D then.
export function simplifyLine( points, tolerance, closed = false ) {

	if ( ! ( tolerance > 0 ) || points.length < 3 ) return points.slice();
	if ( closed ) {

		let far = 0, best = - 1;
		for ( let i = 1; i < points.length; i ++ ) {

			const d = Math.hypot( points[ i ][ 0 ] - points[ 0 ][ 0 ], points[ i ][ 1 ] - points[ 0 ][ 1 ] );
			if ( d > best ) {

				best = d;
				far = i;

			}

		}

		const a = simplifyLine( points.slice( 0, far + 1 ), tolerance );
		const b = simplifyLine( [ ...points.slice( far ), points[ 0 ] ], tolerance );
		return [ ...a, ...b.slice( 1, - 1 ) ];

	}

	const keep = new Uint8Array( points.length );
	keep[ 0 ] = keep[ points.length - 1 ] = 1;
	const stack = [ [ 0, points.length - 1 ] ];
	while ( stack.length ) {

		const [ i, j ] = stack.pop();
		const [ ax, ay ] = points[ i ], [ bx, by ] = points[ j ];
		const az = points[ i ][ 3 ] ?? 0, bz = points[ j ][ 3 ] ?? 0;
		const dx = bx - ax, dy = by - ay, dz = bz - az;
		const length = Math.hypot( dx, dy );
		const length3 = Math.hypot( dx, dy, dz );
		let far = - 1, best = tolerance;
		for ( let k = i + 1; k < j; k ++ ) {

			const [ px, py ] = points[ k ];
			const pz = points[ k ][ 3 ];
			let d;
			if ( pz !== undefined || dz ) {

				// In 3D: the distance from the line through a and b.
				const wx = px - ax, wy = py - ay, wz = ( pz ?? 0 ) - az;
				if ( length3 < 1e-12 ) d = Math.hypot( wx, wy, wz );
				else {

					const cx = wy * dz - wz * dy, cy = wz * dx - wx * dz, cz = wx * dy - wy * dx;
					d = Math.hypot( cx, cy, cz ) / length3;

				}

			} else d = length < 1e-12 ? Math.hypot( px - ax, py - ay ) : Math.abs( dx * ( py - ay ) - dy * ( px - ax ) ) / length;
			if ( d > best ) {

				best = d;
				far = k;

			}

		}

		if ( far < 0 ) continue;
		keep[ far ] = 1;
		stack.push( [ i, far ], [ far, j ] );

	}

	return points.filter( ( _, k ) => keep[ k ] );

}

// --- making one ------------------------------------------------------------------------------------

const metresOf = units => UNITS[ units ]?.metres ?? 1;

// What a unitless drawing is probably in: millimetres if it's big, else metres.
function guessUnits( drawing ) {

	const e = drawing.extents;
	if ( ! e ) return 'm';
	return Math.max( e.max[ 0 ] - e.min[ 0 ], e.max[ 1 ] - e.min[ 1 ] ) >= MM_ACROSS ? 'mm' : 'm';

}

// A drawing (dxf.js parseDxf) as an underlay's params, kept under maxBytes as saved. Options: name
// (its file name), units (a UNITS key: the DXF's own, else a guess). { params, report }: report is
// { bytes, layers: [ { name, colour, off, lines, circles, texts, points, hatch } ], dropped,
// tolerance (m), guessedUnits (the guess, or null when the DXF says), warnings, fits (whether it's
// within maxBytes: underlayRoom's, else MAX_BYTES) }. params.base is
// the middle of the drawing until it's placed (placeUnderlay).
export function makeUnderlay( drawing, { name = 'drawing.dxf', units = null, maxBytes = MAX_BYTES } = {} ) {

	const fromFile = drawing.units?.key && UNITS[ drawing.units.key ] ? drawing.units.key : null;
	const guessedUnits = fromFile ? null : guessUnits( drawing );
	const chosen = UNITS[ units ] ? units : fromFile ?? guessedUnits;
	const extents = drawing.extents ?? { min: [ 0, 0 ], max: [ 0, 0 ] };
	const origin = [ Math.round( ( extents.min[ 0 ] + extents.max[ 0 ] ) / 2 ), Math.round( ( extents.min[ 1 ] + extents.max[ 1 ] ) / 2 ) ];
	const k = metresOf( chosen );
	// Drawing units to millimetres at these units, from the origin.
	const q = ( [ x, y ] ) => [ Math.round( ( x - origin[ 0 ] ) * k * 1000 ), Math.round( ( y - origin[ 1 ] ) * k * 1000 ) ];

	// Whether it has elevations (Z): kept with each point (metres), and packed beside it.
	const hasZ = !! drawing.zRange;
	const mmZ = z => Math.round( ( z ?? 0 ) * k * 1000 );
	// Each layer's geometry, in metres from the origin (for simplifying), grouped.
	const byLayer = new Map();
	const layerOf = name => {

		if ( ! byLayer.has( name ) ) byLayer.set( name, { lines: [], hatch: [], circles: [], points: [], texts: [] } );
		return byLayer.get( name );

	};
	// (A point along a curve carries a third value, 1: its smooth flag, kept through simplifying.)
	for ( const line of drawing.lines ) {

		const smooth = new Set( line.smooth ?? [] );
		layerOf( line.layer )[ line.from === 'hatch' ? 'hatch' : 'lines' ].push( { points: line.points.map( ( p, i ) => [ ( p[ 0 ] - origin[ 0 ] ) * k, ( p[ 1 ] - origin[ 1 ] ) * k, smooth.has( i ) ? 1 : 0, ...hasZ ? [ ( line.z?.[ i ] ?? 0 ) * k ] : [] ] ), closed: line.closed } );

	}

	for ( const circle of drawing.circles ) layerOf( circle.layer ).circles.push( circle );
	for ( const point of drawing.points ) layerOf( point.layer ).points.push( point );
	for ( const text of drawing.texts ) layerOf( text.layer ).texts.push( text );
	// In the DXF's layer order.
	const order = drawing.layers.map( l => l.name ).filter( n => byLayer.has( n ) );
	const info = new Map( drawing.layers.map( l => [ l.name, l ] ) );

	// Lines packed: each a head (its point count times 4, plus 1 if closed, plus 2 if some of its
	// points are along a curve), then if so its runs of such points ([ how many points since the last
	// run, how many in this one ] after their count), then its points, each a step from the last.
	const pack = ( lines, tolerance, zOut = null ) => {

		const numbers = [];
		let cx = 0, cy = 0;
		for ( const line of lines ) {

			const simple = simplifyLine( line.points, tolerance, line.closed ).map( p => [ Math.round( p[ 0 ] * 1000 ), Math.round( p[ 1 ] * 1000 ), p[ 2 ], Math.round( ( p[ 3 ] ?? 0 ) * 1000 ) ] );
			// Points that land on the same millimetre are one (a corner if either is).
			const points = [];
			for ( const p of simple ) {

				const last = points.at( - 1 );
				if ( last && last[ 0 ] === p[ 0 ] && last[ 1 ] === p[ 1 ] && last[ 3 ] === p[ 3 ] ) {

					if ( ! p[ 2 ] ) last[ 2 ] = 0;
					continue;

				}

				points.push( p );

			}

			if ( line.closed && points.length > 2 && points[ 0 ][ 0 ] === points.at( - 1 )[ 0 ] && points[ 0 ][ 1 ] === points.at( - 1 )[ 1 ] && points[ 0 ][ 3 ] === points.at( - 1 )[ 3 ] ) {

				if ( ! points.pop()[ 2 ] ) points[ 0 ][ 2 ] = 0;

			}

			if ( points.length < 2 ) continue;
			const runs = [];
			for ( let i = 0; i < points.length; i ++ ) {

				if ( ! points[ i ][ 2 ] ) continue;
				const last = runs.at( - 1 );
				if ( last && last[ 0 ] + last[ 1 ] === i ) last[ 1 ] ++;
				else runs.push( [ i, 1 ] );

			}

			numbers.push( points.length * 4 + ( line.closed && points.length > 2 ? 1 : 0 ) + ( runs.length ? 2 : 0 ) );
			if ( runs.length ) {

				numbers.push( runs.length );
				let end = 0;
				for ( const [ start, length ] of runs ) {

					numbers.push( start - end, length );
					end = start + length;

				}

			}

			for ( const [ x, y, , z ] of points ) {

				numbers.push( x - cx, y - cy );
				cx = x;
				cy = y;
				zOut?.push( z );

			}

		}

		return encodeNumbers( numbers );

	};
	const packPoints = ( list, extra = () => [] ) => {

		const numbers = [];
		let cx = 0, cy = 0;
		for ( const item of list ) {

			const [ x, y ] = q( item.centre ?? item.at );
			numbers.push( x - cx, y - cy, ...extra( item ) );
			cx = x;
			cy = y;

		}

		return encodeNumbers( numbers );

	};

	const build = ( tolerance, dropped ) => {

		const layers = [];
		for ( const name of order ) {

			const g = byLayer.get( name );
			const l = info.get( name );
			const layer = { name, colour: l?.colour ?? aciColour( 7 ) };
			// Off or frozen in the DXF, or Defpoints (dimensions' definition points, which AutoCAD
			// never plots): off to start with.
			if ( ( l && ( ! l.on || l.frozen ) ) || name.toLowerCase() === 'defpoints' ) layer.off = true;
			const zs = hasZ ? [] : null;
			const lines = pack( g.lines, tolerance, zs );
			if ( lines ) layer.lines = lines;
			if ( g.hatch.length && ! dropped.includes( 'hatch' ) ) {

				const hatch = pack( g.hatch, tolerance, zs );
				if ( hatch ) layer.hatch = hatch;

			}

			if ( g.circles.length ) layer.circles = packPoints( g.circles, c => [ Math.round( c.radius * k * 1000 ) ] );
			if ( g.points.length ) layer.points = packPoints( g.points );
			if ( g.texts.length && ! dropped.includes( 'text' ) ) layer.texts = g.texts.map( t => [ ...q( t.at ), Math.round( t.height * k * 1000 ), Math.round( t.rotation * 10 ) % 3600, t.text, alignCode( t ), ...hasZ && t.z ? [ mmZ( t.z ) ] : [] ] );
			if ( zs ) {

				zs.push( ...g.circles.map( c => mmZ( c.z ) ), ...g.points.map( p => mmZ( p.z ) ) );
				if ( zs.some( z => z !== 0 ) ) layer.z = encodeNumbers( zs.map( ( z, i ) => z - ( zs[ i - 1 ] ?? 0 ) ) );

			}

			layer.n = [ g.lines.length, g.circles.length, g.texts.length, g.points.length, g.hatch.length ];
			layers.push( layer );

		}

		const params = { file: String( name ), units: chosen, importUnits: chosen, scale: 1, base: [ ...origin ], origin, extents, layers };
		if ( hasZ ) params.zRange = { min: drawing.zRange.min, max: drawing.zRange.max };
		if ( dropped.length ) params.dropped = [ ...dropped ];
		if ( tolerance > SIMPLIFY[ 0 ] ) params.tolerance = tolerance;
		return params;

	};

	// Smallest first: everything, at the finest; then without hatches, without text, then coarser.
	const hasHatch = [ ...byLayer.values() ].some( g => g.hatch.length );
	const hasText = [ ...byLayer.values() ].some( g => g.texts.length );
	const tries = [ [ SIMPLIFY[ 0 ], [] ] ];
	const drops = [];
	if ( hasHatch ) {

		drops.push( 'hatch' );
		tries.push( [ SIMPLIFY[ 0 ], [ ...drops ] ] );

	}

	if ( hasText ) {

		drops.push( 'text' );
		tries.push( [ SIMPLIFY[ 0 ], [ ...drops ] ] );

	}

	for ( const tolerance of SIMPLIFY.slice( 1 ) ) tries.push( [ tolerance, [ ...drops ] ] );
	let params = null, bytes = 0;
	for ( const [ tolerance, dropped ] of tries ) {

		params = build( tolerance, dropped );
		bytes = JSON.stringify( params ).length;
		if ( bytes <= maxBytes ) break;

	}

	const warnings = [ ...drawing.warnings ?? [] ];
	if ( params.dropped?.includes( 'hatch' ) ) warnings.push( 'Hatch outlines left out to keep the project small enough to save' );
	if ( params.dropped?.includes( 'text' ) ) warnings.push( 'Text left out to keep the project small enough to save' );
	if ( params.tolerance ) warnings.push( `Lines simplified to within ${ Math.round( params.tolerance * 1000 ) } mm to keep the project small enough to save` );
	const fits = bytes <= maxBytes;
	if ( ! fits ) warnings.push( `Too big for this project: even with its hatch and text left out and its lines simplified to ${ Math.round( SIMPLIFY.at( - 1 ) * 1000 ) } mm it's ${ Math.round( bytes / 1000 ) } kB, and the project has room for ${ Math.round( maxBytes / 1000 ) } kB more. Untick layers you don't need, purge them in AutoCAD (or export only the part you need), or make room in the project, and import it again` );
	const report = {
		bytes,
		fits,
		layers: params.layers.map( l => ( { name: l.name, colour: l.colour, off: !! l.off, lines: l.n[ 0 ], circles: l.n[ 1 ], texts: l.n[ 2 ], points: l.n[ 3 ], hatch: l.n[ 4 ] } ) ),
		dropped: params.dropped ?? [],
		tolerance: params.tolerance ?? SIMPLIFY[ 0 ],
		guessedUnits,
		warnings,
	};
	return { params, report };

}

const alignCode = t => Math.max( 0, ALIGNS.indexOf( t.align ) ) * 4 + Math.max( 0, VALIGNS.indexOf( t.valign ) );

// --- placing it ----------------------------------------------------------------------------------

// Where an underlay goes: { params (with its base point), east, north, heading }. mode: 'centre'
// (the drawing's middle where the view looks: options.centre { east, north }), 'origin' (its
// coordinates are metres, in its units, east and north of the site point: its 0, 0 on the site
// point) or 'point' (options.point [ x, y ] in drawing units on the site point).
export function placeUnderlay( params, mode, { centre = { east: 0, north: 0 }, point = [ 0, 0 ] } = {} ) {

	const { min, max } = params.extents;
	if ( mode === 'origin' ) return { params: { ...params, base: [ 0, 0 ] }, east: 0, north: 0, heading: 0 };
	if ( mode === 'point' ) return { params: { ...params, base: [ Number( point[ 0 ] ) || 0, Number( point[ 1 ] ) || 0 ] }, east: 0, north: 0, heading: 0 };
	return { params: { ...params, base: [ ( min[ 0 ] + max[ 0 ] ) / 2, ( min[ 1 ] + max[ 1 ] ) / 2 ] }, east: round( centre.east ), north: round( centre.north ), heading: 0 };

}

// Metres on the site a drawing unit is, as it's drawn now.
export function metresPerUnit( params ) {

	return metresOf( params.units ) * ( params.scale > 0 ? params.scale : 1 );

}

// A point of the drawing ([ x, y ], drawing units) on the site ([ east, north ]), the underlay at
// { east, north, heading }.
export function siteOf( params, { east = 0, north = 0, heading = 0 }, [ x, y ] ) {

	const k = metresPerUnit( params );
	const u = ( x - params.base[ 0 ] ) * k, v = ( y - params.base[ 1 ] ) * k;
	const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
	return [ east + u * cos + v * sin, north - u * sin + v * cos ];

}

// The other way: a point on the site in drawing units.
export function drawingOf( params, { east = 0, north = 0, heading = 0 }, [ e, n ] ) {

	const k = metresPerUnit( params );
	const cos = Math.cos( heading * DEG ), sin = Math.sin( heading * DEG );
	const de = e - east, dn = n - north;
	return [ params.base[ 0 ] + ( de * cos - dn * sin ) / k, params.base[ 1 ] + ( de * sin + dn * cos ) / k ];

}

// The drawing's extents on the site: { east0, east1, north0, north1 } round its four turned corners.
export function underlayExtentsOnSite( params, at ) {

	const { min, max } = params.extents;
	const corners = [ [ min[ 0 ], min[ 1 ] ], [ max[ 0 ], min[ 1 ] ], [ max[ 0 ], max[ 1 ] ], [ min[ 0 ], max[ 1 ] ] ].map( p => siteOf( params, at, p ) );
	const es = corners.map( c => c[ 0 ] ), ns = corners.map( c => c[ 1 ] );
	return { east0: Math.min( ...es ), east1: Math.max( ...es ), north0: Math.min( ...ns ), north1: Math.max( ...ns ) };

}

// --- reading it back ---------------------------------------------------------------------------------

// A layer's geometry as drawn: in metres east and north of the base point as if the underlay faced
// north (heading 0), in its units and scale now. { lines: [ { points, closed, smooth? } ] (smooth: the
// indexes of points along a curve, as dxf.js gives them), hatch (likewise),
// circles: [ { centre, radius } ], points: [ [ e, n ] ], texts: [ { at, height, rotation, text,
// align, valign } ] }.
export function decodeLayer( params, layer ) {

	// Stored millimetres (at the import units) to metres from the base point now.
	const k = metresPerUnit( params ) / metresOf( params.importUnits );
	const ox = ( params.origin[ 0 ] - params.base[ 0 ] ) * metresOf( params.importUnits );
	const oy = ( params.origin[ 1 ] - params.base[ 1 ] ) * metresOf( params.importUnits );
	const at = ( x, y ) => [ tidy( ( x / 1000 + ox ) * k ), tidy( ( y / 1000 + oy ) * k ) ];
	// Its elevations (stored mm at the import units) as metres in its units now (not its scale, which
	// is for a drawing at the wrong scale on plan), read in turn.
	const kz = metresOf( params.units ) / metresOf( params.importUnits ) / 1000;
	const zNumbers = layer.z ? decodeNumbers( layer.z ) : null;
	let zi = 0, zc = 0;
	const nextZ = () => {

		if ( ! zNumbers ) return 0;
		zc += zNumbers[ zi ++ ] ?? 0;
		return tidy( zc * kz );

	};
	const lines = packed => {

		const numbers = decodeNumbers( packed );
		const out = [];
		let cx = 0, cy = 0, i = 0;
		while ( i < numbers.length ) {

			const head = numbers[ i ++ ];
			const n = Math.floor( head / 4 );
			const smooth = [];
			if ( head & 2 ) {

				const count = numbers[ i ++ ];
				let end = 0;
				for ( let r = 0; r < count; r ++ ) {

					const start = end + numbers[ i ++ ];
					const length = numbers[ i ++ ];
					for ( let j = start; j < start + length; j ++ ) smooth.push( j );
					end = start + length;

				}

			}

			const points = [];
			const z = [];
			for ( let j = 0; j < n && i + 1 < numbers.length; j ++ ) {

				cx += numbers[ i ++ ];
				cy += numbers[ i ++ ];
				points.push( at( cx, cy ) );
				z.push( nextZ() );

			}

			if ( points.length > 1 ) out.push( { points, closed: ( head & 1 ) === 1, ...smooth.length ? { smooth } : {}, ...zNumbers ? { z } : {} } );

		}

		return out;

	};
	const spots = ( packed, extra = 0 ) => {

		const numbers = decodeNumbers( packed );
		const out = [];
		let cx = 0, cy = 0;
		for ( let i = 0; i + 1 < numbers.length; i += 2 + extra ) {

			cx += numbers[ i ];
			cy += numbers[ i + 1 ];
			out.push( [ at( cx, cy ), numbers.slice( i + 2, i + 2 + extra ) ] );

		}

		return out;

	};
	// In the order they were packed: lines, hatch, circles, points.
	const decodedLines = lines( layer.lines );
	const decodedHatch = lines( layer.hatch );
	const circles = spots( layer.circles, 1 ).map( ( [ centre, [ r ] ] ) => ( { centre, radius: tidy( r / 1000 * k ), ...zNumbers ? { z: nextZ() } : {} } ) );
	const points = spots( layer.points ).map( ( [ p ] ) => p );
	const out = {
		lines: decodedLines,
		hatch: decodedHatch,
		circles,
		points,
		texts: ( layer.texts ?? [] ).map( ( [ x, y, h, rotation, text, align, z ] ) => ( { at: at( x, y ), height: tidy( h / 1000 * k ), rotation: rotation / 10, text, align: ALIGNS[ Math.floor( align / 4 ) ] ?? 'left', valign: VALIGNS[ align % 4 ] ?? 'baseline', ...Number.isFinite( z ) ? { z: tidy( z * kz ) } : {} } ) ),
	};
	// The points' elevations, in order beside them (m).
	if ( zNumbers ) out.pointZ = points.map( () => nextZ() );
	return out;

}

// --- params as saved ------------------------------------------------------------------------------

// Params filled in and made sensible (kinds.js normalize): anything missing is an empty drawing.
export function normalizeUnderlay( p = {} ) {

	const pair = ( v, fallback ) => Array.isArray( v ) && v.length === 2 && v.every( Number.isFinite ) ? [ v[ 0 ], v[ 1 ] ] : fallback;
	const extents = p.extents && pair( p.extents.min, null ) && pair( p.extents.max, null ) ? { min: pair( p.extents.min ), max: pair( p.extents.max ) } : { min: [ 0, 0 ], max: [ 0, 0 ] };
	const units = UNITS[ p.units ] ? p.units : 'm';
	const out = {
		file: typeof p.file === 'string' ? p.file : 'drawing.dxf',
		units,
		importUnits: UNITS[ p.importUnits ] ? p.importUnits : units,
		scale: Number.isFinite( p.scale ) && p.scale > 0 ? p.scale : 1,
		base: pair( p.base, [ 0, 0 ] ),
		origin: pair( p.origin, [ 0, 0 ] ),
		extents,
		layers: ( Array.isArray( p.layers ) ? p.layers : [] ).filter( l => l && typeof l.name === 'string' ).map( l => {

			const layer = { name: l.name, colour: /^#[0-9a-f]{6}$/i.test( l.colour ) ? l.colour.toLowerCase() : '#ffffff' };
			if ( typeof l.id === 'string' && l.id ) layer.id = l.id;
			if ( l.off ) layer.off = true;
			for ( const key of [ 'lines', 'circles', 'points', 'hatch', 'z' ] ) if ( typeof l[ key ] === 'string' && l[ key ] ) layer[ key ] = l[ key ];
			if ( Array.isArray( l.texts ) && l.texts.length ) layer.texts = l.texts.filter( t => Array.isArray( t ) && ( t.length === 6 || ( t.length === 7 && Number.isFinite( t[ 6 ] ) ) ) );
			layer.n = Array.isArray( l.n ) && l.n.length === 5 ? l.n.map( v => Number( v ) || 0 ) : [ 0, 0, 0, 0, 0 ];
			return layer;

		} ),
	};
	if ( Array.isArray( p.dropped ) && p.dropped.length ) out.dropped = p.dropped.filter( d => d === 'hatch' || d === 'text' );
	if ( Number.isFinite( p.tolerance ) && p.tolerance > SIMPLIFY[ 0 ] ) out.tolerance = p.tolerance;
	if ( p.traced ) out.traced = true;
	if ( p.zRange && Number.isFinite( p.zRange.min ) && Number.isFinite( p.zRange.max ) ) {

		out.zRange = { min: p.zRange.min, max: p.zRange.max };
		if ( p.useZ ) out.useZ = true;

	}

	return out;

}

// As saved: the same (everything in it is needed to draw it again).
export function saveUnderlay( params ) {

	return normalizeUnderlay( params );

}

// The drawing layers made for its DXF layers (cad-layers.js ids, in the same order) kept with it.
export function withLayerIds( params, ids ) {

	return { ...params, layers: params.layers.map( ( layer, i ) => ids[ i ] ? { ...layer, id: ids[ i ] } : layer ) };

}

// --- what the MCP server says of it --------------------------------------------------------------

// get_project's description of an underlay item (its saved config), with the project's drawing
// layers (cad-layers.js state) for whether each of its layers is shown, locked or recoloured.
export function underlaySummary( item, state = null ) {

	const params = normalizeUnderlay( item.params );
	const at = { east: Number( item.east ) || 0, north: Number( item.north ) || 0, heading: Number( item.heading ) || 0 };
	const box = underlayExtentsOnSite( params, at );
	const layers = params.layers.map( l => {

		const own = state && layerById( state, l.id );
		const shown = own ? own.shown : ! l.off;
		const [ lines, circles, texts, points, hatch ] = l.n;
		const out = { name: l.name, colour: own?.colour ?? l.colour };
		if ( lines ) out.lines = lines;
		if ( circles ) out.circles = circles;
		if ( texts ) out.texts = texts;
		if ( points ) out.points = points;
		if ( hatch ) out.hatch = hatch;
		if ( ! shown ) out.shown = false;
		if ( own?.locked ) out.locked = true;
		return out;

	} );
	const out = {
		file: params.file,
		units: params.units,
		...params.scale !== 1 ? { scale: params.scale } : {},
		base_point: { x: round( params.base[ 0 ] ), y: round( params.base[ 1 ] ), east: round( at.east ), north: round( at.north ) },
		rotation: round( at.heading ),
		elevation: item.up === null || item.up === undefined ? 'on the ground' : params.useZ ? `at its own elevations (Z ${ round( params.zRange.min ) } to ${ round( params.zRange.max ) } ${ params.importUnits }), its Z 0 at ${ round( item.up ) } m above the site point` : `flat at ${ round( item.up ) } m above the site point`,
		extents: { east: [ round( box.east0 ), round( box.east1 ) ], north: [ round( box.north0 ), round( box.north1 ) ] },
		layers,
	};
	if ( params.dropped ) out.left_out = params.dropped;
	if ( params.zRange ) out.z_range = { min: round( params.zRange.min ), max: round( params.zRange.max ), units: params.importUnits };
	return out;

}

// view_site's lines for an underlay (site-view.js 'line' shapes, [ r, g, b ] colours), its layers
// that are shown, at most maxPoints points in all (simplified more, then cut short, to keep to it).
export function underlayShapes( item, state = null, { maxPoints = 20000 } = {} ) {

	const params = normalizeUnderlay( item.params );
	const at = { east: Number( item.east ) || 0, north: Number( item.north ) || 0, heading: Number( item.heading ) || 0 };
	const cos = Math.cos( at.heading * DEG ), sin = Math.sin( at.heading * DEG );
	const site = ( [ u, v ] ) => [ at.east + u * cos + v * sin, at.north - u * sin + v * cos ];
	const rgb = hex => [ 1, 3, 5 ].map( k => parseInt( hex.slice( k, k + 2 ), 16 ) );
	const lines = [];
	for ( const layer of params.layers ) {

		const own = state && layerById( state, layer.id );
		if ( own ? ! own.shown : layer.off ) continue;
		const colour = rgb( own?.colour ?? layer.colour );
		const g = decodeLayer( params, layer );
		for ( const line of [ ...g.lines, ...g.hatch ] ) lines.push( { layer: layer.name, colour, points: line.closed ? [ ...line.points, line.points[ 0 ] ] : line.points } );
		for ( const c of g.circles ) lines.push( { layer: layer.name, colour, points: Array.from( { length: 25 }, ( _, k ) => [ c.centre[ 0 ] + c.radius * Math.cos( k * Math.PI / 12 ), c.centre[ 1 ] + c.radius * Math.sin( k * Math.PI / 12 ) ] ) } );

	}

	const size = Math.max( params.extents.max[ 0 ] - params.extents.min[ 0 ], params.extents.max[ 1 ] - params.extents.min[ 1 ] ) * metresPerUnit( params );
	let tolerance = 0;
	let simple = lines;
	const count = list => list.reduce( ( n, l ) => n + l.points.length, 0 );
	while ( count( simple ) > maxPoints && tolerance < size ) {

		tolerance = tolerance ? tolerance * 2 : size / 2000;
		simple = lines.map( l => ( { ...l, points: simplifyLine( l.points, tolerance ) } ) ).filter( l => l.points.length > 1 );

	}

	const out = [];
	let total = 0;
	for ( const line of simple ) {

		if ( total + line.points.length > maxPoints ) break;
		total += line.points.length;
		out.push( { type: 'line', layer: line.layer, colour: line.colour, points: line.points.map( site ).map( p => [ round( p[ 0 ] ), round( p[ 1 ] ) ] ) } );

	}

	return out;

}

// The drawing layers of an underlay's group, for the MCP server.
export { groupLayers };

function round( v ) {

	return Math.round( v * 1000 ) / 1000;

}

function tidy( v ) {

	return Math.round( v * 1e6 ) / 1e6;

}
