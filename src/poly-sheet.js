// Poly sheeting: 6 mil (0.15 mm) polyethylene over stockpiles and lining excavations (poly.js draws
// it). Its rolls, laps and weights, the areas it covers and the draped sheet's triangles are worked
// out here, with no three.js and no page, so Node tests and the Worker can use them.
//
// A planning aid: how much to order and roughly how it's laid. The laps are the usual 12 in; the
// weights' spacing is a tool default. Check both against the supplier's install guide and the
// site's erosion and sediment control plan.

import { perimeter } from './polygon.js';
import { exposedArea, outlines } from './excavation-design.js';

// 6 mil poly, 0.000152 m thick; laps of 0.3 m (12 in) at seams, as in Washington State Department
// of Ecology BMP C123 (Plastic Covering); a skirt of 0.5 m on the ground round a pile's toe and an
// anchor strip 1 m wide beyond the top of a lined cut (tool defaults).
export const POLY = { mil: 6, thickness: 0.000152, lap: 0.3, skirt: 0.5, anchor: 1 };

// Rolls, width × length in feet ('20x100'), as [ width, length ] in metres.
export const ROLLS = {
	'10x100': [ 3.048, 30.48 ],
	'20x100': [ 6.096, 30.48 ],
	'24x100': [ 7.3152, 30.48 ],
	'32x100': [ 9.7536, 30.48 ],
	'40x100': [ 12.192, 30.48 ],
};
export const DEFAULT_ROLL = '20x100';

// What holds it down, and how far apart (m) along its edges and along its seams (tool defaults).
export const WEIGHTS = {
	sandbags: { edge: 1.5, seam: 3, label: 'sandbags' },
	tires: { edge: 2, seam: 4, label: 'tires' },
};
export const DEFAULT_WEIGHTS = 'sandbags';

// How it's drawn: its colour and how much it lets through (poly.js).
export const COLOURS = {
	white: { colour: 0xeef3f6, opacity: 0.82 },
	clear: { colour: 0xe6f2f8, opacity: 0.45 },
	black: { colour: 0x1d1f21, opacity: 0.95 },
};
export const DEFAULT_COLOUR = 'white';

// What an excavation is lined with: nothing, its floor, its walls (with the anchor strip) or both.
export const LININGS = [ 'none', 'floor', 'walls', 'both' ];

// The P panel's choices (earthworks.js).
export const COLOUR_OPTIONS = { white: 'white', clear: 'clear', black: 'black' };
export const WEIGHT_OPTIONS = { sandbags: 'sandbags', tires: 'tires' };
export const ROLL_OPTIONS = Object.fromEntries( Object.keys( ROLLS ).map( id => [ rollLabel( id ), id ] ) );
export const LINING_OPTIONS = { none: 'none', 'the floor': 'floor', 'the walls': 'walls', 'floor and walls': 'both' };

// '20x100' as people say it: '20 × 100 ft'.
export function rollLabel( roll ) {

	const [ w, l ] = ( Object.hasOwn( ROLLS, roll ) ? roll : DEFAULT_ROLL ).split( 'x' );
	return `${ w } × ${ l } ft`;

}

// The poly params with their defaults filled in, for a stockpile ('pile': poly is true or false)
// or an excavation ('pit': poly is one of LININGS).
export function normalisePoly( p = {}, kind = 'pile' ) {

	return {
		poly: kind === 'pit' ? ( LININGS.includes( p.poly ) ? p.poly : 'none' ) : p.poly === true,
		polyColour: Object.hasOwn( COLOURS, p.polyColour ) ? p.polyColour : DEFAULT_COLOUR,
		polyWeights: Object.hasOwn( WEIGHTS, p.polyWeights ) ? p.polyWeights : DEFAULT_WEIGHTS,
		polyRoll: Object.hasOwn( ROLLS, p.polyRoll ) ? p.polyRoll : DEFAULT_ROLL,
	};

}

// What's absent means (normalisePoly), for leaving out of a save.
const POLY_DEFAULTS = { polyColour: DEFAULT_COLOUR, polyWeights: DEFAULT_WEIGHTS, polyRoll: DEFAULT_ROLL };

// The params as they're saved: the poly keys left out at what their absence means, and all of them
// while it's off, so a pile or pit saved before poly saves again byte for byte. Other keys stay as
// they are, in their order.
export function savePoly( params, kind = 'pile' ) {

	const off = kind === 'pit' ? ! LININGS.includes( params.poly ) || params.poly === 'none' : params.poly !== true;
	const out = {};
	for ( const [ key, value ] of Object.entries( params ) ) {

		if ( key === 'poly' || Object.hasOwn( POLY_DEFAULTS, key ) ) {

			if ( off || ( key !== 'poly' && POLY_DEFAULTS[ key ] === value ) ) continue;

		}

		out[ key ] = value;

	}

	return out;

}

