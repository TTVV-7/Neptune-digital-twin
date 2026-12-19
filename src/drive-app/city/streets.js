import { BufferAttribute, BufferGeometry, CanvasTexture, Mesh, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

// Painted crossings: white stripes across a street wherever OpenStreetMap maps a pedestrian crossing
// on it (scripts/make-crossings.py, <city>.crossings.json), as wide as the street, at its lift (as
// build.js's LIFT) a little over the asphalt. One mesh for the city.

const LIFT = { minor: 0.18, major: 0.24 };
const BAR = 0.5, GAP = 0.55, DEPTH = 3.2;

export async function loadCrossings( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.crossings.json' ) );
		return res.ok ? await res.json() : [];

	} catch {

		return [];

	}

}

// Whether a point (east, north) is on the pavement: a 6 m grid of walks.bin's triangles.
export function walkTest( data ) {

	if ( ! data ) return null;
	const [ count, triangles ] = data;
	const xy = data.subarray( 2, 2 + count * 2 );
	const tris = data.subarray( 2 + count * 2, 2 + count * 2 + triangles * 3 );
	const cells = new Map();
	const C = 6;
	for ( let t = 0; t < triangles; t ++ ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( let k = 0; k < 3; k ++ ) {

			const i = tris[ t * 3 + k ], x = xy[ i * 2 ] / 10, y = xy[ i * 2 + 1 ] / 10;
			x0 = Math.min( x0, x ); y0 = Math.min( y0, y ); x1 = Math.max( x1, x ); y1 = Math.max( y1, y );

		}

		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) {

			const key = cx * 100003 + cy;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( t );

		}

	}

	return ( e, n ) => {

		const list = cells.get( Math.floor( e / C ) * 100003 + Math.floor( n / C ) );
		if ( ! list ) return false;
		for ( const t of list ) {

			const p = [ 0, 1, 2 ].map( k => tris[ t * 3 + k ] );
			const [ ax, ay, bx, by, cx, cy ] = p.flatMap( i => [ xy[ i * 2 ] / 10, xy[ i * 2 + 1 ] / 10 ] );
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
export function buildCrossings( crossings, at, { onWalk = null } = {} ) {

	const position = [];
	const put = ( e, n, y ) => position.push( - e, y, n );
	for ( const [ x10, y10, h10, w10 ] of crossings ) {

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
		const bars = Math.max( 2, Math.floor( ( hi - lo + GAP ) / ( BAR + GAP ) ) );
		const start = ( lo + hi ) / 2 - ( bars * ( BAR + GAP ) - GAP ) / 2;
		for ( let k = 0; k < bars; k ++ ) {

			const c0 = start + k * ( BAR + GAP ), c1 = c0 + BAR;
			const corner = ( c, d ) => {

				const pe = e + ax * c + dx * d, pn = n + ay * c + dy * d;
				return [ pe, pn, at( pe, pn ) + lift ];

			};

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
const WALK_TOP = 0.36, CURB_FOOT = 0.12;

export async function loadWalks( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.walks.bin' ) );
		return res.ok ? new Int32Array( await res.arrayBuffer() ) : null;

	} catch {

		return null;

	}

}

function slabTexture() {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = 256;
	const ctx = canvas.getContext( '2d' );
	ctx.fillStyle = '#c9c5bb';
	ctx.fillRect( 0, 0, 256, 256 );
	// A little mottling, then the joints of 4 slabs.
	for ( let i = 0; i < 900; i ++ ) {

		const v = 185 + Math.floor( Math.random() * 30 );
		ctx.fillStyle = `rgba(${ v },${ v - 3 },${ v - 10 },0.35)`;
		ctx.fillRect( Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 5 );

	}

	ctx.fillStyle = 'rgba(90,88,82,0.55)';
	for ( const k of [ 0, 128 ] ) {

		ctx.fillRect( k, 0, 2, 256 );
		ctx.fillRect( 0, k, 256, 2 );

	}

	return canvas;

}

// `skip( east, north )` leaves out pavement where something else has its own (the Gastown block).
export function buildWalks( data, at, { skip = () => false } = {} ) {

	const [ count, triangles ] = data;
	const xy = data.subarray( 2, 2 + count * 2 );
	const tris = data.subarray( 2 + count * 2, 2 + count * 2 + triangles * 3 );
	const e = i => xy[ i * 2 ] / 10, n = i => xy[ i * 2 + 1 ] / 10;
	const ground = new Float32Array( count );
	for ( let i = 0; i < count; i ++ ) ground[ i ] = at( e( i ), n( i ) );
	const top = [], uv = [], curb = [];
	const edges = new Map();
	for ( let t = 0; t < triangles; t ++ ) {

		const a = tris[ t * 3 ], b = tris[ t * 3 + 1 ], c = tris[ t * 3 + 2 ];
		if ( skip( ( e( a ) + e( b ) + e( c ) ) / 3, ( n( a ) + n( b ) + n( c ) ) / 3 ) ) continue;
		for ( const i of [ a, b, c ] ) {

			top.push( - e( i ), ground[ i ] + WALK_TOP, n( i ) );
			uv.push( e( i ) / 3, n( i ) / 3 );

		}

		for ( const [ p, q ] of [ [ a, b ], [ b, c ], [ c, a ] ] ) {

			const key = p < q ? p * 4194304 + q : q * 4194304 + p;
			edges.set( key, edges.has( key ) ? null : [ p, q ] );

		}

	}

	// The curbs: edges only one triangle has.
	for ( const edge of edges.values() ) {

		if ( ! edge ) continue;
		const [ p, q ] = edge;
		const up = i => [ - e( i ), ground[ i ] + WALK_TOP, n( i ) ], down = i => [ - e( i ), ground[ i ] + CURB_FOOT, n( i ) ];
		curb.push( ...up( p ), ...down( p ), ...down( q ), ...up( p ), ...down( q ), ...up( q ) );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( top ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	geometry.computeVertexNormals();
	const texture = new CanvasTexture( slabTexture() );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	const walks = new Mesh( geometry, new MeshLambertMaterial( { map: texture, side: 2 } ) );
	walks.name = 'sidewalks';
	const faces = new BufferGeometry();
	faces.setAttribute( 'position', new BufferAttribute( new Float32Array( curb ), 3 ) );
	faces.computeVertexNormals();
	const curbs = new Mesh( faces, new MeshLambertMaterial( { color: 0xb9b5ab, side: 2 } ) );
	curbs.name = 'curbs';
	return { walks, curbs };

}
