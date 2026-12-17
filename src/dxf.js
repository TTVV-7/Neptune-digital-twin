// A DXF reader: an ASCII DXF file (AutoCAD's SAVEAS DXF, any version from R12 on) as plain 2D
// linework on plan, in the drawing's own units, layer by layer. No three.js and no page, so Node
// tests can import it; cad-underlay-design.js stores what it reads compactly and cad-underlays.js
// draws it. DWG is AutoCAD's own closed format: save it as DXF from AutoCAD (or a free converter)
// first. A binary DXF is refused likewise.
//
// parseDxf( text or bytes ) -> {
//   version: '$ACADVER' ('AC1009' R12, 'AC1015' R2000 ...) or null,
//   units: { key, name, metres } from $INSUNITS, or null (unitless),
//   layers: [ { name, colour: '#rrggbb', aci, on, frozen, locked } ] the LAYER table's, in order,
//           then any used but not in it (white, on),
//   lines: [ { layer, points: [ [ x, y ], ... ], closed, from, smooth?, z? } ] every line, polyline, arc, circle
//          (its outline too), ellipse, spline, solid, hatch boundary and what blocks hold, from:
//          'line' | 'polyline' | 'arc' | 'circle' | 'ellipse' | 'spline' | 'solid' | 'hatch'; smooth:
//          the indexes of its points that are along a curve (an arc or bulge drawn as short lines, a
//          spline), not its own corners, left out when there are none; z: each point's elevation
//          (Z, drawing units: a 3D polyline's vertices, a contour's elevation), left out when all 0,
//   circles: [ { layer, centre: [ x, y ], radius, z? } ] (also in lines, for their centres),
//   texts: [ { layer, at: [ x, y ], height, rotation (° counterclockwise), text, align: 'left' |
//          'center' | 'right', valign: 'baseline' | 'bottom' | 'middle' | 'top', z? } ],
//   points: [ { layer, at: [ x, y ], z? } ],
//   zRange: { min, max } of the elevations drawn (Z, drawing units), or null when everything is at 0,
//   extents: { min: [ x, y ], max: [ x, y ] } of what's drawn, or null,
//   counts: { [ layer ]: entities in ENTITIES on it (an insert counts once) },
//   warnings: [ 'Left out: 2 3DSOLID' ... ],
// }
//
// Only model space is read: what's in paper space (group 67 = 1: a layout's title block) is left
// out. Supported: LINE, LWPOLYLINE and POLYLINE (bulges as arcs; 3D polylines with their Zs; meshes and
// polyface meshes left out), ARC, CIRCLE, ELLIPSE, SPLINE (from its control points and knots, or its
// fit points), TEXT, MTEXT and ATTRIB (plain text: formatting codes taken out), INSERT (scaled,
// turned, mirrored, arrayed, nested; what's on layer 0 in a block takes the insert's layer, as
// AutoCAD draws it), POINT, DIMENSION (its block's geometry, or its definition points and text
// without one), HATCH (its boundaries' outlines only), SOLID, TRACE and 3DFACE (outlines).
// Entities drawn in an object coordinate system (an extrusion other than +Z: a mirrored arc) are
// put into world coordinates; everything is drawn on plan (x, y), each point keeping its elevation
// (Z: a 3D polyline's or line's own, a 2D polyline's or contour's elevation, a block's insertion
// Z and Z scale) beside it, so the drawing can be laid at its own elevations. Colours are by layer.

export class DxfError extends Error {

	constructor( message ) {

		super( message );
		this.name = 'DxfError';

	}

}

// $INSUNITS' codes: { key, name, metres a unit }.
const INSUNITS = {
	1: [ 'in', 'inches', 0.0254 ],
	2: [ 'ft', 'feet', 0.3048 ],
	3: [ 'mi', 'miles', 1609.344 ],
	4: [ 'mm', 'millimetres', 0.001 ],
	5: [ 'cm', 'centimetres', 0.01 ],
	6: [ 'm', 'metres', 1 ],
	7: [ 'km', 'kilometres', 1000 ],
	10: [ 'yd', 'yards', 0.9144 ],
	14: [ 'dm', 'decimetres', 0.1 ],
	21: [ 'us-ft', 'US survey feet', 1200 / 3937 ],
};

export function unitsOf( code ) {

	const known = INSUNITS[ code ];
	return known ? { key: known[ 0 ], name: known[ 1 ], metres: known[ 2 ] } : null;

}