// Whether these params have poly on.
export function hasPoly( params ) {

	return params.poly === true || ( typeof params.poly === 'string' && params.poly !== 'none' && LININGS.includes( params.poly ) );

}

// How many rolls cover `area` m², rolls laid side by side, each lapping the last by POLY.lap:
// { rolls, withLaps (the area of poly that takes, m²) }.
export function rollsFor( area, roll = DEFAULT_ROLL ) {

	const [ width, length ] = ROLLS[ roll ] ?? ROLLS[ DEFAULT_ROLL ];
	const withLaps = area * width / ( width - POLY.lap );
	return { rolls: area > 0 ? Math.ceil( withLaps / ( width * length ) - 1e-9 ) : 0, withLaps };

}

// The seams across a span `span` m wide covered by rolls laid side by side, lapped.
export function seamCount( span, roll = DEFAULT_ROLL ) {

	const [ width ] = ROLLS[ roll ] ?? ROLLS[ DEFAULT_ROLL ];
	if ( ! ( span > width ) ) return 0;
	return Math.ceil( ( span - POLY.lap ) / ( width - POLY.lap ) - 1e-9 ) - 1;

}

// How far apart the seams are (m): a roll's width less its lap.
export function seamSpacing( roll = DEFAULT_ROLL ) {

	const [ width ] = ROLLS[ roll ] ?? ROLLS[ DEFAULT_ROLL ];
	return width - POLY.lap;

}

// How many weights along `edge` m of edges and `seams` m of seams.
export function weightsFor( { edge = 0, seams = 0 }, weights = DEFAULT_WEIGHTS ) {

	const w = WEIGHTS[ weights ] ?? WEIGHTS[ DEFAULT_WEIGHTS ];
	return Math.ceil( edge / w.edge - 1e-9 ) + Math.ceil( seams / w.seam - 1e-9 );

}

// The sloped surface of a cone of `volume` m³ on flat ground at the angle whose tangent is `tan`
// (m²): π r² √(1 + tan²).
export function coneSurface( volume, tan ) {

	const r = Math.cbrt( 3 * volume / ( Math.PI * tan ) );
	return Math.PI * r * r * Math.sqrt( 1 + tan * tan );

}

// The surface of a ridge (a hip roof) filling width × length on flat ground at the angle whose
// tangent is `tan`, flat on top at `cap` m high (0: none), m²: every roof face slopes alike, so
// its plan area over the cosine, and the flat top as it is.
export function ridgeSurface( width, length, tan, cap = 0 ) {

	const [ w, l ] = width <= length ? [ width, length ] : [ length, width ];
	const inset = cap > 0 && cap < w / 2 * tan ? 2 * cap / tan : null;
	const top = inset === null ? 0 : ( w - inset ) * ( l - inset );
	return ( w * l - top ) * Math.sqrt( 1 + tan * tan ) + top;

}

// The pile's poly in words with its numbers worked out on flat ground (the MCP's reply): the
// surface plus the skirt round its toe.
export function pileSheet( { shape, volume, width, length, maxHeight = 0 }, tan, roll = DEFAULT_ROLL ) {

	let area;
	if ( shape === 'ridge' ) area = ridgeSurface( width, length, tan, maxHeight ) + 2 * ( width + length ) * POLY.skirt;
	else {

		const r = Math.cbrt( 3 * volume / ( Math.PI * tan ) );
		area = coneSurface( volume, tan ) + Math.PI * ( ( r + POLY.skirt ) ** 2 - r * r );

	}

	return { area, ...rollsFor( area, roll ) };

}

// How much a face's surface is over its area seen square on: a slope's √(1 + s²) (s h : 1 v), a
// staircase's ( rise + bench ) / rise, a vertical face's 1.
function faceFactor( side ) {

	if ( side.profile === 'slope' ) return Math.sqrt( 1 + side.slope * side.slope );
	if ( side.profile === 'bench' && side.rise > 0 ) return ( side.rise + side.benchWidth ) / side.rise;
	return 1;

}

const isShored = side => side.method === 'wall' || side.method === 'trench';

