import { BufferAttribute, BufferGeometry, Mesh, MeshLambertMaterial } from 'three';
import { walkMaterial } from './ground-materials.js';
import { NEWEST } from '../fetch-again.js';

// Painted crossings: white stripes across a street wherever OpenStreetMap maps a pedestrian crossing
// on it (scripts/make-crossings.py, <city>.crossings.json), as wide as the street, at its lift (as
// build.js's LIFT) a little over the asphalt. One mesh for the city.

const LIFT = { minor: 0.18, major: 0.24 };
const BAR = 0.5, GAP = 0.55, DEPTH = 3.2;

export async function loadCrossings( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.crossings.json' ), NEWEST );
		return res.ok ? await res.json() : [];

	} catch {

		return [];

	}

}

// Whether a point (east, north) is on the pavement: a 6 m grid of walks.bin's triangles, made once
// for a city however many builders ask for it.
const walkTests = new WeakMap();
export function walkTest( data ) {

	if ( ! data ) return null;
	// (A built place's: pavement.js's own test.)
	if ( typeof data === 'function' ) return data;
	if ( ! walkTests.has( data ) ) walkTests.set( data, makeWalkTest( data ) );
	return walkTests.get( data );

}

function makeWalkTest( data ) {

	const [ count, triangles ] = data;
	const xy = data.subarray( 2, 2 + count * 2 );
	const tris = data.subarray( 2 + count * 2, 2 + count * 2 + triangles * 3 );
	const C = 6;
	// The squares each triangle's box touches; counted first, then filled in, so each square's
	// triangles are a run of one list.
	const cells = new Map();
	const over = ( t, see ) => {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let k = 0; k < 3; k ++ ) {

			const i = tris[ t * 3 + k ], x = xy[ i * 2 ] / 10, y = xy[ i * 2 + 1 ] / 10;
			x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y );

		}

		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) see( cx * 100003 + cy );

	};
	let total = 0;
	for ( let t = 0; t < triangles; t ++ ) over( t, key => { total ++; const c = cells.get( key ); if ( c ) c[ 1 ] ++; else cells.set( key, [ 0, 1 ] ); } );
	let start = 0;
	for ( const c of cells.values() ) { const n = c[ 1 ]; c[ 0 ] = c[ 1 ] = start; start += n; }
	const list = new Uint32Array( total );
	for ( let t = 0; t < triangles; t ++ ) over( t, key => { list[ cells.get( key )[ 1 ] ++ ] = t; } );

	return ( e, n ) => {

		const cell = cells.get( Math.floor( e / C ) * 100003 + Math.floor( n / C ) );
		if ( ! cell ) return false;
		for ( let j = cell[ 0 ]; j < cell[ 1 ]; j ++ ) {

			const t = list[ j ] * 3, a = tris[ t ] * 2, b = tris[ t + 1 ] * 2, c = tris[ t + 2 ] * 2;
			const ax = xy[ a ] / 10, ay = xy[ a + 1 ] / 10, bx = xy[ b ] / 10, by = xy[ b + 1 ] / 10, cx = xy[ c ] / 10, cy = xy[ c + 1 ] / 10;
			const d1 = ( e - bx ) * ( ay - by ) - ( ax - bx ) * ( n - by );
			const d2 = ( e - cx ) * ( by - cy ) - ( bx - cx ) * ( n - cy );
			const d3 = ( e - ax ) * ( cy - ay ) - ( cx - ax ) * ( n - ay );
			if ( ! ( ( d1 < 0 || d2 < 0 || d3 < 0 ) && ( d1 > 0 || d2 > 0 || d3 > 0 ) ) ) return true;

		}

		return false;

	};

}

