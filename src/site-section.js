// A section along any line through the site, as a drawing: what a section line (section-lines.js)
// cuts, worked out as plain data with no scene and no DOM. site-section-card.js draws it as an SVG,
// the tests check it, and the MCP server lists what it cuts.
//
// The section's frame: s along the line from A (0) to B (its length on plan), y the level, metres
// above the project's site point (as the editor's up). It's seen from the side the line looks
// toward (its normal), so A is on the left.
//
// What it draws (sources, gathered by the editor as plain data):
//   - the ground before anything was dug or piled (groundBefore( east, north ), the map's ground) as
//     a thin dashed line, and after (groundAfter, the earthworks surface) as a solid one, what's dug
//     between them hatched and what's piled stippled;
//   - each pit it crosses: square to it (within SQUARE of its u or v), the pit's own section
//     (excavation-section-drawing.js sectionDrawing) moved along; at any other angle, cut on the
//     slant (obliqueCut);
//   - each trench where the line crosses its path: its cut, its bedding, the pipe as a circle (an
//     ellipse when cut at an angle) at its invert, and its shoring;
//   - manholes and items, from their base to their top where the line crosses their footprint;
//   - level datums (every metre, or half a metre at 1:50) and chainage ticks, and what it cut
//     (parts), in order along the line.
// sources: { groundBefore( e, n ), groundAfter( e, n ), pits: [ { name, design, frame, rim } ],
// trenches: [ { name, geom, params, frame } ], manholes: [ { name, centre: [ e, n ], heading, round,
// outside: [ across, along ], wall, base, rim, invert, bottom } ], items: [ { name, corners:
// [ [ e, n ] x 4 ], base, height } ], piles: [ { name, heightAt( e, n ) } ], concrete: [ { name,
// rings: [ [ [ e, n ], ... ] ] (its outline on the site: a loop's two rings), bottom, top, status
// (new, existing or demo) } ] (concrete pours and existing structures), datum (the site point's
// geodetic EL, or null) }. A frame is a pit's ({ east, north, sin, cos }, excavation-design.js
// pitFrame). With a datum, levels are labelled as geodetic EL and the level datums fall on round
// ELs: the drawing's y stays the level above the site point, and drawing.datum says what to add.
// Pours may carry grout (m thick on their top); dowels: [ { name (the pour's), size, db (m), at
// (their spacing, m), embed, projection (m), epoxied (into existing work), into (what they go into),
// bars: [ [ [ e, n, y ], [ e, n, y ] ] ] (the embedded end first) } ]; embeds (anchor rods): [ { name,
// size, d (m), centre: [ e, n ], radius (the pattern's), rods: [ [ e, n ] ], top (the concrete's
// top), embed, projection, nut (m past the projection), plate: { corners: [ [ e, n ] x 4 ],
// thickness } or null, grout (m under the plate), existing (drilled and epoxied) } ]; bars (a pour's
// own): [ { name, covers: { bottom, sides, top } (mm), groups: [ { size, db (m), runs: [ [ [ e, n,
// y ], ... ] ] } ] } ] (section-sources.js makes them from a pour's design and anchor rods' params).

import { obliqueCut, pitExtent, sectionDrawing } from './excavation-section-drawing.js';
import { crownAt, floorAt, groundAlong, invertAt, isShored, outsideHeight, outsideWidth, pipeOf } from './trench-design.js';
import { runAt } from './excavation-design.js';
import { segmentIntersection } from './snaps.js';

const DEG = Math.PI / 180;
// A line within this of a pit's u or v is square to it: the pit's own section is used (tool default).
export const SQUARE = 0.5;
// How deep the drawing goes below the deepest thing it cuts (tool default).
export const BELOW = 2;
// A trench cut on the slant is drawn its width over the sine of the angle, this stretched at most
// (tool default: a line nearly along a trench would draw it as long as the line).
const MAX_STRETCH = 5;
// A trench system's panels, as a pit's (excavation-section-drawing.js PANEL), and how far they
// stand above the ground.
const PANEL = 0.12;
const PANEL_ABOVE = 0.3;
// Chainage ticks this far apart: the first giving at most TICK_COUNT (tool default).
const TICKS = [ 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000 ];
const TICK_COUNT = 10;
// The terrain eases a vertical face across a cell or two (0.5 m: terrain.js CELL): this far past a
// pit's top of the cut the pit's own surface is drawn rather than the terrain's.
const EASE = 1;
// Dowels are drawn within half their spacing of the line, at least and at most these (m); anchor
// rods where it passes within their pattern's radius and this of their middle; grout under a plate
// runs this far past it each side (embed-design.js groutUnder's skirt).
const DOWEL_NEAR = { least: 0.05, most: 0.5 };
// A pour's bars along the line are drawn within half the gap to the next bar of their mark, at most
// this (m); one of a mark at no other offset, within this.
const BAR_NEAR = 0.5;
const ROD_NEAR = 0.05;
const GROUT_SKIRT = 0.05;

// --- the line --------------------------------------------------------------------------------------

// The section line from a to b ([ east, north ]), looking to its left (looks 1) or its right (-1)
// as A -> B is walked: { a, b, length, dir, normal, looks }, dir the unit way from A to B and
// normal the unit way it looks.
export function sectionLine( a, b, looks = 1 ) {

	const length = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
	const dir = length > 0 ? [ ( b[ 0 ] - a[ 0 ] ) / length, ( b[ 1 ] - a[ 1 ] ) / length ] : [ 1, 0 ];
	const side = looks < 0 ? - 1 : 1;
	return { a: [ a[ 0 ], a[ 1 ] ], b: [ b[ 0 ], b[ 1 ] ], length, dir, normal: [ - dir[ 1 ] * side, dir[ 0 ] * side ], looks: side };

}

// The point s along the line, [ east, north ].
export function pointOn( line, s ) {

	return [ line.a[ 0 ] + line.dir[ 0 ] * s, line.a[ 1 ] + line.dir[ 1 ] * s ];

}

// A chainage, as a section writes it: 12.5 m along is 0+012.5 (to a tenth where it isn't whole).
export function chainageText( s ) {

	const tenths = Math.round( s * 10 );
	const whole = Math.floor( tenths / 10 );
	const rest = tenths % 10;
	return `${ Math.floor( whole / 1000 ) }+${ String( whole % 1000 ).padStart( 3, '0' ) }${ rest ? `.${ rest }` : '' }`;

}

// A level as a drawing writes it: EL 12.45; with a datum (the site point's EL), the geodetic EL to
// the millimetre: EL 102.618.
export function levelText( y, datum = null ) {

	if ( datum !== null && datum !== undefined ) return `EL ${ ( Math.abs( y + datum ) < 0.0005 ? 0 : y + datum ).toFixed( 3 ) }`;
	return `EL ${ ( Math.abs( y ) < 0.005 ? 0 : y ).toFixed( 2 ) }`;

}

// A level as a label writes it: 2.00, or with a datum EL 102.618.
function levelWords( y, datum ) {

	return datum === null || datum === undefined ? y.toFixed( 2 ) : levelText( y, datum );

}

