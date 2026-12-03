// Object snaps, as AutoCAD's OSNAP has them: a click near the corner of an item lands on the
// corner, near the middle of a side on its middle, near where two lines cross on the crossing, and
// so on, so a dimension or a measurement is from the thing itself and not a pixel beside it. Plain
// numbers on plan, metres east and north of the site point; no three.js, so Node tests can import
// it. The editor (snap-view.js) gathers what's on the site as plain shapes (candidatesFor), and
// asks for the snap nearest the pointer (nearestSnap), its reach a few pixels on screen.
//
// A candidate set is { points: [ { kind, at: [ east, north ], up, of } ], segments: [ { a, b, of } ] }
// with a and b [ east, north, up ]: points are corners and ends ('end'), the middles of sides
// ('mid') and centres ('centre'); segments are sides and lines, for crossings, perpendiculars and
// the nearest point on them. `of` is what it's on, for the tooltip ("Endpoint: Site office"). `up`
// is the height (m, as the editor's up) where something gives one, or null: on the ground. `ref` is
// whatever the editor gave the shape to know it by (the placed item), handed back with the snap.

// The kinds, in the order one wins over another when both are in reach (AutoCAD's preference: a
// corner over a crossing over a centre, and so on; tool default), and their names as AutoCAD gives
// them.
export const SNAP_KINDS = [ 'end', 'intersection', 'centre', 'mid', 'perpendicular', 'nearest', 'grid' ];
export const SNAP_NAMES = { end: 'Endpoint', intersection: 'Intersection', centre: 'Centre', mid: 'Midpoint', perpendicular: 'Perpendicular', nearest: 'Nearest', grid: 'Grid' };
// How far (px on screen, at any zoom) a snap reaches from the pointer: tool default (AutoCAD's
// APERTURE is 10 px by default; a touch more for a browser).
export const SNAP_PX = 12;

const EPSILON = 1e-9;
const plan = p => [ p[ 0 ], p[ 1 ] ];
const upOf = p => typeof p[ 2 ] === 'number' && Number.isFinite( p[ 2 ] ) ? p[ 2 ] : null;
const withUp = ( p, up ) => [ p[ 0 ], p[ 1 ], up ];
// A height t of the way from a to b, if both have one.
const upAlong = ( a, b, t ) => a[ 2 ] !== null && b[ 2 ] !== null ? a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t : null;

// The candidates from plain shapes:
//   footprints: [ { name, corners: [ [ e, n ], ... ], up, centre: [ e, n ] } ]: an item's, a pit's
//               or an area's outline, closed (up: its top's height, or none; centre: its own
//               middle, if it has one to snap to)
//   polylines: [ { name, points: [ [ e, n, up? ], ... ], closed, smooth? } ]: a trench's path, a
//               markup's line, a CAD drawing's lines (smooth: the indexes of points along a curve
//               drawn as short lines, which aren't ends, nor the sides beside them middles)
//   circles: [ { name, centre: [ e, n ], radius, up } ]: a manhole, a pile
//   spots: [ { name, kind, at: [ e, n ], up } ]: points of a kind worked out by the editor (an arc's
//               middle and centre)
// each with a ref, if the editor wants one back.
export function candidatesFor( { footprints = [], polylines = [], circles = [], spots = [] } = {} ) {

	const points = [];
	const segments = [];
	const outline = ( name, list, closed, ref, smooth = null ) => {

		const n = list.length;
		const curved = smooth?.length ? new Set( smooth ) : null;
		for ( const [ i, p ] of list.entries() ) if ( ! curved?.has( i ) ) points.push( { kind: 'end', at: plan( p ), up: upOf( p ), of: name, ref } );
		for ( let i = 0; i < ( closed ? n : n - 1 ); i ++ ) {

			const a = withUp( list[ i ], upOf( list[ i ] ) );
			const b = withUp( list[ ( i + 1 ) % n ], upOf( list[ ( i + 1 ) % n ] ) );
			if ( Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) < EPSILON ) continue;
			segments.push( { a, b, of: name, ref } );
			if ( curved?.has( i ) || curved?.has( ( i + 1 ) % n ) ) continue;
			points.push( { kind: 'mid', at: [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ], up: upAlong( a, b, 0.5 ), of: name, ref } );

		}

	};

	for ( const f of footprints ) {

		if ( ! Array.isArray( f.corners ) || f.corners.length < 2 ) continue;
		const up = typeof f.up === 'number' ? f.up : null;
		outline( f.name, f.corners.map( c => [ c[ 0 ], c[ 1 ], up ] ), f.corners.length > 2, f.ref ?? null );
		if ( f.centre ) points.push( { kind: 'centre', at: plan( f.centre ), up, of: f.name, ref: f.ref ?? null } );

	}

	for ( const l of polylines ) if ( Array.isArray( l.points ) && l.points.length > 1 ) outline( l.name, l.points, !! l.closed && l.points.length > 2, l.ref ?? null, l.smooth ?? null );
	for ( const c of circles ) if ( c.centre ) points.push( { kind: 'centre', at: plan( c.centre ), up: typeof c.up === 'number' ? c.up : null, of: c.name, ref: c.ref ?? null } );
	for ( const s of spots ) if ( s.at && SNAP_KINDS.includes( s.kind ) ) points.push( { kind: s.kind, at: plan( s.at ), up: typeof s.up === 'number' ? s.up : null, of: s.name, ref: s.ref ?? null } );
	return { points, segments };

}

