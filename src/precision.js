// Precise modelling, the sums (no three.js, no DOM, for the tests: scripts/test-precision.mjs).
// Plain numbers on plan, metres east and north of the site point, in the shapes snaps.js gathers
// ({ points: [ { kind, at, up, of, ref } ], segments: [ { a, b, of, ref } ] }).
//
// - snapMove: an item dragged across the ground lands with one of its own corners, side middles or
//   its centre on another item's (Shapr3D's and SketchUp's inference), or a corner of its on
//   another's side (flush), or, failing those, lined up with another's corner east-west or
//   north-south (a dashed guide in the editor).
// - typedMove: a move typed while dragging: "3.5" along the way it's being dragged (on an axis if
//   the drag is near one), "@2,1.5" east and north as AutoCAD's relative point.
// - alignHeading: a turn that brings one of its sides square or parallel to a side near it snaps
//   there.
// - clearances: Revit's temporary dimensions: how far each side of the selected item is from what
//   is beside it, along its own axes, each a line the editor draws and a number to type.

const EPSILON = 1e-9;
// The kinds of point a dragged item's own points snap onto, best first.
const POINT_KINDS = [ 'end', 'centre', 'mid' ];
export const SNAP_WORDS = { end: 'corner', mid: 'middle', centre: 'centre', nearest: 'side' };

const mm = v => Math.round( v * 1000 ) / 1000 + 0;

// A dragged item's own points and sides, from candidates gathered for the whole site: the ones on
// `refs` (a Set of what's being moved). `others` is the rest, not markups' (a dimension isn't
// something to line an item up with) unless `markups`.
export function splitCandidates( candidates, refs, { isMarkup = () => false } = {} ) {

	const own = { points: [], segments: [] };
	const others = { points: [], segments: [] };
	for ( const p of candidates.points ) ( refs.has( p.ref ) ? own : isMarkup( p.ref ) ? null : others )?.points.push( p );
	for ( const s of candidates.segments ) ( refs.has( s.ref ) ? own : isMarkup( s.ref ) ? null : others )?.segments.push( s );
	return { own, others };

}

