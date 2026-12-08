// Faces of a selected item to push or pull, Shapr3D-style (handles.js): a side of an outline drawn
// by its points (an extruded pour's, a slab's, a flatten area's) or of a rectangle (a pad footing, a
// column, a laydown area), its top and its bottom; and snapping a drag along an arrow to what's
// around it (another item's corner lined up, its top or bottom level). Pure: no three.js, no DOM,
// for the tests (scripts/test-faces.mjs).
//
// Points are [ u, v, ...rest ] in the item's own frame (u across to its right, v along to its
// front, from its middle), as kinds keep them; what comes after u and v goes with the point.

const mm = v => Math.round( v * 1000 ) / 1000 + 0;

// Each edge of a closed outline as a face: { index, a, b, mid, normal (outward, unit), length }.
export function outlineFaces( points ) {

	const turn = signedArea( points ) >= 0 ? 1 : - 1;
	return points.map( ( a, index ) => {

		const b = points[ ( index + 1 ) % points.length ];
		const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ];
		const length = Math.hypot( dx, dy ) || 1;
		// Anticlockwise, outward is to the right of a -> b.
		const normal = [ turn * dy / length, - turn * dx / length ];
		return { index, a: [ a[ 0 ], a[ 1 ] ], b: [ b[ 0 ], b[ 1 ] ], mid: [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ], normal, length };

	} );

}

// A rectangle's faces (width across u, length along v, about its middle), as outlineFaces gives them.
export function rectFaces( width, length ) {

	const w = width / 2, l = length / 2;
	return outlineFaces( [ [ - w, - l ], [ w, - l ], [ w, l ], [ - w, l ] ] );

}

// The edge nearest a point (in the same frame): its index.
export function nearestFace( faces, [ u, v ] ) {

	let best = 0, least = Infinity;
	for ( const face of faces ) {

		const d = toSegment( [ u, v ], face.a, face.b );
		if ( d < least ) {

			least = d;
			best = face.index;

		}

	}

	return best;

}

// The outline with edge i pushed out by d metres (in, for d < 0), its neighbours kept on their
// lines: each end of it slides along the edge before or after (or straight out where that edge
// runs the same way).
export function pushEdge( points, i, d ) {

	const n = points.length;
	const face = outlineFaces( points )[ i ];
	const [ nx, ny ] = face.normal;
	const out = points.map( p => [ ...p ] );
	const moved = ( p, prev ) => {

		const q = [ p[ 0 ] + nx * d, p[ 1 ] + ny * d ];
		// Where the pushed edge's line meets the neighbour's line (through prev and p).
		const ex = face.b[ 0 ] - face.a[ 0 ], ey = face.b[ 1 ] - face.a[ 1 ];
		const fx = p[ 0 ] - prev[ 0 ], fy = p[ 1 ] - prev[ 1 ];
		const cross = ex * fy - ey * fx;
		if ( Math.abs( cross ) < 1e-9 * Math.hypot( ex, ey ) * Math.hypot( fx, fy ) || Math.hypot( fx, fy ) < 1e-9 ) return q;
		// q + s e = prev + t f: solve for t.
		const t = ( ( q[ 0 ] - prev[ 0 ] ) * ey - ( q[ 1 ] - prev[ 1 ] ) * ex ) / ( fx * ey - fy * ex );
		return [ prev[ 0 ] + t * fx, prev[ 1 ] + t * fy ];

	};
	const ia = i, ib = ( i + 1 ) % n;
	const a = moved( points[ ia ], points[ ( ia - 1 + n ) % n ] );
	const b = moved( points[ ib ], points[ ( ib + 1 ) % n ] );
	out[ ia ] = [ mm( a[ 0 ] ), mm( a[ 1 ] ), ...points[ ia ].slice( 2 ) ];
	out[ ib ] = [ mm( b[ 0 ] ), mm( b[ 1 ] ), ...points[ ib ].slice( 2 ) ];
	return out;

}

// A rectangle with face i (as rectFaces numbers them: 0 back, 1 right, 2 front, 3 left) pushed out
// by d, the opposite face kept: { width, length, shift: [ du, dv ] } its middle moves by, in its frame.
export function pushRect( width, length, i, d, least = 0.1 ) {

	const across = i === 1 || i === 3;
	const sign = i === 1 || i === 2 ? 1 : - 1;
	const was = across ? width : length;
	const size = Math.max( least, mm( was + d ) );
	const grew = size - was;
	return {
		width: across ? size : width,
		length: across ? length : size,
		shift: across ? [ mm( sign * grew / 2 ), 0 ] : [ 0, mm( sign * grew / 2 ) ],
	};

}

// Snapping a drag along an arrow: `metres` it has gone; refs, the values along the arrow (metres,
// from anywhere fixed) of what moves (its corners, its levels) where it started; candidates, the
// values of what's around ({ value, name }). The move that puts a ref on the nearest candidate,
// within `tolerance` of `metres`: { metres, name }, or null.
export function snapAlong( metres, refs, candidates, tolerance ) {

	let best = null;
	for ( const ref of refs ) {

		for ( const c of candidates ) {

			const to = c.value - ref;
			const off = Math.abs( to - metres );
			if ( off <= tolerance && ( ! best || off < best.off ) ) best = { off, metres: mm( to ), name: c.name };

		}

	}

	return best && { metres: best.metres, name: best.name };

}

function signedArea( points ) {

	let s = 0;
	for ( let i = 0; i < points.length; i ++ ) {

		const a = points[ i ], b = points[ ( i + 1 ) % points.length ];
		s += a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ];

	}

	return s / 2;

}

function toSegment( p, a, b ) {

	const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ];
	const len2 = dx * dx + dy * dy;
	const t = len2 ? Math.max( 0, Math.min( 1, ( ( p[ 0 ] - a[ 0 ] ) * dx + ( p[ 1 ] - a[ 1 ] ) * dy ) / len2 ) ) : 0;
	return Math.hypot( p[ 0 ] - a[ 0 ] - t * dx, p[ 1 ] - a[ 1 ] - t * dy );

}