// `onWalk( east, north )` (walkTest's) stretches each crossing kerb to kerb where the pavement is
// mapped, since the street between the kerbs is often wider than its centre line's width.
export function buildCrossings( crossings, at, { onWalk = null, onStreet = null } = {} ) {

	// (Painted already, as the streets were laid: build.js.)
	if ( crossings.painted ) crossings = [];
	const position = [];
	const put = ( e, n, y ) => position.push( - e, y, n );
	for ( const [ x10, y10, h10, w10, , style = 0 ] of crossings ) {

		const e = x10 / 10, n = y10 / 10, width = w10 / 10;
		const h = h10 / 10 * Math.PI / 180;
		// Along the street (dx, dy) and across it (ax, ay), east and north.
		const dx = Math.sin( h ), dy = Math.cos( h ), ax = dy, ay = - dx;
		// Over the higher street where two meet (a junction's crossing can lie on either).
		const lift = Math.max( LIFT.major, LIFT.minor ) + 0.03;
		// How far each side reaches: to the kerb if there's one within 12 m, else the street's half width.
		const reach = sign => {

			if ( onWalk ) for ( let c = 0.5; c < 12; c += 0.25 ) {

				if ( onWalk( e + ax * c * sign, n + ay * c * sign ) ) return Math.max( c - 0.3, width / 2 - 0.4 );

			}

			return width / 2 - 0.4;

		};

		const lo = - reach( - 1 ), hi = reach( 1 );
		const corner = ( c, d ) => {

			const pe = e + ax * c + dx * d, pn = n + ay * c + dy * d;
			return [ pe, pn, at( pe, pn ) + lift ];

		};
		// A crossing's paint is on the road only: none of it on a sidewalk or past the street's edge.
		const painted = ( c0, c1 ) => [ c0, ( c0 + c1 ) / 2, c1 ].every( c => {

			const pe = e + ax * c, pn = n + ay * c;
			return ! onWalk?.( pe, pn ) && ( ! onStreet || onStreet( pe, pn, 0.15 ) );

		} );

		if ( style ) {

			// Two lines across the street, the crossing between them: unbroken, or (2) dotted.
			const step = style === 2 ? 0.9 : 2, on = style === 2 ? 0.45 : step;
			for ( const d of [ - DEPTH / 2, DEPTH / 2 - 0.2 ] ) for ( let c = lo; c < hi - 0.1; c += step ) {

				const c1 = Math.min( hi, c + on );
				if ( ! painted( c, c1 ) ) continue;
				const p = [ corner( c, d ), corner( c1, d ), corner( c1, d + 0.2 ), corner( c, d + 0.2 ) ];
				for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) put( ...p[ i ] );

			}

			continue;

		}

		const bars = Math.max( 2, Math.floor( ( hi - lo + GAP ) / ( BAR + GAP ) ) );
		const start = ( lo + hi ) / 2 - ( bars * ( BAR + GAP ) - GAP ) / 2;
		for ( let k = 0; k < bars; k ++ ) {

			const c0 = start + k * ( BAR + GAP ), c1 = c0 + BAR;
			if ( ! painted( c0, c1 ) ) continue;
			const p = [ corner( c0, - DEPTH / 2 ), corner( c1, - DEPTH / 2 ), corner( c1, DEPTH / 2 ), corner( c0, DEPTH / 2 ) ];
			for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) put( ...p[ i ] );

		}

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.computeVertexNormals();
	const mesh = new Mesh( geometry, new MeshLambertMaterial( { color: 0xeeeeea, side: 2, polygonOffset: true, polygonOffsetFactor: - 2 } ) );
	mesh.name = 'crossings';
	return mesh;

}

// Sidewalks with curbs (scripts/make-walks.py, <city>.walks.bin): the pavement each side of the
// streets, cut round every junction, a curb's height above the road, its slabs' joints drawn, and a
// curb face down to the road along every edge. Replaces build.js's flat strips when it loads.
const WALK_TOP = 0.36, CURB_FOOT = 0.12, BACK = 1.1;

export async function loadWalks( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.walks.bin' ), NEWEST );
		return res.ok ? new Int32Array( await res.arrayBuffer() ) : null;

	} catch {

		return null;

	}

}