// Where a dragged item goes: `delta` [ de, dn ] the pointer would move it from where it started;
// own, its points and sides where it started; others, what's around; reach, metres on the ground
// a snap reaches (a few pixels at this zoom). { delta: [ de, dn ], snap } with snap null (nothing in
// reach), or { kind: 'end' | 'mid' | 'centre' | 'nearest' | 'align', from: [ e, n ] (its own point,
// moved), to: [ e, n ], of, ref, own: its own point's kind, guides: [ { from, to } ] }.
export function snapMove( own, others, delta, reach ) {

	const [ de, dn ] = delta;
	const moved = own.points.filter( p => POINT_KINDS.includes( p.kind ) ).map( p => ( { kind: p.kind, at: [ p.at[ 0 ] + de, p.at[ 1 ] + dn ] } ) );
	if ( ! moved.length ) return { delta: [ de, dn ], snap: null };
	const near = ( a, b ) => Math.abs( a[ 0 ] - b[ 0 ] ) <= reach && Math.abs( a[ 1 ] - b[ 1 ] ) <= reach;

	// 1. Point on point: the kind best first (a corner on a corner wins over a middle), then nearest.
	let best = null;
	const rank = kind => POINT_KINDS.indexOf( kind );
	for ( const c of others.points ) {

		if ( ! POINT_KINDS.includes( c.kind ) ) continue;
		for ( const m of moved ) {

			if ( ! near( m.at, c.at ) ) continue;
			const distance = Math.hypot( c.at[ 0 ] - m.at[ 0 ], c.at[ 1 ] - m.at[ 1 ] );
			if ( distance > reach ) continue;
			const score = [ Math.max( rank( c.kind ), rank( m.kind ) ), distance ];
			if ( ! best || score[ 0 ] < best.score[ 0 ] || ( score[ 0 ] === best.score[ 0 ] && score[ 1 ] < best.score[ 1 ] ) ) best = { score, m, c };

		}

	}

	if ( best ) {

		const { m, c } = best;
		const shift = [ c.at[ 0 ] - m.at[ 0 ], c.at[ 1 ] - m.at[ 1 ] ];
		return { delta: [ mm( de + shift[ 0 ] ), mm( dn + shift[ 1 ] ) ], snap: { kind: c.kind, own: m.kind, from: [ ...c.at ], to: [ ...c.at ], of: c.of, ref: c.ref ?? null, guides: [] } };

	}

	// 2. A corner of its on another's side: flush against it, slid along it as the pointer goes.
	let flush = null;
	for ( const s of others.segments ) {

		for ( const m of moved ) {

			if ( m.kind !== 'end' ) continue;
			const foot = footClamped( s.a, s.b, m.at );
			const distance = Math.hypot( foot[ 0 ] - m.at[ 0 ], foot[ 1 ] - m.at[ 1 ] );
			if ( distance <= reach && ( ! flush || distance < flush.distance ) ) flush = { distance, m, foot, s };

		}

	}

	if ( flush ) {

		const { m, foot, s } = flush;
		return { delta: [ mm( de + foot[ 0 ] - m.at[ 0 ] ), mm( dn + foot[ 1 ] - m.at[ 1 ] ) ], snap: { kind: 'nearest', own: m.kind, from: foot, to: foot, of: s.of, ref: s.ref ?? null, guides: [] } };

	}

	// 3. Lined up: east and north each on their own, to a corner or middle of another's.
	let east = null;
	let north = null;
	for ( const c of others.points ) {

		if ( ! POINT_KINDS.includes( c.kind ) ) continue;
		for ( const m of moved ) {

			const offE = c.at[ 0 ] - m.at[ 0 ];
			const offN = c.at[ 1 ] - m.at[ 1 ];
			// Only what's in sight along the line: within a few hundred metres.
			if ( Math.abs( offE ) <= reach && Math.abs( offN ) < 300 && ( ! east || Math.abs( offE ) < Math.abs( east.off ) ) ) east = { off: offE, m, c };
			if ( Math.abs( offN ) <= reach && Math.abs( offE ) < 300 && ( ! north || Math.abs( offN ) < Math.abs( north.off ) ) ) north = { off: offN, m, c };

		}

	}

	if ( ! east && ! north ) return { delta: [ de, dn ], snap: null };
	const shift = [ east?.off ?? 0, north?.off ?? 0 ];
	const guide = g => ( { from: [ g.m.at[ 0 ] + shift[ 0 ], g.m.at[ 1 ] + shift[ 1 ] ], to: [ ...g.c.at ] } );
	const guides = [ east, north ].filter( Boolean ).map( guide );
	const main = east && north ? ( Math.abs( east.off ) <= Math.abs( north.off ) ? east : north ) : east ?? north;
	return {
		delta: [ mm( de + shift[ 0 ] ), mm( dn + shift[ 1 ] ) ],
		snap: { kind: 'align', own: main.m.kind, from: guide( main ).from, to: [ ...main.c.at ], of: main.c.of, ref: main.c.ref ?? null, guides, axes: east && north ? 'both' : east ? 'north-south' : 'east-west' },
	};

}

// A move typed while dragging, from where it started: `text` and the way it's being dragged
// ([ de, dn ], metres). "3.5" (or "3500 mm", parse's) is that far the way it's going, square on east,
// west, north or south if the drag is within AXIS_DEGREES of one; "@2,1.5" or "@2;1.5" is 2 m east
// and 1.5 m north (minus for west and south). [ de, dn ], or null if it isn't a move.
export const AXIS_DEGREES = 8;
export function typedMove( text, delta, parse ) {

	const t = String( text ).trim();
	if ( t.startsWith( '@' ) ) {

		const body = t.slice( 1 ).trim();
		const parts = ( body.includes( ';' ) ? body.split( ';' ) : body.split( /\s*,\s*|\s+/ ) ).map( p => p.trim() ).filter( Boolean );
		if ( parts.length !== 2 ) return null;
		const [ e, n ] = parts.map( parse );
		return Number.isFinite( e ) && Number.isFinite( n ) ? [ mm( e ), mm( n ) ] : null;

	}

	const distance = parse( t );
	if ( ! Number.isFinite( distance ) ) return null;
	const way = axisOf( delta );
	if ( ! way ) return null;
	return [ mm( way[ 0 ] * distance ), mm( way[ 1 ] * distance ) ];

}

