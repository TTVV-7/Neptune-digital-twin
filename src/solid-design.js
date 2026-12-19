// Solids: precise CAD bodies for World Drive Build, made with Manifold (manifold-3d, exact
// booleans on closed meshes). A solid is a profile, drawn in plan or in elevation, then
//   extrude:  pushed straight up (plan) or through (elevation) by a height;
//   revolve:  turned about its vertical axis (a profile of radius and height: a manhole riser);
//   sweep:    drawn along a path (a profile across it, swept round its bends: a curb, a pipe);
//   combine:  other solids joined, one cut from another, or where they overlap (union, subtract,
//             intersect), each where it was placed, kept as parts so they can be split again.
// Its profile's corners can be filleted or chamfered (inside and out), and an extrusion's every
// edge rounded.
//
// Params are in the item's own frame, in metres: u to its right, v to its front (east and north at
// heading 0), w up from its base. Elevation profiles are [ u, w ], extruded through v about the
// middle; a revolve's are [ radius, w ]; a sweep's are [ across (right of the path), up ], and its
// path is [ u, v, w ] points.
//
// No scene and no DOM: the editor (solids.js), and the tests, hand it Manifold's module.

export const SOLID = 'solid';
export const SOLID_SHAPES = [ 'extrude', 'revolve', 'sweep', 'combine' ];
export const SOLID_PLANES = [ 'plan', 'elevation' ];
export const SOLID_OPS = [ 'union', 'subtract', 'intersect' ];
export const SOLID_CORNERS = [ '', 'fillet', 'chamfer' ];
const LEAST = 0.001;
const MOST = 1000;
const ROUND_SEGMENTS = 32;
const SQUARE = [ [ - 0.5, - 0.5 ], [ 0.5, - 0.5 ], [ 0.5, 0.5 ], [ - 0.5, 0.5 ] ];

const num = ( v, fallback, min = - MOST, max = MOST ) => {

	const n = Number( v );
	return Number.isFinite( n ) ? Math.min( max, Math.max( min, n ) ) : fallback;

};
const mm = v => Math.round( v * 1e6 ) / 1e6;
const pointsOf = ( value, size ) => Array.isArray( value )
	? value.filter( p => Array.isArray( p ) && p.length >= size && p.slice( 0, size ).every( c => Number.isFinite( Number( c ) ) ) ).map( p => p.slice( 0, size ).map( c => mm( num( c, 0 ) ) ) )
	: [];

// Twice the signed area of a closed outline (anticlockwise positive).
export function signedArea2( points ) {

	let a = 0;
	for ( let i = 0; i < points.length; i ++ ) {

		const [ x0, y0 ] = points[ i ], [ x1, y1 ] = points[ ( i + 1 ) % points.length ];
		a += x0 * y1 - x1 * y0;

	}

	return a;

}

// Params as kept: defaults filled, numbers clamped, a bad profile a unit square.
export function normaliseSolid( p = {} ) {

	const shape = SOLID_SHAPES.includes( p.shape ) ? p.shape : 'extrude';
	// Every key, whatever the shape (the P panel has a field for each): saveSolid keeps the shape's own.
	let profile = pointsOf( p.profile, 2 );
	if ( profile.length < 3 || Math.abs( signedArea2( profile ) ) < 1e-8 ) profile = SQUARE.map( q => [ ...q ] );
	const path = pointsOf( p.path, 3 );
	const out = {
		shape,
		label: typeof p.label === 'string' ? p.label.slice( 0, 60 ) : '',
		profile,
		plane: SOLID_PLANES.includes( p.plane ) ? p.plane : 'plan',
		height: mm( num( p.height, 1, LEAST, MOST ) ),
		angle: mm( num( p.angle, 360, 1, 360 ) ),
		path: path.length >= 2 ? path : [ [ 0, 0, 0 ], [ 0, 1, 0 ] ],
		corner: SOLID_CORNERS.includes( p.corner ) ? p.corner : '',
		cornerSize: 0,
		roundEdges: mm( num( p.roundEdges, 0, 0, MOST ) ),
		op: SOLID_OPS.includes( p.op ) ? p.op : 'union',
		parts: shape === 'combine' ? ( Array.isArray( p.parts ) ? p.parts : [] ).slice( 0, 50 ).map( part => ( {
			params: normaliseSolid( part?.params ),
			at: pointsOf( [ part?.at ], 3 )[ 0 ] ?? [ 0, 0, 0 ],
			heading: mm( num( part?.heading, 0, - 360, 360 ) ),
		} ) ) : [],
	};
	out.cornerSize = out.corner ? mm( num( p.cornerSize, 0.05, 0, MOST ) ) : 0;
	if ( ! out.cornerSize ) out.corner = '';
	return out;

}