// Where the line is inside an outline of any shape (its rings, even-odd: a loop's hole is out):
// [ [ s0, s1 ], ... ] in order along it.
export function polygonSpans( line, rings ) {

	const cuts = [];
	for ( const ring of rings ) {

		for ( let i = 0; i < ring.length; i ++ ) {

			const [ p, q ] = [ ring[ i ], ring[ ( i + 1 ) % ring.length ] ];
			// The line a + dir s against the edge p + ( q - p ) t.
			const [ ex, ey ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ];
			const denom = line.dir[ 0 ] * ey - line.dir[ 1 ] * ex;
			if ( Math.abs( denom ) < 1e-12 ) continue;
			const [ wx, wy ] = [ p[ 0 ] - line.a[ 0 ], p[ 1 ] - line.a[ 1 ] ];
			const s = ( wx * ey - wy * ex ) / denom;
			const t = ( wx * line.dir[ 1 ] - wy * line.dir[ 0 ] ) / denom;
			// Each corner counted once: an edge's start, not its end.
			if ( t >= 0 && t < 1 ) cuts.push( s );

		}

	}

	cuts.sort( ( x, y ) => x - y );
	const spans = [];
	for ( let k = 0; k + 1 < cuts.length; k += 2 ) {

		const [ s0, s1 ] = [ Math.max( 0, cuts[ k ] ), Math.min( line.length, cuts[ k + 1 ] ) ];
		if ( s1 - s0 > 1e-6 ) spans.push( [ s0, s1 ] );

	}

	return spans;

}

// A point on the site in a pit's (or a trench's) frame: [ u, v ] (pitToEnu, the other way).
function toFrame( frame, [ e, n ] ) {

	const [ de, dn ] = [ e - frame.east, n - frame.north ];
	return [ de * frame.cos - dn * frame.sin, de * frame.sin + dn * frame.cos ];

}

// A way on the site in a frame (turned, not moved).
function wayInFrame( frame, [ de, dn ] ) {

	return [ de * frame.cos - dn * frame.sin, de * frame.sin + dn * frame.cos ];

}

// Where the line is inside a convex outline ([ [ e, n ], ... ]): [ s0, s1 ] or null.
function spanThrough( line, corners ) {

	let [ lo, hi ] = [ - Infinity, Infinity ];
	const n = corners.length;
	// The outline's winding, so each side's inside is known.
	let area = 0;
	for ( let i = 0; i < n; i ++ ) {

		const [ p, q ] = [ corners[ i ], corners[ ( i + 1 ) % n ] ];
		area += p[ 0 ] * q[ 1 ] - q[ 0 ] * p[ 1 ];

	}

	const turn = area >= 0 ? 1 : - 1;
	for ( let i = 0; i < n; i ++ ) {

		const [ p, q ] = [ corners[ i ], corners[ ( i + 1 ) % n ] ];
		// Inside is to the left of p -> q (anticlockwise): ( q - p ) x ( x - p ) >= 0.
		const [ ex, ey ] = [ q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ];
		const at = s => turn * ( ex * ( line.a[ 1 ] + line.dir[ 1 ] * s - p[ 1 ] ) - ey * ( line.a[ 0 ] + line.dir[ 0 ] * s - p[ 0 ] ) );
		const [ c0, k ] = [ at( 0 ), at( 1 ) - at( 0 ) ];
		if ( Math.abs( k ) < 1e-12 ) {

			if ( c0 < 0 ) return null;
			continue;

		}

		const s = - c0 / k;
		if ( k > 0 ) lo = Math.max( lo, s );
		else hi = Math.min( hi, s );

	}

	lo = Math.max( lo, 0 );
	hi = Math.min( hi, line.length );
	return hi - lo > 1e-9 ? [ lo, hi ] : null;

}

// The part of a polyline ([ [ s, y ] ], sorted by s, steps allowed) from s0 to s1, cut where it
// crosses them.
function clipLine( points, s0, s1 ) {

	const out = [];
	for ( let i = 0; i < points.length; i ++ ) {

		const [ s, y ] = points[ i ];
		const prev = points[ i - 1 ];
		if ( prev ) for ( const edge of [ s0, s1 ] ) if ( ( prev[ 0 ] - edge ) * ( s - edge ) < 0 ) out.push( [ edge, prev[ 1 ] + ( y - prev[ 1 ] ) * ( edge - prev[ 0 ] ) / ( s - prev[ 0 ] ) ] );
		if ( s >= s0 && s <= s1 ) out.push( [ s, y ] );

	}

	return out;

}

// A closed outline ([ [ s, y ] ]) cut to s0 <= s <= s1 (Sutherland-Hodgman, two edges).
function clipFill( points, s0, s1 ) {

	let list = points;
	for ( const [ edge, keep ] of [ [ s0, s => s >= s0 ], [ s1, s => s <= s1 ] ] ) {

		const out = [];
		for ( let i = 0; i < list.length; i ++ ) {

			const p = list[ i ];
			const q = list[ ( i + 1 ) % list.length ];
			if ( keep( p[ 0 ] ) ) out.push( p );
			if ( keep( p[ 0 ] ) !== keep( q[ 0 ] ) ) out.push( [ edge, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * ( edge - p[ 0 ] ) / ( q[ 0 ] - p[ 0 ] ) ] );

		}

		list = out;
		if ( list.length < 3 ) return [];

	}

	return list;

}

// --- the section ------------------------------------------------------------------------------------