// The unit vector a drag [ de, dn ] goes along: square on an axis if within AXIS_DEGREES of it.
// Null for no drag at all.
export function axisOf( [ de, dn ] ) {

	const length = Math.hypot( de, dn );
	if ( length < 1e-6 ) return null;
	const angle = Math.atan2( dn, de ) * 180 / Math.PI;
	const square = Math.round( angle / 90 ) * 90;
	if ( Math.abs( angle - square ) <= AXIS_DEGREES ) {

		const r = square * Math.PI / 180;
		return [ Math.round( Math.cos( r ) ), Math.round( Math.sin( r ) ) ];

	}

	return [ de / length, dn / length ];

}

// A heading typed for a turn: "90" (degrees, a heading), "+15" or "-15" (turned that much from
// `from`), "112,5°". The heading (0 to 360), or NaN.
export function typedHeading( text, from ) {

	const t = String( text ).trim().replace( ',', '.' ).replace( /\s*(°|deg)$/i, '' );
	const m = t.match( /^([+-]?)(\d+\.?\d*|\.\d+)$/ );
	if ( ! m ) return NaN;
	const value = Number( m[ 2 ] );
	const heading = m[ 1 ] === '+' ? from + value : m[ 1 ] === '-' ? from - value : value;
	return mm( ( ( heading % 360 ) + 360 ) % 360 );

}

// A turn's heading (degrees) snapped so one of its sides lies square or parallel to a side near it.
// raw: the heading the pointer gives; own: its sides' bearings (degrees, as headings: 0 is north,
// clockwise) at heading `start`; others: [ { bearing, of } ] of the sides near it; tolerance:
// degrees. { heading, of } or null.
export function alignHeading( raw, start, own, others, tolerance ) {

	let best = null;
	for ( const b of own ) {

		// Its side's bearing once turned to raw, against each other side's, every 90°.
		const turned = b - start + raw;
		for ( const o of others ) {

			const off = wrap90( o.bearing - turned );
			if ( Math.abs( off ) <= tolerance && ( ! best || Math.abs( off ) < Math.abs( best.off ) ) ) best = { off, of: o.of };

		}

	}

	if ( ! best ) return null;
	return { heading: mm( ( ( raw + best.off ) % 360 + 360 ) % 360 ), of: best.of };

}

// A side's bearing as a heading (degrees from north, clockwise), 0 to 180.
export function bearingOf( a, b ) {

	const deg = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) * 180 / Math.PI;
	return ( ( deg % 180 ) + 180 ) % 180;

}

// The sides of `others` near a centre ([ e, n ]) within `radius` metres, longest first, at most
// `most` of them, as { bearing, of }.
export function sidesNear( others, centre, radius, most = 40 ) {

	const out = [];
	for ( const s of others.segments ) {

		const foot = footClamped( s.a, s.b, centre );
		if ( Math.hypot( foot[ 0 ] - centre[ 0 ], foot[ 1 ] - centre[ 1 ] ) > radius ) continue;
		const length = Math.hypot( s.b[ 0 ] - s.a[ 0 ], s.b[ 1 ] - s.a[ 1 ] );
		if ( length < 0.05 ) continue;
		out.push( { bearing: bearingOf( s.a, s.b ), of: s.of, length } );

	}

	return out.sort( ( p, q ) => q.length - p.length ).slice( 0, most );

}