// Where segment a-b crosses segment c-d on plan ([ east, north ], ends included), or null.
export function segmentIntersection( a, b, c, d ) {

	const rx = b[ 0 ] - a[ 0 ], ry = b[ 1 ] - a[ 1 ];
	const sx = d[ 0 ] - c[ 0 ], sy = d[ 1 ] - c[ 1 ];
	const cross = rx * sy - ry * sx;
	if ( Math.abs( cross ) < EPSILON ) return null;
	const qx = c[ 0 ] - a[ 0 ], qy = c[ 1 ] - a[ 1 ];
	const t = ( qx * sy - qy * sx ) / cross;
	const u = ( qx * ry - qy * rx ) / cross;
	if ( t < - EPSILON || t > 1 + EPSILON || u < - EPSILON || u > 1 + EPSILON ) return null;
	return [ a[ 0 ] + rx * t, a[ 1 ] + ry * t ];

}

// The foot of the perpendicular from p to the line through a and b: { at: [ east, north ], t },
// t how far along a -> b it is (0 at a, 1 at b; outside 0 to 1, beyond the segment's ends).
export function footOf( a, b, p ) {

	const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ];
	const length2 = dx * dx + dy * dy;
	const t = length2 < EPSILON ? 0 : ( ( p[ 0 ] - a[ 0 ] ) * dx + ( p[ 1 ] - a[ 1 ] ) * dy ) / length2;
	return { at: [ a[ 0 ] + dx * t, a[ 1 ] + dy * t ], t };

}