// The drawing along a section line (sectionLine) of what sources hold (above): { length, from, to,
// top, bottom, fills, lines, dims, labels, datums: { levels, chainages }, parts }, in the format
// excavation-section-drawing.js's sectionDrawing uses (fills, lines, dims and labels in s and y),
// each fill, line, dim and label from a part carrying its name (of). parts: [ { kind, name, s0, s1 } ]
// in order along the line. Options: step, how often the ground is read (0.25 m, or the length / 800
// when longer); below, how deep the drawing goes under the deepest thing it cuts; unit, about one
// line of text in metres at the scale it's drawn (labels stack this far apart); levelStep, the
// datums' spacing (1 m; 0.5 m at 1:50).
export function siteSection( line, sources = {}, { step = null, below = BELOW, unit = 1.2, levelStep = 1 } = {} ) {

	const { groundBefore = () => 0, groundAfter = null, pits = [], trenches = [], manholes = [], items = [], piles = [], concrete = [], dowels = [], bars = [], embeds = [] } = sources;
	const datum = Number.isFinite( sources.datum ) ? sources.datum : null;
	const L = line.length;
	const at = s => pointOn( line, s );
	const before = s => {

		const y = groundBefore( ...at( s ) );
		return Number.isFinite( y ) ? y : 0;

	};
	const after = s => {

		const y = groundAfter ? groundAfter( ...at( s ) ) : null;
		return Number.isFinite( y ) ? y : before( s );

	};
	const every = step ?? Math.max( 0.25, L / 800 );
	const n = Math.max( 1, Math.ceil( L / every - 1e-9 ) );
	const ss = Array.from( { length: n + 1 }, ( _, i ) => i === n ? L : i * L / n );
	const groundB = ss.map( s => [ s, before( s ) ] );
	const groundA = ss.map( s => [ s, after( s ) ] );

	const fills = [];
	const lines = [];
	const dims = [];
	const labels = [];
	const parts = [];
	const label = ( id, s, y, text, align = 'middle', kind = 'note', value, of ) => text !== '' && labels.push( { id, s, y, text, align, kind, value, ...of ? { of } : {} } );
	// Grout's thickness beside it (s0 to s1 along the line, on base): where it runs on from grout
	// already labelled at its level (a plate's on a pour's, both 25), the one label, beside both, and
	// both thicknesses where they differ ("grout 25 / 40"), so two don't land on each other.
	const groutLabel = ( id, s0, s1, base, thickness, of ) => {

		const y = base + thickness / 2;
		const mm = mmText( thickness );
		const by = labels.find( l => l.grout && Math.abs( l.y - y ) <= 0.05 && l.span[ 0 ] <= s1 + unit && l.span[ 1 ] >= s0 - unit );
		if ( ! by ) {

			if ( label( id, s1 + 0.4 * unit, y, `grout ${ mm }`, 'start', 'level', thickness, of ) ) Object.assign( labels.at( - 1 ), { span: [ s0, s1 ], grout: [ mm ] } );
			return;

		}

		if ( ! by.grout.includes( mm ) ) by.grout.push( mm );
		by.text = `grout ${ by.grout.join( ' / ' ) }`;
		by.span = [ Math.min( by.span[ 0 ], s0 ), Math.max( by.span[ 1 ], s1 ) ];
		by.s = by.span[ 1 ] + 0.4 * unit;

	};
	let low = Math.min( ...groundA.map( p => p[ 1 ] ), ...groundB.map( p => p[ 1 ] ) );
	let high = Math.max( ...groundA.map( p => p[ 1 ] ), ...groundB.map( p => p[ 1 ] ) );
	const reach = y => {

		low = Math.min( low, y );
		high = Math.max( high, y );

	};

	// What's dug (the ground after below before) and what's piled (above), between the two.
	const changed = [];
	const changes = [];
	let run = null;
	for ( let i = 0; i < ss.length; i ++ ) {

		const d = groundA[ i ][ 1 ] - groundB[ i ][ 1 ];
		const sign = d > 1e-3 ? 1 : d < - 1e-3 ? - 1 : 0;
		if ( run && sign !== run.sign ) {

			changes.push( run );
			run = null;

		}

		if ( sign && ! run ) run = { sign, from: Math.max( 0, i - 1 ), to: i };
		else if ( run ) run.to = i;

	}

	if ( run ) changes.push( run );
	for ( const { sign, from, to } of changes ) {

		const last = Math.min( ss.length - 1, to + 1 );
		const top = groundA.slice( from, last + 1 );
		const base = groundB.slice( from, last + 1 ).reverse();
		changed.push( { kind: sign > 0 ? 'piled' : 'dug', points: [ ...top, ...base ] } );

	}

	// --- pits ------------------------------------------------------------------------------------

	const pitDrawings = [];
	for ( const pit of pits ) {

		const drawn = pitPieces( line, pit, { before, unit } );
		if ( ! drawn ) continue;
		pitDrawings.push( drawn );
		parts.push( { kind: 'pit', name: pit.name, s0: drawn.s0, s1: drawn.s1 } );
		reach( drawn.drawing.bottom );

	}

	// --- trenches --------------------------------------------------------------------------------

	const trenchFills = [];
	for ( const trench of trenches ) {

		const { geom, params, frame, name } = trench;
		const a = toFrame( frame, line.a );
		const b = toFrame( frame, line.b );
		const way = wayInFrame( frame, line.dir );
		for ( const leg of geom.path.legs ) {

			const cross = segmentIntersection( a, b, leg.a, leg.b );
			if ( ! cross ) continue;
			const s = ( cross[ 0 ] - a[ 0 ] ) * way[ 0 ] + ( cross[ 1 ] - a[ 1 ] ) * way[ 1 ];
			const along = leg.s0 + Math.hypot( cross[ 0 ] - leg.a[ 0 ], cross[ 1 ] - leg.a[ 1 ] );
			// The angle between the line and the path: its width along the line over the sine.
			const sine = Math.abs( way[ 0 ] * leg.dir[ 1 ] - way[ 1 ] * leg.dir[ 0 ] );
			const k = Math.min( MAX_STRETCH, 1 / Math.max( sine, 1e-9 ) );
			const stretched = 1 / Math.max( sine, 1e-9 ) > MAX_STRETCH;
			const ground = groundAlong( geom, along );
			const floor = floorAt( geom.levels, params, along );
			const invert = invertAt( geom.levels, along );
			const crown = crownAt( geom.levels, params, along );
			const depth = Math.max( 0, ground - floor );
			const half = geom.width / 2;
			const top = half + runAt( geom.profileAt( depth ), depth );
			const of = name;
			trenchFills.push( { kind: 'cut', points: [ [ s - half * k, floor ], [ s + half * k, floor ], [ s + top * k, ground ], [ s - top * k, ground ] ], of } );
			lines.push( { kind: 'trench', points: [ [ s - top * k, ground ], [ s - half * k, floor ], [ s + half * k, floor ], [ s + top * k, ground ] ], of } );
			trenchFills.push( { kind: 'bedding', points: [ [ s - half * k, floor ], [ s + half * k, floor ], [ s + half * k, invert ], [ s - half * k, invert ] ], of } );
			const [ w, h ] = [ outsideWidth( params ), outsideHeight( params ) ];
			if ( params.carries === 'duct' ) trenchFills.push( { kind: 'duct', points: [ [ s - w / 2 * k, invert ], [ s + w / 2 * k, invert ], [ s + w / 2 * k, crown ], [ s - w / 2 * k, crown ] ], of, box: { s, y: invert + h / 2, width: w * k, height: h } } );
			else {

				const [ rx, ry ] = [ w / 2 * k, h / 2 ];
				trenchFills.push( { kind: 'pipe', points: ellipse( s, invert + ry, rx, ry ), of, material: params.material, circle: { s, y: invert + ry, rx, ry } } );

			}

			if ( isShored( params ) ) {

				for ( const side of [ - 1, 1 ] ) {

					const face = s + side * half * k;
					trenchFills.push( { kind: 'panel', points: [ [ face, floor ], [ face + side * PANEL * k, floor ], [ face + side * PANEL * k, ground + PANEL_ABOVE ], [ face, ground + PANEL_ABOVE ] ], of } );

				}

			}

			label( `pipe-${ name }-${ parts.length }`, s, ground + 1.2 * unit, `${ pipeText( params ) }, IE ${ datum === null ? invert.toFixed( 2 ) : levelText( invert, datum ) }`, 'middle', 'pipe', invert, of );
			if ( stretched ) label( `along-${ name }-${ parts.length }`, s, ground + 2.2 * unit, `cut nearly along the trench: drawn ${ MAX_STRETCH }:1 stretched`, 'middle', 'note', MAX_STRETCH, of );
			parts.push( { kind: 'trench', name, s0: s - top * k, s1: s + top * k } );
			reach( floor );

		}

	}

	// --- manholes --------------------------------------------------------------------------------

	const solids = [];
	for ( const m of manholes ) {

		const span = m.round ? circleSpan( line, m.centre, m.outside[ 0 ] / 2 ) : spanThrough( line, boxCorners( m.centre, m.heading, m.outside ) );
		if ( ! span ) continue;
		const [ s0, s1 ] = span;
		const of = m.name;
		solids.push( { kind: 'concrete', points: rectPoints( s0, s1, m.bottom, m.rim ), of } );
		// Inside the walls, from the top of the base: what flows through it.
		const wall = m.wall ?? 0;
		const inner = m.round ? circleSpan( line, m.centre, m.outside[ 0 ] / 2 - wall ) : spanThrough( line, boxCorners( m.centre, m.heading, m.outside.map( v => v - 2 * wall ) ) );
		if ( inner ) solids.push( { kind: 'void', points: rectPoints( inner[ 0 ], inner[ 1 ], m.bottom + ( m.base ?? 0 ), m.rim ), of } );
		const middle = ( s0 + s1 ) / 2;
		if ( label( `rim-${ of }`, middle, m.rim + 0.7 * unit, `${ of } · rim ${ levelWords( m.rim, datum ) }`, 'middle', 'side', m.rim, of ) ) labels.at( - 1 ).above = true;
		if ( Number.isFinite( m.invert ) && label( `invert-${ of }`, s1 + 0.4 * unit, m.invert, `inv ${ levelWords( m.invert, datum ) }`, 'start', 'level', m.invert, of ) ) labels.at( - 1 ).span = [ s0, s1 ];
		parts.push( { kind: 'manhole', name: of, s0, s1 } );
		reach( m.bottom );
		reach( m.rim );

	}

	// --- items -----------------------------------------------------------------------------------

	for ( const item of items ) {

		const span = spanThrough( line, item.corners );
		if ( ! span ) continue;
		const [ s0, s1 ] = span;
		const of = item.name;
		const top = item.base + item.height;
		solids.push( { kind: 'item', points: rectPoints( s0, s1, item.base, top ), of } );
		if ( label( `item-${ parts.length }`, ( s0 + s1 ) / 2, top + 0.7 * unit, item.name, 'middle', 'item', top, of ) ) labels.at( - 1 ).above = true;
		parts.push( { kind: 'item', name: of, s0, s1 } );
		reach( top );

	}

	// --- concrete: pours and existing structures -------------------------------------------------

	// Cut where the line crosses its outline, from its bottom to its top: new concrete stippled,
	// existing hatched grey, demo hatched red; its name and its top's level over it.
	// A stepped one (tiers: [ { rings, bottom, top, chamfer: { top, bottom } } ]) is cut tier by tier,
	// its chamfers cut off its corners; an existing one cut at a level (cut) is existing below it and
	// demo above.
	for ( let c of concrete ) {

		const tiers = c.tiers?.length ? c.tiers : [ { rings: c.rings, bottom: c.bottom, top: c.top, chamfer: c.chamfer } ];
		const cBottom = Number.isFinite( c.bottom ) ? c.bottom : Math.min( ...tiers.map( t => t.bottom ) );
		const cTop = Number.isFinite( c.top ) ? c.top : Math.max( ...tiers.map( t => t.top ) );
		const cut = c.status === 'existing' && Number.isFinite( c.cut ) && c.cut > cBottom && c.cut < cTop ? c.cut : null;
		const spans = [];
		const of = c.name;
		const kind = c.status === 'existing' || c.status === 'demo' ? c.status : 'concrete';
		for ( const tier of tiers ) {

			for ( const [ s0, s1 ] of polygonSpans( line, tier.rings ) ) {

				spans.push( [ s0, s1 ] );
				const pieces = cut !== null && cut > tier.bottom && cut < tier.top ? [ [ tier.bottom, cut, 'existing' ], [ cut, tier.top, 'demo' ] ] : [ [ tier.bottom, tier.top, cut !== null && tier.bottom >= cut ? 'demo' : kind ] ];
				for ( const [ y0, y1, k ] of pieces ) {

					// Chamfered where the piece has the tier's edge, not where the line's end cuts it.
					const ends = [ s0 > 1e-6, s1 < L - 1e-6 ];
					const ct = y1 === tier.top ? tier.chamfer?.top ?? 0 : 0;
					const cb = y0 === tier.bottom ? tier.chamfer?.bottom ?? 0 : 0;
					solids.push( { kind: k, points: chamferedRect( s0, s1, y0, y1, ct, cb, ends ), of } );
					parts.push( { kind: k === 'concrete' ? 'pour' : k, name: of, s0, s1 } );

				}

			}

		}

		if ( ! spans.length ) continue;
		spans.sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
		const [ s0, s1 ] = [ spans[ 0 ][ 0 ], Math.max( ...spans.map( p => p[ 1 ] ) ) ];
		c = { ...c, bottom: cBottom, top: cTop };
		const said = c.status === 'demo' ? ' (demo)' : cut !== null ? ' (existing, demo above the cut)' : c.status === 'existing' ? ' (existing)' : '';
		const tags = [ c.verify ? 'VERIFY ON SITE' : '', c.condition && c.condition !== 'sound' ? c.condition : '', c.adjacent?.length ? `against ${ c.adjacent.join( ', ' ) }` : '' ].filter( Boolean );
		if ( label( `concrete-${ of }`, ( s0 + s1 ) / 2, c.top + 0.7 * unit, `${ of }${ said } · top ${ levelWords( c.top, datum ) }${ tags.length ? ` · ${ tags.join( ' · ' ) }` : '' }`, 'middle', 'side', c.top, of ) ) labels.at( - 1 ).above = true;
		if ( cut !== null && label( `concrete-cut-${ of }`, s1 + 0.4 * unit, cut, `cut ${ levelWords( cut, datum ) }`, 'start', 'level', cut, of ) ) labels.at( - 1 ).span = [ s0, s1 ];
		// Its bottom's level beside it on the right; the drawing moves it to the left, or under it,
		// where that's over something else (span: where it is along the line).
		if ( label( `concrete-bottom-${ of }`, s1 + 0.4 * unit, c.bottom, `${ c.status === 'new' || ! c.status ? 'u/s' : 'bot' } ${ levelWords( c.bottom, datum ) }`, 'start', 'level', c.bottom, of ) ) labels.at( - 1 ).span = [ s0, s1 ];
		reach( c.bottom );
		reach( c.top );
		// Grout on its top (a pour's grout, m thick over its plan): a thin hatched layer, its thickness.
		if ( c.grout > 0 ) {

			const topTiers = tiers.filter( t => Math.abs( t.top - cTop ) < 1e-6 );
			const on = topTiers.flatMap( t => polygonSpans( line, t.rings ) );
			for ( const [ g0, g1 ] of on ) {

				solids.push( { kind: 'grout', points: rectPoints( g0, g1, cTop, cTop + c.grout ), of } );
				parts.push( { kind: 'grout', name: of, s0: g0, s1: g1 } );

			}

			if ( on.length ) groutLabel( `grout-${ of }`, on[ 0 ][ 0 ], Math.max( ...on.map( p => p[ 1 ] ) ), cTop, c.grout, of );
			reach( cTop + c.grout );

		}

	}

	// --- dowels: lines with their embed and projection -------------------------------------------

	// Each group's bars ( [ [ e, n, y ], [ e, n, y ] ], the embedded end first) within half their
	// spacing of the line, as lines on the section: the part embedded marked (drilled and epoxied
	// into existing work, or cast into a new footing), the part standing out plain; a bar square to
	// the line a dot. One label a group: "25M dowels @350, 250 embed".
	for ( const g of dowels ) {

		const near = Math.max( DOWEL_NEAR.least, Math.min( DOWEL_NEAR.most, ( g.at > 0 ? g.at : 0.3 ) / 2 ) );
		const of = g.name;
		const seen = new Set();
		const drawn = [];
		for ( const [ p, q ] of g.bars ?? [] ) {

			const [ sp, op ] = onLine( line, p );
			const [ sq, oq ] = onLine( line, q );
			const off = op * oq <= 0 ? 0 : Math.min( Math.abs( op ), Math.abs( oq ) );
			if ( off > near + 1e-9 || Math.max( sp, sq ) < 0 || Math.min( sp, sq ) > L ) continue;
			const key = [ sp, sq, p[ 2 ], q[ 2 ] ].map( v => Math.round( v / 0.005 ) ).join( ',' );
			if ( seen.has( key ) ) continue;
			seen.add( key );
			const length = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ], q[ 2 ] - p[ 2 ] );
			const k = length > 0 ? Math.min( 1, ( g.embed ?? 0 ) / length ) : 0;
			const [ sj, yj ] = [ sp + ( sq - sp ) * k, p[ 2 ] + ( q[ 2 ] - p[ 2 ] ) * k ];
			if ( Math.hypot( sq - sp, q[ 2 ] - p[ 2 ] ) < 0.01 ) {

				// Square to the line: the bar's end, a dot.
				const r = Math.max( 0.008, ( g.db ?? 0.016 ) / 2 );
				fills.push( { kind: 'bar', points: ellipse( sp, p[ 2 ], r, r, 12 ), of, circle: { s: sp, y: p[ 2 ], rx: r, ry: r }, ...g.epoxied ? { epoxied: true } : {} } );

			} else {

				lines.push( { kind: 'dowel', points: [ [ sp, p[ 2 ] ], [ sj, yj ] ], of, embedded: true, ...g.epoxied ? { epoxied: true } : {} } );
				lines.push( { kind: 'dowel', points: [ [ sj, yj ], [ sq, q[ 2 ] ] ], of } );

			}

			drawn.push( { s: ( sp + sq ) / 2, low: Math.min( p[ 2 ], q[ 2 ] ), high: Math.max( p[ 2 ], q[ 2 ] ), s0: Math.min( sp, sq ), s1: Math.max( sp, sq ) } );

		}

		if ( ! drawn.length ) continue;
		drawn.sort( ( a, b ) => a.s - b.s );
		const high = Math.max( ...drawn.map( d => d.high ) );
		const at = drawn[ Math.floor( ( drawn.length - 1 ) / 2 ) ].s;
		const into = g.epoxied ? `, epoxied into ${ g.into }` : g.into ? `, cast into ${ g.into }` : '';
		if ( label( `dowels-${ of }-${ g.size }-${ parts.length }`, at, high + 0.7 * unit, `${ g.size } dowels${ g.at > 0 ? ` @${ mmText( g.at ) }` : '' }, ${ mmText( g.embed ?? 0 ) } embed${ into }`, 'middle', 'rebar', high, of ) ) Object.assign( labels.at( - 1 ), { above: true, at: [ at, high ] } );
		parts.push( { kind: 'dowels', name: of, s0: Math.min( ...drawn.map( d => d.s0 ) ), s1: Math.max( ...drawn.map( d => d.s1 ) ) } );
		reach( Math.min( ...drawn.map( d => d.low ) ) );
		reach( high );

	}

	// --- a pour's bars: dots where the line cuts them, lines along it -----------------------------

	// Each mark's runs, segment by segment: one crossing the line's plane a dot where it's cut (the bar
	// across); one lying along it (within its own size of square to it), if it's the nearest of its
	// mark to the line (within half the gap to the next one at another offset), a line, as a section
	// shows the layer it cuts through. They lie where they're placed, inside the cover. One label a
	// pour: its sizes and covers.
	for ( const g of bars ) {

		const of = g.name;
		const drawn = [];
		for ( const group of g.groups ) {

			const r = Math.max( 0.006, ( group.db ?? 0.016 ) / 2 );
			const along = [];
			for ( const run of group.runs ) {

				for ( let i = 1; i < run.length; i ++ ) {

					const p = run[ i - 1 ], q = run[ i ];
					const [ sp, op ] = onLine( line, p );
					const [ sq, oq ] = onLine( line, q );
					if ( Math.abs( op - oq ) <= Math.max( r, 0.002 ) ) {

						if ( Math.max( sp, sq ) >= 0 && Math.min( sp, sq ) <= L ) along.push( { o: ( op + oq ) / 2, points: [ [ sp, p[ 2 ] ], [ sq, q[ 2 ] ] ] } );
						continue;

					}

					if ( op * oq > 0 ) continue;
					const t = op / ( op - oq );
					const s = sp + ( sq - sp ) * t, y = p[ 2 ] + ( q[ 2 ] - p[ 2 ] ) * t;
					if ( s < 0 || s > L ) continue;
					fills.push( { kind: 'bar', points: ellipse( s, y, r, r, 12 ), of, circle: { s, y, rx: r, ry: r } } );
					drawn.push( { s0: s, s1: s, low: y, high: y, size: group.size } );

				}

			}

			if ( ! along.length ) continue;
			const offsets = [ ...new Set( along.map( a => Math.round( a.o / 0.002 ) ) ) ].map( k => k * 0.002 ).sort( ( a, b ) => a - b );
			const gaps = offsets.slice( 1 ).map( ( o, i ) => o - offsets[ i ] ).filter( d => d > 0.005 );
			const near = Math.max( r, Math.min( BAR_NEAR, gaps.length ? Math.min( ...gaps ) / 2 : BAR_NEAR ) );
			const nearest = Math.min( ...along.map( a => Math.abs( a.o ) ) );
			if ( nearest > near + 1e-9 ) continue;
			for ( const a of along ) {

				if ( Math.abs( a.o ) > near + 1e-9 ) continue;
				const [ [ s0, y0 ], [ s1, y1 ] ] = a.points;
				// Clipped to the line's length (one standing square to it, as it is).
				const upright = Math.abs( s1 - s0 ) < 1e-9;
				const at = s => y0 + ( y1 - y0 ) * ( s - s0 ) / ( s1 - s0 );
				const [ c0, c1 ] = [ Math.max( 0, Math.min( L, s0 ) ), Math.max( 0, Math.min( L, s1 ) ) ];
				lines.push( { kind: 'rebar', points: upright ? [ [ s0, y0 ], [ s1, y1 ] ] : [ [ c0, at( c0 ) ], [ c1, at( c1 ) ] ], of } );
				drawn.push( { s0: Math.min( c0, c1 ), s1: Math.max( c0, c1 ), low: Math.min( y0, y1 ), high: Math.max( y0, y1 ), size: group.size } );

			}

		}

		if ( ! drawn.length ) continue;
		const high = Math.max( ...drawn.map( d => d.high ) );
		const [ s0, s1 ] = [ Math.min( ...drawn.map( d => d.s0 ) ), Math.max( ...drawn.map( d => d.s1 ) ) ];
		const sizes = [ ...new Set( drawn.map( d => d.size ) ) ].join( ', ' );
		const c = g.covers;
		const cover = c ? `, cover ${ Math.round( c.bottom ) } bottom, ${ Math.round( c.sides ) } sides` : '';
		if ( label( `bars-${ of }`, ( s0 + s1 ) / 2, high + 0.7 * unit, `${ of } bars: ${ sizes }${ cover }`, 'middle', 'rebar', high, of ) ) Object.assign( labels.at( - 1 ), { above: true, at: [ ( s0 + s1 ) / 2, high ] } );
		parts.push( { kind: 'bars', name: of, s0, s1 } );

	}

	// --- anchor rods, their plate and grout -------------------------------------------------------

	// Where the line passes within the rods' pattern (its radius) of an embed's middle, or across its
	// plate: every rod seen in elevation, from its embedded end to its nut (a tick at the nut, and at
	// a cast-in rod's embedded nut), the plate a thick line on its grout, the grout a thin hatched
	// layer with its thickness.
	for ( const e of embeds ) {

		const [ sc, oc ] = onLine( line, e.centre );
		const plateSpan = e.plate ? spanThrough( line, e.plate.corners ) : null;
		if ( ! plateSpan && ( Math.abs( oc ) > ( e.radius ?? 0 ) + ROD_NEAR || sc < 0 || sc > L ) ) continue;
		const of = e.name;
		const d = e.d ?? 0.02;
		const top = e.top;
		const nutAt = top + e.projection;
		const end = nutAt + ( e.nut ?? 2 * d );
		const tick = Math.max( 1.5 * d, 0.02 );
		const ss = [ ...new Set( e.rods.map( p => Math.round( onLine( line, p )[ 0 ] / 0.005 ) ) ) ].map( k => k * 0.005 ).filter( s => s >= 0 && s <= L ).sort( ( a, b ) => a - b );
		for ( const s of ss ) {

			lines.push( { kind: 'rod', points: [ [ s, top - e.embed ], [ s, end ] ], of } );
			lines.push( { kind: 'nut', points: [ [ s - tick, nutAt ], [ s + tick, nutAt ] ], of } );
			if ( ! e.existing ) lines.push( { kind: 'nut', points: [ [ s - tick, top - e.embed ], [ s + tick, top - e.embed ] ], of } );

		}

		const grout = e.plate && e.grout > 0 ? e.grout : 0;
		if ( e.plate ) {

			const [ p0, p1 ] = plateSpan ?? extentOn( line, e.plate.corners );
			if ( grout > 0 ) {

				solids.push( { kind: 'grout', points: rectPoints( p0 - GROUT_SKIRT, p1 + GROUT_SKIRT, top, top + grout ), of } );
				groutLabel( `grout-${ of }`, p0 - GROUT_SKIRT, p1 + GROUT_SKIRT, top, grout, of );

			}

			solids.push( { kind: 'plate', points: rectPoints( p0, p1, top + grout, top + grout + e.plate.thickness ), of } );

		}

		const s0 = Math.min( ...ss, ...( e.plate ? [ ( plateSpan ?? extentOn( line, e.plate.corners ) )[ 0 ] - ( grout ? GROUT_SKIRT : 0 ) ] : [] ) );
		const s1 = Math.max( ...ss, ...( e.plate ? [ ( plateSpan ?? extentOn( line, e.plate.corners ) )[ 1 ] + ( grout ? GROUT_SKIRT : 0 ) ] : [] ) );
		if ( ! Number.isFinite( s0 ) ) continue;
		const words = [ `${ of }: ${ e.rods.length } ${ e.size } rod${ e.rods.length > 1 ? 's' : '' }`, `${ mmText( e.embed ) } embed`, `${ mmText( e.projection ) } proj`, e.plate ? `PL ${ mmText( e.plate.thickness ) }` : '', e.existing ? 'epoxied' : '' ].filter( Boolean ).join( ', ' );
		const middle = ss.length ? ( ss[ 0 ] + ss[ ss.length - 1 ] ) / 2 : ( s0 + s1 ) / 2;
		if ( label( `embed-${ of }`, middle, end + 0.7 * unit, words, 'middle', 'rebar', end, of ) ) Object.assign( labels.at( - 1 ), { above: true, at: [ middle, end ] } );
		parts.push( { kind: 'embed', name: of, s0: Math.max( 0, s0 ), s1: Math.min( L, s1 ) } );
		reach( top - e.embed );
		reach( end );

	}

	// --- stockpiles ------------------------------------------------------------------------------

	for ( const pile of piles ) {

		let span = null;
		for ( const s of ss ) {

			if ( ! ( pile.heightAt( ...at( s ) ) > 0.01 ) ) continue;
			span = span ? [ span[ 0 ], s ] : [ s, s ];

		}

		if ( ! span || span[ 1 ] - span[ 0 ] < 1e-6 ) continue;
		const middle = ( span[ 0 ] + span[ 1 ] ) / 2;
		label( `pile-${ parts.length }`, middle, after( middle ) + 0.8 * unit, pile.name, 'middle', 'item', undefined, pile.name );
		parts.push( { kind: 'pile', name: pile.name, s0: span[ 0 ], s1: span[ 1 ] } );

	}

	// --- putting it together ---------------------------------------------------------------------

	const bottom = Math.floor( ( low - below ) * 2 ) / 2;
	// Inside a pit's top of the cut the pit's own surface is the ground after, sharp as designed
	// (the terrain's grid eases a wall across a cell): the ground after is the map's elsewhere, and
	// what's dug or piled is drawn outside the pits.
	// (EASE past the top each side, where the terrain eases a wall's face.)
	const spans = pitDrawings.map( d => [ Math.max( 0, d.drawing.from, d.s0 - EASE ), Math.min( L, d.drawing.to, d.s1 + EASE ), d ] ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
	const outside = [];
	let cursor = 0;
	const afterLine = [];
	for ( const [ s0, s1, { drawing } ] of spans ) {

		if ( s0 < cursor ) continue;
		outside.push( [ cursor, s0 ] );
		afterLine.push( ...clipLine( groundA, cursor, s0 ) );
		const surface = drawing.lines.find( l => l.kind === 'surface' )?.points ?? [];
		const ascending = surface.length > 1 && surface[ 0 ][ 0 ] > surface[ surface.length - 1 ][ 0 ] ? [ ...surface ].reverse() : surface;
		afterLine.push( ...clipLine( ascending, s0, s1 ) );
		cursor = s1;

	}

	outside.push( [ cursor, L ] );
	afterLine.push( ...clipLine( groundA, cursor, L ) );
	for ( const fill of changed ) for ( const [ a, b ] of outside ) {

		const piece = b - a > 1e-9 ? clipFill( fill.points, a, b ) : [];
		if ( piece.length >= 3 ) fills.push( { ...fill, points: piece } );

	}

	// The soil under the ground after, first: everything else is drawn over it.
	fills.unshift( { kind: 'soil', points: [ ...afterLine, [ L, bottom ], [ 0, bottom ] ] } );
	for ( const { drawing, of } of pitDrawings ) {

		// The pit's own soil and cut go under the trenches and solids; its ground line is the one
		// before, drawn again.
		for ( const fill of drawing.fills ) fills.push( { ...fill, of } );
		for ( const l of drawing.lines ) lines.push( { ...l, of } );
		for ( const d of drawing.dims ) dims.push( { ...d, of } );
		for ( const l of drawing.labels ) labels.push( { ...l, of } );

	}

	// The bars' cut ends (a pour's, a dowel's) over the concrete they're in.
	const cutEnds = fills.filter( fill => fill.kind === 'bar' );
	fills.splice( 0, fills.length, ...fills.filter( fill => fill.kind !== 'bar' ), ...trenchFills, ...solids, ...cutEnds );
	lines.unshift( { kind: 'before', points: groundB, dashed: true }, { kind: 'after', points: afterLine } );
	parts.sort( ( p, q ) => p.s0 - q.s0 || p.s1 - q.s1 );
	// Over the highest thing, and the pits' own headings over their sides.
	const top = Math.ceil( Math.max( high + 2 * unit, ...pitDrawings.map( d => d.drawing.top ) ) );
	// The level datums on round levels: above the site point, or with a datum on round ELs.
	const levels = [];
	const shift = datum ?? 0;
	for ( let el = Math.ceil( ( bottom + shift ) / levelStep - 1e-9 ) * levelStep; el - shift <= top + 1e-9; el += levelStep ) levels.push( Math.round( ( el - shift ) * 1000 ) / 1000 );
	const tick = TICKS.find( t => L / t <= TICK_COUNT ) ?? TICKS[ TICKS.length - 1 ];
	const chainages = [];
	for ( let s = 0; s <= L + 1e-9; s += tick ) chainages.push( Math.round( s * 1000 ) / 1000 );
	// Nothing past A or B: a trench cut on the slant, an item half across the line, are cut there.
	const inside = clipped( { from: 0, to: L, fills, lines, dims, labels }, 0, L );
	for ( const part of parts ) [ part.s0, part.s1 ] = [ Math.max( 0, part.s0 ), Math.min( L, part.s1 ) ];
	return { length: L, from: 0, to: L, top, bottom, fills: inside.fills, lines: inside.lines, dims: inside.dims, labels: inside.labels, parts, datums: { levels, chainages, tick }, datum };

}