// Revit's temporary dimensions for the selected item. own: its sides (segments) now; others: what's
// around; heading: its heading (degrees), whose own axes the clearances are measured along (across,
// east when it faces north, and along); reach: how far to look (m). Up to four:
// [ { side: 'right' | 'left' | 'front' | 'back', dir: [ e, n ] (unit, out from its side), from: [ e, n ]
// (on its side), to: [ e, n ] (on the other's), distance, of, ref } ], the nearest thing straight out
// from each side (something it overlaps across that way), not counting what it already overlaps.
export function clearances( own, others, heading, reach = 30 ) {

	if ( ! own.segments.length ) return [];
	const rad = heading * Math.PI / 180;
	// Its own axes on plan: across (right) and along (front).
	const right = [ Math.cos( rad ), - Math.sin( rad ) ];
	const front = [ Math.sin( rad ), Math.cos( rad ) ];
	const ways = [
		{ side: 'right', dir: right, across: front },
		{ side: 'left', dir: [ - right[ 0 ], - right[ 1 ] ], across: front },
		{ side: 'front', dir: front, across: right },
		{ side: 'back', dir: [ - front[ 0 ], - front[ 1 ] ], across: right },
	];
	const out = [];
	for ( const way of ways ) {

		// Into the way's own terms: x out along dir, y across it.
		const to = p => [ p[ 0 ] * way.dir[ 0 ] + p[ 1 ] * way.dir[ 1 ], p[ 0 ] * way.across[ 0 ] + p[ 1 ] * way.across[ 1 ] ];
		const back = ( x, y ) => [ x * way.dir[ 0 ] + y * way.across[ 0 ], x * way.dir[ 1 ] + y * way.across[ 1 ] ];
		const mine = own.segments.map( s => [ to( s.a ), to( s.b ) ] );
		// Loops, not Math.min( ...spread ): a traced drawing has far too many points to spread.
		let [ y0, y1, xMax ] = [ Infinity, - Infinity, - Infinity ];
		for ( const pair of mine ) for ( const p of pair ) {

			if ( p[ 1 ] < y0 ) y0 = p[ 1 ];
			if ( p[ 1 ] > y1 ) y1 = p[ 1 ];
			if ( p[ 0 ] > xMax ) xMax = p[ 0 ];

		}
		let best = null;
		for ( const s of others.segments ) {

			const a = to( s.a );
			const b = to( s.b );
			const band = clipToBand( a, b, y0, y1 );
			if ( ! band ) continue;
			// Its nearest point out that way, within the band; and its own side there.
			const [ p, q ] = band;
			const near = p[ 0 ] <= q[ 0 ] ? p : q;
			if ( near[ 0 ] < xMax - 1e-6 ) {

				// Partly behind its furthest side: what's out in front of its side within the overlap.
				const ahead = clipToX( p, q, xMax );
				if ( ! ahead ) continue;
				const own2 = maxXInBand( mine, Math.min( ahead[ 0 ][ 1 ], ahead[ 1 ][ 1 ] ), Math.max( ahead[ 0 ][ 1 ], ahead[ 1 ][ 1 ] ) );
				const n2 = ahead[ 0 ][ 0 ] <= ahead[ 1 ][ 0 ] ? ahead[ 0 ] : ahead[ 1 ];
				consider( n2, own2, s );
				continue;

			}

			const ownX = maxXInBand( mine, Math.min( p[ 1 ], q[ 1 ] ), Math.max( p[ 1 ], q[ 1 ] ) );
			consider( near, ownX, s );

		}

		function consider( near, ownX, s ) {

			if ( ! Number.isFinite( ownX ) ) return;
			const distance = near[ 0 ] - ownX;
			if ( distance < 0.001 || distance > reach ) return;
			if ( best && distance >= best.distance ) return;
			best = { distance, y: near[ 1 ], ownX, nearX: near[ 0 ], s };

		}

		if ( ! best ) continue;
		out.push( {
			side: way.side,
			dir: way.dir.map( mm ),
			from: back( best.ownX, best.y ).map( mm ),
			to: back( best.nearX, best.y ).map( mm ),
			distance: mm( best.distance ),
			of: best.s.of,
			ref: best.s.ref ?? null,
		} );

	}

	return out;

}