// The params as saved: the shape's own, what's at its default left out.
export function saveSolid( p ) {

	const n = normaliseSolid( p );
	const out = { shape: n.shape, ...n.label ? { label: n.label } : {} };
	if ( n.shape === 'combine' ) return { ...out, op: n.op, parts: n.parts.map( part => ( { params: saveSolid( part.params ), at: part.at, ...part.heading ? { heading: part.heading } : {} } ) ) };
	out.profile = n.profile;
	if ( n.shape === 'extrude' ) {

		if ( n.plane !== 'plan' ) out.plane = n.plane;
		out.height = n.height;
		if ( n.roundEdges ) out.roundEdges = n.roundEdges;

	}

	if ( n.shape === 'revolve' && n.angle !== 360 ) out.angle = n.angle;
	if ( n.shape === 'sweep' ) out.path = n.path;
	if ( n.corner ) Object.assign( out, { corner: n.corner, cornerSize: n.cornerSize } );
	return out;

}

// The profile as a cross-section, anticlockwise, its corners filleted or chamfered.
function crossSection( wasm, p, t ) {

	const { CrossSection } = wasm;
	const points = signedArea2( p.profile ) < 0 ? [ ...p.profile ].reverse() : p.profile;
	let section = t( new CrossSection( [ points ], 'Positive' ) );
	const d = p.cornerSize;
	const [ join, joinBack ] = p.corner === 'fillet' ? [ 'Round', 'Round' ] : [ 'Miter', 'Bevel' ];
	if ( p.corner ) for ( const [ a, b ] of [ [ - d, d ], [ d, - d ] ] ) section = t( t( section.offset( a, join, 10, ROUND_SEGMENTS ) ).offset( b, joinBack, 10, ROUND_SEGMENTS ) );
	if ( section.isEmpty() ) throw new SolidError( `The ${ p.corner } (${ d } m) is too big for the profile: nothing is left of it` );
	return section;

}

export class SolidError extends Error {}

// The solid as a Manifold in the item's own frame (x = u, y = v, z = w), and what fn( solid ) makes
// of it: Manifold's objects freed after (WASM memory isn't collected). Throws SolidError when it
// can't be made.
export function withSolid( wasm, params, fn ) {

	const made = new Set();
	const t = x => {

		made.add( x );
		return x;

	};
	try {

		return fn( solidOf( wasm, params, t ) );

	} finally {

		for ( const x of made ) try {

			x.delete?.();

		} catch {

			// (One Manifold handed back for another, already freed.)

		}

	}

}

function solidOf( wasm, params, t ) {

	const p = normaliseSolid( params );
	const { Manifold } = wasm;
	if ( p.shape === 'combine' ) {

		if ( ! p.parts.length ) throw new SolidError( 'A combined solid needs its parts' );
		const parts = p.parts.map( part => t( t( solidOf( wasm, part.params, t ).rotate( [ 0, 0, - part.heading ] ) ).translate( part.at ) ) );
		const [ first, ...rest ] = parts;
		return t( p.op === 'union' ? Manifold.union( parts ) : p.op === 'subtract' ? first.subtract( t( Manifold.union( rest ) ) ) : rest.reduce( ( a, b ) => t( a.intersect( b ) ), first ) );

	}

	if ( p.shape === 'extrude' ) {

		const r = p.roundEdges;
		let body;
		if ( r > 0 ) {

			const core = t( crossSection( wasm, p, t ).offset( - r, 'Miter', 10 ) );
			if ( core.isEmpty() || p.height <= 2 * r ) throw new SolidError( `Edges rounded ${ r } m need the solid more than ${ 2 * r } m across and high` );
			body = t( t( t( Manifold.extrude( core, p.height - 2 * r ) ).translate( [ 0, 0, r ] ) ).minkowskiSum( t( Manifold.sphere( r, ROUND_SEGMENTS ) ) ) );

		} else body = t( Manifold.extrude( crossSection( wasm, p, t ), p.height ) );

		// In elevation: the profile stood up ([ u, w ]), pushed through v about the middle.
		return p.plane === 'elevation' ? t( t( body.rotate( [ 90, 0, 0 ] ) ).translate( [ 0, p.height / 2, 0 ] ) ) : body;

	}

	if ( p.shape === 'revolve' ) {

		const section = crossSection( wasm, p, t );
		if ( section.bounds().min[ 0 ] < - 1e-9 ) throw new SolidError( 'A revolved profile is a radius (≥ 0) and a height: it can\'t cross its axis' );
		return t( Manifold.revolve( section, ROUND_SEGMENTS * 3, p.angle ) );

	}

	return sweepOf( wasm, p, t );

}