// A pit along the line: square to it, its own section moved along (and turned end for end where the
// line runs against the pit's s); otherwise cut on the slant. { drawing, of, s0, s1 } with s0 to s1
// where the line is inside the top of its cut, or null where it doesn't reach the pit at all.
export function pitPieces( line, pit, { before = () => 0, unit = 1.2 } = {} ) {

	const { design, frame, rim = 0, name } = pit;
	const a = toFrame( frame, line.a );
	const way = wayInFrame( frame, line.dir );
	const { top, reach } = pitExtent( design );
	const span = box => clipToRect( a, way, line.length, box );
	const inside = span( top );
	const near = span( reach );
	if ( ! inside && ! near ) return null;
	const [ s0, s1 ] = inside ?? near;
	const heading = Math.round( Math.atan2( frame.sin, frame.cos ) / DEG * 1000 ) / 1000;
	const square = Math.cos( SQUARE * DEG );
	let drawing;
	if ( Math.abs( way[ 0 ] ) >= square || Math.abs( way[ 1 ] ) >= square ) {

		// Across the pit (s along u) or along it (s along v), at the line's offset; the site's s from
		// the pit's: s = flip * ( pit's s - where A is ).
		const across = Math.abs( way[ 0 ] ) >= square;
		const [ k, at ] = across ? [ 0, a[ 1 ] ] : [ 1, a[ 0 ] ];
		const flip = way[ k ] >= 0 ? 1 : - 1;
		const toSite = s => flip * ( s - a[ k ] );
		const own = sectionDrawing( design, { along: ! across, at, groundAt: s => before( toSite( s ) ) - rim, heading, unit } );
		drawing = moved( own, toSite, rim, flip < 0 );

	} else {

		const [ from, to ] = near ?? [ 0, line.length ];
		drawing = obliqueCut( design, { origin: a, dir: way, from, to, groundAt: s => before( s ) - rim, unit } );
		drawing = moved( drawing, s => s, rim, false );

	}

	// Not past the line's ends.
	if ( drawing.from < 0 || drawing.to > line.length ) drawing = clipped( drawing, 0, line.length );
	return { drawing, of: name, s0, s1 };

}