// An excavation's lining (which: 'floor', 'walls' or 'both') from its design (planExcavation):
// { floor, walls, anchor, skipped } m². The floor is the floor's area; the walls each face's area
// (exposedArea, seen square on) over its slope; the anchor strip POLY.anchor wide along the top of
// every lined face; skipped the shored faces' area, which isn't lined (the shoring is there).
export function liningAreas( design, which = 'both' ) {

	const { geom } = design;
	const shape = outlines( geom );
	const out = { floor: 0, walls: 0, anchor: 0, skipped: 0 };
	if ( which === 'floor' || which === 'both' ) {

		if ( geom.polygon ) out.floor = shape.floor ? shape.floorArea : 0;
		else out.floor = shape.floorSize ? shape.floorSize.width * shape.floorSize.length : 0;

	}

	if ( which !== 'walls' && which !== 'both' ) return out;
	// Each face (a rectangle's sides, a shaped pit's edges, or one cut alike all round) and its share
	// of the top's length.
	let faces;
	if ( geom.polygon && ! geom.edges ) {

		const round = geom.topLoops.reduce( ( sum, loop ) => sum + perimeter( loop ), 0 );
		faces = [ { side: geom.profile, area: exposedArea( geom, null ), top: round } ];

	} else if ( geom.polygon ) {

		const round = geom.topLoops.reduce( ( sum, loop ) => sum + perimeter( loop ), 0 );
		const total = geom.edges.reduce( ( sum, edge ) => sum + edge.length, 0 );
		faces = geom.edges.map( edge => ( { side: edge, area: exposedArea( geom, edge ), top: round * edge.length / total } ) );

	} else faces = geom.sides.map( side => ( { side, area: exposedArea( geom, side ), top: side.length } ) );
	for ( const { side, area, top } of faces ) {

		if ( isShored( side ) ) {

			out.skipped += area;
			continue;

		}

		out.walls += area * faceFactor( side );
		out.anchor += top * POLY.anchor;

	}

	return out;

}

// The sheet draped over a grid of nodes ({ ni, count, x, z }, row by row, CELL apart, as the
// terrain gives them): covered[ n ] above 0 where it covers (true or a thickness), heightAt( x, z )
// the height it lies at. Each cell is split along the diagonal that lies higher (so the sheet is
// never under the ground's own triangles), and each triangle cut where the cover ends, between a
// covered node and one that isn't (marching triangles). Returns { positions (x, y, z for each
// triangle's corners, facing up), area (the triangles' true area, m²), loops (its edges, each
// [ [ x, z, y ], ... ] round) }.
export function drapeTriangles( { ni, count, x, z }, covered, heightAt ) {

	const nj = Math.floor( count / ni );
	const f = n => Number( covered[ n ] ) || 0;
	const heights = new Map();
	const height = n => {

		if ( ! heights.has( n ) ) heights.set( n, heightAt( x[ n ], z[ n ] ) );
		return heights.get( n );

	};
	// Where the cover ends along the line between two nodes (one each way of 0), the same point from
	// either triangle that shares that line.
	const crossings = new Map();
	const crossing = ( p, q ) => {

		const key = p < q ? `${ p }:${ q }` : `${ q }:${ p }`;
		let point = crossings.get( key );
		if ( ! point ) {

			const [ a, b ] = p < q ? [ p, q ] : [ q, p ];
			const t = f( a ) / ( f( a ) - f( b ) );
			const px = x[ a ] + ( x[ b ] - x[ a ] ) * t;
			const pz = z[ a ] + ( z[ b ] - z[ a ] ) * t;
			point = { key, x: px, z: pz, y: heightAt( px, pz ) };
			crossings.set( key, point );

		}

		return point;

	};
	const corner = n => ( { key: `n${ n }`, x: x[ n ], z: z[ n ], y: height( n ) } );
	const positions = [];
	const segments = [];
	let area = 0;
	const emit = ( a, b, c ) => {

		positions.push( a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z );
		const [ ux, uy, uz ] = [ b.x - a.x, b.y - a.y, b.z - a.z ];
		const [ vx, vy, vz ] = [ c.x - a.x, c.y - a.y, c.z - a.z ];
		area += Math.hypot( uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ) / 2;

	};
	// One triangle (nodes in an order that faces up), cut to where it's covered.
	const triangle = ( ...nodes ) => {

		const inside = nodes.map( n => f( n ) > 0 );
		if ( ! inside.some( Boolean ) ) return;
		if ( nodes.some( n => ! Number.isFinite( height( n ) ) ) ) return;
		const polygon = [];
		const ends = [];
		for ( let k = 0; k < 3; k ++ ) {

			const [ p, q ] = [ nodes[ k ], nodes[ ( k + 1 ) % 3 ] ];
			if ( inside[ k ] ) polygon.push( corner( p ) );
			if ( inside[ k ] !== inside[ ( k + 1 ) % 3 ] ) {

				const point = crossing( p, q );
				if ( ! Number.isFinite( point.y ) ) return;
				polygon.push( point );
				ends.push( point );

			}

		}

		for ( let k = 1; k < polygon.length - 1; k ++ ) emit( polygon[ 0 ], polygon[ k ], polygon[ k + 1 ] );
		if ( ends.length === 2 ) segments.push( ends );

	};
	for ( let j = 0; j < nj - 1; j ++ ) for ( let i = 0; i < ni - 1; i ++ ) {

		const a = j * ni + i;
		const [ b, c, d ] = [ a + 1, a + ni, a + ni + 1 ];
		if ( f( a ) <= 0 && f( b ) <= 0 && f( c ) <= 0 && f( d ) <= 0 ) continue;
		if ( ( height( a ) ?? - Infinity ) + ( height( d ) ?? - Infinity ) >= ( height( b ) ?? - Infinity ) + ( height( c ) ?? - Infinity ) ) {

			triangle( a, d, b );
			triangle( a, c, d );

		} else {

			triangle( a, c, b );
			triangle( b, c, d );

		}

	}

	return { positions: new Float32Array( positions ), area, loops: chain( segments ) };

}

