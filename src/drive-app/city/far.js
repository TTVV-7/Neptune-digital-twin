import { BufferAttribute, BufferGeometry, Color, Mesh, MeshStandardMaterial, ShaderChunk, Vector2 } from 'three';
import { AIR_COLOUR, CLOSED } from './haze.js';
import * as SPACE from './land-cover.js';
import { PEAKS, peaked } from './peaks.js';
import { NEWEST } from '../fetch-again.js';
import { snowOn, whiteFrom } from './snow.js';

// The country round a city: the real mountains, hills and shores (scripts/make-far.py, the
// Copernicus DEM every 150 m) out to 30 km, so the skyline past the streets is the real one (for
// Vancouver, the North Shore mountains, snow on top in winter). Coloured by height and steepness,
// and hazed by its own distance rather than the scene's fog, which would hide it entirely: but for the
// low land, which goes into the haze as the city's far streets do, or they'd end in a pale strip with
// dark land behind it. Not solid: nothing reaches it.

export async function loadFar( cityFile ) {

	try {

		const base = cityFile.replace( /\.json$/, '' );
		const [ meta, bin ] = await Promise.all( [ fetch( `${ base }.far.json`, NEWEST ), fetch( `${ base }.far.bin`, NEWEST ) ] );
		if ( ! meta.ok || ! bin.ok ) return null;
		return { ...( await meta.json() ), heights: new Int16Array( await bin.arrayBuffer() ) };

	} catch {

		return null;

	}

}

// How far a place's ground was moved ( place.js ) at the spot of its square nearest to one ( east, north ), m: what's past it goes with that.
export function movedAt( { ground, size } ) {

	const half = size[ 0 ] / 2;
	return ( east, north ) => {

		const c = Math.min( ground.columns - 1, Math.max( 0, Math.round( ( east + half ) / ground.spacing ) ) ), r = Math.min( ground.rows - 1, Math.max( 0, Math.round( ( half - north ) / ground.spacing ) ) );
		return ground.moved[ r * ground.columns + c ];

	};

}

const R = 6371008.8;
const ELEVATION = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';

// Open water seen from space that's hardly over the sea (m) is the sea: a harbour, a reef, a wide river's mouth. A grid's
// points where it is, water all round each (a river is only coloured in, or it would be a row of puddles).
const SEA_UP = 10;
export function openSea( { columns, rows, cover, real, seaUnder } ) {

	const wet = new Uint8Array( columns * rows ), open = new Uint8Array( columns * rows );
	for ( let i = 0; i < wet.length; i ++ ) wet[ i ] = real[ i ] < seaUnder || cover?.[ i ] === SPACE.WET && real[ i ] < seaUnder + SEA_UP ? 1 : 0;
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		let all = wet[ r * columns + c ];
		for ( let dr = - 1; all && dr <= 1; dr ++ ) for ( let dc = - 1; dc <= 1; dc ++ ) all &= wet[ Math.min( rows - 1, Math.max( 0, r + dr ) ) * columns + Math.min( columns - 1, Math.max( 0, c + dc ) ) ];
		open[ r * columns + c ] = all;

	}

	return open;

}