// A profile swept along a path, mitred at each bend: rings of the profile, joined, capped.
function sweepOf( wasm, p, t ) {

	const { Manifold, Mesh } = wasm;
	const ring = crossSection( wasm, p, t ).toPolygons();
	if ( ring.length !== 1 ) throw new SolidError( 'A swept profile is one outline' );
	const profile = ring[ 0 ];
	const path = p.path.filter( ( q, i, all ) => i === 0 || Math.hypot( q[ 0 ] - all[ i - 1 ][ 0 ], q[ 1 ] - all[ i - 1 ][ 1 ], q[ 2 ] - all[ i - 1 ][ 2 ] ) > 1e-6 );
	if ( path.length < 2 ) throw new SolidError( 'A sweep\'s path needs two points apart' );
	const sub = ( a, b ) => [ a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ], a[ 2 ] - b[ 2 ] ];
	const unit = a => {

		const l = Math.hypot( ...a );
		return l > 1e-12 ? a.map( c => c / l ) : null;

	};
	const cross = ( a, b ) => [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ];
	const dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];
	const dirs = path.slice( 1 ).map( ( q, i ) => unit( sub( q, path[ i ] ) ) );
	// Across each segment: level (right of the path), and up square to it.
	const frame = d => {

		const right = unit( cross( d, [ 0, 0, 1 ] ) ) ?? [ 1, 0, 0 ];
		return { right, up: cross( right, d ) };

	};
	const frames = dirs.map( frame );
	const verts = [];
	const n = profile.length;
	for ( let i = 0; i < path.length; i ++ ) {

		// At a bend: the mitre plane, halfway between the segments' frames, stretched to meet both.
		const a = frames[ Math.max( 0, i - 1 ) ], b = frames[ Math.min( frames.length - 1, i ) ];
		const right = unit( [ a.right[ 0 ] + b.right[ 0 ], a.right[ 1 ] + b.right[ 1 ], a.right[ 2 ] + b.right[ 2 ] ] ) ?? b.right;
		const up = unit( [ a.up[ 0 ] + b.up[ 0 ], a.up[ 1 ] + b.up[ 1 ], a.up[ 2 ] + b.up[ 2 ] ] ) ?? b.up;
		const sr = 1 / Math.max( 0.2, dot( right, a.right ) ), su = 1 / Math.max( 0.2, dot( up, a.up ) );
		for ( const [ x, y ] of profile ) verts.push( ...[ 0, 1, 2 ].map( k => path[ i ][ k ] + right[ k ] * x * sr + up[ k ] * y * su ) );

	}

	const tris = [];
	for ( let i = 0; i + 1 < path.length; i ++ ) for ( let j = 0; j < n; j ++ ) {

		const a = i * n + j, b = i * n + ( j + 1 ) % n, c = a + n, d = b + n;
		tris.push( a, d, b, a, c, d );

	}

	// The ends: the profile triangulated, facing back along the path at the start, on at the end.
	const caps = wasm.triangulate( [ profile ] );
	const last = ( path.length - 1 ) * n;
	for ( const [ a, b, c ] of caps ) tris.push( a, b, c, last + a, last + c, last + b );
	const mesh = new Mesh( { numProp: 3, vertProperties: new Float32Array( verts ), triVerts: new Uint32Array( tris ) } );
	mesh.merge();
	const solid = t( new Manifold( mesh ) );
	if ( solid.status() !== 'NoError' || ! ( solid.volume() > 0 ) ) throw new SolidError( `The sweep folds over itself: ease its bends or make the profile smaller` );
	return solid;

}