// Segments [ [ p, q ], ... ] (points with keys, each shared by two segments) joined up into loops
// of [ x, z, y ].
function chain( segments ) {

	const at = new Map();
	for ( const segment of segments ) for ( const point of segment ) {

		if ( ! at.has( point.key ) ) at.set( point.key, [] );
		at.get( point.key ).push( segment );

	}

	const used = new Set();
	const loops = [];
	for ( const first of segments ) {

		if ( used.has( first ) ) continue;
		used.add( first );
		const loop = [ first[ 0 ], first[ 1 ] ];
		for ( ;; ) {

			const end = loop[ loop.length - 1 ];
			const next = at.get( end.key ).find( s => ! used.has( s ) );
			if ( ! next ) break;
			used.add( next );
			const point = next[ 0 ].key === end.key ? next[ 1 ] : next[ 0 ];
			if ( point.key === loop[ 0 ].key ) break;
			loop.push( point );

		}

		loops.push( loop.map( p => [ p.x, p.z, p.y ] ) );

	}

	return loops;

}

// A loop's corners eased (each the average of its neighbours either side, `reach` of them), so the
// grid's steps don't show in its length or in where the weights go.
export function smoothLoop( loop, reach = 2 ) {

	const n = loop.length;
	if ( n < 2 * reach + 1 ) return loop;
	return loop.map( ( _, i ) => {

		const sum = [ 0, 0, 0 ];
		for ( let k = - reach; k <= reach; k ++ ) {

			const p = loop[ ( i + k + n ) % n ];
			sum[ 0 ] += p[ 0 ];
			sum[ 1 ] += p[ 1 ];
			sum[ 2 ] += p[ 2 ];

		}

		return sum.map( s => s / ( 2 * reach + 1 ) );

	} );

}

// How long a line through these points is (m, on the ground), round to the first if closed.
export function lineLength( points, closed = true ) {

	let length = 0;
	const n = points.length;
	for ( let i = 0; i < ( closed ? n : n - 1 ); i ++ ) {

		const [ p, q ] = [ points[ i ], points[ ( i + 1 ) % n ] ];
		length += Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );

	}

	return length;

}

// Places `spacing` m apart along a line (round to the first point if closed), evenly, at least one:
// [ { x, z, y, angle (its heading on the ground, radians from +x towards +z) } ].
export function along( points, spacing, closed = true ) {

	const length = lineLength( points, closed );
	if ( ! ( length > 0 ) ) return [];
	const count = Math.max( 1, Math.ceil( length / spacing - 1e-9 ) );
	const step = length / count;
	const out = [];
	const n = points.length;
	let target = closed ? step / 2 : 0;
	let walked = 0;
	for ( let i = 0; i < ( closed ? n : n - 1 ) && out.length < count; i ++ ) {

		const [ p, q ] = [ points[ i ], points[ ( i + 1 ) % n ] ];
		const span = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
		while ( span > 0 && target <= walked + span + 1e-9 && out.length < count ) {

			const t = Math.min( 1, ( target - walked ) / span );
			out.push( { x: p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, z: p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t, y: p[ 2 ] + ( q[ 2 ] - p[ 2 ] ) * t, angle: Math.atan2( q[ 1 ] - p[ 1 ], q[ 0 ] - p[ 0 ] ) } );
			target += step;

		}

		walked += span;

	}

	return out;

}