// The same for a place built from the open map (place.js), worked out in the page: a few small
// pictures of heights (Terrarium tiles, 100 to 200 m a point, a few hundred KB in all) round its
// square, moved down as the square's nearest edge was, as the squares next to it are (outskirts.js).
// data: place.js's city; decode: a picture's address to { width, data }; space: whether what grows there is
// wanted too (land-cover.js, 60 KB or so). Null where there are none.
export async function placeFar( data, { decode, space = false, reach = 30000, spacing = 200 } = {} ) {

	const { ground } = data, [ lat0, lon0 ] = data.origin, cos = data.cos ?? Math.cos( lat0 * Math.PI / 180 );
	if ( ! ground.moved || Math.abs( lat0 ) > 80 ) return null;
	const half = data.size[ 0 ] / 2, z = Math.abs( lat0 ) > 60 ? 9 : 10, across = 2 ** z;
	const tileX = lon => ( lon + 180 ) / 360 * across, tileY = lat => ( 1 - Math.asinh( Math.tan( lat * Math.PI / 180 ) ) / Math.PI ) / 2 * across;
	const lonAt = east => lon0 + east / ( R * cos ) * 180 / Math.PI, latAt = north => lat0 + north / R * 180 / Math.PI;
	const pictures = new Map(), asks = [];
	for ( let x = Math.floor( tileX( lonAt( - reach ) ) ); x <= Math.floor( tileX( lonAt( reach ) ) ); x ++ ) for ( let y = Math.floor( tileY( latAt( reach ) ) ); y <= Math.floor( tileY( latAt( - reach ) ) ); y ++ ) {

		asks.push( decode( `${ ELEVATION }/${ z }/${ ( x + across ) % across }/${ y }.png` ).then( picture => pictures.set( `${ x },${ y }`, picture ), () => {} ) );

	}

	const columns = Math.round( 2 * reach / spacing ) + 1, rows = columns;
	const seen = space ? SPACE.landCover( { columns, rows, latAt: r => latAt( reach - r * spacing ), lonAt: c => ( lonAt( - reach + c * spacing ) + 540 ) % 360 - 180 }, { detail: 16, canopy: false } ).catch( () => null ) : null;
	await Promise.all( asks );
	if ( ! pictures.size ) return null;
	const point = ( px, py ) => {

		const tx = Math.floor( px / 256 ), ty = Math.floor( py / 256 ), picture = pictures.get( `${ tx },${ ty }` );
		if ( ! picture ) return null;
		const i = ( ( py - ty * 256 ) * picture.width + px - tx * 256 ) * 4, d = picture.data, h = d[ i ] * 256 + d[ i + 1 ] + d[ i + 2 ] / 256 - 32768;
		// (Some tiles carry a row of nonsense, kilometres down.)
		return h < - 450 || h > 8900 ? null : h;

	};
	const real = ( lat, lon ) => {

		const fx = tileX( lon ) * 256 - 0.5, fy = tileY( lat ) * 256 - 0.5, x = Math.floor( fx ), y = Math.floor( fy ), ax = fx - x, ay = fy - y;
		const a = point( x, y ), b = point( x + 1, y ), c = point( x, y + 1 ), d = point( x + 1, y + 1 ), some = a ?? b ?? c ?? d;
		// (No picture there: open sea.)
		if ( some === null ) return - 1;
		return ( ( a ?? some ) * ( 1 - ax ) + ( b ?? some ) * ax ) * ( 1 - ay ) + ( ( c ?? some ) * ( 1 - ax ) + ( d ?? some ) * ax ) * ay;

	};
	// Where the town itself is under the sea's level (the Netherlands, New Orleans), low ground isn't sea.
	const sea = ( ground.kinds_names ?? [] ).indexOf( 'sea' );
	let land = 0, under = 0;
	for ( let i = 0; i < ground.heights.length; i += 7 ) if ( ground.kinds[ i ] !== sea ) { land ++; if ( ground.heights[ i ] + ground.moved[ i ] < 0.5 ) under ++; }
	const seaUnder = under > land * 0.3 ? - 8 : 0.3;
	const moved = movedAt( data );
	// These pictures take in what stands on the ground (Manhattan is a 20 m hill), which the square's own ground
	// was cleared of: how much too high they mostly are here, taken off nearby and less and less further out.
	const above = [];
	for ( let r = 0; r < ground.rows; r += 9 ) for ( let c = 0; c < ground.columns; c += 9 ) {

		const i = r * ground.columns + c;
		if ( ground.kinds[ i ] !== sea ) above.push( real( latAt( half - r * ground.spacing ), lonAt( c * ground.spacing - half ) ) - ground.heights[ i ] - ground.moved[ i ] );

	}

	above.sort( ( a, b ) => a - b );
	const bump = Math.min( 40, Math.max( 0, above[ Math.floor( above.length * 0.9 ) ] ?? 0 ) );
	const raw = new Float32Array( columns * rows );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) raw[ r * columns + c ] = real( latAt( reach - r * spacing ), lonAt( - reach + c * spacing ) );
	// (Here and there a picture has a needle standing in it: no spot is far above the third highest round it.)
	const given = raw.slice(), round = new Float32Array( 8 );
	for ( let r = 1; r < rows - 1; r ++ ) for ( let c = 1; c < columns - 1; c ++ ) {

		const i = r * columns + c;
		[ i - columns - 1, i - columns, i - columns + 1, i - 1, i + 1, i + columns - 1, i + columns, i + columns + 1 ].forEach( ( j, k ) => { round[ k ] = given[ j ]; } );
		raw[ i ] = Math.min( given[ i ], round.sort()[ 5 ] + spacing * 0.6 );

	}

	const heights = new Float32Array( columns * rows );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c, east = - reach + c * spacing, north = reach - r * spacing;
		// Out of sight under the square itself.
		if ( Math.max( Math.abs( east ), Math.abs( north ) ) < half - spacing ) { heights[ i ] = - 80; continue; }
		if ( raw[ i ] < seaUnder ) { heights[ i ] = - 4; continue; }
		// So coarse a shape cuts across the hollows: let down by half its rise from the lowest spot
		// beside it, it stays under the finer ground of the squares built over it. (Less so further off, where
		// it would only take the tops off the mountains.)
		let low = raw[ i ];
		for ( let dr = - 1; dr <= 1; dr ++ ) for ( let dc = - 1; dc <= 1; dc ++ ) if ( raw[ ( r + dr ) * columns + c + dc ] < low && c + dc >= 0 && c + dc < columns ) low = raw[ ( r + dr ) * columns + c + dc ];
		const out = Math.hypot( east, north );
		heights[ i ] = Math.max( 0.25, raw[ i ] - moved( east, north ) - 1 - bump * Math.min( 1, Math.max( 0, ( 14000 - out ) / 8000 ) ) - ( out < 7000 ? 0.5 : 0.15 ) * ( raw[ i ] - low ) );

	}

	// How much of a city this is (0 to 1): the flat land round a big one is more of it, not meadows.
	const town = Math.min( 1, Math.max( 0, ( data.buildings?.length ?? 0 ) / ( 4 * half * half / 1e6 ) / 350 - 0.3 ) );
	const cover = ( await seen )?.cover;
	if ( cover ) openSea( { columns, rows, cover, real: raw, seaUnder } ).forEach( ( open, i ) => { if ( open && raw[ i ] >= seaUnder ) { raw[ i ] = seaUnder - 1; if ( heights[ i ] > 0 ) heights[ i ] = - 4; } } );
	return { columns, rows, spacing, west: - reach, north: reach, heights, town, cover, seaUnder, floor: floor(), fine: PEAKS.map( peakAt ).filter( Boolean ) };

	// The land under the square itself, for when its streets aren't drawn (wide-land.js).
	function floor() {

		const out = Math.min( ( columns - 1 ) / 2, Math.ceil( half / spacing ) + 1 ), n = out * 2 + 1, first = ( columns - 1 ) / 2 - out;
		const piece = { columns: n, rows: n, spacing, west: - out * spacing, north: out * spacing, heights: new Float32Array( n * n ), cover: cover && new Uint8Array( n * n ), town };
		for ( let r = 0; r < n; r ++ ) for ( let c = 0; c < n; c ++ ) {

			const i = ( r + first ) * columns + c + first;
			piece.heights[ r * n + c ] = raw[ i ] < seaUnder ? - 4 : Math.max( 0.25, raw[ i ] - moved( piece.west + c * spacing, piece.north - r * spacing ) - 1 - bump );
			if ( cover ) piece.cover[ r * n + c ] = cover[ i ];

		}

		return piece;

	}

	// The coarse heights between their points, their needles taken out.
	function cleared( east, north ) {

		const fx = ( east + reach ) / spacing, fy = ( reach - north ) / spacing, x = Math.floor( fx ), y = Math.floor( fy ), ax = fx - x, ay = fy - y, i = y * columns + x;
		return ( raw[ i ] * ( 1 - ax ) + raw[ i + 1 ] * ax ) * ( 1 - ay ) + ( raw[ i + columns ] * ( 1 - ax ) + raw[ i + columns + 1 ] * ax ) * ay;

	}

	// A famous rock (peaks.js) is lost between points this far apart: a finer piece of its own, its rim under the rest.
	function peakAt( peak ) {

		const step = 25, n = 41, side = ( n - 1 ) * step;
		const east = ( peak.lon - lon0 ) * Math.PI / 180 * R * cos, north = ( peak.lat - lat0 ) * Math.PI / 180 * R;
		if ( Math.max( Math.abs( east ), Math.abs( north ) ) > reach - side ) return null;
		const piece = { columns: n, rows: n, spacing: step, west: east - side / 2, north: north + side / 2, heights: new Float32Array( n * n ) };
		for ( let r = 0; r < n; r ++ ) for ( let c = 0; c < n; c ++ ) {

			const e = piece.west + c * step, v = piece.north - r * step, h = peaked( latAt( v ), lonAt( e ), cleared( e, v ) ), rim = Math.min( r, c, n - 1 - r, n - 1 - c );
			piece.heights[ r * n + c ] = Math.max( Math.abs( e ), Math.abs( v ) ) < half - step ? - 80 : h < seaUnder ? - 4 : h - moved( e, v ) - 2 - Math.max( 0, 5 - rim ) * 12;

		}

		return piece;

	}

}