// Where a line from p along way (in a pit's frame) is inside a box { u0, u1, v0, v1 }, s from 0 to
// length: [ s0, s1 ] or null.
function clipToRect( p, way, length, box ) {

	let [ lo, hi ] = [ 0, length ];
	for ( const [ k, min, max ] of [ [ 0, box.u0, box.u1 ], [ 1, box.v0, box.v1 ] ] ) {

		if ( Math.abs( way[ k ] ) < 1e-12 ) {

			if ( p[ k ] < min || p[ k ] > max ) return null;
			continue;

		}

		const [ t0, t1 ] = [ ( min - p[ k ] ) / way[ k ], ( max - p[ k ] ) / way[ k ] ].sort( ( x, y ) => x - y );
		lo = Math.max( lo, t0 );
		hi = Math.min( hi, t1 );

	}

	return hi - lo > 1e-9 ? [ lo, hi ] : null;

}

// A pit's drawing (sectionDrawing's or obliqueCut's) in the site's frame: s through toSite, y up by
// the rim; turned end for end, its labels' alignments swap.
function moved( drawing, toSite, rim, flipped ) {

	const p = ( [ s, y ] ) => [ toSite( s ), y + rim ];
	const swap = { start: 'end', end: 'start', middle: 'middle' };
	const [ from, to ] = [ toSite( drawing.from ), toSite( drawing.to ) ].sort( ( x, y ) => x - y );
	return {
		...drawing,
		from,
		to,
		top: drawing.top + rim,
		bottom: drawing.bottom + rim,
		fills: drawing.fills.map( f => ( { ...f, points: f.points.map( p ), ...f.circle ? { circle: { ...f.circle, s: toSite( f.circle.s ), y: f.circle.y + rim } } : {} } ) ),
		lines: drawing.lines.map( l => ( { ...l, points: l.points.map( p ) } ) ),
		dims: drawing.dims.map( d => d.kind === 'h'
			? { ...d, from: toSite( d.from ), to: toSite( d.to ), at: d.at + rim, base: d.base.map( y => y + rim ) }
			: { ...d, from: d.from + rim, to: d.to + rim, at: toSite( d.at ), base: toSite( d.base ) } ),
		labels: drawing.labels.map( l => ( { ...l, s: toSite( l.s ), y: l.y + rim, align: flipped ? swap[ l.align ] : l.align } ) ),
	};

}

