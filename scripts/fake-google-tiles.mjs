// A stand-in for Google's Photorealistic 3D Tiles for the UI tests, which can't reach Google: the
// page's requests to tile.googleapis.com answered with a small tileset of our own, so the editor's
// real tiles path runs (3d-tiles-renderer with Google's auth, fade, reorientation and the twin's own
// shader changes). A 400 m square of flat ground at the site point (its ellipsoid height 0, so level
// 0 in the editor), in two levels of detail: a coarse root tile (a darker checker of 20 m squares)
// replaced close up by four finer tiles (5 m squares), unlit like Google's, so tiles load, swap and
// come back from the cache as they do on the real map.
//
// routeFakeGoogleTiles( page, { lat, lon } ): degrees, the site the editor opens at (?at=lat,lon).
// Returns { asked }: the tile requests answered.

const A = 6378137;
const F = 1 / 298.257223563;
const E2 = F * ( 2 - F );
const HALF = 200;

// ENU at (lat, lon, 0) to ECEF, as a 4x4 column-major matrix (a tile's transform).
function enuToEcef( lat, lon ) {

	const [ phi, lam ] = [ lat * Math.PI / 180, lon * Math.PI / 180 ];
	const [ sp, cp, sl, cl ] = [ Math.sin( phi ), Math.cos( phi ), Math.sin( lam ), Math.cos( lam ) ];
	const n = A / Math.sqrt( 1 - E2 * sp * sp );
	const origin = [ n * cp * cl, n * cp * sl, n * ( 1 - E2 ) * sp ];
	const east = [ - sl, cl, 0 ];
	const north = [ - sp * cl, - sp * sl, cp ];
	const up = [ cp * cl, cp * sl, sp ];
	return [ ...east, 0, ...north, 0, ...up, 0, ...origin, 1 ];

}

// A square of ground, east e0..e1, north n0..n1, in `cells` x `cells` quads chequered every `square`
// metres, as a GLB (glTF y-up: ( east, up, -north )), unlit.
function groundGlb( e0, n0, e1, n1, cells, square, [ light, dark ] ) {

	const positions = [];
	const colours = [];
	const indices = [];
	const step = ( e1 - e0 ) / cells;
	for ( let i = 0; i < cells; i ++ ) for ( let j = 0; j < cells; j ++ ) {

		const [ a, b ] = [ e0 + i * step, n0 + j * step ];
		const c = ( Math.floor( ( a + step / 2 ) / square ) + Math.floor( ( b + step / 2 ) / square ) ) % 2 === 0 ? light : dark;
		const base = positions.length / 3;
		for ( const [ e, n ] of [ [ a, b ], [ a + step, b ], [ a + step, b + step ], [ a, b + step ] ] ) {

			positions.push( e, 0, - n );
			colours.push( ...c );

		}

		indices.push( base, base + 1, base + 2, base, base + 2, base + 3 );

	}

	const pos = Buffer.from( new Float32Array( positions ).buffer );
	const col = Buffer.from( new Float32Array( colours ).buffer );
	const idx = Buffer.from( new Uint32Array( indices ).buffer );
	const bin = Buffer.concat( [ pos, col, idx ] );
	const json = {
		asset: { version: '2.0' },
		extensionsUsed: [ 'KHR_materials_unlit' ],
		scene: 0,
		scenes: [ { nodes: [ 0 ] } ],
		nodes: [ { mesh: 0 } ],
		meshes: [ { primitives: [ { attributes: { POSITION: 0, COLOR_0: 1 }, indices: 2, material: 0 } ] } ],
		materials: [ { pbrMetallicRoughness: { baseColorFactor: [ 1, 1, 1, 1 ], metallicFactor: 0, roughnessFactor: 1 }, extensions: { KHR_materials_unlit: {} } } ],
		buffers: [ { byteLength: bin.length } ],
		bufferViews: [
			{ buffer: 0, byteOffset: 0, byteLength: pos.length, target: 34962 },
			{ buffer: 0, byteOffset: pos.length, byteLength: col.length, target: 34962 },
			{ buffer: 0, byteOffset: pos.length + col.length, byteLength: idx.length, target: 34963 },
		],
		accessors: [
			{ bufferView: 0, componentType: 5126, count: positions.length / 3, type: 'VEC3', min: [ e0, 0, - n1 ], max: [ e1, 0, - n0 ] },
			{ bufferView: 1, componentType: 5126, count: colours.length / 3, type: 'VEC3' },
			{ bufferView: 2, componentType: 5125, count: indices.length, type: 'SCALAR' },
		],
	};
	const pad = ( buffer, fill ) => Buffer.concat( [ buffer, Buffer.alloc( ( 4 - buffer.length % 4 ) % 4, fill ) ] );
	const jsonChunk = pad( Buffer.from( JSON.stringify( json ) ), 0x20 );
	const binChunk = pad( bin, 0 );
	const header = Buffer.alloc( 12 );
	header.writeUInt32LE( 0x46546c67, 0 );
	header.writeUInt32LE( 2, 4 );
	header.writeUInt32LE( 12 + 8 + jsonChunk.length + 8 + binChunk.length, 8 );
	const chunk = ( data, type ) => {

		const head = Buffer.alloc( 8 );
		head.writeUInt32LE( data.length, 0 );
		head.writeUInt32LE( type, 4 );
		return Buffer.concat( [ head, data ] );

	};
	return Buffer.concat( [ header, chunk( jsonChunk, 0x4e4f534a ), chunk( binChunk, 0x004e4942 ) ] );

}