// How each triangle of the pavement lies to the kerb it runs along: m along that kerb (counted on from edge to
// edge, so the slabs' joints run square to the street and carry on round a bend) and m in from it. Returns a
// function: ( triangle's three points, its middle, its own kerb's edges ) => [ along, in ] for each of the three.
// edges: [ x0, y0, x1, y1, outward x, outward y, whether a street's on that side ].
export function kerbFrames( edges ) {

	const CELL = 8, FAR = 9, starts = new Map(), from = new Float64Array( edges.length ).fill( - 1 ), name = ( x, y ) => Math.round( x * 10 ) * 1048576 + Math.round( y * 10 );
	// (Each one run the same way round, the pavement on the same hand.)
	const lines = edges.map( ( [ x0, y0, x1, y1, nx, ny, street ] ) => {

		const turned = ( x1 - x0 ) * - ny + ( y1 - y0 ) * nx < 0, [ ax, ay, bx, by ] = turned ? [ x1, y1, x0, y0 ] : [ x0, y0, x1, y1 ], long = Math.hypot( bx - ax, by - ay ) || 1e-6;
		return { ax, ay, bx, by, long, dx: ( bx - ax ) / long, dy: ( by - ay ) / long, nx, ny, street };

	} );
	lines.forEach( ( l, i ) => starts.set( name( l.ax, l.ay ), i ) );
	const follow = i => { for ( let sum = 0; i !== undefined && from[ i ] < 0; i = starts.get( name( lines[ i ].bx, lines[ i ].by ) ) ) { from[ i ] = sum; sum += lines[ i ].long; } };
	const ends = new Set( lines.map( l => name( l.bx, l.by ) ) );
	lines.forEach( ( l, i ) => { if ( ! ends.has( name( l.ax, l.ay ) ) ) follow( i ); } );
	lines.forEach( ( l, i ) => follow( i ) );
	const cells = new Map();
	lines.forEach( ( l, i ) => {

		if ( l.long < 1.5 ) return;
		let last = null;
		for ( let s = 0, n = Math.ceil( l.long / 4 ); s <= n; s ++ ) {

			const key = Math.floor( ( l.ax + ( l.bx - l.ax ) * s / n ) / CELL ) * 100003 + Math.floor( ( l.ay + ( l.by - l.ay ) * s / n ) / CELL );
			if ( key === last ) continue;
			last = key;
			const cell = cells.get( key );
			if ( cell ) cell.push( i ); else cells.set( key, [ i ] );

		}

	} );
	const off = ( l, x, y ) => { const t = Math.max( 0, Math.min( l.long, ( x - l.ax ) * l.dx + ( y - l.ay ) * l.dy ) ); return Math.hypot( x - l.ax - l.dx * t, y - l.ay - l.dy * t ); };
	return ( points, mx, my, own = [] ) => {

		let best = null, score = Infinity;
		// (A street's kerb before a back edge, and its own before a neighbour's.)
		const see = ( i, d ) => { const s = d + ( lines[ i ].street ? 0 : 20 ); if ( s < score ) { score = s; best = i; } };
		for ( const i of own ) see( i, - lines[ i ].long / 1000 );
		if ( best === null || ! lines[ best ].street ) {

			const cx = Math.floor( mx / CELL ), cy = Math.floor( my / CELL );
			for ( let x = cx - 1; x <= cx + 1; x ++ ) for ( let y = cy - 1; y <= cy + 1; y ++ ) for ( const i of cells.get( x * 100003 + y ) ?? [] ) { const d = off( lines[ i ], mx, my ); if ( d < FAR ) see( i, d ); }

		}
		if ( best === null ) return points.map( ( [ x, y ] ) => [ x, 1 + ( ( y % 4096 ) + 4096 ) % 4096 ] );
		const l = lines[ best ], at = points.map( ( [ x, y ] ) => [ from[ best ] + ( x - l.ax ) * l.dx + ( y - l.ay ) * l.dy, ( l.ax - x ) * l.nx + ( l.ay - y ) * l.ny ] );
		// (Where it isn't a street's kerb there's no kerbstone; nor past a corner, where it'd lie outside the line.)
		if ( ! l.street || at.some( a => a[ 1 ] < - 0.03 ) ) for ( const a of at ) a[ 1 ] = Math.max( 0.2, a[ 1 ] );
		else for ( const a of at ) a[ 1 ] = Math.max( 0, a[ 1 ] );
		return at;

	};

}