// A drawing cut to s0 <= s <= s1: lines and fills clipped, dims and labels outside left out.
function clipped( drawing, s0, s1 ) {

	const inside = s => s >= s0 - 1e-9 && s <= s1 + 1e-9;
	return {
		...drawing,
		from: Math.max( s0, drawing.from ),
		to: Math.min( s1, drawing.to ),
		fills: drawing.fills.map( f => ( { ...f, points: clipFill( f.points, s0, s1 ) } ) ).filter( f => f.points.length >= 3 ),
		lines: drawing.lines.map( l => ( { ...l, points: clipLine( l.points, s0, s1 ) } ) ).filter( l => l.points.length >= 2 ),
		dims: drawing.dims.filter( d => d.kind === 'h' ? inside( d.from ) && inside( d.to ) : inside( d.at ) ),
		labels: drawing.labels.filter( l => inside( l.s ) ),
	};

}

// --- shapes -----------------------------------------------------------------------------------------

// A point on the site ([ e, n, ... ]) on the line: [ s along it, its offset (to the left of A -> B) ].
function onLine( line, p ) {

	const [ dx, dy ] = [ p[ 0 ] - line.a[ 0 ], p[ 1 ] - line.a[ 1 ] ];
	return [ dx * line.dir[ 0 ] + dy * line.dir[ 1 ], - dx * line.dir[ 1 ] + dy * line.dir[ 0 ] ];

}