const box = ( e, n, half ) => [ e, n, 0, half, 0, 0, 0, half, 0, 0, 0, 5 ];
const GREEN = [ [ 0.42, 0.55, 0.32 ], [ 0.36, 0.47, 0.28 ] ];
const COARSE = [ [ 0.33, 0.42, 0.26 ], [ 0.28, 0.36, 0.22 ] ];
const QUARTERS = [ [ - 1, - 1 ], [ 1, - 1 ], [ - 1, 1 ], [ 1, 1 ] ];

export async function routeFakeGoogleTiles( page, { lat, lon } ) {

	const asked = [];
	const files = new Map();
	files.set( 'coarse.glb', groundGlb( - HALF, - HALF, HALF, HALF, 20, 20, COARSE ) );
	QUARTERS.forEach( ( [ x, y ], i ) => files.set( `fine-${ i }.glb`, groundGlb( x < 0 ? - HALF : 0, y < 0 ? - HALF : 0, x < 0 ? 0 : HALF, y < 0 ? 0 : HALF, 40, 5, GREEN ) ) );
	const tileset = {
		asset: { version: '1.0', copyright: 'Test stand-in' },
		geometricError: 2000,
		root: {
			transform: enuToEcef( lat, lon ),
			boundingVolume: { box: box( 0, 0, HALF ) },
			geometricError: 8,
			refine: 'REPLACE',
			content: { uri: 'fake/coarse.glb?session=test-session' },
			children: QUARTERS.map( ( [ x, y ], i ) => ( {
				boundingVolume: { box: box( x * HALF / 2, y * HALF / 2, HALF / 2 ) },
				geometricError: 0,
				content: { uri: `fake/fine-${ i }.glb?session=test-session` },
			} ) ),
		},
	};
	await page.route( /^https:\/\/tile\.googleapis\.com\//, route => {

		const url = new URL( route.request().url() );
		asked.push( url.pathname );
		if ( url.pathname.endsWith( '/root.json' ) ) return route.fulfill( { contentType: 'application/json', body: JSON.stringify( tileset ) } );
		const file = files.get( url.pathname.split( '/' ).pop() );
		return file ? route.fulfill( { contentType: 'model/gltf-binary', body: file } ) : route.fulfill( { status: 404, body: '' } );

	} );
	return { asked };

}