// The snap for a pointer at `at` ([ east, north ]) within `reach` metres: { kind, at: [ east,
// north ], up, of, ref, distance } or null. Of those in reach, the kind first in SNAP_KINDS wins, then
// the nearest of that kind. Options: modes, the kinds turned on (all of them if not given); from,
// the last point picked ([ east, north ]), for a perpendicular from it; grid, the plan grid's step
// (m) for a grid snap, which is always in reach but loses to any other.
export function nearestSnap( candidates, at, reach, { modes = SNAP_KINDS, from = null, grid = null } = {} ) {

	const on = new Set( modes );
	const [ x, y ] = at;
	const box = { left: x - reach, right: x + reach, bottom: y - reach, top: y + reach };
	const inBox = p => p[ 0 ] >= box.left && p[ 0 ] <= box.right && p[ 1 ] >= box.bottom && p[ 1 ] <= box.top;
	const found = [];
	const offer = ( kind, point, up, of, ref ) => {

		const distance = Math.hypot( point[ 0 ] - x, point[ 1 ] - y );
		if ( distance <= reach ) found.push( { kind, at: [ point[ 0 ], point[ 1 ] ], up, of, ref: ref ?? null, distance } );

	};

	for ( const p of candidates.points ) if ( on.has( p.kind ) && inBox( p.at ) ) offer( p.kind, p.at, p.up, p.of, p.ref );

	// Segments with any part in reach of the pointer.
	const close = candidates.segments.filter( s => Math.min( s.a[ 0 ], s.b[ 0 ] ) <= box.right && Math.max( s.a[ 0 ], s.b[ 0 ] ) >= box.left
		&& Math.min( s.a[ 1 ], s.b[ 1 ] ) <= box.top && Math.max( s.a[ 1 ], s.b[ 1 ] ) >= box.bottom );
	if ( on.has( 'intersection' ) ) {

		for ( let i = 0; i < close.length; i ++ ) for ( let j = i + 1; j < close.length; j ++ ) {

			const s = close[ i ], r = close[ j ];
			const cross = segmentIntersection( s.a, s.b, r.a, r.b );
			if ( ! cross ) continue;
			// Two sides meeting end to end (one line's pieces, round a curve) aren't a crossing: an
			// end is an end, and along a curve there's nothing to snap to.
			const atEnd = ( p, q ) => Math.abs( p[ 0 ] - q[ 0 ] ) < 1e-6 && Math.abs( p[ 1 ] - q[ 1 ] ) < 1e-6;
			if ( ( atEnd( cross, s.a ) || atEnd( cross, s.b ) ) && ( atEnd( cross, r.a ) || atEnd( cross, r.b ) ) ) continue;
			const t = footOf( s.a, s.b, cross ).t;
			offer( 'intersection', cross, upAlong( s.a, s.b, t ), s.of === r.of ? s.of : `${ s.of } and ${ r.of }`, s.ref );

		}

	}

	for ( const s of close ) {

		const nearest = footOf( s.a, s.b, at );
		const t = Math.max( 0, Math.min( 1, nearest.t ) );
		const point = [ s.a[ 0 ] + ( s.b[ 0 ] - s.a[ 0 ] ) * t, s.a[ 1 ] + ( s.b[ 1 ] - s.a[ 1 ] ) * t ];
		const onIt = Math.hypot( point[ 0 ] - x, point[ 1 ] - y ) <= reach;
		if ( on.has( 'nearest' ) && onIt ) offer( 'nearest', point, upAlong( s.a, s.b, t ), s.of, s.ref );
		// The pointer on the side, and the foot from the last point on it, near the pointer.
		if ( on.has( 'perpendicular' ) && from && onIt ) {

			const foot = footOf( s.a, s.b, from );
			if ( foot.t >= 0 && foot.t <= 1 ) offer( 'perpendicular', foot.at, upAlong( s.a, s.b, foot.t ), s.of, s.ref );

		}

	}

	if ( found.length ) {

		const rank = kind => SNAP_KINDS.indexOf( kind );
		found.sort( ( p, q ) => rank( p.kind ) - rank( q.kind ) || p.distance - q.distance );
		return found[ 0 ];

	}

	if ( on.has( 'grid' ) && grid > 0 ) {

		const snapped = [ Math.round( x / grid ) * grid, Math.round( y / grid ) * grid ].map( v => v === 0 ? 0 : v );
		return { kind: 'grid', at: snapped, up: null, of: `${ grid } m grid`, ref: null, distance: Math.hypot( snapped[ 0 ] - x, snapped[ 1 ] - y ) };

	}

	return null;

}

// The side or line nearest the pointer at `at` within `reach` metres: { a, b, of, ref, distance },
// a and b its ends ([ east, north, up ]), or null. For picking a line to measure from (the Measure
// tool's offset).
export function nearestSegment( candidates, at, reach ) {

	let best = null;
	for ( const s of candidates.segments ) {

		const foot = footOf( s.a, s.b, at );
		const t = Math.max( 0, Math.min( 1, foot.t ) );
		const distance = Math.hypot( s.a[ 0 ] + ( s.b[ 0 ] - s.a[ 0 ] ) * t - at[ 0 ], s.a[ 1 ] + ( s.b[ 1 ] - s.a[ 1 ] ) * t - at[ 1 ] );
		if ( distance <= reach && ( ! best || distance < best.distance ) ) best = { a: s.a, b: s.b, of: s.of, ref: s.ref ?? null, distance };

	}

	return best;

}