// The part of segment a-b with y between y0 and y1, or null.
function clipToBand( a, b, y0, y1 ) {

	if ( Math.max( a[ 1 ], b[ 1 ] ) < y0 - EPSILON || Math.min( a[ 1 ], b[ 1 ] ) > y1 + EPSILON ) return null;
	if ( Math.abs( b[ 1 ] - a[ 1 ] ) < EPSILON ) return [ a, b ];
	const at = y => {

		const t = ( y - a[ 1 ] ) / ( b[ 1 ] - a[ 1 ] );
		return [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, y ];

	};
	const lo = Math.max( y0, Math.min( a[ 1 ], b[ 1 ] ) );
	const hi = Math.min( y1, Math.max( a[ 1 ], b[ 1 ] ) );
	return [ at( lo ), at( hi ) ];

}

// The part of segment p-q with x at least x0, or null.
function clipToX( p, q, x0 ) {

	if ( Math.max( p[ 0 ], q[ 0 ] ) < x0 ) return null;
	if ( Math.min( p[ 0 ], q[ 0 ] ) >= x0 ) return [ p, q ];
	const t = ( x0 - p[ 0 ] ) / ( q[ 0 ] - p[ 0 ] );
	const cut = [ x0, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t ];
	return p[ 0 ] >= x0 ? [ p, cut ] : [ cut, q ];

}

// The furthest x of an outline's sides (in a way's terms) between y0 and y1.
function maxXInBand( sides, y0, y1 ) {

	let max = - Infinity;
	for ( const [ a, b ] of sides ) {

		const part = clipToBand( a, b, y0, y1 );
		if ( part ) max = Math.max( max, part[ 0 ][ 0 ], part[ 1 ][ 0 ] );

	}

	return max;

}

// The point on segment a-b nearest p ([ e, n ]).
function footClamped( a, b, p ) {

	const dx = b[ 0 ] - a[ 0 ];
	const dy = b[ 1 ] - a[ 1 ];
	const length2 = dx * dx + dy * dy;
	const t = length2 < EPSILON ? 0 : Math.max( 0, Math.min( 1, ( ( p[ 0 ] - a[ 0 ] ) * dx + ( p[ 1 ] - a[ 1 ] ) * dy ) / length2 ) );
	return [ a[ 0 ] + dx * t, a[ 1 ] + dy * t ];

}

// An angle (degrees) brought to within ±45°, every 90° being the same for a side's square.
function wrap90( degrees ) {

	return ( ( degrees % 90 ) + 135 ) % 90 - 45;

}

// --- edit tools (transform-tool.js): move, rotate, mirror, arrays, offset ---------------------
//
// A placement is { east, north, heading } (heading in degrees, clockwise from north).

const wrap360 = degrees => mm( ( ( degrees % 360 ) + 360 ) % 360 );

// A placement turned `degrees` (clockwise, as headings go) about `pivot` ([ e, n ]).
export function rotatePlacement( { east, north, heading }, pivot, degrees ) {

	const r = degrees * Math.PI / 180;
	const de = east - pivot[ 0 ];
	const dn = north - pivot[ 1 ];
	// Clockwise on plan: east goes to south.
	return {
		east: mm( pivot[ 0 ] + de * Math.cos( r ) + dn * Math.sin( r ) ),
		north: mm( pivot[ 1 ] - de * Math.sin( r ) + dn * Math.cos( r ) ),
		heading: wrap360( heading + degrees ),
	};

}

// The angle (degrees, clockwise) from the way pivot -> a points to the way pivot -> b points.
export function turnBetween( pivot, a, b ) {

	const bearing = p => Math.atan2( p[ 0 ] - pivot[ 0 ], p[ 1 ] - pivot[ 1 ] ) * 180 / Math.PI;
	let d = bearing( b ) - bearing( a );
	d = ( ( d + 540 ) % 360 ) - 180;
	return mm( d );

}