// Where corners ([ [ e, n ] ]) fall along the line, seen square to it: [ s0, s1 ].
function extentOn( line, corners ) {

	const ss = corners.map( p => onLine( line, p )[ 0 ] );
	return [ Math.min( ...ss ), Math.max( ...ss ) ];

}

// Millimetres, as a section writes a size: 25.
const mmText = m => `${ Math.round( m * 1000 ) }`;

function rectPoints( s0, s1, y0, y1 ) {

	return [ [ s0, y0 ], [ s1, y0 ], [ s1, y1 ], [ s0, y1 ] ];

}

// A rectangle with its top corners chamfered by ct and its bottom ones by cb, at the ends that are
// edges ([ left, right ]), each no more than half its width or height.
function chamferedRect( s0, s1, y0, y1, ct, cb, [ left, right ] = [ true, true ] ) {

	if ( ! ( ct > 0 ) && ! ( cb > 0 ) ) return rectPoints( s0, s1, y0, y1 );
	const most = Math.min( ( s1 - s0 ) / 2, y1 - y0 );
	const [ t, b ] = [ Math.min( ct || 0, most ), Math.min( cb || 0, most ) ];
	const out = [];
	const at = ( p ) => out.push( p );
	if ( b > 0 && left ) {

		at( [ s0, y0 + b ] );
		at( [ s0 + b, y0 ] );

	} else at( [ s0, y0 ] );
	if ( b > 0 && right ) {

		at( [ s1 - b, y0 ] );
		at( [ s1, y0 + b ] );

	} else at( [ s1, y0 ] );
	if ( t > 0 && right ) {

		at( [ s1, y1 - t ] );
		at( [ s1 - t, y1 ] );

	} else at( [ s1, y1 ] );
	if ( t > 0 && left ) {

		at( [ s0 + t, y1 ] );
		at( [ s0, y1 - t ] );

	} else at( [ s0, y1 ] );
	return out;

}

function ellipse( s, y, rx, ry, sides = 24 ) {

	return Array.from( { length: sides }, ( _, i ) => {

		const a = 2 * Math.PI * i / sides;
		return [ s + rx * Math.cos( a ), y + ry * Math.sin( a ) ];

	} );

}