// What's shown and read: positions in the item's own scene frame (x = u, y = w, z = -v, as a
// pivot's children are), triangle indices, and the figures.
export function meshOf( solid ) {

	const mesh = solid.getMesh();
	const { numProp, vertProperties, triVerts } = mesh;
	const count = vertProperties.length / numProp;
	const positions = new Float32Array( count * 3 );
	for ( let i = 0; i < count; i ++ ) {

		positions[ i * 3 ] = vertProperties[ i * numProp ];
		positions[ i * 3 + 1 ] = vertProperties[ i * numProp + 2 ];
		positions[ i * 3 + 2 ] = - vertProperties[ i * numProp + 1 ];

	}

	return { positions, index: new Uint32Array( triVerts ) };

}

export function figuresOf( solid ) {

	const box = solid.boundingBox();
	return {
		volume: solid.volume(),
		area: solid.surfaceArea(),
		size: [ 0, 1, 2 ].map( k => box.max[ k ] - box.min[ k ] ),
		min: box.min,
		max: box.max,
	};

}

// The lines to snap to, in the item's own frame ([ u, v, w ] points): its sharp edges, where the
// faces either side of them meet at more than `crease` degrees.
export function edgesOf( solid, crease = 25 ) {

	const { vertProperties, triVerts, numProp } = solid.getMesh();
	const p = i => [ vertProperties[ i * numProp ], vertProperties[ i * numProp + 1 ], vertProperties[ i * numProp + 2 ] ];
	const normals = [];
	for ( let t = 0; t < triVerts.length; t += 3 ) {

		const [ a, b, c ] = [ p( triVerts[ t ] ), p( triVerts[ t + 1 ] ), p( triVerts[ t + 2 ] ) ];
		const u = [ b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ], v = [ c[ 0 ] - a[ 0 ], c[ 1 ] - a[ 1 ], c[ 2 ] - a[ 2 ] ];
		const n = [ u[ 1 ] * v[ 2 ] - u[ 2 ] * v[ 1 ], u[ 2 ] * v[ 0 ] - u[ 0 ] * v[ 2 ], u[ 0 ] * v[ 1 ] - u[ 1 ] * v[ 0 ] ];
		const l = Math.hypot( ...n ) || 1;
		normals.push( n.map( c => c / l ) );

	}

	const cos = Math.cos( crease * Math.PI / 180 );
	const seen = new Map();
	for ( let t = 0; t < triVerts.length / 3; t ++ ) for ( let k = 0; k < 3; k ++ ) {

		const a = triVerts[ t * 3 + k ], b = triVerts[ t * 3 + ( k + 1 ) % 3 ];
		const key = a < b ? `${ a },${ b }` : `${ b },${ a }`;
		if ( ! seen.has( key ) ) seen.set( key, { a, b, faces: [ t ] } );
		else seen.get( key ).faces.push( t );

	}

	const edges = [];
	for ( const { a, b, faces } of seen.values() ) {

		if ( faces.length === 2 ) {

			const [ n0, n1 ] = faces.map( f => normals[ f ] );
			if ( n0[ 0 ] * n1[ 0 ] + n0[ 1 ] * n1[ 1 ] + n0[ 2 ] * n1[ 2 ] > cos ) continue;

		}

		edges.push( [ p( a ), p( b ) ] );

	}

	return edges;

}

// --- profiles typed ------------------------------------------------------------------------------

// A rectangle w by h as the shape draws it: in plan about the middle; standing (an elevation, a
// sweep's) about the middle across and up from 0; a revolve's out from the axis.
export function rectangleProfile( p, w, h ) {

	const shape = p?.shape ?? 'extrude';
	if ( shape === 'revolve' ) return [ [ 0, 0 ], [ w, 0 ], [ w, h ], [ 0, h ] ];
	if ( shape === 'sweep' || ( shape === 'extrude' && p?.plane === 'elevation' ) ) return [ [ - w / 2, 0 ], [ w / 2, 0 ], [ w / 2, h ], [ - w / 2, h ] ];
	return [ [ - w / 2, - h / 2 ], [ w / 2, - h / 2 ], [ w / 2, h / 2 ], [ - w / 2, h / 2 ] ];

}

export function circleProfile( p, d, sides = 48 ) {

	const r = d / 2;
	const [ cu, cv ] = p?.shape === 'revolve' ? [ r, r ] : p?.shape === 'sweep' || ( p?.shape === 'extrude' && p?.plane === 'elevation' ) ? [ 0, r ] : [ 0, 0 ];
	return Array.from( { length: sides }, ( _, i ) => [ mm( cu + r * Math.cos( 2 * Math.PI * i / sides ) ), mm( cv + r * Math.sin( 2 * Math.PI * i / sides ) ) ] );

}