// `skip( east, north )` leaves out pavement where something else has its own (the Gastown block).
// onStreet( east, north, pad ): whether a street's there, for which edges have a kerb.
export function buildWalks( data, at, { skip = () => false, onStreet = () => true } = {} ) {

	const [ count, triangles ] = data;
	const xy = data.subarray( 2, 2 + count * 2 );
	const tris = data.subarray( 2 + count * 2, 2 + count * 2 + triangles * 3 );
	const e = i => xy[ i * 2 ] / 10, n = i => xy[ i * 2 + 1 ] / 10;
	const ground = new Float32Array( count );
	for ( let i = 0; i < count; i ++ ) ground[ i ] = at( e( i ), n( i ) );
	const kept = [], curb = [], gutter = [], backs = [];
	const edges = new Map();
	for ( let t = 0; t < triangles; t ++ ) {

		const a = tris[ t * 3 ], b = tris[ t * 3 + 1 ], c = tris[ t * 3 + 2 ];
		if ( skip( ( e( a ) + e( b ) + e( c ) ) / 3, ( n( a ) + n( b ) + n( c ) ) / 3 ) ) continue;
		// (Turned so its top's its front.)
		const up = ( e( b ) - e( a ) ) * ( n( c ) - n( a ) ) - ( n( b ) - n( a ) ) * ( e( c ) - e( a ) ) > 0;
		const triangle = { of: up ? [ a, b, c ] : [ a, c, b ], own: [] };
		kept.push( triangle );
		for ( const [ p, q, o ] of [ [ a, b, c ], [ b, c, a ], [ c, a, b ] ] ) {

			const key = p < q ? p * 4194304 + q : q * 4194304 + p;
			edges.set( key, edges.has( key ) ? null : [ p, q, o, triangle ] );

		}

	}

	// The curbs: edges only one triangle has.
	const lines = [];
	for ( const edge of edges.values() ) {

		if ( ! edge ) continue;
		const [ p, q, o, triangle ] = edge;
		const up = i => [ - e( i ), ground[ i ] + WALK_TOP, n( i ) ], down = i => [ - e( i ), ground[ i ] + CURB_FOOT, n( i ) ];
		const dx = e( q ) - e( p ), dy = n( q ) - n( p ), len = Math.hypot( dx, dy );
		if ( len < 0.01 ) { curb.push( ...up( p ), ...down( p ), ...down( q ), ...up( p ), ...down( q ), ...up( q ) ); continue; }
		let nx = dy / len, ny = - dx / len;
		if ( ( e( o ) - e( p ) ) * nx + ( n( o ) - n( p ) ) * ny > 0 ) { nx = - nx; ny = - ny; }
		triangle.own.push( lines.length );
		const street = !! onStreet( ( e( p ) + e( q ) ) / 2 + nx * 1.2, ( n( p ) + n( q ) ) / 2 + ny * 1.2, 0.5 );
		lines.push( [ e( p ), n( p ), e( q ), n( q ), nx, ny, street ] );
		// (Its back edge has no kerb: the paving runs on down to the ground behind it.)
		if ( ! street ) { backs.push( [ p, q, nx, ny ] ); continue; }
		curb.push( ...up( p ), ...down( p ), ...down( q ), ...up( p ), ...down( q ), ...up( q ) );
		// The gutter: a concrete strip along the kerb's foot, out from the sidewalk.
		if ( len < 0.4 ) continue;
		const out = ( i, far ) => [ - ( e( i ) + nx * far ), ground[ i ] + CURB_FOOT + 0.012, n( i ) + ny * far ];
		gutter.push( ...out( p, 0 ), ...out( p, 0.38 ), ...out( q, 0.38 ), ...out( p, 0 ), ...out( q, 0.38 ), ...out( q, 0 ) );

	}

	const frame = kerbFrames( lines ), pieces = kept.map( ( { of, own } ) => ( { own, points: of.map( i => [ e( i ), n( i ), ground[ i ] + WALK_TOP ] ) } ) );
	for ( const [ p, q, nx, ny ] of backs ) {

		const a = [ e( p ), n( p ), ground[ p ] + WALK_TOP ], b = [ e( q ), n( q ), ground[ q ] + WALK_TOP ], c = [ b[ 0 ] + nx * BACK, b[ 1 ] + ny * BACK, ground[ q ] ], d = [ a[ 0 ] + nx * BACK, a[ 1 ] + ny * BACK, ground[ p ] ];
		const turned = ( b[ 0 ] - a[ 0 ] ) * ny - ( b[ 1 ] - a[ 1 ] ) * nx < 0;
		for ( const points of [ [ a, b, c ], [ a, c, d ] ] ) pieces.push( { own: [], points: turned ? [ points[ 0 ], points[ 2 ], points[ 1 ] ] : points } );

	}
	const top = new Float32Array( pieces.length * 9 ), uv = new Float32Array( pieces.length * 6 );
	pieces.forEach( ( { points, own }, t ) => {

		const laid = frame( points, ( points[ 0 ][ 0 ] + points[ 1 ][ 0 ] + points[ 2 ][ 0 ] ) / 3, ( points[ 0 ][ 1 ] + points[ 1 ][ 1 ] + points[ 2 ][ 1 ] ) / 3, own );
		for ( let k = 0; k < 3; k ++ ) { top.set( [ - points[ k ][ 0 ], points[ k ][ 2 ], points[ k ][ 1 ] ], t * 9 + k * 3 ); uv.set( laid[ k ], t * 6 + k * 2 ); }

	} );
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( top, 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( uv, 2 ) );
	geometry.computeVertexNormals();
	// (The slope behind takes the light as the level does, or it's a dark stripe along every front.)
	{ const normal = geometry.attributes.normal; for ( let i = kept.length * 3; i < normal.count; i ++ ) normal.setXYZ( i, 0, 1, 0 ); }
	const walks = new Mesh( geometry, walkMaterial( 0 ) );
	walks.name = 'sidewalks';
	const faces = new BufferGeometry();
	faces.setAttribute( 'position', new BufferAttribute( new Float32Array( curb ), 3 ) );
	faces.computeVertexNormals();
	const curbs = new Mesh( faces, new MeshLambertMaterial( { color: 0x928e85, side: 2 } ) );
	curbs.name = 'curbs';
	const strips = new BufferGeometry();
	strips.setAttribute( 'position', new BufferAttribute( new Float32Array( gutter ), 3 ) );
	strips.computeVertexNormals();
	const gutters = new Mesh( strips, new MeshLambertMaterial( { color: 0x7c7a74, side: 2, polygonOffset: true, polygonOffsetFactor: - 3, polygonOffsetUnits: - 3 } ) );
	gutters.name = 'gutters';
	gutters.receiveShadow = true;
	return { walks, curbs, gutters };

}