// AutoCAD's colour index (ACI) as '#rrggbb': 1 to 9 named, 10 to 249 24 hues in 15° steps, each
// at five brightnesses, full and half saturated, and 250 to 255 greys. 0 (by block) and 256 (by
// layer) are white here.
export const ACI = ( () => {

	const hex = ( r, g, b ) => `#${ [ r, g, b ].map( v => Math.floor( v ).toString( 16 ).padStart( 2, '0' ) ).join( '' ) }`;
	const table = [ '#ffffff', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffffff', '#414141', '#808080' ];
	const levels = [ 255, 204, 153, 127, 76 ];
	for ( let i = 10; i < 250; i ++ ) {

		const hue = Math.floor( ( i - 10 ) / 10 ) * 15;
		const step = i % 10;
		const v = levels[ step >> 1 ];
		// Full saturation's channels at this hue (HSV, s = 1), then half saturation: halfway to v.
		const channel = n => {

			const k = ( n + hue / 60 ) % 6;
			return v - v * Math.max( 0, Math.min( k, 4 - k, 1 ) );

		};
		let rgb = [ channel( 5 ), channel( 3 ), channel( 1 ) ].map( c => Math.floor( c + 1e-9 ) );
		if ( step % 2 ) rgb = rgb.map( c => v - ( v - c ) / 2 );
		table.push( hex( ...rgb ) );

	}

	table.push( '#333333', '#505050', '#696969', '#828282', '#bebebe', '#ffffff' );
	return table;

} )();

export function aciColour( index ) {

	const i = Math.abs( Math.trunc( Number( index ) ) );
	return ACI[ i ] ?? ACI[ 7 ];

}

// How finely arcs are drawn: never more than this far (radians) apart, nor fewer than this many to
// a whole circle; and splines, this many points to a control point (within these).
const MAX_STEP = Math.PI / 36;
const MAX_SEGMENTS = 360;
const SPLINE_PER_POINT = 8;
const SPLINE_POINTS = [ 16, 400 ];
// Blocks inside blocks deeper than this are a loop (a block inserting itself) and left out.
const MAX_DEPTH = 16;
// An array insert (MINSERT) makes no more than this many copies.
const MAX_COPIES = 10000;
const EPSILON = 1e-9;
// A point's third value when it's along a curve (an arc's, a spline's), not a corner: lines' smooth.
const SMOOTH = 1;

// --- reading group codes -------------------------------------------------------------------

// The file's text, from a string or bytes (UTF-8, or Windows-1252 for an older file that isn't),
// refusing a binary DXF or a DWG.
function textOf( input ) {

	if ( typeof input === 'string' ) {

		if ( input.startsWith( 'AutoCAD Binary DXF' ) ) throw binary();
		if ( /^AC10\d\d/.test( input ) && ! /\n/.test( input.slice( 0, 64 ) ) ) throw dwg();
		return input;

	}

	const bytes = input instanceof Uint8Array ? input : new Uint8Array( input );
	const head = String.fromCharCode( ...bytes.subarray( 0, 22 ) );
	if ( head.startsWith( 'AutoCAD Binary DXF' ) ) throw binary();
	if ( /^AC10\d\d/.test( head ) ) throw dwg();
	const utf8 = new TextDecoder( 'utf-8' ).decode( bytes );
	// Unreadable as UTF-8 (an older file in the Windows code page): read it as that.
	return utf8.includes( '�' ) ? new TextDecoder( 'windows-1252' ).decode( bytes ) : utf8;

}

const binary = () => new DxfError( 'This is a binary DXF. Save it again as an ASCII DXF (in AutoCAD: Save As, DXF, Tools > Options > DXF Options: ASCII), then import that.' );
const dwg = () => new DxfError( 'This is a DWG, AutoCAD\'s own format, which can\'t be read here. In AutoCAD use Save As and pick a DXF type (AutoCAD 2018 DXF is fine), or convert it with a free DWG to DXF converter (ODA File Converter), then import the .dxf.' );

// [ [ code, value ], ... ] from the text: codes as numbers, values as trimmed strings, except text
// (1 and 3: MTEXT is split into 250-character chunks, and a space at a join is part of the words).
function pairsOf( text ) {

	const lines = text.split( /\r\n|\r|\n/ );
	const pairs = [];
	for ( let i = 0; i + 1 < lines.length; i += 2 ) {

		const code = Number.parseInt( lines[ i ], 10 );
		if ( ! Number.isFinite( code ) ) {

			// A stray blank line at the end is fine; anything else isn't a DXF.
			if ( lines[ i ].trim() === '' && pairs.length ) break;
			throw new DxfError( 'This is not a DXF file (or it\'s damaged): its group codes don\'t read.' );

		}

		pairs.push( [ code, code === 1 || code === 3 ? lines[ i + 1 ].replace( /\r+$/, '' ) : lines[ i + 1 ].trim() ] );

	}

	return pairs;

}

// An entity or table record: its type and its codes in order.
class Record {

	constructor( type ) {

		this.type = type;
		this.codes = [];
		this.children = [];

	}

	get( code, fallback = undefined ) {

		for ( const [ c, v ] of this.codes ) if ( c === code ) return v;
		return fallback;

	}

	num( code, fallback = 0 ) {

		const v = this.get( code );
		const n = v === undefined ? NaN : Number( v );
		return Number.isFinite( n ) ? n : fallback;

	}

	all( code ) {

		return this.codes.filter( ( [ c ] ) => c === code ).map( ( [ , v ] ) => v );

	}

	nums( code ) {

		return this.all( code ).map( Number );

	}

}

// The file as { header: { $NAME: Record-like codes }, layers: [ Record ], blocks: Map( name -> {
// base, entities } ), entities: [ Record ] }, POLYLINEs given their VERTEXes and INSERTs their
// ATTRIBs as children.
function sectionsOf( pairs ) {

	const header = {};
	const layers = [];
	const blocks = new Map();
	let entities = [];
	let i = 0;
	let found = false;
	const next = () => pairs[ i ++ ];

	// Records from here to the next 0 that isn't one of them (ENDSEC, ENDBLK, ENDTAB), grouped.
	const records = stop => {

		const list = [];
		while ( i < pairs.length ) {

			const [ code, value ] = pairs[ i ];
			if ( code === 0 && stop.includes( value ) ) break;
			i ++;
			if ( code === 0 ) list.push( new Record( value ) );
			else list.at( - 1 )?.codes.push( [ code, value ] );

		}

		return group( list );

	};

	while ( i < pairs.length ) {

		const [ code, value ] = next();
		if ( code !== 0 ) continue;
		if ( value === 'EOF' ) break;
		if ( value !== 'SECTION' ) continue;
		found = true;
		const name = pairs[ i ]?.[ 1 ];
		i ++;
		if ( name === 'HEADER' ) {

			let current = null;
			while ( i < pairs.length && ! ( pairs[ i ][ 0 ] === 0 && pairs[ i ][ 1 ] === 'ENDSEC' ) ) {

				const [ c, v ] = next();
				if ( c === 9 ) current = header[ v ] = new Record( v );
				else current?.codes.push( [ c, v ] );

			}

		} else if ( name === 'TABLES' ) {

			while ( i < pairs.length && ! ( pairs[ i ][ 0 ] === 0 && pairs[ i ][ 1 ] === 'ENDSEC' ) ) {

				const [ c, v ] = next();
				if ( c === 0 && v === 'TABLE' && pairs[ i ]?.[ 0 ] === 2 && pairs[ i ][ 1 ] === 'LAYER' ) {

					for ( const record of records( [ 'ENDTAB', 'ENDSEC' ] ) ) if ( record.type === 'LAYER' ) layers.push( record );

				}

			}

		} else if ( name === 'BLOCKS' ) {

			while ( i < pairs.length && ! ( pairs[ i ][ 0 ] === 0 && pairs[ i ][ 1 ] === 'ENDSEC' ) ) {

				const [ c, v ] = next();
				if ( c !== 0 || v !== 'BLOCK' ) continue;
				const block = new Record( 'BLOCK' );
				while ( i < pairs.length && pairs[ i ][ 0 ] !== 0 ) block.codes.push( next() );
				const list = records( [ 'ENDBLK', 'ENDSEC' ] );
				const blockName = block.get( 2 ) ?? block.get( 3 );
				if ( blockName !== undefined ) blocks.set( blockName, { base: [ block.num( 10 ), block.num( 20 ), block.num( 30, 0 ) ], entities: list } );

			}

		} else if ( name === 'ENTITIES' ) {

			entities = entities.concat( records( [ 'ENDSEC' ] ) );

		}

		while ( i < pairs.length && ! ( pairs[ i ][ 0 ] === 0 && pairs[ i ][ 1 ] === 'ENDSEC' ) ) i ++;
		i ++;

	}

	if ( ! found ) throw new DxfError( 'This is not a DXF file: it has no sections. Save it from AutoCAD as DXF (ASCII) and import that.' );
	return { header, layers, blocks, entities };

}

// POLYLINE + VERTEX... + SEQEND, and INSERT + ATTRIB... + SEQEND, as one record with children.
function group( list ) {

	const out = [];
	for ( let k = 0; k < list.length; k ++ ) {

		const record = list[ k ];
		if ( record.type === 'POLYLINE' || ( record.type === 'INSERT' && record.get( 66 ) === '1' ) ) {

			const child = record.type === 'POLYLINE' ? 'VERTEX' : 'ATTRIB';
			while ( k + 1 < list.length && list[ k + 1 ].type === child ) record.children.push( list[ ++ k ] );
			if ( list[ k + 1 ]?.type === 'SEQEND' ) k ++;

		}

		if ( record.type !== 'SEQEND' ) out.push( record );

	}

	return out;

}

// --- geometry ----------------------------------------------------------------------------------

// 2D affine transforms on plan [ a, b, c, d, e, f ]: x' = a x + c y + e, y' = b x + d y + f; and
// optionally elevation [ ..., g, h ]: z' = g z + h (1 and 0 when left out).
const IDENTITY = [ 1, 0, 0, 1, 0, 0 ];
const apply = ( m, [ x, y ] ) => [ m[ 0 ] * x + m[ 2 ] * y + m[ 4 ], m[ 1 ] * x + m[ 3 ] * y + m[ 5 ] ];
const applyZ = ( m, z = 0 ) => ( m[ 6 ] ?? 1 ) * z + ( m[ 7 ] ?? 0 );
// m then n (n applied after m).
const then = ( m, n ) => [
	n[ 0 ] * m[ 0 ] + n[ 2 ] * m[ 1 ], n[ 1 ] * m[ 0 ] + n[ 3 ] * m[ 1 ],
	n[ 0 ] * m[ 2 ] + n[ 2 ] * m[ 3 ], n[ 1 ] * m[ 2 ] + n[ 3 ] * m[ 3 ],
	n[ 0 ] * m[ 4 ] + n[ 2 ] * m[ 5 ] + n[ 4 ], n[ 1 ] * m[ 4 ] + n[ 3 ] * m[ 5 ] + n[ 5 ],
	( n[ 6 ] ?? 1 ) * ( m[ 6 ] ?? 1 ), ( n[ 6 ] ?? 1 ) * ( m[ 7 ] ?? 0 ) + ( n[ 7 ] ?? 0 ),
];
// Only the elevation: z' = g z + h.
const lift = ( g, h ) => [ 1, 0, 0, 1, 0, 0, g, h ];
const translate = ( x, y ) => [ 1, 0, 0, 1, x, y ];
const scale = ( sx, sy ) => [ sx, 0, 0, sy, 0, 0 ];
const rotate = deg => {

	const r = deg * Math.PI / 180;
	const c = Math.cos( r ), s = Math.sin( r );
	return [ c, s, - s, c, 0, 0 ];

};

// An entity's object coordinate system onto the world's plan, from its extrusion (210, 220, 230;
// +Z, the usual, is no change) and its elevation (z): AutoCAD's arbitrary axis algorithm. The
// elevation is kept as the points' Z (along the extrusion, upright: a tilted plane's slope across
// it is left out).
function ocsOf( record, z = 0 ) {

	const n = [ record.num( 210, 0 ), record.num( 220, 0 ), record.num( 230, 1 ) ];
	const length = Math.hypot( ...n );
	if ( length < EPSILON || ( Math.abs( n[ 0 ] ) < EPSILON && Math.abs( n[ 1 ] ) < EPSILON && n[ 2 ] > 0 ) ) return z ? lift( 1, z ) : IDENTITY;
	const N = n.map( v => v / length );
	const cross = ( a, b ) => [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ];
	let ax = Math.abs( N[ 0 ] ) < 1 / 64 && Math.abs( N[ 1 ] ) < 1 / 64 ? cross( [ 0, 1, 0 ], N ) : cross( [ 0, 0, 1 ], N );
	const al = Math.hypot( ...ax );
	ax = ax.map( v => v / al );
	const ay = cross( N, ax );
	return [ ax[ 0 ], ax[ 1 ], ay[ 0 ], ay[ 1 ], N[ 0 ] * z, N[ 1 ] * z, N[ 2 ], N[ 2 ] * z ];

}

// How many pieces an arc of this sweep (radians) is drawn in.
function pieces( sweep ) {

	return Math.max( 2, Math.min( MAX_SEGMENTS, Math.ceil( Math.abs( sweep ) / MAX_STEP ) ) );

}

// Points round an arc about (cx, cy), from angle a0 through sweep (radians, counterclockwise when
// positive), ends included; those between its ends marked as along a curve ([ x, y, 1 ]: SMOOTH).
function arcPoints( cx, cy, r, a0, sweep ) {

	const n = pieces( sweep );
	const out = [];
	for ( let k = 0; k <= n; k ++ ) {

		const a = a0 + sweep * k / n;
		out.push( k > 0 && k < n ? [ cx + r * Math.cos( a ), cy + r * Math.sin( a ), SMOOTH ] : [ cx + r * Math.cos( a ), cy + r * Math.sin( a ) ] );

	}

	return out;

}

// The points from p to q along a bulge (tan of a quarter of the arc's angle; positive is
// counterclockwise), q left out.
function bulgePoints( p, q, bulge ) {

	if ( ! bulge || Math.abs( bulge ) < EPSILON ) return [ [ p[ 0 ], p[ 1 ] ] ];
	const dx = q[ 0 ] - p[ 0 ], dy = q[ 1 ] - p[ 1 ];
	const chord = Math.hypot( dx, dy );
	if ( chord < EPSILON ) return [ [ p[ 0 ], p[ 1 ] ] ];
	const sweep = 4 * Math.atan( bulge );
	const r = chord / ( 2 * Math.sin( Math.abs( sweep ) / 2 ) );
	// The centre: from the chord's middle, along its normal (to the left for a positive bulge under
	// half a circle; past half a circle the cosine turns negative and takes it across the chord).
	const h = r * Math.cos( Math.abs( sweep ) / 2 ) * Math.sign( bulge );
	const mx = ( p[ 0 ] + q[ 0 ] ) / 2, my = ( p[ 1 ] + q[ 1 ] ) / 2;
	const cx = mx - dy / chord * h, cy = my + dx / chord * h;
	const a0 = Math.atan2( p[ 1 ] - cy, p[ 0 ] - cx );
	const points = arcPoints( cx, cy, Math.abs( r ), a0, sweep );
	points.pop();
	points[ 0 ] = [ p[ 0 ], p[ 1 ] ];
	return points;

}

// A NURBS curve's points: de Boor's algorithm, at evenly spread parameters.
function splinePoints( degree, knots, control, weights, count ) {

	const n = control.length;
	if ( n < 2 ) return control.slice();
	const p = Math.max( 1, Math.min( degree, n - 1 ) );
	if ( knots.length !== n + p + 1 ) {

		// No usable knots: clamped and uniform.
		knots = [];
		for ( let k = 0; k <= n + p; k ++ ) knots.push( k <= p ? 0 : k >= n ? 1 : ( k - p ) / ( n - p ) );

	}

	const w = weights.length === n ? weights : control.map( () => 1 );
	const t0 = knots[ p ], t1 = knots[ n ];
	const out = [];
	for ( let s = 0; s < count; s ++ ) {

		const t = s === count - 1 ? t1 : t0 + ( t1 - t0 ) * s / ( count - 1 );
		let k = p;
		while ( k < n - 1 && t >= knots[ k + 1 ] ) k ++;
		const d = [];
		for ( let j = 0; j <= p; j ++ ) {

			const c = control[ k - p + j ], wj = w[ k - p + j ];
			d.push( [ c[ 0 ] * wj, c[ 1 ] * wj, wj ] );

		}

		for ( let r = 1; r <= p; r ++ ) for ( let j = p; j >= r; j -- ) {

			const i = k - p + j;
			const denom = knots[ i + p - r + 1 ] - knots[ i ];
			const a = denom > EPSILON ? ( t - knots[ i ] ) / denom : 0;
			d[ j ] = d[ j ].map( ( v, q ) => ( 1 - a ) * d[ j - 1 ][ q ] + a * v );

		}

		const [ x, y, wt ] = d[ p ];
		const point = wt ? [ x / wt, y / wt ] : [ x, y ];
		if ( s > 0 && s < count - 1 ) point.push( SMOOTH );
		out.push( point );

	}

	return out;

}

// MTEXT's (and TEXT's) formatting codes taken out: paragraphs as new lines, stacked fractions as
// a/b, %%c %%d %%p as Ø ° ±, \U+XXXX as the character.
export function plainText( raw, mtext = false ) {

	let s = String( raw ?? '' );
	s = s.replace( /\\U\+([0-9a-fA-F]{4})/g, ( _, h ) => String.fromCharCode( parseInt( h, 16 ) ) );
	s = s.replace( /%%([cdpCDPuUoO%])/g, ( _, c ) => ( { c: 'Ø', d: '°', p: '±', '%': '%' } )[ c.toLowerCase() ] ?? '' );
	s = s.replace( /%%(\d{3})/g, ( _, n ) => String.fromCharCode( Number( n ) ) );
	if ( ! mtext ) return s;
	const LB = '\u0001', RB = '\u0002', BS = '\u0003';
	s = s.replace( /\\\\/g, BS ).replace( /\\\{/g, LB ).replace( /\\\}/g, RB );
	s = s.replace( /\\S([^;]*?)[#^/]([^;]*?);/g, '$1/$2' );
	// Paragraph settings (\pxi-3,l3;): lowercase only; \P is a new paragraph.
	s = s.replace( /\\p\s*[xilrjcdqt0-9.,*-]*;/g, '' );
	s = s.replace( /\\[fFhHcCtTqQwWaAzZ][^;]*;/g, '' );
	s = s.replace( /\\P/g, '\n' ).replace( /\\N/g, '\n' ).replace( /\\X/g, '\n' ).replace( /\\~/g, ' ' );
	s = s.replace( /\\[lLoOkK]/g, '' );
	s = s.replace( /[{}]/g, '' );
	return s.replaceAll( LB, '{' ).replaceAll( RB, '}' ).replaceAll( BS, '\\' );

}

// --- the drawing ---------------------------------------------------------------------------------

const TEXT_ALIGN = [ 'left', 'center', 'right', 'left', 'center', 'left' ];
const TEXT_VALIGN = [ 'baseline', 'bottom', 'middle', 'top' ];
const MTEXT_ALIGN = { 1: [ 'left', 'top' ], 2: [ 'center', 'top' ], 3: [ 'right', 'top' ], 4: [ 'left', 'middle' ], 5: [ 'center', 'middle' ], 6: [ 'right', 'middle' ], 7: [ 'left', 'bottom' ], 8: [ 'center', 'bottom' ], 9: [ 'right', 'bottom' ] };

export function parseDxf( input ) {

	const { header, layers: table, blocks, entities } = sectionsOf( pairsOf( textOf( input ) ) );
	const version = header.$ACADVER?.get( 1 ) ?? null;
	const insunits = header.$INSUNITS?.num( 70, 0 ) ?? 0;

	const layers = [];
	const known = new Map();
	for ( const record of table ) {

		const name = record.get( 2 );
		if ( name === undefined || known.has( name ) ) continue;
		const aci = record.num( 62, 7 );
		const flags = record.num( 70, 0 );
		const trueColour = record.get( 420 );
		const colour = trueColour !== undefined ? `#${ ( Number( trueColour ) & 0xffffff ).toString( 16 ).padStart( 6, '0' ) }` : aciColour( aci );
		const layer = { name, colour, aci: Math.abs( aci ), on: aci >= 0, frozen: ( flags & 1 ) !== 0, locked: ( flags & 4 ) !== 0 };
		known.set( name, layer );
		layers.push( layer );

	}

	const lines = [];
	const circles = [];
	const texts = [];
	const points = [];
	const counts = {};
	const skipped = new Map();
	const skip = type => skipped.set( type, ( skipped.get( type ) ?? 0 ) + 1 );
	let min = [ Infinity, Infinity ], max = [ - Infinity, - Infinity ];
	const grow = ( [ x, y ] ) => {

		if ( x < min[ 0 ] ) min[ 0 ] = x;
		if ( y < min[ 1 ] ) min[ 1 ] = y;
		if ( x > max[ 0 ] ) max[ 0 ] = x;
		if ( y > max[ 1 ] ) max[ 1 ] = y;

	};
	const useLayer = name => {

		if ( ! known.has( name ) ) {

			const layer = { name, colour: '#ffffff', aci: 7, on: true, frozen: false, locked: false };
			known.set( name, layer );
			layers.push( layer );

		}

		return name;

	};

	const finite = p => Number.isFinite( p[ 0 ] ) && Number.isFinite( p[ 1 ] );
	// A line from points ([ x, y ], or [ x, y, SMOOTH ] along a curve), through m; every point along
	// a curve (all of them, for a whole circle or ellipse: allSmooth) listed in its smooth. zs: the
	// points' elevations (one for all, or one each), through m too.
	const addLine = ( layer, list, closed, from, m, allSmooth = false, zs = 0 ) => {

		const out = [];
		const flags = [];
		const heights = [];
		for ( const [ k, p ] of list.entries() ) {

			const q = apply( m, p );
			if ( ! finite( q ) ) continue;
			const z = applyZ( m, Array.isArray( zs ) ? zs[ k ] ?? 0 : zs );
			const last = out.at( - 1 );
			if ( last && Math.abs( last[ 0 ] - q[ 0 ] ) < EPSILON && Math.abs( last[ 1 ] - q[ 1 ] ) < EPSILON && Math.abs( heights.at( - 1 ) - z ) < EPSILON ) {

				// The same point again: a corner if either is.
				if ( p[ 2 ] !== SMOOTH ) flags[ flags.length - 1 ] = false;
				continue;

			}

			out.push( q );
			heights.push( Number.isFinite( z ) ? z : 0 );
			flags.push( allSmooth || p[ 2 ] === SMOOTH );

		}

		if ( closed && out.length > 2 ) {

			const [ a, b ] = [ out[ 0 ], out.at( - 1 ) ];
			if ( Math.abs( a[ 0 ] - b[ 0 ] ) < EPSILON && Math.abs( a[ 1 ] - b[ 1 ] ) < EPSILON && Math.abs( heights[ 0 ] - heights.at( - 1 ) ) < EPSILON ) {

				out.pop();
				heights.pop();
				if ( ! flags.pop() ) flags[ 0 ] = false;

			}

		}

		if ( out.length < 2 ) return;
		out.forEach( grow );
		const line = { layer: useLayer( layer ), points: out, closed: !! closed && out.length > 2, from };
		const smooth = flags.flatMap( ( f, i ) => f ? [ i ] : [] );
		if ( smooth.length ) line.smooth = smooth;
		if ( heights.some( z => z !== 0 ) ) line.z = heights.map( tidyNumber );
		lines.push( line );

	};
	// Text: at a point, its height and rotation through the transform.
	const addText = ( layer, at, height, rotation, words, align, valign, m, z0 = 0 ) => {

		const text = words.replace( /\s+$/, '' );
		if ( ! text.trim() || ! ( height > 0 ) ) return;
		const p = apply( m, at );
		if ( ! finite( p ) ) return;
		const r = rotation * Math.PI / 180;
		const dir = apply( [ m[ 0 ], m[ 1 ], m[ 2 ], m[ 3 ], 0, 0 ], [ Math.cos( r ), Math.sin( r ) ] );
		const up = apply( [ m[ 0 ], m[ 1 ], m[ 2 ], m[ 3 ], 0, 0 ], [ - Math.sin( r ), Math.cos( r ) ] );
		const angle = Math.atan2( dir[ 1 ], dir[ 0 ] ) * 180 / Math.PI;
		grow( p );
		const text1 = { layer: useLayer( layer ), at: tidy( p ), height: tidyNumber( height * Math.hypot( ...up ) ), rotation: tidyNumber( ( ( angle % 360 ) + 360 ) % 360 ), text, align, valign };
		const z = applyZ( m, z0 );
		if ( z && Number.isFinite( z ) ) text1.z = tidyNumber( z );
		texts.push( text1 );

	};

	// An entity, drawn through m (a block insert's transform: identity at the top), on its layer (or
	// the insert's, where it's on layer 0 in a block).
	const draw = ( e, m, inherited, depth ) => {

		let layer = e.get( 8, '0' );
		if ( inherited && layer === '0' ) layer = inherited;
		const ocs = () => then( ocsOf( e, e.num( 38, e.num( 30, 0 ) ) ), m );
		switch ( e.type ) {

			case 'LINE':
				addLine( layer, [ [ e.num( 10 ), e.num( 20 ) ], [ e.num( 11 ), e.num( 21 ) ] ], false, 'line', m, false, [ e.num( 30, 0 ), e.num( 31, 0 ) ] );
				break;

			case 'LWPOLYLINE': {

				// Vertices in order, each with the bulge to the next (42 follows its 10/20).
				const vertices = [];
				for ( const [ c, v ] of e.codes ) {

					if ( c === 10 ) vertices.push( [ Number( v ), 0, 0 ] );
					else if ( c === 20 && vertices.length ) vertices.at( - 1 )[ 1 ] = Number( v );
					else if ( c === 42 && vertices.length ) vertices.at( - 1 )[ 2 ] = Number( v );

				}

				polyline( layer, vertices, ( e.num( 70, 0 ) & 1 ) !== 0, then( ocsOf( e, e.num( 38, 0 ) ), m ) );
				break;

			}

			case 'POLYLINE': {

				const flags = e.num( 70, 0 );
				// Polygon and polyface meshes aren't lines on plan.
				if ( flags & ( 16 | 64 ) ) {

					skip( 'POLYLINE mesh' );
					break;

				}

				// A 3D polyline is in world coordinates; a 2D one in its OCS. Spline frame points left out.
				const vertices = e.children.filter( v => ! ( v.num( 70, 0 ) & ( 16 | 128 ) ) ).map( v => [ v.num( 10 ), v.num( 20 ), v.num( 42, 0 ), v.num( 30, 0 ) ] );
				if ( flags & 8 ) {

					// Straight between its vertices, each at its own Z.
					if ( vertices.length >= 2 ) addLine( layer, vertices.map( v => [ v[ 0 ], v[ 1 ] ] ), ( flags & 1 ) !== 0, 'polyline', m, false, vertices.map( v => v[ 3 ] ) );
					break;

				}

				polyline( layer, vertices, ( flags & 1 ) !== 0, then( ocsOf( e, e.num( 30, 0 ) ), m ) );
				break;

			}

			case 'ARC': {

				const a0 = e.num( 50 ) * Math.PI / 180;
				let a1 = e.num( 51 ) * Math.PI / 180;
				while ( a1 <= a0 ) a1 += 2 * Math.PI;
				addLine( layer, arcPoints( e.num( 10 ), e.num( 20 ), e.num( 40 ), a0, a1 - a0 ), false, 'arc', ocs() );
				break;

			}

			case 'CIRCLE': {

				const r = e.num( 40 );
				if ( ! ( r > 0 ) ) break;
				const mm = ocs();
				const ring = arcPoints( e.num( 10 ), e.num( 20 ), r, 0, 2 * Math.PI );
				ring.pop();
				addLine( layer, ring, true, 'circle', mm, true );
				const centre = apply( mm, [ e.num( 10 ), e.num( 20 ) ] );
				const edge = apply( mm, [ e.num( 10 ) + r, e.num( 20 ) ] );
				const circle = { layer: useLayer( layer ), centre: tidy( centre ), radius: tidyNumber( Math.hypot( edge[ 0 ] - centre[ 0 ], edge[ 1 ] - centre[ 1 ] ) ) };
				const cz = applyZ( mm );
				if ( cz && Number.isFinite( cz ) ) circle.z = tidyNumber( cz );
				circles.push( circle );
				break;

			}

			case 'ELLIPSE': {

				// Centre and major axis in world coordinates; the minor axis is the extrusion across it.
				const c = [ e.num( 10 ), e.num( 20 ) ];
				const major = [ e.num( 11 ), e.num( 21 ), e.num( 31, 0 ) ];
				const n = [ e.num( 210, 0 ), e.num( 220, 0 ), e.num( 230, 1 ) ];
				const ratio = e.num( 40, 1 );
				const minor = [ ( n[ 1 ] * major[ 2 ] - n[ 2 ] * major[ 1 ] ) * ratio, ( n[ 2 ] * major[ 0 ] - n[ 0 ] * major[ 2 ] ) * ratio ];
				const t0 = e.num( 41, 0 );
				let t1 = e.num( 42, 2 * Math.PI );
				while ( t1 <= t0 + EPSILON ) t1 += 2 * Math.PI;
				const whole = Math.abs( t1 - t0 - 2 * Math.PI ) < 1e-6;
				const n0 = pieces( t1 - t0 );
				const list = [];
				for ( let k = 0; k <= n0; k ++ ) {

					const t = t0 + ( t1 - t0 ) * k / n0;
					list.push( [ c[ 0 ] + major[ 0 ] * Math.cos( t ) + minor[ 0 ] * Math.sin( t ), c[ 1 ] + major[ 1 ] * Math.cos( t ) + minor[ 1 ] * Math.sin( t ), ...k > 0 && k < n0 ? [ SMOOTH ] : [] ] );

				}

				if ( whole ) list.pop();
				addLine( layer, list, whole, 'ellipse', m, whole, e.num( 30, 0 ) );
				break;

			}

			case 'SPLINE': {

				const control = [];
				const fit = [];
				for ( const [ c, v ] of e.codes ) {

					if ( c === 10 ) control.push( [ Number( v ), 0, 0 ] );
					else if ( c === 20 && control.length ) control.at( - 1 )[ 1 ] = Number( v );
					else if ( c === 30 && control.length ) control.at( - 1 )[ 2 ] = Number( v );
					else if ( c === 11 ) fit.push( [ Number( v ), 0, 0 ] );
					else if ( c === 21 && fit.length ) fit.at( - 1 )[ 1 ] = Number( v );
					else if ( c === 31 && fit.length ) fit.at( - 1 )[ 2 ] = Number( v );

				}

				const closed = ( e.num( 70, 0 ) & 1 ) !== 0;
				let list, zs;
				if ( control.length >= 2 ) {

					const count = Math.max( SPLINE_POINTS[ 0 ], Math.min( SPLINE_POINTS[ 1 ], control.length * SPLINE_PER_POINT ) ) | 1;
					list = splinePoints( e.num( 71, 3 ), e.nums( 40 ), control.map( c => [ c[ 0 ], c[ 1 ] ] ), e.nums( 41 ), count );
					// Its Zs the same way: the curve through ( x, z ).
					zs = control.some( c => c[ 2 ] ) ? splinePoints( e.num( 71, 3 ), e.nums( 40 ), control.map( c => [ c[ 0 ], c[ 2 ] ] ), e.nums( 41 ), count ).map( p => p[ 1 ] ) : 0;

				} else {

					list = fit.map( f => [ f[ 0 ], f[ 1 ] ] );
					zs = fit.map( f => f[ 2 ] );

				}

				addLine( layer, list, closed, 'spline', m, false, zs );
				break;

			}

			case 'TEXT':
			case 'ATTRIB': {

				if ( e.type === 'ATTRIB' && ( e.num( 70, 0 ) & 1 ) ) break;
				const h = e.num( 72, 0 ), v = e.num( 74, e.type === 'TEXT' ? e.num( 73, 0 ) : 0 );
				// Aligned (3) and fit (5) run from the first point to the second, on the baseline: drawn
				// from the first, left, turned along.
				const between = ( h === 3 || h === 5 ) && v === 0;
				const aligned = ! between && ( h !== 0 || v !== 0 );
				const at = aligned && e.get( 11 ) !== undefined ? [ e.num( 11 ), e.num( 21 ) ] : [ e.num( 10 ), e.num( 20 ) ];
				let rotation = e.num( 50, 0 );
				if ( between && e.get( 11 ) !== undefined ) {

					const dx = e.num( 11 ) - e.num( 10 ), dy = e.num( 21 ) - e.num( 20 );
					if ( Math.hypot( dx, dy ) > EPSILON ) rotation = Math.atan2( dy, dx ) * 180 / Math.PI;

				}

				// "Middle" (4) centres both ways.
				const align = between ? 'left' : TEXT_ALIGN[ h ] ?? 'left';
				const valign = h === 4 ? 'middle' : TEXT_VALIGN[ v ] ?? 'baseline';
				addText( layer, at, e.num( 40, 1 ), rotation, plainText( e.get( 1, '' ) ), align, valign, then( ocsOf( e, e.num( 30, 0 ) ), m ) );
				break;

			}

			case 'MTEXT': {

				const words = plainText( e.all( 3 ).join( '' ) + e.get( 1, '' ), true );
				let rotation = e.num( 50, 0 );
				if ( e.get( 11 ) !== undefined ) rotation = Math.atan2( e.num( 21 ), e.num( 11 ) ) * 180 / Math.PI;
				const [ align, valign ] = MTEXT_ALIGN[ e.num( 71, 1 ) ] ?? MTEXT_ALIGN[ 1 ];
				addText( layer, [ e.num( 10 ), e.num( 20 ) ], e.num( 40, 1 ), rotation, words, align, valign, m, e.num( 30, 0 ) );
				break;

			}

			case 'POINT': {

				const p = apply( then( ocsOf( e ), m ), [ e.num( 10 ), e.num( 20 ) ] );
				if ( ! finite( p ) ) break;
				grow( p );
				const point = { layer: useLayer( layer ), at: tidy( p ) };
				const pz = applyZ( m, e.num( 30, 0 ) );
				if ( pz && Number.isFinite( pz ) ) point.z = tidyNumber( pz );
				points.push( point );
				break;

			}

			case 'INSERT': {

				const block = blocks.get( e.get( 2 ) );
				if ( ! block ) {

					skip( 'INSERT of a missing block' );
					break;

				}

				if ( depth >= MAX_DEPTH ) {

					skip( 'INSERT nested too deep' );
					break;

				}

				const sx = e.num( 41, 1 ), sy = e.num( 42, 1 );
				const cols = Math.max( 1, e.num( 70, 1 ) ), rows = Math.max( 1, e.num( 71, 1 ) );
				const dx = e.num( 44, 0 ), dy = e.num( 45, 0 );
				const place = then( ocsOf( e, e.num( 30, 0 ) ), m );
				let copies = 0;
				for ( let row = 0; row < rows; row ++ ) for ( let col = 0; col < cols; col ++ ) {

					if ( ++ copies > MAX_COPIES ) break;
					// The block's base to the origin, scaled, turned, then to the insert point (arrays step
					// along the turned axes).
					let t = then( then( translate( - block.base[ 0 ], - block.base[ 1 ] ), lift( 1, - ( block.base[ 2 ] ?? 0 ) ) ), scale( sx, sy ) );
					t = then( t, lift( e.num( 43, 1 ), 0 ) );
					t = then( t, translate( col * dx, row * dy ) );
					t = then( t, rotate( e.num( 50, 0 ) ) );
					t = then( t, translate( e.num( 10 ), e.num( 20 ) ) );
					for ( const child of block.entities ) draw( child, then( t, place ), layer, depth + 1 );

				}

				for ( const attribute of e.children ) draw( attribute, m, inherited, depth );
				break;

			}

			case 'DIMENSION': {

				// Its block holds what AutoCAD drew, in world coordinates.
				const block = blocks.get( e.get( 2 ) );
				if ( block && depth < MAX_DEPTH ) {

					for ( const child of block.entities ) draw( child, m, layer, depth + 1 );
					break;

				}

				// No block: the line between what it measures, and its text.
				const a = [ e.num( 13 ), e.num( 23 ) ], b = [ e.num( 14 ), e.num( 24 ) ];
				addLine( layer, [ a, b ], false, 'line', m );
				const measured = String( Math.round( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) * 1000 ) / 1000 );
				const words = plainText( ( e.get( 1, '' ) || '<>' ).replace( '<>', measured ), true );
				addText( layer, [ e.num( 11 ), e.num( 21 ) ], Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 40 || 1, 0, words, 'center', 'middle', m );
				break;

			}

			case 'HATCH':
				for ( const loop of hatchLoops( e ) ) addLine( layer, loop, true, 'hatch', then( ocsOf( e, e.num( 30, 0 ) ), m ) );
				break;

			case 'SOLID':
			case 'TRACE':
			case '3DFACE': {

				const corners = [ [ e.num( 10 ), e.num( 20 ) ], [ e.num( 11 ), e.num( 21 ) ], [ e.num( 12 ), e.num( 22 ) ], [ e.num( 13, e.num( 12 ) ), e.num( 23, e.num( 22 ) ) ] ];
				// A solid's third and fourth corners go across: 1, 2, 4, 3 round its edge.
				const loop = e.type === '3DFACE' ? corners : [ corners[ 0 ], corners[ 1 ], corners[ 3 ], corners[ 2 ] ];
				const heights = [ e.num( 30, 0 ), e.num( 31, 0 ), e.num( 32, 0 ), e.num( 33, e.num( 32, 0 ) ) ];
				if ( e.type === '3DFACE' ) addLine( layer, loop, true, 'solid', m, false, heights );
				else addLine( layer, loop, true, 'solid', then( ocsOf( e, e.num( 30, 0 ) ), m ) );
				break;

			}

			case 'ATTDEF':
			case 'VIEWPORT':
			case 'SEQEND':
				break;

			default:
				skip( e.type );

		}

	};

	// A polyline's vertices ([ x, y, bulge ]) as points, its bulges as arcs.
	function polyline( layer, vertices, closed, m ) {

		if ( vertices.length < 2 ) return;
		const list = [];
		const n = vertices.length;
		for ( let k = 0; k < ( closed ? n : n - 1 ); k ++ ) {

			const [ x, y, bulge ] = vertices[ k ];
			const [ x2, y2 ] = vertices[ ( k + 1 ) % n ];
			list.push( ...bulgePoints( [ x, y ], [ x2, y2 ], bulge ) );

		}

		if ( ! closed ) list.push( vertices[ n - 1 ].slice( 0, 2 ) );
		addLine( layer, list, closed, 'polyline', m );

	}

	for ( const e of entities ) {

		// Paper space (a layout's title block and viewports, kept in ENTITIES too): not the drawing.
		if ( e.get( 67 ) === '1' ) {

			skip( 'paper space entity' );
			continue;

		}

		if ( e.type !== 'SEQEND' ) {

			const layer = e.get( 8, '0' );
			counts[ layer ] = ( counts[ layer ] ?? 0 ) + 1;

		}

		draw( e, IDENTITY, null, 0 );

	}

	const warnings = [ ...skipped ].map( ( [ type, n ] ) => `Left out: ${ n } ${ type }` );

	// Strays: a drawing on survey coordinates (UTM, state plane: x 496,000, y 5,461,000) often has a
	// few things left at 0, 0 or miles off (a block's leftovers, a line drawn before it was moved).
	// They'd stretch its extents to thousands of km, its middle nowhere near what's drawn. What lies
	// far outside where most of it is (the middle 80% of things, by their middles) is left out.
	const strays = leaveOutStrays( lines, circles, texts, points );
	if ( strays ) {

		warnings.push( `Left out: ${ strays } far from the rest of the drawing` );
		min = [ Infinity, Infinity ];
		max = [ - Infinity, - Infinity ];
		for ( const l of lines ) l.points.forEach( grow );
		for ( const t of texts ) grow( t.at );
		for ( const p of points ) grow( p.at );

	}

	const extents = Number.isFinite( min[ 0 ] ) ? { min: tidy( min ), max: tidy( max ) } : null;
	let z0 = Infinity, z1 = - Infinity;
	const seeZ = z => {

		if ( z < z0 ) z0 = z;
		if ( z > z1 ) z1 = z;

	};
	for ( const l of lines ) l.z?.forEach( seeZ );
	for ( const list of [ circles, texts, points ] ) for ( const item of list ) if ( item.z ) seeZ( item.z );
	// Some of it has an elevation: the range of all of it, what's at 0 too.
	if ( Number.isFinite( z0 ) ) {

		const flat = lines.some( l => ! l.z ) || [ circles, texts, points ].some( list => list.some( item => ! item.z ) );
		if ( flat ) {

			seeZ( 0 );

		}

	}

	const zRange = Number.isFinite( z0 ) ? { min: tidyNumber( z0 ), max: tidyNumber( z1 ) } : null;
	return { version, units: unitsOf( insunits ), layers, lines, circles, texts, points, extents, zRange, counts, warnings };

}

// A hatch's boundary loops, each as points: polyline loops with their bulges, and edge loops of
// lines, arcs, elliptical arcs and splines, read in order from its group codes.
function hatchLoops( e ) {

	const codes = e.codes;
	const loops = [];
	let i = codes.findIndex( ( [ c ] ) => c === 91 );
	if ( i < 0 ) return loops;
	const count = Number( codes[ i ][ 1 ] );
	i ++;
	const num = c => {

		while ( i < codes.length && codes[ i ][ 0 ] !== c ) i ++;
		return i < codes.length ? Number( codes[ i ++ ][ 1 ] ) : 0;

	};
	// The next value, which must be this code (else 0, and nothing read).
	const take = ( c, fallback = 0 ) => {

		if ( codes[ i ]?.[ 0 ] === c ) return Number( codes[ i ++ ][ 1 ] );
		return fallback;

	};

	for ( let loop = 0; loop < count && i < codes.length; loop ++ ) {

		const flags = num( 92 );
		const points = [];
		if ( flags & 2 ) {

			const hasBulge = take( 72 );
			take( 73 );
			const n = take( 93 );
			const vertices = [];
			for ( let k = 0; k < n; k ++ ) vertices.push( [ take( 10 ), take( 20 ), hasBulge ? take( 42 ) : 0 ] );
			for ( let k = 0; k < n; k ++ ) points.push( ...bulgePoints( vertices[ k ], vertices[ ( k + 1 ) % n ], vertices[ k ][ 2 ] ) );

		} else {

			const edges = take( 93 );
			for ( let k = 0; k < edges; k ++ ) {

				const type = take( 72 );
				if ( type === 1 ) {

					const a = [ take( 10 ), take( 20 ) ], b = [ take( 11 ), take( 21 ) ];
					points.push( a, b );

				} else if ( type === 2 ) {

					const cx = take( 10 ), cy = take( 20 ), r = take( 40 );
					let a0 = take( 50 ) * Math.PI / 180, a1 = take( 51 ) * Math.PI / 180;
					const ccw = take( 73, 1 );
					// Clockwise arcs' angles are given as if counterclockwise, mirrored.
					if ( ! ccw ) [ a0, a1 ] = [ - a0, - a1 ];
					let sweep = a1 - a0;
					if ( ccw ) while ( sweep <= 0 ) sweep += 2 * Math.PI;
					else while ( sweep >= 0 ) sweep -= 2 * Math.PI;
					points.push( ...arcPoints( cx, cy, r, a0, sweep ) );

				} else if ( type === 3 ) {

					const cx = take( 10 ), cy = take( 20 ), mx = take( 11 ), my = take( 21 ), ratio = take( 40 );
					let t0 = take( 50 ) * Math.PI / 180, t1 = take( 51 ) * Math.PI / 180;
					const ccw = take( 73, 1 );
					if ( ! ccw ) [ t0, t1 ] = [ - t0, - t1 ];
					let sweep = t1 - t0;
					if ( ccw ) while ( sweep <= 0 ) sweep += 2 * Math.PI;
					else while ( sweep >= 0 ) sweep -= 2 * Math.PI;
					const n = pieces( sweep );
					for ( let s = 0; s <= n; s ++ ) {

						const t = t0 + sweep * s / n;
						points.push( [ cx + mx * Math.cos( t ) - my * ratio * Math.sin( t ), cy + my * Math.cos( t ) + mx * ratio * Math.sin( t ), ...s > 0 && s < n ? [ SMOOTH ] : [] ] );

					}

				} else if ( type === 4 ) {

					const degree = take( 94, 3 );
					take( 73 );
					take( 74 );
					const nk = take( 95 ), nc = take( 96 );
					const knots = [];
					for ( let k2 = 0; k2 < nk; k2 ++ ) knots.push( take( 40 ) );
					const control = [];
					const weights = [];
					for ( let k2 = 0; k2 < nc; k2 ++ ) {

						control.push( [ take( 10 ), take( 20 ) ] );
						if ( codes[ i ]?.[ 0 ] === 42 ) weights.push( take( 42 ) );

					}

					const nf = codes[ i ]?.[ 0 ] === 97 ? take( 97 ) : 0;
					for ( let k2 = 0; k2 < nf; k2 ++ ) {

						take( 11 );
						take( 21 );

					}

					points.push( ...splinePoints( degree, knots, control, weights, Math.max( SPLINE_POINTS[ 0 ], Math.min( SPLINE_POINTS[ 1 ], nc * SPLINE_PER_POINT ) ) ) );

				} else break;

			}

		}

		// The boundary objects it was made from (references), not geometry.
		const refs = codes[ i ]?.[ 0 ] === 97 ? take( 97 ) : 0;
		for ( let k = 0; k < refs; k ++ ) take( 330 );
		if ( points.length > 2 ) loops.push( points );

	}

	return loops;

}

// How far from the middle 80% of a drawing (by its things' middles) something may be, in multiples
// of that core's size (its longer side), before it's a stray. Lots: a key plan a sheet away stays.
const STRAY_SPAN = 50;

// Takes the strays out of lines, circles, texts and points (in place); how many there were.
function leaveOutStrays( lines, circles, texts, points ) {

	const middle = pts => {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const [ x, y ] of pts ) {

			if ( x < x0 ) x0 = x;
			if ( y < y0 ) y0 = y;
			if ( x > x1 ) x1 = x;
			if ( y > y1 ) y1 = y;

		}

		return [ ( x0 + x1 ) / 2, ( y0 + y1 ) / 2 ];

	};
	const items = [
		...lines.map( l => middle( l.points ) ),
		...circles.map( c => c.centre ),
		...texts.map( t => t.at ),
		...points.map( p => p.at ),
	];
	if ( items.length < 10 ) return 0;
	const at = ( sorted, f ) => sorted[ Math.min( sorted.length - 1, Math.floor( f * sorted.length ) ) ];
	const xs = items.map( p => p[ 0 ] ).sort( ( a, b ) => a - b );
	const ys = items.map( p => p[ 1 ] ).sort( ( a, b ) => a - b );
	const lo = [ at( xs, 0.1 ), at( ys, 0.1 ) ], hi = [ at( xs, 0.9 ), at( ys, 0.9 ) ];
	const size = Math.max( hi[ 0 ] - lo[ 0 ], hi[ 1 ] - lo[ 1 ] );
	if ( ! ( size > 0 ) ) return 0;
	const reach = size * STRAY_SPAN;
	const near = ( [ x, y ] ) => x >= lo[ 0 ] - reach && x <= hi[ 0 ] + reach && y >= lo[ 1 ] - reach && y <= hi[ 1 ] + reach;
	let n = 0;
	const keep = ( list, middleOf ) => {

		const kept = list.filter( item => near( middleOf( item ) ) );
		n += list.length - kept.length;
		list.splice( 0, list.length, ...kept );

	};
	keep( lines, l => middle( l.points ) );
	keep( circles, c => c.centre );
	keep( texts, t => t.at );
	keep( points, p => p.at );
	return n;

}

// Numbers kept to a sensible precision (floating-point noise from turning things taken off).
function tidyNumber( v ) {

	return Math.round( v * 1e9 ) / 1e9;

}

function tidy( [ x, y ] ) {

	return [ tidyNumber( x ), tidyNumber( y ) ];

}