// The params of a solid of about the same size made another way (the P panel's "made by" and
// "outline"): its box (figures: { min, max } in its own frame, or null for a 1 m cube) as a block
// pushed up from its footprint or through from its side, a round post as wide as it and as tall, or
// a bar of its cross-section swept along its longer side. A solid pushed up and kept pushed up keeps
// its own outline. Corners and fillets are kept; a combined solid isn't reshaped.
export function reshapeSolid( p, shape, figures = null, plane = 'plan' ) {

	const n = normaliseSolid( p );
	if ( n.shape === 'combine' || ! SOLID_SHAPES.includes( shape ) || shape === 'combine' ) return {};
	const min = figures?.min ?? [ - 0.5, - 0.5, 0 ];
	const max = figures?.max ?? [ 0.5, 0.5, 1 ];
	const [ sx, sy, sz ] = [ 0, 1, 2 ].map( i => mm( Math.max( LEAST, max[ i ] - min[ i ] ) ) );
	const [ cx, cy ] = [ 0, 1 ].map( i => mm( ( min[ i ] + max[ i ] ) / 2 ) );
	const box = ( x0, y0, x1, y1 ) => [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ].map( q => q.map( mm ) );
	if ( shape === 'revolve' ) {

		const r = Math.max( sx, sy ) / 2;
		return { shape, profile: box( 0, 0, r, sz ), angle: 360 };

	}

	if ( shape === 'sweep' ) {

		// Along its longer side, from one end to the other, its cross-section the other two sides.
		const along = sx >= sy;
		const [ length, across ] = along ? [ sx, sy ] : [ sy, sx ];
		const path = along ? [ [ cx - length / 2, cy, 0 ], [ cx + length / 2, cy, 0 ] ] : [ [ cx, cy - length / 2, 0 ], [ cx, cy + length / 2, 0 ] ];
		return { shape, profile: box( - across / 2, 0, across / 2, sz ), path: path.map( q => q.map( mm ) ) };

	}

	if ( plane === 'elevation' ) return { shape, plane, profile: box( cx - sx / 2, 0, cx + sx / 2, sz ), height: sy };
	if ( n.shape === 'extrude' && n.plane === 'plan' ) return { shape, plane };
	return { shape, plane: 'plan', profile: box( cx - sx / 2, cy - sy / 2, cx + sx / 2, cy + sy / 2 ), height: sz };

}

// A profile typed: "2 x 1" (a rectangle), "⌀0.6" or "d 0.6" (a circle), or points
// "u, v; u, v; ...". Lengths through `length` (units.js parseLength: "600 mm", 2' 6"). null if it
// isn't one.
export function parseProfile( text, p, length = Number ) {

	const t = String( text ?? '' ).trim();
	const read = s => {

		const v = length( s.trim() );
		return Number.isFinite( v ) ? v : null;

	};
	const circle = t.match( /^(?:⌀|ø|dia\.?|d)\s*(.+)$/i );
	if ( circle ) {

		const d = read( circle[ 1 ] );
		return d > 0 ? circleProfile( p, d ) : null;

	}

	const rect = t.split( /\s*[x×]\s*/i );
	if ( rect.length === 2 && ! t.includes( ',' ) && ! t.includes( ';' ) ) {

		const [ w, h ] = rect.map( read );
		return w > 0 && h > 0 ? rectangleProfile( p, w, h ) : null;

	}

	const points = t.split( ';' ).map( q => q.split( ',' ).map( read ) );
	if ( points.length < 3 || points.some( q => q.length !== 2 || q.some( v => v === null ) ) ) return null;
	return Math.abs( signedArea2( points ) ) > 1e-8 ? points : null;

}

// A path typed: "u, v, w; u, v, w; ..." (w may be left out: 0). null if it isn't one.
export function parsePath( text, length = Number ) {

	const points = String( text ?? '' ).trim().split( ';' ).map( q => q.split( ',' ).map( s => length( s.trim() ) ) );
	if ( points.length < 2 || points.some( q => q.length < 2 || q.length > 3 || q.some( v => ! Number.isFinite( v ) ) ) ) return null;
	return points.map( q => [ q[ 0 ], q[ 1 ], q[ 2 ] ?? 0 ] );

}

export const pointsText = points => points.map( q => q.map( v => String( mm( v ) ) ).join( ', ' ) ).join( '; ' );