// What's seen from space there (land-cover.js), by its colour from afar; woods and what isn't known as before.
const COVERED = { [ SPACE.SHRUBS ]: 0x6a6d47, [ SPACE.GRASS ]: 0x6f7f4c, [ SPACE.CROPS ]: 0x8f8a55, [ SPACE.BUILT ]: 0x7d807b, [ SPACE.EARTH ]: 0x938470, [ SPACE.ICE ]: 0xf2f4f7, [ SPACE.WET ]: 0x4f6f7c, [ SPACE.REEDS ]: 0x57704f, [ SPACE.MOSS ]: 0x74775a };
const FOREST = new Color( 0x2c3d30 ), ROCK = new Color( 0x6b6a66 ), SNOW = new Color( 0xf2f4f7 ), SHORE = new Color( 0x56664f ), TOWN = new Color( 0x7d807b );

// How far the haze has cleared off the low land from high up (0 to 1), and how far off (m) the land ends in it: shared by all of it.
export const cleared = { value: 0 }, landsEnd = { value: 1e9 };

// The most squares it can stand aside for at once.
const SQUARES = 48;

// squares: the finer ones standing over it just now, for each frame ({ side, range, list: [ { dx, dy } ] }, metres
// east and north): it isn't drawn where they are, as near as they're drawn, or null. snowLine: m above the sea, and levelAt
// how far (m) the ground was moved down at ( east, north ), movedAt's.
export function buildFar( far, { haze = new Color( 0xdde8ef ), snowLine = 1150, levelAt = null, south = false, look = null, squares = null } = {} ) {

	// (A dry place's hills by its own greens, looks.js: scrub and straw, not a rain forest.)
	const { ground } = look ?? {}, dry = ground?.dry ?? 0;
	const forest = ground?.forest || dry ? FOREST.clone().lerp( new Color( ground.forest ?? ground.yard ), Math.min( 0.9, dry * 1.1 ) ) : FOREST;
	const shore = dry ? SHORE.clone().lerp( new Color( ground.yard ), 0.8 ) : SHORE;

	const { town = 0 } = far, grids = [ far, ...( far.fine ?? [] ) ], points = grids.reduce( ( sum, g ) => sum + g.columns * g.rows, 0 );
	const position = new Float32Array( points * 3 );
	const colour = new Float32Array( points * 3 );
	const covered = new Map( Object.entries( COVERED ).map( ( [ k, hex ] ) => [ Number( k ), new Color( hex ) ] ) );
	if ( ground?.meadow ) covered.get( SPACE.GRASS ).lerp( new Color( ground.meadow ), 0.6 );
	if ( ground?.scrub ) covered.get( SPACE.SHRUBS ).lerp( new Color( ground.scrub ), 0.6 );
	const index = [];
	const c = new Color();
	let first = 0;
	for ( const { columns, rows, spacing, west, north, heights, cover = null } of grids ) {

		const h = ( col, row ) => heights[ Math.min( rows - 1, Math.max( 0, row ) ) * columns + Math.min( columns - 1, Math.max( 0, col ) ) ];
		for ( let row = 0; row < rows; row ++ ) {

			for ( let col = 0; col < columns; col ++ ) {

				const i = row * columns + col;
				const y = heights[ i ];
				position.set( [ - ( west + col * spacing ), y, north - row * spacing ], ( first + i ) * 3 );
				const slope = Math.hypot( h( col + 1, row ) - h( col - 1, row ), h( col, row + 1 ) - h( col, row - 1 ) ) / ( 2 * spacing );
				const on = cover?.[ i ], seen = covered.get( on );
				c.copy( seen ?? ( on === SPACE.TREES || on === SPACE.MANGROVE ? forest : y < 40 ? shore : forest ) ).lerp( ROCK, Math.min( 1, Math.max( 0, ( slope - 0.6 ) * 1.5 ) ) );
				if ( town && ! on ) c.lerp( TOWN, town * 0.75 * Math.max( 0, 1 - slope * 6 ) * Math.min( 1, Math.max( 0, ( 220 - y ) / 80 ) ) * Math.min( 1, Math.max( 0, ( 16000 - Math.hypot( west + col * spacing, north - row * spacing ) ) / 6000 ) ) );
				// Snow above the snow line, thinner on cliffs.
				// (As on the ground near by: snow.js. Under trees half of it's seen, and the rest is their own dark.)
				const over = y + ( levelAt ? levelAt( west + col * spacing, north - row * spacing ) : 0 ) - whiteFrom( snowLine );
				if ( over > - 100 ) c.lerp( SNOW, snowOn( over, ( h( col, row - 1 ) - h( col, row + 1 ) ) / ( 2 * spacing ), south ) * ( on === SPACE.TREES ? 0.55 : 1 ) * ( 1 - Math.min( 0.6, Math.max( 0, slope - 0.9 ) ) ) );
				colour.set( [ c.r, c.g, c.b ], ( first + i ) * 3 );

			}

		}

		for ( let row = 0; row < rows - 1; row ++ ) {

			for ( let col = 0; col < columns - 1; col ++ ) {

				const a = row * columns + col, b = a + 1, d = a + columns, e = d + 1;
				// Skip cells wholly sunk under the city or the sea.
				if ( Math.max( heights[ a ], heights[ b ], heights[ d ], heights[ e ] ) < 0 ) continue;
				index.push( first + a, first + d, first + b, first + b, first + d, first + e );

			}

		}

		first += columns * rows;

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( colour, 3 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	geometry.computeBoundingSphere();
	const material = new MeshStandardMaterial( { vertexColors: true, roughness: 0.95, metalness: 0, // (From high up low shores and the sea are nearer each other than the depth can tell: the land's the one seen.)
		polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: - 6 } );
	// (?haze=0 has none of haze.js's own parts.)
	const airy = ShaderChunk.fog_pars_fragment.includes( 'hazeSun' );
	const aside = { count: { value: 0 }, at: { value: Array.from( { length: SQUARES }, () => new Vector2() ) }, size: { value: new Vector2() } };
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { hazeColour: { value: haze }, asideCount: aside.count, asideAt: aside.at, asideSize: aside.size, highUp: cleared, landsEnd } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
varying vec3 vFarPos;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vFarPos = transformed;` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform vec3 hazeColour;
uniform int asideCount;
uniform vec2 asideAt[ ${ SQUARES } ];
uniform vec2 asideSize;
uniform float highUp;
uniform float landsEnd;
varying vec3 vFarPos;
float farHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float farNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( farHash( i ), farHash( i + vec2( 1, 0 ) ), f.x ), mix( farHash( i + vec2( 0, 1 ) ), farHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
if ( distance( vFarPos.xz, cameraPosition.xz ) < asideSize.y ) for ( int i = 0; i < asideCount; i ++ ) {
	vec2 from = abs( vFarPos.xz - asideAt[ i ] );
	if ( max( from.x, from.y ) < asideSize.x ) discard;
}
{
	// Forest: where it's a dark green, a canopy of crowns and clearings rather than a smooth colour.
	float forest = smoothstep( 0.0, 0.02, diffuseColor.g - diffuseColor.r ) * ( 1.0 - smoothstep( 0.1, 0.17, diffuseColor.g ) );
	float crowns = farNoise( vFarPos.xz / 14.0 ) * 0.55 + farNoise( vFarPos.xz / 90.0 ) * 0.45;
	diffuseColor.rgb *= mix( 0.72 + 0.56 * farNoise( vFarPos.xz / 38.0 ), 0.62 + 0.7 * crowns, forest );
}` )
			.replace( '#include <fog_fragment>', `
{
	// Aerial haze: thin close by, the far ranges a pale blue-grey silhouette.
	float dist = length( vViewPosition );
	float haze = clamp( ( 1.0 - exp( - dist / 26000.0 ) ) * 0.9 + 0.05, 0.0, 0.92 );
	${ airy ? AIR_COLOUR : 'vec3 air = hazeColour;' }
	// Low land is lost in the same haze as the streets are, by the same distance; the hills stand out of it.
	// (From high up one looks down through it, past where the last streets are lost in it.)
	float low = max( exp( - max( 0.0, vFarPos.y - 25.0 ) / 80.0 ), 1.0 - smoothstep( 0.004, 0.02, ( vFarPos.y - cameraPosition.y ) / max( dist, 1.0 ) ) )
		* mix( 1.0, exp( - max( 0.0, cameraPosition.y - 80.0 ) / 500.0 ), max( highUp, smoothstep( 1.5, 4.0, dist / fogFar ) ) );
	haze = max( haze, 0.985 * low * ${ airy ? CLOSED( 'dist' ) : 'smoothstep( fogNear, fogFar, dist )' } );
	haze = max( haze, smoothstep( 0.6, 1.0, dist / landsEnd ) );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, air, haze );
}` );

	};

	material.customProgramCacheKey = () => `cityfar6${ airy }`;
	const mesh = new Mesh( geometry, material );
	mesh.name = 'far';
	mesh.raycast = () => {};
	if ( squares ) mesh.onBeforeRender = () => {

		const now = squares();
		aside.count.value = Math.min( SQUARES, now?.list.length ?? 0 );
		for ( let i = 0; i < aside.count.value; i ++ ) aside.at.value[ i ].set( - now.list[ i ].dx, now.list[ i ].dy );
		if ( now ) aside.size.value.set( now.side / 2, now.range );
		material.uniformsNeedUpdate = true;

	};
	return mesh;

}