// A point reflected in the line through a and b ([ e, n ]).
export function reflectPoint( p, a, b ) {

	const dx = b[ 0 ] - a[ 0 ];
	const dy = b[ 1 ] - a[ 1 ];
	const length2 = dx * dx + dy * dy;
	if ( length2 < EPSILON ) return [ ...p ];
	const t = ( ( p[ 0 ] - a[ 0 ] ) * dx + ( p[ 1 ] - a[ 1 ] ) * dy ) / length2;
	const foot = [ a[ 0 ] + dx * t, a[ 1 ] + dy * t ];
	return [ mm( 2 * foot[ 0 ] - p[ 0 ] ), mm( 2 * foot[ 1 ] - p[ 1 ] ) ];

}

// A placement mirrored in the line through a and b: its middle reflected, and its heading too (the
// line's bearing twice, less its heading). What it's made of is mirrored by flipping it across its
// own front-back axis (mirrorOwnPoints), which this heading goes with.
export function mirrorPlacement( { east, north, heading }, a, b ) {

	const [ e, n ] = reflectPoint( [ east, north ], a, b );
	const bearing = Math.atan2( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) * 180 / Math.PI;
	return { east: e, north: n, heading: wrap360( 2 * bearing - heading ) };

}

// An outline's own points ([ across, along, ...rest ]) flipped across its front-back axis, kept the
// same way round (reversed, as a flip turns it the other way); a path's (closed false) in order.
export function mirrorOwnPoints( points, closed = true ) {

	const flipped = points.map( ( [ u, v, ...rest ] ) => [ mm( - u ) + 0, v, ...rest ] );
	// A path (a trench, a wall's line) keeps its start and end; an outline keeps going the same way round.
	return closed ? flipped.reverse() : flipped;

}

// Copies in a row: `count` more after the original, each `step` ([ de, dn ]) further on. The
// moves: [ [ de, dn ], ... ].
export function linearArray( count, step ) {

	const out = [];
	for ( let i = 1; i <= count; i ++ ) out.push( [ mm( step[ 0 ] * i ), mm( step[ 1 ] * i ) ] );
	return out;

}

// How far apart to put copies in a row along `bearing` (degrees from north, clockwise) so they clear
// each other: what `points` ([ [ e, n ] ]) cover that way plus a tenth of it (0.1 to 0.5 m), up to
// the next whole `step` (m). Null when they cover nothing that way (a single point, a line across).
export function arrayPitch( points, bearing, step = 0.05 ) {

	const r = bearing * Math.PI / 180;
	const [ e, n ] = [ Math.sin( r ), Math.cos( r ) ];
	let least = Infinity, most = - Infinity;
	for ( const p of points ) {

		const along = p[ 0 ] * e + p[ 1 ] * n;
		least = Math.min( least, along );
		most = Math.max( most, along );

	}

	const size = most - least;
	if ( ! ( size > 1e-3 ) ) return null;
	const pitch = size + Math.min( 0.5, Math.max( 0.1, size / 10 ) );
	return Math.round( Math.ceil( pitch / step - 1e-6 ) * step * 1e6 ) / 1e6;

}

// Copies round a centre: `count` in all (the original among them) spread over `angle` degrees
// (360: evenly round, the last not on the first; less: the first and last at its ends). The turns
// (degrees, clockwise) of the copies, the original's (0) left out.
export function polarTurns( count, angle = 360 ) {

	if ( count < 2 ) return [];
	const full = Math.abs( Math.abs( angle ) - 360 ) < 1e-9;
	const step = angle / ( full ? count : count - 1 );
	const out = [];
	for ( let i = 1; i < count; i ++ ) out.push( mm( step * i ) );
	return out;

}