// A box's corners on the site: centre [ e, n ], facing heading (degrees clockwise from north), its
// size [ across, along ].
function boxCorners( centre, heading, [ w, l ] ) {

	const rad = heading * DEG;
	const [ cos, sin ] = [ Math.cos( rad ), Math.sin( rad ) ];
	return [ [ - w / 2, - l / 2 ], [ w / 2, - l / 2 ], [ w / 2, l / 2 ], [ - w / 2, l / 2 ] ].map( ( [ u, v ] ) => [ centre[ 0 ] + u * cos + v * sin, centre[ 1 ] - u * sin + v * cos ] );

}

// Where the line is inside a circle: [ s0, s1 ] or null.
function circleSpan( line, centre, radius ) {

	const [ px, py ] = [ centre[ 0 ] - line.a[ 0 ], centre[ 1 ] - line.a[ 1 ] ];
	const along = px * line.dir[ 0 ] + py * line.dir[ 1 ];
	const off = Math.abs( - px * line.dir[ 1 ] + py * line.dir[ 0 ] );
	if ( off >= radius ) return null;
	const half = Math.sqrt( radius * radius - off * off );
	const [ s0, s1 ] = [ Math.max( 0, along - half ), Math.min( line.length, along + half ) ];
	return s1 - s0 > 1e-9 ? [ s0, s1 ] : null;

}

// A pipe as a section names it: "12 in PVC SDR 35", "18 in RCP", "duct bank 0.60 × 0.45 m".
export function pipeText( params ) {

	if ( params.carries === 'duct' ) return pipeOf( params ).label;
	if ( params.material === 'custom' ) return `${ Math.round( params.od * 1000 ) } mm pipe`;
	return `${ params.size } in ${ { pvc: 'PVC SDR 35', hdpe: 'HDPE', rcp: 'RCP' }[ params.material ] ?? 'pipe' }`;

}

// --- labels over what they're of ----------------------------------------------------------------------

// Labels over their items laid out greedily, in the drawing's own units with y down (mm on paper, or
// px): each just over its item's top; where that lands on a label placed already (or on something
// else cut), a row higher, and so on, with a leader line from it back down to its item. The highest
// items' labels go first, so the lower ones step up round them. boxes: [ { x, y (its item's top,
// where its leader ends), w, h, align ('middle', 'start' or 'end' at x), of } ]; obstacles: [ { x0,
// x1, y0, y1, of } ] (what's cut: a label isn't put over another's); gap: between rows and over the
// item; least: the highest a label may go (its top's y); x0, x1: the room across. Returns, in their
// order, [ { x0, y0, x1, y1, row, leader: [ [ x, y ], [ x, y ] ] or null } ].
export function staggerLabels( boxes, { obstacles = [], gap = 1, least = - Infinity, x0: left = - Infinity, x1: right = Infinity, rows = 40 } = {} ) {

	const placed = [];
	const out = new Array( boxes.length );
	const hits = ( b, list ) => list.some( o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0 );
	const order = boxes.map( ( b, i ) => i ).sort( ( i, j ) => boxes[ i ].y - boxes[ j ].y || boxes[ i ].x - boxes[ j ].x );
	for ( const i of order ) {

		const b = boxes[ i ];
		let x0 = b.align === 'start' ? b.x : b.align === 'end' ? b.x - b.w : b.x - b.w / 2;
		if ( b.w < right - left ) x0 = Math.max( left, Math.min( right - b.w, x0 ) );
		const at = row => {

			const y1 = b.y - gap - row * ( b.h + gap );
			return { x0, x1: x0 + b.w, y0: y1 - b.h, y1, row };

		};
		const others = obstacles.filter( o => o.of === undefined || o.of !== b.of );
		let box = null;
		// Clear of the labels and what else is cut; failing that, of the labels alone.
		for ( const against of [ [ ...placed, ...others ], placed ] ) {

			for ( let row = 0; row <= rows && ! box; row ++ ) {

				const c = at( row );
				if ( c.y0 < least && row > 0 ) break;
				if ( ! hits( c, against ) ) box = c;

			}

			if ( box ) break;

		}

		box ??= at( 0 );
		placed.push( box );
		const tx = Math.max( box.x0, Math.min( box.x1, b.x ) );
		out[ i ] = { ...box, leader: box.row > 0 || tx !== b.x ? [ [ b.x, b.y ], [ tx, box.y1 ] ] : null };

	}

	return out;

}

// --- the section line kind's params (section-lines.js; the MCP server reads them too) ----------------

export const SECTION = 'section';
const COMPASS = [ 'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west' ];
const DEFAULT_POINTS = [ [ - 5, 0 ], [ 5, 0 ] ];
const MAX_BELOW = 20;

// The section's letter by its place: A to Z, then AA, AB ... as drawings letter them.
export function sectionLetter( index ) {

	let text = '';
	for ( let i = index + 1; i > 0; i = Math.floor( ( i - 1 ) / 26 ) ) text = String.fromCharCode( 65 + ( i - 1 ) % 26 ) + text;
	return text;

}

// The first letter not used yet.
export function nextLetter( used ) {

	const taken = new Set( used );
	for ( let i = 0; ; i ++ ) if ( ! taken.has( sectionLetter( i ) ) ) return sectionLetter( i );

}

// A section's name, as its title reads: "Section A-A".
export function sectionName( params ) {

	return `Section ${ params.label }-${ params.label }`;

}

// The params a section is drawn and saved with: points [ [ east, north ], [ east, north ] ] (metres
// from its origin, as if it faced north, as a markup's), label (its letter), looks (1: to the left of
// A -> B, -1: to its right) and below (how deep the drawing goes under the deepest thing it cuts).
export function normalizeSection( p = {} ) {

	const point = ( q, d ) => Array.isArray( q ) && q.length >= 2 && q.slice( 0, 2 ).every( Number.isFinite ) ? [ q[ 0 ], q[ 1 ] ] : [ ...d ];
	const points = Array.isArray( p.points ) && p.points.length === 2 ? p.points.map( ( q, i ) => point( q, DEFAULT_POINTS[ i ] ) ) : DEFAULT_POINTS.map( q => [ ...q ] );
	const label = typeof p.label === 'string' && /^[A-Z]{1,3}$/.test( p.label ) ? p.label : 'A';
	const below = Number.isFinite( p.below ) ? Math.min( MAX_BELOW, Math.max( 0.5, p.below ) ) : BELOW;
	return { points, label, looks: p.looks === - 1 ? - 1 : 1, below };

}

// As saved: looks and below only when they aren't what their absence means (1 and BELOW).
export function saveSection( params ) {

	const p = normalizeSection( params );
	return { points: p.points.map( q => [ ...q ] ), label: p.label, ...p.looks !== 1 ? { looks: p.looks } : {}, ...p.below !== BELOW ? { below: p.below } : {} };

}

// Which way a section line looks, as a compass point: "north-east".
export function looksText( line ) {

	const bearing = ( Math.atan2( line.normal[ 0 ], line.normal[ 1 ] ) / DEG + 360 ) % 360;
	return COMPASS[ Math.round( bearing / 45 ) % 8 ];

}

// A section on the site from its config ({ east, north, heading, params }): its line.
export function lineOfSection( config ) {

	const { east = 0, north = 0, heading = 0 } = config;
	const p = normalizeSection( config.params );
	const rad = heading * DEG;
	const [ cos, sin ] = [ Math.cos( rad ), Math.sin( rad ) ];
	const site = ( [ e, n ] ) => [ east + e * cos + n * sin, north - e * sin + n * cos ];
	return sectionLine( site( p.points[ 0 ] ), site( p.points[ 1 ] ), p.looks );

}