// An outline ([ [ x, y, ...rest ] ], either way round, not closed) moved out by `d` metres all round
// (in for minus), each side parallel to where it was and the corners mitred: corners sharper than
// MITRE_LIMIT times d are kept from running off by capping the mitre there. Null if it collapses
// (an inward offset bigger than it is).
const MITRE_LIMIT = 4;
export function offsetOutline( points, d ) {

	const n = points.length;
	if ( n < 3 ) return null;
	let area = 0;
	for ( let i = 0; i < n; i ++ ) {

		const [ x0, y0 ] = points[ i ];
		const [ x1, y1 ] = points[ ( i + 1 ) % n ];
		area += x0 * y1 - x1 * y0;

	}

	// Outward is to the right of each side going round anticlockwise.
	const out = area > 0 ? 1 : - 1;
	const normal = i => {

		const [ x0, y0 ] = points[ i ];
		const [ x1, y1 ] = points[ ( i + 1 ) % n ];
		const len = Math.hypot( x1 - x0, y1 - y0 ) || 1;
		return [ out * ( y1 - y0 ) / len, - out * ( x1 - x0 ) / len ];

	};
	const result = [];
	for ( let i = 0; i < n; i ++ ) {

		const a = normal( ( i - 1 + n ) % n );
		const b = normal( i );
		const sum = [ a[ 0 ] + b[ 0 ], a[ 1 ] + b[ 1 ] ];
		const dot = a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ];
		// The mitre: along the corner's bisector, 1 / cos(half the turn) times d.
		let scale = 1 / Math.max( ( 1 + dot ) / 2, 1e-9 );
		scale = Math.min( scale, MITRE_LIMIT * MITRE_LIMIT );
		const [ x, y, ...rest ] = points[ i ];
		result.push( [ mm( x + sum[ 0 ] * d * scale / 2 ), mm( y + sum[ 1 ] * d * scale / 2 ), ...rest ] );

	}

	// Collapsed (turned inside out): a side now runs the other way, or it's gone.
	for ( let i = 0; i < n; i ++ ) {

		const [ x0, y0 ] = points[ i ];
		const [ x1, y1 ] = points[ ( i + 1 ) % n ];
		const [ p0, q0 ] = result[ i ];
		const [ p1, q1 ] = result[ ( i + 1 ) % n ];
		if ( ( x1 - x0 ) * ( p1 - p0 ) + ( y1 - y0 ) * ( q1 - q0 ) <= 1e-9 ) return null;

	}

	return result;

}

// What's said edge by edge of a closed outline (edge i from point i to i + 1), for its mirror image
// (mirrorOwnPoints: the points the other way round): edge i is the old edge n - 2 - i, the closing
// edge staying the closing edge.
export function mirrorEdges( edges ) {

	const n = edges.length;
	return edges.map( ( _, i ) => edges[ ( 2 * n - 2 - i ) % n ] );

}

// A kept distance (keep.js): how far to move an item so its `side` ('right' | 'left' | 'front' |
// 'back', its own) is `distance` from `target` again. own: its sides now; target: the other's
// ({ segments }); heading: its heading. [ de, dn ], or null (the target isn't straight out from that
// side within reach, or they touch).
export function keepMove( own, target, heading, { side, distance }, reach = 60 ) {

	const found = clearances( own, target, heading, reach ).find( c => c.side === side );
	if ( ! found ) return null;
	const by = found.distance - distance;
	return [ found.dir[ 0 ] * by, found.dir[ 1 ] * by ];

}

// The distance an item's `side` is from `target` now (as keepMove measures it), or null.
export function keptDistance( own, target, heading, side, reach = 60 ) {

	return clearances( own, target, heading, reach ).find( c => c.side === side )?.distance ?? null;

}

// A saved list of kept distances, cleaned: [ { to (an item's id), side, distance (m, > 0) } ].
export function keptList( value ) {

	if ( ! Array.isArray( value ) ) return [];
	const sides = [ 'right', 'left', 'front', 'back' ];
	const out = [];
	for ( const k of value ) {

		if ( ! k || typeof k.to !== 'string' || ! k.to || ! sides.includes( k.side ) ) continue;
		const distance = Number( k.distance );
		if ( ! Number.isFinite( distance ) || distance <= 0 || distance > 1000 ) continue;
		// One a side.
		const i = out.findIndex( o => o.side === k.side );
		const kept = { to: k.to, side: k.side, distance: Math.round( distance * 1000 ) / 1000 };
		if ( i >= 0 ) out[ i ] = kept;
		else out.push( kept );

	}

	return out;

}
