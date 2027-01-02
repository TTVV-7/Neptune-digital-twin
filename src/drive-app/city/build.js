import { FARMS } from './farm-plan.js';
import { hasFront, raiseFront } from './fronts.js';
import { LONDON, LONDON_DORMERS } from './fronts-london.js';
import { AMERICA, AMERICA_DORMERS } from './fronts-america.js';
import { dormers } from './fronts-paris.js';
import { ironMaterial } from './ironwork.js';
import { signsMaterial } from './tokyo-signs.js';
import { signsMaterial as miamiSigns } from './miami-signs.js';
import { usaSigns } from './usa-signs.js';
import { signsMaterial as indiaSigns } from './india-signs.js';
import { AMERICAS_SIGNS } from './americas-signs.js';
import { ASIA_SIGNS } from './asia-signs.js';
import { cairoSigns, chinaSigns, thaiSigns } from './east-signs.js';
import { SOUTHEAST_SIGNS } from './southeast-signs.js';
import { NEWEST, fetchAgain } from '../fetch-again.js';
import { NIGHT } from './lighting.js';
import { asian, pullIn, REGIONS, southeastern, TIN } from './regions.js';
import { BAYS, CORNICES, currentKit, facadeMaterial, FLOORS, HOMES, layoutOf, openKit, PLAIN, PLAIN_CELL, ROOFING, roofMaterial, SHEER } from './walls.js';
import { FRONTS, frontPlan } from './front-walls.js';
import { SMALL_THINGS } from './front-tools.js';
import { basinWaters, raiseBasins } from './basins.js';
import { deckGrid, deckJoints, outline } from './deck-joints.js';
import { deckGates, gateLining, wallAround, wallOpenings } from './deck-gates.js';
import { buildTunnels, cutOpenings, tunnelParts } from './tunnels.js';
import { pondSurfaces, seaDistance, shoreline, toTheWall } from './shore.js';
import { BANK, bedHeight, meetingAt, shelvesOf } from './road-profiles.js';
import { openLevel } from './level-file.js';
import { moundHeight } from './breakwaters-plan.js';
import { buildSea, pondMaterial, waterTime } from './water.js';
import { buildLandmarks, loadLandmarks } from './landmarks.js';
import { airfieldMaterial, GROUND, laidMaterial, landMaterial, lotMaterial, PAINT_ORDER, paintMaterial, pathMaterial, roadMaterial, plazaMaterial, walkMaterial, wonderMaterial } from './ground-materials.js';
import { linesOf, sectionOf } from './street-section.js';
import { cycleway, lanePaint, layMarks } from './lane-marks.js';
import { parkingSides } from './kerbside.js';
import { drivesOn } from './driving-side.js';
import { DRAPE, LEDGE, Sheet, acrossAt, buildPavement, builtUp, groundLook, keep, pavementTest, planCrossings, regionOf, streetField, overWalks, topOf, LIFTS } from './pavement.js';
import { HIGHWAY, SLIP, besideHighway, highwayGrid, layout, laneKept, edgeScraps } from './highways.js';
import { layAirfield } from './airfield-shapes.js';
import { layGolf, layLots } from './car-park-shapes.js';
import { lotTest } from './car-parks.js';
import { airfieldTest } from './airfields.js';
import { layPlazas, plazaTest } from './plazas.js';
import {
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	ConeGeometry,
	CylinderGeometry,
	DoubleSide,
	Group,
	InstancedMesh,
	LinearMipmapLinearFilter,
	Matrix4,
	Mesh,
	MeshLambertMaterial,
	MeshStandardMaterial,
	NoColorSpace,
	PlaneGeometry,
	RepeatWrapping,
	ShapeUtils,
	SRGBColorSpace,
	TextureLoader,
	Vector2,
	Vector3,
} from 'three';
import { Numbers, taken } from './lists.js';

// A city drive's city (scripts/make-city.py's files) built in the page: the ground from its
// elevation grid, coloured by what each spot is (land, park, beach, lake, the sea's bed), the sea at
// sea level, streets draped over the ground with their lines, bridges you drive over, buildings
// standing on the ground with windows, and trees in the parks. Everything of a kind is one mesh, so a
// city of thousands of buildings is a dozen draw calls. In the scene's frame: x is west (-east), y up
// (metres above sea level), z north, as models.js places things.
//
// What's driven on and crashed into is `colliders` (the ground, roads, bridges, buildings and the
// water, which every ride drives on as in World Drive); the lines and trees are only drawn.

// Over the ground (m): the ground is drawn as flat triangles between its grid's points, and the
// streets follow it more finely, so they sit a little clear of it.
// (A footpath's uv on a bridge: build's townAt().)
const PAVED_WALK = [ [ 1, 0 ], [ 1, 0 ], [ 1, 0 ], [ 1, 0 ] ];
const LIFT = { path: 0.12, walk: 0.15, minor: 0.18, major: 0.24 };
// How far sidewalks reach past a street's edge (m).
const SIDEWALK = 2.5;
// The lowest anything stands (m above sea level): a quay's or a pier's deck.
const SHORE = 0.8;
const KIND_COLOURS = {
	land: 0xb7b2a6, sea: 0x4f6f7c, green: 0x7fa86a, sand: 0xe3d3a6, lake: 0x4d86ab,
	// Outside a town, by what covers the ground (place.js, from the open map's land cover).
	forest: 0x4d6b40, scrub: 0x8e9a62, meadow: 0x95b466, crop: 0xbfb56c, rock: 0x8c8982, snow: 0xeef2f5, tundra: 0x8b8f66, marsh: 0x6c8c62, bare: 0xb5a688, frost: 0xe4eaee,
};
// Fields' own colours, one to a field (a block some 150 m across, set a little askew).
const CROPS = [ 0xbfb56c, 0xa7bd69, 0xd4c588, 0x8eac5f, 0xc9a964 ].map( hex => new Color( hex ) );
const FARM_GROUND = FARMS.map( farm => farm && new Color( farm.ground ) );
const TRACKSIDE = new Color( 0x8f8a81 );
// Plain land away from the big buildings: grass, a little off the parks' green.
const YARD = new Color( 0x86ab6c );
const FLOOR = 3.2;
const BAY = 3.6;
export { facadeSun } from './walls.js';

const dm = v => v / 10;

// Points of a ring as Vector2s of (east, north) in metres, without a repeated last point.
function points( ring ) {

	const out = [];
	for ( let i = 0; i < ring.length; i += 2 ) out.push( new Vector2( dm( ring[ i ] ), dm( ring[ i + 1 ] ) ) );
	return out;

}

// Grows one geometry's arrays as pieces are added.
class Builder {

	constructor( { uv = false, colour = false } = {} ) {

		this.position = new Numbers();
		this.normal = new Numbers();
		this.uv = uv ? new Numbers() : null;
		this.colour = colour ? new Numbers() : null;

	}

	// A triangle from three [ x, y, z ] points (the scene's frame), facing whichever way its
	// winding says (materials are double-sided, so either way is lit; but only one facing out is out of its own shadow).
	tri( a, b, c, uvs = null, rgb = null ) {

		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], uz = b[ 2 ] - a[ 2 ];
		const vx = c[ 0 ] - a[ 0 ], vy = c[ 1 ] - a[ 1 ], vz = c[ 2 ] - a[ 2 ];
		let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
		const length = Math.hypot( nx, ny, nz ) || 1;
		nx /= length; ny /= length; nz /= length;
		for ( let i = 0; i < 3; i ++ ) {

			const p = i ? i === 1 ? b : c : a;
			this.position.three( p[ 0 ], p[ 1 ], p[ 2 ] );
			this.normal.three( nx, ny, nz );
			if ( this.uv ) if ( uvs ) this.uv.two( uvs[ i ][ 0 ], uvs[ i ][ 1 ] ); else this.uv.two( 0, 0 );
			if ( this.colour ) this.colour.three( rgb.r, rgb.g, rgb.b );

		}

	}

	quad( a, b, c, d, uvs = null, rgb = null ) {

		this.tri( a, b, c, uvs && [ uvs[ 0 ], uvs[ 1 ], uvs[ 2 ] ], rgb );
		this.tri( a, c, d, uvs && [ uvs[ 0 ], uvs[ 2 ], uvs[ 3 ] ], rgb );

	}

	// A flat polygon ([ outer, holes... ] rings) at height y, with UVs in metres / `tile`.
	flat( polygon, y, rgb = null, tile = 0 ) {

		const [ outer, ...holes ] = polygon.map( points );
		if ( outer.length < 3 ) return;
		const all = [ outer, ...holes ].flat();
		const faces = ShapeUtils.triangulateShape( outer, holes.filter( h => h.length >= 3 ) );
		for ( const [ i, j, k ] of faces ) {

			const p = [ all[ i ], all[ j ], all[ k ] ];
			this.tri( ...p.map( v => [ - v.x, y, v.y ] ), tile ? p.map( v => [ v.x / tile, v.y / tile ] ) : null, rgb );

		}

	}

	mesh( material ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( taken( this, 'position' ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( taken( this, 'normal' ), 3 ) );
		if ( this.uv ) geometry.setAttribute( 'uv', new BufferAttribute( taken( this, 'uv' ), 2 ) );
		if ( this.colour ) geometry.setAttribute( 'color', new BufferAttribute( taken( this, 'colour' ), 3 ) );
		geometry.computeBoundingBox();
		geometry.computeBoundingSphere();
		return new Mesh( geometry, material );

	}

}

// --- textures ------------------------------------------------------------------------------

function canvasTexture( size, draw ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = canvas.height = size;
	draw( canvas.getContext( '2d' ), size );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 8;
	return texture;

}

// A footbridge's: its planks across the lower half, 2 m of them along; the railing in the upper, posts and rails with daylight between.
// ( old: a pier's, gone grey in the salt, with two rails rather than three. )
const footMaterial = ( timber, old = false ) => {

	const map = typeof document === 'undefined' ? null : canvasTexture( 256, ( ctx, n ) => {

		const half = n / 2, wood = old ? [ '#8d867d', '#7f7971', '#989187', '#86807a' ] : [ '#8a745a', '#7d684f', '#967f63', '#84705a' ], post = old ? '#77736c' : timber ? '#6f5a43' : '#59605f', rail = old ? '#86827a' : timber ? '#8a7154' : '#6d7574';
		ctx.clearRect( 0, 0, n, n );
		// ( The canvas's bottom half is v 0 to 0.5. )
		for ( let i = 0; i < 12; i ++ ) {

			ctx.fillStyle = wood[ ( i * 5 + ( i >> 1 ) ) % 4 ];
			ctx.fillRect( i * n / 12, half, n / 12 + 1, half );
			ctx.fillStyle = 'rgba( 40, 30, 20, 0.55 )';
			ctx.fillRect( i * n / 12, half, n / 128, half );

		}

		ctx.fillStyle = rail;
		for ( const [ y, high ] of old ? [ [ 0, 0.12 ], [ 0.42, 0.13 ], [ 0.88, 0.12 ] ] : timber ? [ [ 0, 0.11 ], [ 0.34, 0.09 ], [ 0.62, 0.09 ] ] : [ [ 0, 0.07 ], [ 0.88, 0.05 ] ] ) ctx.fillRect( 0, y * half, n, high * half );
		if ( ! timber ) for ( let i = 0; i < 16; i ++ ) ctx.fillRect( i * n / 16, 0, n / 90, half * 0.93 );
		ctx.fillStyle = post;
		ctx.fillRect( 0, 0, n * ( timber ? 0.055 : 0.035 ), half );

	} );
	return new MeshLambertMaterial( { map, side: DoubleSide, alphaTest: 0.4 } );

};

// One bay of one floor: wall round a window, tinted by each building's colour.
const windowTexture = () => canvasTexture( 64, ( ctx, n ) => {

	ctx.fillStyle = '#f2f2f0';
	ctx.fillRect( 0, 0, n, n );
	ctx.fillStyle = '#3b4a57';
	ctx.fillRect( n * 0.14, n * 0.2, n * 0.72, n * 0.55 );
	ctx.fillStyle = 'rgba( 255, 255, 255, 0.18 )';
	ctx.fillRect( n * 0.14, n * 0.2, n * 0.72, n * 0.12 );
	ctx.fillStyle = '#d9d9d6';
	ctx.fillRect( 0, n * 0.92, n, n * 0.08 );

} );

// Asphalt: dark, finely speckled.
// (The sea's clock, water.js's: others have it from here.)
export { waterTime };

const NOISE = /* glsl */`
	float cityHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
	float cityNoise( vec2 p ) {
		vec2 i = floor( p ), f = fract( p );
		f = f * f * ( 3.0 - 2.0 * f );
		return mix( mix( cityHash( i ), cityHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cityHash( i + vec2( 0.0, 1.0 ) ), cityHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
	}`;

// The roads' wear: reaches of older, greyer and newer, blacker asphalt, squared-off repairs with
// their sealed edges, and the odd sealed crack.
function worn( material ) {

	material.onBeforeCompile = shader => {

		shader.vertexShader = 'varying vec2 vRoad;\n' + shader.vertexShader.replace( '#include <project_vertex>', '#include <project_vertex>\n\tvRoad = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;' );
		shader.fragmentShader = 'varying vec2 vRoad;\n' + NOISE + '\n' + shader.fragmentShader.replace( '#include <map_fragment>', /* glsl */`#include <map_fragment>
			{
				vec2 p = vRoad;
				// Whole stretches laid at different times.
				float age = cityNoise( p * 0.011 ) * 0.7 + cityNoise( p * 0.05 ) * 0.3;
				diffuseColor.rgb *= 0.84 + 0.3 * age;
				diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.333 ) ) ) * vec3( 1.04, 1.02, 0.98 ), smoothstep( 0.55, 0.8, age ) * 0.5 );
				// Repairs, cut square to the street: across it (m) and along it. Lane-wide slabs of
				// newer or older asphalt, and long narrow cuts where a pipe or cable went in.
				vec2 r = vMapUv * 6.0;
				vec2 cell = floor( r / vec2( 3.4, 11.0 ) ), in_ = fract( r / vec2( 3.4, 11.0 ) );
				float pick = cityHash( cell );
				if ( pick > 0.74 ) {
					float from = 0.1 + 0.3 * cityHash( cell + 3.1 ), to = from + 0.2 + 0.45 * cityHash( cell + 7.7 );
					float side0 = pick > 0.9 ? 0.2 + 0.3 * cityHash( cell + 5.9 ) : 0.04, side1 = pick > 0.9 ? side0 + 0.22 : 0.96;
					vec2 d = vec2( max( side0 - in_.x, in_.x - side1 ) * 3.4, max( from - in_.y, in_.y - to ) * 11.0 );
					float inside = max( d.x, d.y );
					float tone = cityHash( cell + 1.7 ) > 0.4 ? 0.7 : 1.16;
					diffuseColor.rgb *= mix( tone, 1.0, smoothstep( - 0.03, 0.03, inside ) );
					diffuseColor.rgb *= 1.0 - 0.4 * ( 1.0 - smoothstep( 0.0, 0.05, abs( inside ) ) );
				}
				// A long service cut down one lane, here and there.
				vec2 run = floor( r / vec2( 3.4, 60.0 ) );
				if ( cityHash( run + 21.0 ) > 0.86 ) {
					float mid = ( run.x + 0.3 + 0.4 * cityHash( run + 9.0 ) ) * 3.4;
					float inside = abs( r.x - mid ) - 0.45;
					diffuseColor.rgb *= mix( 0.74, 1.0, smoothstep( - 0.03, 0.03, inside ) );
					diffuseColor.rgb *= 1.0 - 0.35 * ( 1.0 - smoothstep( 0.0, 0.04, abs( inside ) ) );
				}
				// Sealed cracks: thin black wandering lines.
				float crack = abs( cityNoise( p * 0.23 ) - 0.5 );
				float lane = cityNoise( p * 0.031 + 40.0 );
				diffuseColor.rgb *= 1.0 - 0.5 * ( 1.0 - smoothstep( 0.0, 0.006, crack ) ) * step( 0.55, lane );
			}` );

	};

	material.customProgramCacheKey = () => 'city-roads';
	return material;

}

const asphaltTexture = () => canvasTexture( 128, ( ctx, n ) => {

	ctx.fillStyle = '#56595c';
	ctx.fillRect( 0, 0, n, n );
	let seed = 7;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	for ( let i = 0; i < 2600; i ++ ) {

		const shade = 70 + random() * 40;
		ctx.fillStyle = `rgb(${ shade }, ${ shade + 2 }, ${ shade + 4 })`;
		ctx.fillRect( random() * n, random() * n, 1.2, 1.2 );

	}

} );

// The other street surfaces: poured concrete, pavers and gravel. (128 px to the 6 m tile.)
const speckled = ( base, spread, count, draw = null ) => canvasTexture( 128, ( ctx, n ) => {

	ctx.fillStyle = `rgb(${ base.join( ',' ) })`;
	ctx.fillRect( 0, 0, n, n );
	let seed = 11;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	draw?.( ctx, n, random );
	for ( let i = 0; i < count; i ++ ) {

		const shade = ( random() - 0.5 ) * spread;
		ctx.fillStyle = `rgb(${ base.map( v => Math.round( v + shade ) ).join( ',' ) })`;
		ctx.fillRect( random() * n, random() * n, 1.2, 1.2 );

	}

} );
const concreteTexture = () => speckled( [ 168, 166, 160 ], 26, 2200 );
const gravelTexture = () => speckled( [ 150, 138, 118 ], 60, 5200 );
// Pavers: rows of 20 x 10 cm setts, each its own shade, every other row half a sett along.
const paverTexture = () => speckled( [ 134, 122, 112 ], 14, 900, ( ctx, n, random ) => {

	const long = n / 30, short = n / 60;
	for ( let row = 0; row < 60; row ++ ) for ( let k = - 1; k < 30; k ++ ) {

		const shade = ( random() - 0.5 ) * 34, warm = random() * 14;
		ctx.fillStyle = `rgb(${ Math.round( 138 + shade + warm ) },${ Math.round( 124 + shade ) },${ Math.round( 113 + shade - warm * 0.5 ) })`;
		ctx.fillRect( ( k + ( row % 2 ) / 2 ) * long + 0.25, row * short + 0.25, long - 0.5, short - 0.5 );

	}

} );

// Those surfaces' wear: stretches of different ages, and on concrete (1) the slabs' joints, a slab
// here and there relaid paler or stained darker.
function slabbed( material, surface ) {

	material.onBeforeCompile = shader => {

		shader.vertexShader = 'varying vec2 vRoad;\n' + shader.vertexShader.replace( '#include <project_vertex>', '#include <project_vertex>\n\tvRoad = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;' );
		shader.fragmentShader = 'varying vec2 vRoad;\n' + NOISE + '\n' + shader.fragmentShader.replace( '#include <map_fragment>', /* glsl */`#include <map_fragment>
			{
				float age = cityNoise( vRoad * 0.013 ) * 0.7 + cityNoise( vRoad * 0.06 ) * 0.3;
				diffuseColor.rgb *= 0.88 + 0.22 * age;
				${ surface === 1 ? /* glsl */`
				vec2 r = vMapUv * 6.0;
				vec2 slab = vec2( 3.6, 4.6 );
				vec2 cell = floor( r / slab ), in_ = fract( r / slab ) * slab;
				float tone = cityHash( cell + 2.3 );
				diffuseColor.rgb *= tone > 0.86 ? 1.1 : tone < 0.12 ? 0.86 : 0.97 + 0.06 * tone;
				float joint = min( min( in_.x, slab.x - in_.x ), min( in_.y, slab.y - in_.y ) );
				diffuseColor.rgb *= 0.62 + 0.38 * smoothstep( 0.0, 0.05, joint );
				float crack = abs( cityNoise( vRoad * 0.31 ) - 0.5 );
				diffuseColor.rgb *= 1.0 - 0.35 * ( 1.0 - smoothstep( 0.0, 0.005, crack ) ) * step( 0.62, cityNoise( vRoad * 0.04 + 17.0 ) );` : '' }
			}` );

	};

	material.customProgramCacheKey = () => 'city-laid-' + surface;
	return material;

}

// --- the city ------------------------------------------------------------------------------

// The city's two files: its JSON, and its ground (heights and kinds, see make-city.py).
export async function loadCity( url ) {

	const res = await fetchAgain( url, NEWEST );
	if ( ! res.ok ) throw new Error( `the city answered ${ res.status }` );
	const city = await res.json();
	// (Its streets evened out, and packed: level-file.js. The plain file as it was made, where that can't be had.)
	if ( city.ground.level && typeof DecompressionStream !== 'undefined' ) try {

		const packed = await fetchAgain( new URL( city.ground.level, new URL( url, location.href ) ), NEWEST );
		if ( ! packed.ok || /html/.test( packed.headers.get( 'Content-Type' ) ?? '' ) ) throw new Error( `its level ground answered ${ packed.status }` );
		// (Unpacked on its way already, from some servers: the dev one.)
		const bytes = await packed.arrayBuffer(), [ first, second ] = new Uint8Array( bytes, 0, 2 );
		const plain = first === 0x1f && second === 0x8b ? await new Response( new Blob( [ bytes ] ).stream().pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() : bytes;
		city.ground = { ...city.ground, kinds_names: city.ground.kinds, ...openLevel( plain, city.ground ) };
		return city;

	} catch ( err ) { console.warn( 'City Drive: the plain ground', err.message ); }

	const file = new URL( city.ground.file, new URL( url, location.href ) );
	const ground = await fetchAgain( file, NEWEST );
	if ( ! ground.ok ) throw new Error( `its ground answered ${ ground.status }` );
	// The file as it is, or as base64 text where only text can be served (encoding: 'base64').
	const buffer = city.ground.encoding === 'base64' ? Uint8Array.from( atob( ( await ground.text() ).trim() ), c => c.charCodeAt( 0 ) ).buffer : await ground.arrayBuffer();
	// (The JSON's `kinds` names them; the file's are each point's, by those names' places.)
	city.ground = { ...city.ground, kinds_names: city.ground.kinds, ...readGround( city.ground, buffer ) };
	return city;

}

function readGround( { columns, rows }, buffer ) {

	const n = columns * rows;
	const raw = new Int16Array( buffer, 0, n );
	const heights = new Float32Array( n );
	for ( let i = 0; i < n; i ++ ) heights[ i ] = raw[ i ] / 10;
	return { heights, kinds: new Uint8Array( buffer, n * 2, n ) };

}

// Whether a grid square is along a harbour's quay: one of its wet corners as high as the land (shore.js).
function quayAt( ground, i ) {

	const { columns, heights } = ground, made = toTheWall( ground );
	return made[ i ] !== heights[ i ] || made[ i + 1 ] !== heights[ i + 1 ] || made[ i + columns ] !== heights[ i + columns ] || made[ i + columns + 1 ] !== heights[ i + columns + 1 ];

}

// A place's heights, as all that's laid on it asks them.
const heightsOf = ground => Object.assign( ( east, north ) => Math.max( groundHeight( ground, east, north ), SHORE ), { meeting: ground?.beds ? ( east, north, street ) => meetingAt( ground.beds, east, north, street ) : null } );

// The ground's height (m above sea level) at (east, north), between its grid's points.
// (And the streets with heights of their own, road-profiles.js, and the breakwaters out in the sea, both finer than its grid.)
export function groundHeight( ground, east, north ) {

	const bare = landHeight( ground, east, north ), land = ground.beds ? bedHeight( ground.beds, east, north, bare ) : bare, mound = ground.mounds ? moundHeight( ground.mounds, east, north ) : null;
	return mound === null ? land : Math.max( land, mound );

}

/** The land by itself, with no breakwaters on it. */
export function landHeight( ground, east, north ) {

	const { columns, rows, spacing, west, north: top, heights } = ground;
	const c = Math.min( Math.max( ( east - west ) / spacing, 0 ), columns - 1.001 );
	const r = Math.min( Math.max( ( top - north ) / spacing, 0 ), rows - 1.001 );
	const c0 = Math.floor( c ), r0 = Math.floor( r ), fc = c - c0, fr = r - r0;
	const i = r0 * columns + c0;
	// On the same two triangles a grid square is drawn as (buildGround's a d b and b d e), so what's
	// set on the ground sits exactly on it rather than on a smoother surface cutting through it.
	if ( ground.walled || ground.quays && quayAt( ground, i ) ) {

		// (Level to the river's wall, and straight down there: shore.js.)
		const on = ( { [ i ]: a, [ i + 1 ]: b, [ i + columns ]: d, [ i + columns + 1 ]: e } ) => fc + fr <= 1 ? a + ( b - a ) * fc + ( d - a ) * fr : e + ( d - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr );
		const { kinds } = ground, sea = 1, wet = ( kinds[ i ] === sea ) + ( kinds[ i + 1 ] === sea ) + ( kinds[ i + columns ] === sea ) + ( kinds[ i + columns + 1 ] === sea );
		if ( wet && wet < 4 ) return on( seaDistance( ground ) ) <= 0 ? on( toTheWall( ground ) ) : Math.min( on( heights ), - 0.7 );

	}

	const a = heights[ i ], b = heights[ i + 1 ], d = heights[ i + columns ], e = heights[ i + columns + 1 ];
	return fc + fr <= 1 ? a + ( b - a ) * fc + ( d - a ) * fr : e + ( d - e ) * ( 1 - fc ) + ( b - e ) * ( 1 - fr );

}

// What a built place's meshes are made of, by name, so that ones shaped in the background (square-shapes.js)
// can be given theirs on the page.
const plainOf = color => new MeshLambertMaterial( { color, side: DoubleSide } );
const MATERIALS = {
	land: look => look?.wonder ? wonderMaterial() : landMaterial( look?.ground?.dry ), road: () => roadMaterial(), path: pathMaterial, deck: () => plainOf( 0x9a9c9e ), 'deck-stone': () => plainOf( 0xc4b9a2 ), 'deck-walk': () => plainOf( 0xa9a59a ),
	'paint-yellow': () => paintMaterial( 'yellow' ), 'paint-white': () => paintMaterial( 'white' ), 'paint-red': () => paintMaterial( 'red' ), 'paint-green': () => paintMaterial( 'green' ), 'paint-blue': () => paintMaterial( 'blue' ), 'paint-brick': () => paintMaterial( 'brick' ), 'paint-tar': () => paintMaterial( 'tar' ), facade: () => facadeMaterial( currentKit() ), roof: roofMaterial, iron: ironMaterial, 'tokyo-signs': signsMaterial, 'miami-signs': miamiSigns, 'india-signs': indiaSigns, ...AMERICAS_SIGNS, ...ASIA_SIGNS, 'china-signs': chinaSigns, 'thai-signs': thaiSigns, 'cairo-signs': cairoSigns, ...SOUTHEAST_SIGNS,
};
MATERIALS.plaza = plazaMaterial;
// (A footbridge's planks and its railing, of timber out of town and of steel in it.)
MATERIALS[ 'foot-timber' ] = () => footMaterial( true );
MATERIALS[ 'foot-pier' ] = () => footMaterial( true, true );
MATERIALS[ 'foot-steel' ] = () => footMaterial( false );
MATERIALS.lot = lotMaterial;
// (An airport's, each drawn over the one before: airfield-shapes.js.)
Object.assign( MATERIALS, { 'air-apron': () => airfieldMaterial( 4 ), 'air-taxi': () => airfieldMaterial( 8 ), 'air-runway': () => airfieldMaterial( 12 ), 'air-white': () => paintMaterial( 'white', 16 ), 'air-yellow': () => paintMaterial( 'yellow', 14 ) } );
for ( const name of [ 'chicago', 'losangeles', 'vegas' ] ) MATERIALS[ `${ name }-signs` ] = usaSigns( name );
for ( const k of [ 1, 2, 3 ] ) MATERIALS[ `laid-${ k }` ] = () => laidMaterial( k );
// (4: red asphalt, as the Mall's.)
MATERIALS[ 'laid-4' ] = () => roadMaterial( { color: new Color().setRGB( 3.1, 1.12, 0.92 ) } );
for ( const k of [ 0, 1, 2 ] ) MATERIALS[ `walk-${ k }` ] = () => walkMaterial( k );
// (Where people walk: the sidewalks, and any plazas.)
function walksOf( city, onWalk ) {

	const onPlaza = plazaTest( city );
	return onPlaza ? Object.assign( ( e, n ) => onWalk( e, n ) || onPlaza( e, n ), { scraps: onWalk.scraps, bed: onWalk.bed, top: onWalk.top, lay: onWalk.lay } ) : onWalk;

}

export function materialOf( part, look = null ) {

	const material = MATERIALS[ part ]( look );
	material.userData.part = part;
	return material;

}

// When it's drawn: the street's paint after the streets it lies on, the lines after the lanes' own colours.
export const orderOf = material => { const part = material?.userData?.part ?? ''; return /^(paint|air)-(white|yellow)$/.test( part ) ? PAINT_ORDER + 0.5 : part.startsWith( 'paint-' ) ? PAINT_ORDER : 0; };

// The walls' styles for a city about to be built.
export const openCityKit = city => openKit( city.region ? city.styles : [ ...city.styles ?? [], ...KIT_VARIANTS ], city.region, city.origin );

// `bare`: only its ground, streets and buildings, for the page to put the rest to (square-shapes.js);
// `only` 'ground' (and the streets) or 'walls' (the buildings) for half of those.
export function buildCity( city, { trees = true, exclude, extras = null, look = null, bare = false, only = null } = {} ) {

	const group = new Group();
	group.name = city.name;
	const colliders = new Group();
	colliders.name = 'ground';
	group.add( colliders );
	const ground = city.ground;
	// Where things stand: the ground, but never below the shore (piers, wharves and quays are often
	// over cells the sea fills, 3 m down, which would sink the buildings and streets on them).
	const at = heightsOf( ground );

	// The sea at sea level, out to the horizon (water.js).
	if ( ! bare ) colliders.add( buildSea() );

	const close = GROUND && only !== 'walls' ? { built: builtUp( ground, city.buildings, city.landmarks, REGIONS[ city.region ]?.gardens ? city.styles : null, city.hard, city.roads, city.calm ), field: streetField( city.roads, at, city.trams ) } : null;
	if ( only !== 'walls' ) colliders.add( buildGround( ground, city, look, close ) );
	if ( ! bare ) addPonds( ground, group );
	const { onWalk = null, crossings = null } = ( only !== 'walls' && buildRoads( city, colliders, group, at, close ) ) || {};
	const tunnels = buildTunnels( city, ( east, north ) => groundHeight( ground, east, north ) );
	openUp( colliders, tunnels.openings );
	colliders.add( tunnels.group );
	group.add( tunnels.cover );
	openCityKit( city );
	const footprints = only === 'ground' ? [] : buildBuildings( city, colliders, at, exclude, {
		group,
		parkades: ( extras?.parkades ?? [] ).map( ( [ x, y ] ) => ( { x: x / 10, y: y / 10 } ) ),
		// Over the water: where the sea's cells are (a few metres down).
		wet: ( east, north ) => groundHeight( ground, east, north ) < 0.1,
		works: zones( extras?.industrial ?? [] ),
		stores: ( extras?.boxes ?? [] ).map( ( [ x, y ] ) => ( { x: x / 10, y: y / 10 } ) ),
		tanks: ( extras?.silos ?? [] ).map( ( [ x, y, r ] ) => ( { x: x / 10, y: y / 10, r } ) ),
	} );
	// (The trees and street things come with the kit's models: buildProps in props.js.)
	if ( trees === 'cones' ) group.add( buildTrees( city, at ) );

	return { group, colliders, heightAt: at, footprints, onWalk, crossings, under: tunnels, town: close?.built.town ?? null, paving: close?.built.paving ?? null, lived: close?.built.lived ?? null, dressed: currentKit().ready };

}

// The ponds' water over the ground's painted patches (none of it solid).
function addPonds( ground, group ) {

	const ponds = pondSurfaces( ground, pondMaterial(), ground.basins ? basinWaters( ground.basins, ( e, n ) => Math.max( groundHeight( ground, e, n ), SHORE ) ) : [] );
	if ( ponds ) group.add( ponds );

}

// A square next to a place already built (outskirts.js): its ground, streets and buildings (what stands
// along them is dress.js's), a part at a time with a breath between (`pause`) so the drive it's built under doesn't stall for long.
export async function buildOutskirt( city, { look = null, pause = async () => {}, bare = false } = {} ) {

	const group = new Group();
	group.name = 'outskirt';
	const colliders = new Group();
	colliders.name = 'ground';
	group.add( colliders );
	const ground = city.ground;
	const at = heightsOf( ground );
	const close = GROUND ? { built: builtUp( ground, city.buildings, city.landmarks, REGIONS[ city.region ]?.gardens ? city.styles : null, city.hard, city.roads, city.calm ), field: streetField( city.roads, at, city.trams ) } : null;
	colliders.add( buildGround( ground, city, look, close ) );
	if ( ! bare ) addPonds( ground, group );
	await pause();
	const { onWalk = null, crossings = null } = buildRoads( city, colliders, group, at, close ) ?? {};
	const tunnels = buildTunnels( city, ( east, north ) => groundHeight( ground, east, north ) );
	openUp( colliders, tunnels.openings );
	colliders.add( tunnels.group );
	group.add( tunnels.cover );
	await pause();
	// (A dense square's buildings a thousand or so at a time.)
	const footprints = [];
	// (What each stands on is worked out over them all: a tower's upper part can be in the next thousand.)
	const grade = buildingGrades( city, at );
	for ( let i = 0; i < city.buildings.length; i += 1200 ) {

		footprints.push( ...buildBuildings( { ...city, buildings: city.buildings.slice( i, i + 1200 ) }, colliders, at, undefined, { wet: ( east, north ) => groundHeight( ground, east, north ) < 0.1, grade: ( index, p ) => grade( i + index, p ), group, ...( i && { basins: null } ) } ) );
		await pause();

	}

	// Its famous landmarks and long suspension bridges.
	if ( ! bare ) await addLandmarks( city, colliders, at );
	return { group, colliders, heightAt: at, footprints, onWalk, crossings, under: tunnels, town: close?.built.town ?? null, paving: close?.built.paving ?? null, lived: close?.built.lived ?? null };

}

export async function addLandmarks( city, colliders, at ) {

	if ( city.landmarks?.length || city.docks?.length || city.bridges?.length || city.spans?.length || city.parkbridges?.length || city.viaducts || city.skyparks || city.fair || city.cableways || city.inclines ) colliders.add( buildLandmarks( city, await loadLandmarks( city ), { at } ) );

}

/**
 * The rest of a square whose ground, streets and buildings were shaped in the background: what the page needs
 * of it to drive on and to plant it, its tunnels and its ponds, a part at a time (slices.js). As buildCity's and buildOutskirt's answers.
 * @param made { footprints, crossings, walked, town, paving, lived }: square-shapes.js's
 */
export function* finishSquare( city, made, { sea = false } = {} ) {

	const group = new Group(), colliders = new Group(), { ground } = city;
	group.name = sea ? city.name : 'outskirt';
	colliders.name = 'ground';
	group.add( colliders );
	const at = heightsOf( ground );
	if ( sea ) colliders.add( buildSea() );
	yield;
	addPonds( ground, group );
	yield;
	const tunnels = yield* tunnelParts( city, ( east, north ) => groundHeight( ground, east, north ) );
	colliders.add( tunnels.group );
	group.add( tunnels.cover );
	return { group, colliders, heightAt: at, footprints: made.footprints, onWalk: made.walked ? walksOf( city, pavementTest( city.roads, at, ground, made, city.trams ) ) : null, crossings: made.crossings, under: tunnels, town: made.town, paving: made.paving ?? made.town, lived: made.lived, dressed: currentKit().ready };

}

// The ground, and what lies on it, let open where a tunnel's ramps go down (tunnels.js).
export function openUp( root, openings ) {

	if ( openings.length || openings.insides?.length ) root.traverse( o => {

		// (Each mesh once: whatever's added later is gone over then; and what's `clear` of them keeps off them itself.)
		if ( ! o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.userData.opened || o.userData.clear || /^(water|far|buildings|tunnel.*)$/.test( o.name ) ) return;
		o.userData.opened = true;
		// (A low building on a slope has its roof under the street up the hill, and in a tunnel's way there.)
		if ( /^(roofs|parapets)$/.test( o.name ) && openings.insides ) cutOpenings( o.geometry, openings.insides, { over: - 0.5, above: 0, all: true } );
		if ( ! openings.length ) return;
		// (A ramp's own road lies just over its floor; the streets beside it, a good way over it.)
		if ( o.geometry.groups.length < 2 ) cutOpenings( o.geometry, openings, { over: o.name === 'land' ? - 9 : /^(roads|paths|bridges|lines|crossings|deck-walks)$/.test( o.name ) ? 0.6 : - 1.5, above: o.name === 'land' ? 99 : 3, flat: ! /^(land|sidewalks|plazas|deck-walks|curbs|gutters)$/.test( o.name ) } );

	} );

}

// The ground: one triangle pair per grid square, coloured by what each point is, leaving out
// squares that are all sea bed (the sea's surface covers them).
function buildGround( ground, city = null, look = null, close = null ) {

	// Plain land is grass (yards, verges, the gaps between things) except round the big buildings,
	// where it's paved: each of those marks the ground's points within 14 m of its footprint's box.
	const paved = new Uint8Array( ground.columns * ground.rows );
	for ( const [ ring, base, top ] of city?.buildings ?? [] ) {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity, area = 0;
		for ( let i = 0; i + 1 < ring.length; i += 2 ) {

			const x = ring[ i ] / 10, y = ring[ i + 1 ] / 10, j = ( i + 2 ) % ring.length;
			x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y );
			area += x * ring[ j + 1 ] / 10 - ring[ j ] / 10 * y;

		}

		if ( ( top - base ) / 10 < 11 && Math.abs( area / 2 ) < 520 ) continue;
		const c0 = Math.max( 0, Math.ceil( ( x0 - 14 - ground.west ) / ground.spacing ) ), c1 = Math.min( ground.columns - 1, Math.floor( ( x1 + 14 - ground.west ) / ground.spacing ) );
		const r0 = Math.max( 0, Math.ceil( ( ground.north - y1 - 14 ) / ground.spacing ) ), r1 = Math.min( ground.rows - 1, Math.floor( ( ground.north - y0 + 14 ) / ground.spacing ) );
		for ( let r = r0; r <= r1; r ++ ) for ( let c = c0; c <= c1; c ++ ) paved[ r * ground.columns + c ] = 1;

	}


	const gravel = new Set( city?.sheds?.gravel );	// between a big station's tracks
	const { columns, rows, spacing, west, north, heights, kinds } = ground;
	const names = ground.kinds_names ?? [ 'land', 'sea', 'green', 'sand', 'lake' ];
	// (A region's own lawn and park greens, where looks.js gives them: drier ones in a dry place.)
	const palette = names.map( name => new Color( look?.ground?.[ name ] ?? KIND_COLOURS[ name ] ?? KIND_COLOURS.land ) );
	const yard = look?.ground?.yard ? new Color( look.ground.yard ) : YARD;
	const sea = names.indexOf( 'sea' );
	const position = new Float32Array( columns * rows * 3 );
	const colour = new Float32Array( columns * rows * 3 );
	for ( let r = 0; r < rows; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const i = r * columns + c;
		position[ i * 3 ] = - ( west + c * spacing );
		position[ i * 3 + 1 ] = heights[ i ];
		position[ i * 3 + 2 ] = north - r * spacing;
		const land = names[ kinds[ i ] ] === 'land';
		let tint = land && city && ( close || ! paved[ i ] ) ? yard : palette[ kinds[ i ] ] ?? palette[ 0 ];
		if ( land && gravel.has( i ) ) tint = TRACKSIDE;
		if ( names[ kinds[ i ] ] === 'crop' ) {

			const e = west + c * spacing, n = north - r * spacing;
			const fx = Math.floor( ( e * 0.96 + n * 0.28 ) / 150 ), fy = Math.floor( ( n * 0.96 - e * 0.28 ) / 110 );
			const pick = Math.abs( Math.sin( fx * 127.1 + fy * 311.7 ) * 43758.5453 ) % 1;
			tint = CROPS[ Math.floor( pick * CROPS.length ) ];

		}
		// (A farm is its crop's own colour, from as far as it can be seen: farm-plan.js.)
		if ( ground.farm?.[ i ] ) tint = FARM_GROUND[ ground.farm[ i ] ];
		colour[ i * 3 ] = tint.r; colour[ i * 3 + 1 ] = tint.g; colour[ i * 3 + 2 ] = tint.b;

	}

	const index = [];
	const shore = shoreline( ground, columns * rows, i => ( { r: colour[ i * 3 ], g: colour[ i * 3 + 1 ], b: colour[ i * 3 + 2 ] } ), look?.ground?.sand );
	for ( let r = 0; r < rows - 1; r ++ ) for ( let c = 0; c < columns - 1; c ++ ) {

		const a = r * columns + c, b = a + 1, d = a + columns, e = d + 1;
		if ( kinds[ a ] === sea && kinds[ b ] === sea && kinds[ d ] === sea && kinds[ e ] === sea ) continue;
		// (One across the shore is cut off along it, with its quay, beach or rocks: shore.js.)
		if ( shore.mixed( r, c ) ) continue;
		index.push( a, d, b, b, d, e );

	}

	const geometry = new BufferGeometry();
	const joined = ( list, more ) => { const all = new Float32Array( list.length + more.length ); all.set( list ); all.set( more, list.length ); return all; };
	geometry.setAttribute( 'position', new BufferAttribute( joined( position, shore.position ), 3 ) );
	geometry.setAttribute( 'color', new BufferAttribute( joined( colour, shore.colour ), 3 ) );
	for ( const i of shore.index ) index.push( i );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	// (Under the streets it's let down a little, so none of it shows through where they lie level across.)
	if ( close && city?.graded ) for ( let i = 0; i < columns * rows; i ++ ) {

		const q = close.field.near( - position[ i * 3 ], position[ i * 3 + 2 ] );
		if ( q && ! q.s.deck && q.edge < - 0.5 ) position[ i * 3 + 1 ] -= Math.min( 0.35, ( - 0.5 - q.edge ) * 0.2 );

	}

	// (And under an airport's pavement.)
	const field = close && airfieldTest( city?.airport );
	if ( field ) for ( let i = 0; i < columns * rows; i ++ ) if ( field.on( - position[ i * 3 ], position[ i * 3 + 2 ], - 1 ) ) position[ i * 3 + 1 ] -= 0.25;

	geometry.computeBoundingBox();
	geometry.computeBoundingSphere();
	if ( close ) {

		// (What it's made of close up: ground-materials.js.)
		close.land = { colour, ...groundLook( ground, names, city?.roads ?? [], close.built, look?.ground?.gravel ), snow: ground.snow };
		close.material = materialOf( 'land', look );
		close.dry = look?.ground?.dry;
		// (The shore's own points, shore.js, after the grid's, look as the nearest of the grid's do.)
		const { splat, lay } = close.land, own = columns * rows, extra = shore.position.length / 3;
		const allSplat = new Uint8Array( ( own + extra ) * 4 ), allLay = new Float32Array( ( own + extra ) * 4 );
		for ( let i = 0; i < own * 4; i ++ ) allSplat[ i ] = Math.round( splat[ i ] * 255 );
		// (And how white with snow it is there: snow.js.)
		for ( let i = 0; i < own; i ++ ) { for ( let k = 0; k < 3; k ++ ) allLay[ i * 4 + k ] = lay[ i * 3 + k ]; allLay[ i * 4 + 3 ] = ( ground.snow?.[ i ] ?? 0 ) / 255; }
		for ( let i = 0; i < extra; i ++ ) {

			const c = Math.min( columns - 1, Math.max( 0, Math.round( ( - shore.position[ i * 3 ] - ground.west ) / ground.spacing ) ) ), r = Math.min( rows - 1, Math.max( 0, Math.round( ( ground.north - shore.position[ i * 3 + 2 ] ) / ground.spacing ) ) ), from = r * columns + c;
			// (A quay's wall is stone, whatever grows at the top of it.)
			for ( let k = 0; k < 4; k ++ ) allSplat[ ( own + i ) * 4 + k ] = shore.walls[ i ] ? 0 : allSplat[ from * 4 + k ];
			for ( let k = 0; k < 4; k ++ ) allLay[ ( own + i ) * 4 + k ] = allLay[ from * 4 + k ];

		}

		geometry.setAttribute( 'splat', new BufferAttribute( allSplat, 4, true ) );
		geometry.setAttribute( 'lay', new BufferAttribute( allLay, 4 ) );

	}
	const mesh = new Mesh( geometry, close?.material ?? groundMaterial( palette[ names.indexOf( 'land' ) ] ?? palette[ 0 ], look?.ground?.dry ) );
	mesh.name = 'land';
	return mesh;

}

// The ground's material: its kinds' colours, with plain land broken into lawns and paving in
// patches a few tens of metres across (from a value noise of where it is), and a little grain over
// everything so wide flat areas don't read as one flat colour.
function groundMaterial( land, dry = 0 ) {

	const material = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } );
	material.onBeforeCompile = shader => {

		shader.uniforms.landColour = { value: new Vector3( land.r, land.g, land.b ) };
		// (How dry the region's grass is, 0 to 1: more and yellower dry reaches.)
		shader.uniforms.turfDry = { value: dry };
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nvarying vec2 vGround;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvGround = ( modelMatrix * vec4( position, 1.0 ) ).xz;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec2 vGround;
uniform vec3 landColour;
uniform float turfDry;
float groundHash( vec2 p ) { p = mod( p, 289.0 ); return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float groundNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( groundHash( i ), groundHash( i + vec2( 1, 0 ) ), f.x ), mix( groundHash( i + vec2( 0, 1 ) ), groundHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
float isLand = 1.0 - smoothstep( 0.02, 0.06, distance( diffuseColor.rgb, landColour ) );
float patches = groundNoise( vGround / 38.0 ) * 0.65 + groundNoise( vGround / 11.0 ) * 0.35;
vec3 lawn = vec3( 0.14, 0.21, 0.09 ) * ( 0.85 + 0.3 * groundNoise( vGround / 4.0 ) ), paving = vec3( 0.42, 0.41, 0.38 );
// (Paving is slabs, 3 m a side, each a touch its own grey, with a dark joint; some reaches of it are gravel.)
vec2 slab = vGround / 3.0;
paving *= 0.94 + 0.1 * groundHash( floor( slab ) );
paving *= 1.0 - 0.16 * ( 1.0 - smoothstep( 0.0, 0.035, min( min( fract( slab.x ), 1.0 - fract( slab.x ) ), min( fract( slab.y ), 1.0 - fract( slab.y ) ) ) ) );
float gravelly = smoothstep( 0.6, 0.66, groundNoise( vGround / 31.0 + 17.0 ) );
paving = mix( paving, vec3( 0.47, 0.44, 0.38 ) * ( 0.8 + 0.4 * groundNoise( vGround / 0.22 ) ), gravelly );
diffuseColor.rgb = mix( diffuseColor.rgb, mix( paving, lawn, smoothstep( 0.47, 0.51, patches ) ), isLand );
// Grass isn't one green: drier, yellower reaches, darker rough ones, mown stripes on some lawns,
// and tufts close up.
float green = step( diffuseColor.r * 1.08, diffuseColor.g ) * step( diffuseColor.b * 1.15, diffuseColor.g );
vec3 turf = diffuseColor.rgb;
turf = mix( turf, turf * vec3( 1.3, 1.14, 0.7 ), smoothstep( 0.52 - 0.4 * turfDry, 0.74 - 0.3 * turfDry, groundNoise( vGround / 23.0 + 3.0 ) ) * ( 0.55 + 0.4 * turfDry ) );
turf = mix( turf, turf * vec3( 0.72, 0.86, 0.68 ), smoothstep( 0.58, 0.8, groundNoise( vGround / 15.0 + 11.0 ) ) * 0.65 );
turf *= 1.0 + 0.09 * ( step( 0.5, fract( ( vGround.x * 0.8 + vGround.y * 0.6 ) / 4.4 ) ) - 0.5 ) * step( 0.55, groundNoise( vGround / 120.0 + 7.0 ) );
turf *= 0.9 + 0.2 * groundNoise( vGround / 0.35 );
diffuseColor.rgb = mix( diffuseColor.rgb, turf, green );
diffuseColor.rgb *= 0.93 + 0.14 * groundNoise( vGround / 2.5 );` );

	};
	return material;

}

// Streets: a strip each, mitred at the bends, at its kind's lift (bridges at their heights, with a
// deck under them), and lines down the middle of the wider ones.
function buildRoads( city, colliders, group, at, close = null ) {

	// How near anything is to the streets' edges, and in a place built from the open map, its region's
	// ways and where its streets are crossed (pavement.js).
	const field = close?.field ?? null;
	const region = close && city.graded ? regionOf( city.origin ) : null;
	const plan = region ? planCrossings( city, field, close.built ) : null;
	// Whether a stop line belongs at none of these spots of a street running (ux, uy): most of them are out in the middle of a
	// junction of three streets or more, on another's road, or on the bars of another's crossing.
	const crossingsBy = new Map();
	for ( const c of plan?.crossings ?? [] ) if ( c[ 5 ] !== 3 ) {

		// (One over a whole wide avenue reaches past the squares next to its middle's.)
		const half = c[ 3 ] / 20, h = c[ 2 ] / 1800 * Math.PI;
		for ( const cell of new Set( ( half < 15 ? [ 0 ] : [ 15 - half, 0, half - 15 ] ).map( o => `${ Math.floor( ( c[ 0 ] / 10 + Math.cos( h ) * o ) / 16 ) },${ Math.floor( ( c[ 1 ] / 10 - Math.sin( h ) * o ) / 16 ) }` ) ) ) { if ( ! crossingsBy.has( cell ) ) crossingsBy.set( cell, [] ); crossingsBy.get( cell ).push( c ); }

	}
	const onBars = ( x, y, road ) => { const cx = Math.floor( x / 16 ), cy = Math.floor( y / 16 ); for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const c of crossingsBy.get( `${ cx + i },${ cy + j }` ) ?? [] ) { if ( c[ 6 ] === road ) continue; const h = c[ 2 ] / 1800 * Math.PI, dx = x - c[ 0 ] / 10, dy = y - c[ 1 ] / 10; if ( Math.abs( dx * Math.sin( h ) + dy * Math.cos( h ) ) < region.long / 2 + 0.3 && Math.abs( dx * Math.cos( h ) - dy * Math.sin( h ) ) < c[ 3 ] / 20 ) return true; } return false; };
	const outOnAnother = ( x, y, ux, uy, road ) => field.listAt( x, y ).some( o => o.road !== road && ! o.deck && Math.abs( o.ux * uy - o.uy * ux ) > 0.4 && field.edgeOf( o, x, y ) < - 0.4 );
	const noStop = ( spots, ux, uy, road ) => plan && spots.filter( ( [ x, y ] ) => outOnAnother( x, y, ux, uy, road ) || onBars( x, y, road ) || throughStop( x, y, road + 1 ) ).length * 2 >= spots.length;
	// (Where two streets run into each other at a slant each has its stop line: the second leaves out what would go through the first.)
	const stopped = new Map();
	const throughStop = ( x, y, road ) => { const cx = Math.floor( x / 2 ), cy = Math.floor( y / 2 ); for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const o of stopped.get( `${ cx + i },${ cy + j }` ) ?? [] ) if ( o[ 2 ] !== road && Math.hypot( o[ 0 ] - x, o[ 1 ] - y ) < 1.6 ) return true; return false; };
	// (And one middle line there, the wider street's.)
	const inWider = ( x, y, ux, uy, road ) => plan && field.listAt( x, y ).some( o => o.road !== road && ! o.deck && ! o.highway && Math.abs( o.ux * uy - o.uy * ux ) > 0.1 && ( o.half * 2 - city.roads[ road ][ 1 ] || road - o.road ) > 0 && field.edgeOf( o, x, y ) < - 1.5 );
	const between = region && ! region.yellow ? 'white' : 'yellow';
	// (1 where they drive on the right, -1 on the left.)
	const hand = drivesOn( city.origin );

	// (Streets in a place built from the open map lie level across: place.js graded the ground to them.)
	const graded = !! city.graded;

	// Where the streets' own asphalt is (not the paths'), for the sidewalks to stop at.
	const shelves = city.ground?.beds ? shelvesOf( city.ground.beds ) : null;
	const asphaltNear = roadGrid( { roads: city.roads.filter( road => road[ 2 ] !== 'path' ) } );

	const roads = close ? new RoadBuilder() : new Builder( { uv: true } );
	// Streets OpenStreetMap maps as concrete, pavers or gravel (scripts/make-lanes.py), each its own mesh.
	const laid = [ roads, ...[ 1, 2, 3, 4 ].map( () => close ? new RoadBuilder() : new Builder( { uv: true } ) ) ];
	// The streets that are red, by name (regions.js).
	const { of: named, streets: saidOf } = city.street?.names ?? {}, reds = close && named && REGIONS[ city.region ]?.red, isRed = road => !! reds && reds.test( saidOf?.[ ( named[ road ] ?? 0 ) - 1 ] ?? '' );
	const mapped = city.lanes ?? {};
	// (What a street's laid with, by its number: for the bits at its corners.)
	const surfaces = new Map(), surfaceBy = road => { if ( ! surfaces.has( road ) ) surfaces.set( road, isRed( road ) ? laid[ 4 ] : laid[ mapped[ city.roads[ road ]?.[ 0 ].slice( 0, 4 ).join() ]?.[ 0 ] ?? 0 ] ?? roads ); return surfaces.get( road ); };
	// (Their uv: how much of a town each is in: paved there, trodden grit outside it.)
	const paths = new Builder( { uv: true } ), { columns: townWide, rows: townDeep, spacing: townStep, west: townWest, north: townNorth } = city.ground ?? {};
	const townAt = ( x, y ) => close?.built.town?.[ Math.max( 0, Math.min( townDeep - 1, Math.round( ( townNorth - y ) / townStep ) ) ) * townWide + Math.max( 0, Math.min( townWide - 1, Math.round( ( x - townWest ) / townStep ) ) ) ] ?? 0;
	// Sidewalks: a pale strip 2.5 m wider each side under streets (not alleys, paths or bridges),
	// just under the lowest street so every street crossing one shows on top.
	const walks = new Builder();
	const decks = new Builder();
	// (A footbridge's planks and railings, where the region has places of its own: timber out of town, steel in it.)
	const foot = { timber: new Builder( { uv: true } ), steel: new Builder( { uv: true } ), pier: new Builder( { uv: true } ) };
	// (The squares of 12 m with a raised road in them: a sidewalk on a road's own bridge isn't of timber, whatever is under it.)
	const aloft = new Set(), squareAt = ( x, y ) => Math.floor( x / 12 ) * 65536 + Math.floor( y / 12 );
	if ( close?.built.town ) for ( const [ flat, , kind, up ] of city.roads ) if ( up && kind !== 'path' ) for ( let i = 2; i < flat.length; i += 2 ) {

		const x0 = flat[ i - 2 ] / 10, y0 = flat[ i - 1 ] / 10, dx = flat[ i ] / 10 - x0, dy = flat[ i + 1 ] / 10 - y0, n = Math.ceil( Math.hypot( dx, dy ) / 6 ) || 1;
		for ( let k = 0; k <= n; k ++ ) aloft.add( squareAt( x0 + dx * k / n, y0 + dy * k / n ) );

	}
	const boards = ( city.pier_decks ?? [] ).map( flat => { const p = Array.from( { length: flat.length / 2 }, ( _, i ) => new Vector2( flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10 ) ), xs = p.map( v => v.x ), ys = p.map( v => v.y ); return { p, x0: Math.min( ...xs ), x1: Math.max( ...xs ), y0: Math.min( ...ys ), y1: Math.max( ...ys ) }; } );
	const onBoards = ( x, y ) => boards.some( z => x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1 && insideRing( z.p, x, y ) ) && landHeight( city.ground, x, y ) < 0;
	const besideDeck = p => p.filter( ( { x, y } ) => [ - 12, 0, 12 ].some( dx => [ - 12, 0, 12 ].some( dy => aloft.has( squareAt( x + dx, y + dy ) ) ) ) ).length > p.length * 0.4;
	const lines = { yellow: new Builder(), white: new Builder(), red: new Builder(), green: new Builder(), blue: new Builder(), brick: new Builder(), tar: new Builder() };
	const marked = { ...lanePaint( city.origin ), hand };
	// (A cycleway's, till the sidewalks are laid: it runs over them.)
	const cycling = [], fills = [];	// (fills: the bus and bike lanes' paint on the ground's streets, laid at the end by layFills().)
	// Bridges' points: an end only one of them has is where the bridge meets the street. (All their
	// points, not only their ends: a slip road leaves a bridge part way along it.)
	const joins = new Map();
	for ( const [ line, , , heights ] of city.roads ) {

		if ( heights ) for ( let k = 0; k < line.length; k += 2 ) joins.set( `${ line[ k ] },${ line[ k + 1 ] }`, ( joins.get( `${ line[ k ] },${ line[ k + 1 ] }` ) ?? 0 ) + 1 );

	}

	// Where streets meet: a point three or more arms of them leave from, and the widest of them
	// there. A street's lines stop short of it, behind a stop line.
	const meets = new Map();
	for ( const [ line, width, kind, heights, , , , highway ] of city.roads ) {

		if ( kind === 'path' || width < 6 || heights ) continue;
		for ( let k = 0; k < line.length; k += 2 ) {

			const key = `${ line[ k ] },${ line[ k + 1 ] }`;
			const meet = meets.get( key ) ?? { arms: 0, width: 0, ways: 0 };
			meet.arms += k === 0 || k === line.length - 2 ? 1 : 2;
			meet.width = Math.max( meet.width, width );
			meet.ways ++;
			// (Where only highways and their slip roads meet nothing stops.)
			if ( ! highway ) meet.street = true;
			meets.set( key, meet );

		}

	}

	// Every street's stretches by where they are (16 m squares), so one street's paint stops where
	// another street crosses it: [ ax, ay, bx, by, half width, the street's number, on a deck ].
	const stretches = new Map();
	const square = ( x, y ) => ( Math.floor( x / 16 ) + 4096 ) * 8192 + Math.floor( y / 16 ) + 4096;
	city.roads.forEach( ( [ line, width, kind, heights ], number ) => {

		if ( kind === 'path' || width < 5.5 || line.length < 4 ) return;
		for ( let k = 0; k + 3 < line.length; k += 2 ) {

			const ax = dm( line[ k ] ), ay = dm( line[ k + 1 ] ), bx = dm( line[ k + 2 ] ), by = dm( line[ k + 3 ] );
			const stretch = [ ax, ay, bx, by, width / 2, number + 1, heights ? 1 : 0 ];
			const steps = Math.max( 1, Math.ceil( Math.hypot( bx - ax, by - ay ) / 8 ) );
			let last = null;
			for ( let s = 0; s <= steps; s ++ ) {

				const key = square( ax + ( bx - ax ) * s / steps, ay + ( by - ay ) * s / steps );
				if ( key === last ) continue;
				last = key;
				if ( ! stretches.has( key ) ) stretches.set( key, [] );
				stretches.get( key ).push( stretch );

			}

		}

	} );
	// The highways by where they are, each at its own surface's height (highways.js).
	const highways = highwayGrid( city.roads, ( road, k, t, x, y ) => { const heights = city.roads[ road ][ 3 ]; return heights ? Math.max( dm( heights[ k ] + ( heights[ k + 1 ] - heights[ k ] ) * t ), at( x, y ) ) : at( x, y ); } );
	// Whether a highway's own line there, on road `number`, is lost in another's lanes: 0 no, 1 that's a slip road leaving or joining
	// it (its edge line's broken there), 2 the line isn't there at all.
	const merged = ( x, y, up, number, highway ) => {

		let most = 0;
		for ( const o of highways.at( x, y, number - 1 ) ) if ( Math.abs( o.off ) < o.half - 0.15 && Math.abs( o.up - up ) < 1 ) most = Math.max( most, highway === HIGHWAY && o.kind === SLIP ? 1 : 2 );
		return most;

	};
	// Whether (x, y) on street `number`, running (ux, uy) there, is within another street that crosses it.
	const crossed = ( x, y, ux, uy, number, deck ) => {

		const highway = city.roads[ number - 1 ][ 7 ];
		const cx = Math.floor( x / 16 ), cy = Math.floor( y / 16 );
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) {

			const list = stretches.get( ( cx + i + 4096 ) * 8192 + cy + j + 4096 );
			if ( ! list ) continue;
			for ( const [ ax, ay, bx, by, half, other, onDeck ] of list ) {

				if ( other === number || onDeck !== deck || highway && city.roads[ other - 1 ][ 7 ] ) continue;
				const dx = bx - ax, dy = by - ay, long = Math.hypot( dx, dy );
				if ( long < 0.1 || Math.abs( ( dx * ux + dy * uy ) / long ) > 0.9 ) continue;
				const t = Math.min( 1, Math.max( 0, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( long * long ) ) );
				if ( Math.hypot( x - ax - dx * t, y - ay - dy * t ) < half + 0.2 ) return true;

			}

		}

		return false;

	};

	// Whether the kerb of a street is no kerb there, but in another's road that runs along beside it: a wide one mapped as two
	// (x, y the kerb's; mx, my the street's own middle).
	const besideAnother = ( x, y, mx, my, ux, uy, number ) => {

		const cx = Math.floor( x / 16 ), cy = Math.floor( y / 16 );
		for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) for ( const [ ax, ay, bx, by, half, other, onDeck ] of stretches.get( ( cx + i + 4096 ) * 8192 + cy + j + 4096 ) ?? [] ) {

			if ( other === number || onDeck ) continue;
			const dx = bx - ax, dy = by - ay, long = Math.hypot( dx, dy );
			if ( long < 0.1 || Math.abs( ( dx * ux + dy * uy ) / long ) <= 0.9 ) continue;
			const along = ( ( x - ax ) * dx + ( y - ay ) * dy ) / long, off = ( px, py ) => Math.abs( ( px - ax ) * dy - ( py - ay ) * dx ) / long;
			// (Or with only a line of cobbles between the two.)
			if ( along > - 0.5 && along < long + 0.5 && off( x, y ) < half + 1.8 && off( mx, my ) > 1.5 ) return true;

		}

		return false;

	};

	// A street's painted lines: each its colour, how far left of the middle it runs, and its dashes
	// (0 for an unbroken line). Yellow between the two directions (two unbroken lines on a main
	// street or one of three lanes and more, dashes on the rest), white dashes between lanes going
	// the same way; a one-way street has no yellow; a side street with no lanes mapped has no paint.
	const paintOf = ( [ line, width, kind, heights, , , , highway ], id ) => {

		const specs = [];
		// (A highway's edges and lanes, m left of its middle: yellow where two ways are parted by yellow. The other way round where they drive on the left.)
		if ( highway && width >= 6 ) {

			const { edges, dashes, middle } = layout( width, !! ( ( mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ]?.[ 3 ] ?? 0 ) & 16 ) );
			specs.push( { paint: middle ? 'white' : between, off: - edges[ 0 ] * hand, on: 0, edge: true, j0: null, j1: null }, { paint: 'white', off: - edges[ 1 ] * hand, on: 0, edge: true, j0: null, j1: null } );
			for ( const off of dashes ) specs.push( { paint: 'white', off: - off * hand, on: 3, gap: 9, j0: null, j1: null } );
			if ( middle ) for ( const off of [ 0.13, - 0.13 ] ) specs.push( { paint: between, off, on: 0, j0: null, j1: null } );
			return specs;

		}

		// (Britain's yellow lines at a town street's kerbs, where nobody parks: two, or one along some side streets.)
		if ( region?.studs && ! heights && width >= 5 && ( kind === 'major' || kind === 'minor' ) && townAt( dm( line[ 0 ] ), dm( line[ 1 ] ) ) > 0.5 ) {

			const parked = parkingSides( id, width, kind ), two = kind === 'major' || id * 0.618034 % 1 < 0.6;
			for ( const side of [ - 1, 1 ] ) if ( ! parked.includes( side ) ) for ( const off of two ? [ 0.26, 0.5 ] : [ 0.3 ] ) specs.push( { paint: 'yellow', off: - side * ( width / 2 - off ), on: 0, j0: null, j1: null, kerb: true } );

		}

		if ( kind === 'path' || width < 7 ) return specs;
		const [ , forward = 0, backward = 0, flags = 0 ] = mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ] || [];
		if ( flags & 1 ) return specs;
		const section = sectionOf( mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ] );
		if ( section ) return specs.concat( linesOf( section, between ).map( spec => ( { ...spec, j0: null, j1: null } ) ) );
		const total = forward + backward;
		const add = ( paint, off, on = 0 ) => specs.push( { paint, off, on, j0: null, j1: null } );
		if ( total ) {

			const each = Math.min( 3.6, ( width - 0.8 ) / total ), parting = hand * each * ( forward - backward ) / 2;
			if ( forward && backward ) {

				if ( between === 'white' ) add( 'white', parting, 3 );
				else if ( kind === 'major' || total >= 3 ) { add( 'yellow', parting + 0.13 ); add( 'yellow', parting - 0.13 ); } else add( 'yellow', parting, 3 );

			}

			for ( let k = 1; k < forward; k ++ ) add( 'white', parting - hand * each * k, 3 );
			for ( let k = 1; k < backward; k ++ ) add( 'white', parting + hand * each * k, 3 );

		} else if ( flags & 2 ) {

			// (No paint down it.)

		} else if ( flags & 16 ) {

			if ( width >= 9 ) add( 'white', 0, 3 );

		} else {

			if ( between === 'white' ) { if ( width >= 13 && ! region?.studs ) { add( 'white', 0.13 ); add( 'white', - 0.13 ); } else add( 'white', 0, 3 ); }
			else if ( kind === 'major' || width >= 13 ) { add( 'yellow', 0.13 ); add( 'yellow', - 0.13 ); } else add( 'yellow', 0, 3 );
			if ( width >= 13 ) {

				const lanes = width >= 21 ? 3 : 2, each = ( width / 2 - ( kind !== 'major' ? 2.3 : 0.4 ) ) / lanes;
				for ( let k = 1; k < lanes; k ++ ) for ( const side of [ - 1, 1 ] ) add( 'white', side * each * k, 3 );
				// (A street with parking at its kerbs: an unbroken white line where the parking starts.)
				if ( kind !== 'major' ) for ( const side of [ - 1, 1 ] ) add( 'white', side * ( width / 2 - 2.3 ) );

			}

		}

		// A painted bike lane at the kerb: its unbroken white line.
		if ( flags & 4 ) add( 'white', - ( width / 2 - 1.7 ) );
		if ( flags & 8 ) add( 'white', width / 2 - 1.7 );
		return specs;

	};
	// Which streets end at each point: where just two do, one carries on as the other, and where
	// their lines differ (a turn lane begins, three lanes become two) each line eases across to
	// meet the other's over the last TAPER m, half the way each, instead of jumping sideways.
	const TAPER = 28;
	const ends = new Map();
	city.roads.forEach( ( [ line, width, kind ], index ) => {

		if ( kind === 'path' || width < 6 || line.length < 4 ) return;
		for ( const start of [ true, false ] ) {

			const k = start ? 0 : line.length - 2, key = `${ line[ k ] },${ line[ k + 1 ] }`;
			if ( ! ends.has( key ) ) ends.set( key, [] );
			ends.get( key ).push( { index, start } );

		}

	} );
	const joint = ( specs, index, start, line ) => {

		const k = start ? 0 : line.length - 2, key = `${ line[ k ] },${ line[ k + 1 ] }`;
		const list = ends.get( key );
		if ( ! list || list.length !== 2 || ( meets.get( key )?.arms ?? 2 ) > 2 ) return;
		const other = list.find( o => o.index !== index );
		if ( ! other ) return;
		// (The other street's lines as this one sees them: mirrored when the two run opposite ways.)
		const sign = other.start === start ? - 1 : 1;
		const theirs = paintOf( city.roads[ other.index ], other.index ).filter( t => ! t.kerb ).map( t => ( { paint: t.paint, off: t.off * sign } ) );
		if ( ! theirs.length ) return;
		const pairs = [];
		specs.forEach( ( m, i ) => theirs.forEach( ( t, j ) => { if ( m.paint === t.paint && Math.abs( m.off - t.off ) < 2.6 ) pairs.push( [ Math.abs( m.off - t.off ), i, j ] ); } ) );
		pairs.sort( ( a, b ) => a[ 0 ] - b[ 0 ] );
		const mine = new Map(), taken = new Set();
		for ( const [ , i, j ] of pairs ) if ( ! mine.has( i ) && ! taken.has( j ) ) { mine.set( i, ( specs[ i ].off + theirs[ j ].off ) / 2 ); taken.add( j ); }
		// A line the other street hasn't got springs from the nearest line that carries on.
		const held = [ ...mine.values() ];
		specs.forEach( ( m, i ) => {

			if ( m.kerb ) return;
			let to = mine.get( i );
			if ( to === undefined && held.length ) to = held.reduce( ( best, v ) => Math.abs( v - m.off ) < Math.abs( best - m.off ) ? v : best );
			if ( to !== undefined && Math.abs( to - m.off ) > 0.03 && Math.abs( to - m.off ) < 4.5 ) m[ start ? 'j0' : 'j1' ] = to;

		} );

	};

	let roadNumber = 0;
	// How the bridges' pieces fit together (deck-joints.js), and the corners of those that meet at each joint.
	const jointOf = deckJoints( city.roads ), others = deckGrid( city.roads ), ending = new Map();
	const barriers = [], rails = [];	// (Along the highways: highways.js.)
	for ( const [ line, width, kind, heights, deckWalks, ramp, bored, highway ] of city.roads ) {

		roadNumber ++;
		// (A tunnel's own road is laid with its walls: tunnels.js.)
		if ( bored === 1 || bored >= 3 ) continue;
		// This street's junctions: where, and how far from each its lines stop.
		const junctions = [];
		if ( kind !== 'path' && width >= ( region?.studs ? 5 : 7 ) && ! heights ) for ( let k = 0; k < line.length; k += 2 ) {

			const meet = meets.get( `${ line[ k ] },${ line[ k + 1 ] }` );
			if ( meet && meet.street && meet.ways > 1 && meet.arms >= 3 ) {

				// (Behind its crossing, where it has one there.)
				const [ before, after ] = plan?.clearOf( roadNumber - 1, k / 2 ) ?? [ 0, 0 ], clear = meet.width / 2 + 1.2;
				junctions.push( { at: new Vector2( dm( line[ k ] ), dm( line[ k + 1 ] ) ), before: before || clear, after: after || clear, ends: k === 0 || k === line.length - 2, lit: ! region?.studs || plan.litAt( dm( line[ k ] ), dm( line[ k + 1 ] ) ) } );

			}

		}

		// Bridges at their decks' heights; the rest every DRAPE m along, over the ground there.
		const p = heights ? points( line ) : drape( points( line ) );
		if ( p.length < 2 ) continue;
		const lift = highway === SLIP ? LIFTS.slip : region && ! heights && kind === 'major' ? LIFTS.major : LIFT[ kind ] ?? LIFT.minor;
		// (Neither a ramp nor a bridge is ever under the ground it comes down to: a quay is higher than the river's level.)
		const level = heights ? heights.map( ( y, i ) => ramp || ! bored ? Math.max( dm( y ), at( p[ i ].x, p[ i ].y ) ) : dm( y ) ) : p.map( v => at( v.x, v.y ) );
		// A bridge comes down onto the street at each end (its deck is kept half a metre and more
		// clear of the ground, which would be a step to drive into): over the first metres from an
		// end its clearance shrinks to nothing, further for a deck that ends high. (Where decks.js
		// worked the heights out, in a built place, they come down to the street already.)
		const clear = heights ? level.map( ( y, i ) => y - at( p[ i ].x, p[ i ].y ) ) : null;
		if ( heights ) for ( const end of [ 0, p.length - 1 ] ) {

			const k = end * 2;
			if ( joins.get( `${ line[ k ] },${ line[ k + 1 ] }` ) !== 1 || clear[ end ] <= 0 || clear[ end ] > ( graded ? 1 : 9 ) ) continue;
			const reach = Math.max( 10, clear[ end ] * 8 );
			const step = end ? - 1 : 1, over = clear[ end ];
			let along = 0;
			for ( let i = end; i >= 0 && i < p.length && along < reach; i += step ) {

				if ( i !== end ) along += p[ i ].distanceTo( p[ i - step ] );
				if ( along >= reach ) break;
				const t = along / reach;
				// (One worked out from the ground gives up only what it's over by at its end: over a canal it would dip to the water.)
				clear[ i ] = graded ? Math.max( 0, clear[ i ] - over * ( 1 - t * t * ( 3 - 2 * t ) ) ) : Math.min( clear[ i ], Math.max( clear[ i ], 0 ) * t * t * ( 3 - 2 * t ) );
				level[ i ] = at( p[ i ].x, p[ i ].y ) + clear[ i ];

			}

		}

		const h = i => level[ i ] + lift;
		const half = width / 2;
		// Each point's sideways offset: the average of its two segments' normals, lengthened at a bend.
		// (At an end that runs on into the next piece of a bridge, that one's too.)
		const joined = [ jointOf( roadNumber - 1, 0 ), jointOf( roadNumber - 1, 1 ) ];
		const sides = p.map( ( v, i ) => {

			const a = p[ Math.max( 0, i - 1 ) ], b = p[ Math.min( p.length - 1, i + 1 ) ], end = i === 0 ? joined[ 0 ] : i === p.length - 1 ? joined[ 1 ] : null;
			const prev = i > 0 ? v.clone().sub( a ).normalize() : end?.next ? new Vector2( - end.next[ 0 ], - end.next[ 1 ] ) : null;
			const next = i < p.length - 1 ? b.clone().sub( v ).normalize() : end?.next ? new Vector2( ...end.next ) : null;
			const dir = ( prev && next ? prev.add( next ) : prev ?? next ).normalize();
			const normal = new Vector2( - dir.y, dir.x );
			const bend = prev && next ? Math.max( 0.5, normal.dot( new Vector2( - next.y, next.x ) ) ) : 1;
			return normal.multiplyScalar( ( end?.half ?? half ) / bend );

		} );
		// What the map says of this street: its surface, lanes each way, paint and turn lanes.
		const [ surfaceKind = 0, forward = 0, backward = 0, flags = 0, turnsAhead = '', turnsBack = '' ] = ( kind !== 'path' && mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ] ) || [];
		const bare = flags & 1, quiet = flags & 2, oneway = flags & 16;
		// (What runs along it, where the city's own records say: street-section.js.)
		const cycles = kind === 'path' && close && ( mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ]?.[ 3 ] ?? 0 ) & 32, laying = [];
		const section = cycles ? cycleway( width ) : kind === 'path' ? null : sectionOf( mapped[ `${ line[ 0 ] },${ line[ 1 ] },${ line[ 2 ] },${ line[ 3 ] }` ] ), driven = section?.filter( strip => strip.kind === 'lane' || strip.kind === 'bus' );
		const total = forward + backward;
		// Its lanes' width, and where the two directions part (m left of the middle).
		const each = total ? Math.min( 3.6, ( width - 0.8 ) / total ) : 0;
		const parting = hand * each * ( forward - backward ) / 2;
		// Turn arrows: a row some way back from the end its lanes drive to.
		let reach = 0;
		for ( let i = 0; i < p.length - 1; i ++ ) reach += p[ i ].distanceTo( p[ i + 1 ] );
		const specs = paintOf( [ line, width, kind, heights, null, 0, 0, highway ], roadNumber - 1 );
		if ( specs.length && reach > 12 ) for ( const start of [ true, false ] ) joint( specs, roadNumber - 1, start, line );
		const ease = Math.min( TAPER, reach / 2 );
		// How far left of the middle a line runs, d m along the street.
		const offAt = ( spec, d ) => {

			let off = spec.off;
			if ( spec.j0 !== null && d < ease ) { const t = 1 - d / ease; off += ( spec.j0 - spec.off ) * t * t * ( 3 - 2 * t ); }
			if ( spec.j1 !== null && d > reach - ease ) { const t = 1 - ( reach - d ) / ease; off += ( spec.j1 - spec.off ) * t * t * ( 3 - 2 * t ); }
			return off;

		};
		// (The scraps of a highway's edge lines between two others it joins: none of those.)
		if ( highway && highways.some && reach > 14 ) for ( const spec of specs ) if ( spec.edge ) {

			const lost = [];
			for ( let i = 0, before = 0; i < p.length - 1; i ++ ) {

				const a = p[ i ], b = p[ i + 1 ], long = a.distanceTo( b ), ux = ( b.x - a.x ) / long, uy = ( b.y - a.y ) / long;
				for ( let d = lost.length + 0.5; d < before + long; d ++ ) { const t = d - before, off = offAt( spec, d ); lost.push( merged( a.x + ux * t - uy * off, a.y + uy * t + ux * off, level[ i ] + ( level[ i + 1 ] - level[ i ] ) * t / long, roadNumber, highway ) === 2 ); }
				before += long;

			}

			spec.scraps = edgeScraps( lost );

		}

		const arrows = [];
		if ( reach > 44 && ! heights ) {

			if ( turnsAhead ) arrows.push( { at: reach - 17, sign: 1, lanes: turnsAhead.split( '|' ) } );
			if ( turnsBack ) arrows.push( { at: 17, sign: - 1, lanes: turnsBack.split( '|' ) } );

		}

		for ( const { road, ...arrow } of plan?.arrows ?? [] ) if ( road === roadNumber - 1 && ! heights ) arrows.push( arrow );

		// Where the ground's higher along a street's middle than at its edges (a ridge under it), both
		// edges come up by the difference, so the ground doesn't show through the middle.
		const crown = heights ? null : p.map( ( v, i ) => {

			const l = v.clone().add( sides[ i ] ), r = v.clone().sub( sides[ i ] );
			const rise = level[ i ] - ( Math.max( at( l.x, l.y ), level[ i ] - 0.6 ) + Math.max( at( r.x, r.y ), level[ i ] - 0.6 ) ) / 2;
			return rise > 0.03 ? rise : 0;

		} );
		if ( highway ) {

			const beside = besideHighway( { points: p.map( ( v, i ) => [ v.x, v.y, level[ i ] ] ), half, kind: highway, road: roadNumber - 1 }, { hand, grid: highways, ground: at, street: asphaltNear, decked: i => !! heights && ! ramp && Math.max( clear[ i ], clear[ i + 1 ] ) > 0.35 } );
			barriers.push( ...beside.barriers );
			if ( ! ramp ) rails.push( ...beside.rails );

		}

		// Where a side street or a driveway runs into a wider street: on that one's surface (level at its own middle's
		// height, its end stuck up out of a street on a slope like a wedge).
		const onto = ( q, own ) => {

			if ( ! close || heights ) return own;
			let high = null;
			for ( const o of field.listAt( q.x, q.y ) ) {

				if ( o.deck || o.road === roadNumber - 1 || o.half <= half + 0.2 ) continue;
				const dx = q.x - o.ax, dy = q.y - o.ay, t = dx * o.ux + dy * o.uy;
				if ( t > 0 && t < o.long && Math.abs( dx * o.uy - dy * o.ux ) < o.half ) { const y = field.height( o, q.x, q.y ) - 0.01; if ( Math.abs( y - own ) < LEDGE ) high = Math.max( high ?? y, y ); }

			}

			return high ?? own;

		};
		let travelled = 0;
		const target = kind === 'path' ? paths : isRed( roadNumber - 1 ) ? laid[ 4 ] : laid[ surfaceKind ] ?? roads;
		// For its asphalt's wear: its lanes (each's width, and how far they reach from its middle).
		const lanes = driven?.length ? [ driven.reduce( ( sum, strip ) => sum + strip.wide, 0 ) / driven.length, Math.max( ...driven.map( strip => Math.max( - strip.x0, strip.x1 ) ) ) ] : total ? [ each, each * total / 2 ] : width >= 13 && ! oneway ? [ ( width / 2 - ( kind !== 'major' ? 2.3 : 0.4 ) ) / ( width >= 21 ? 3 : 2 ), width / 2 - ( kind !== 'major' ? 2.3 : 0.4 ) ] : [ ( width - 0.8 ) / ( width >= 6.5 ? 2 : 1 ), width / 2 - 0.4 ];
		const wear = [ Math.min( 1, lanes[ 0 ] / 8 ), Math.min( 1, lanes[ 1 ] / 24 ), ( roadNumber * 0.381966 ) % 1 ];
		// (How near a junction each point is.)
		const meeting = close && target.road ? p.map( ( v, i ) => {

			if ( heights ) return 0;
			const a = p[ Math.max( 0, i - 1 ) ], b = p[ Math.min( p.length - 1, i + 1 ) ], long = a.distanceTo( b ) || 1;
			const way = { ux: ( b.x - a.x ) / long, uy: ( b.y - a.y ) / long, road: roadNumber - 1 };
			// (From its middle and both its edges: a street running along over this one counts too.)
			let least = Infinity;
			for ( const o of [ - half, 0, half ] ) {

				const [ across, beside ] = field.others( way, v.x - way.uy * o, v.y + way.ux * o );
				least = Math.min( least, across, beside < - 0.2 ? beside : Infinity );

			}

			return Math.min( 1, Math.max( 0, 1.2 - least / 4 ) );

		} ) : null;
		const walk = ! region && ! highway && kind !== 'path' && ! heights && width >= 6 ? ( half + SIDEWALK ) / half : 0;
		// (Each street's wear starts somewhere of its own along the pattern.)
		let along = ( roadNumber * 37.7 ) % 600;
		const footed = kind === 'path' && !! heights && !! close?.built.town, timber = footed && ! besideDeck( p );
		const planks = city.piers?.includes( roadNumber - 1 ) ? 'pier' : 'timber';
		for ( let i = 0; i < p.length - 1; i ++ ) {

			const a = p[ i ], b = p[ i + 1 ];
			const length = a.distanceTo( b );
			const la = a.clone().add( sides[ i ] ), ra = a.clone().sub( sides[ i ] );
			const lb = b.clone().add( sides[ i + 1 ] ), rb = b.clone().sub( sides[ i + 1 ] );
			// Each edge over the ground at that edge (not the centre line's), so a street across a slope
			// neither sinks into the hill on one side nor floats on the other. Bridges stay level.
			// A street in a place built from the open map lies level across (place.js cut its shelf in
			// the hill), unless what's left of the hill still rises over an edge (the ground's a height
			// every 10 m); a footpath, and a city's streets, follow the ground at each edge.
			const edge = ( q, i ) => heights ? ( ramp ? Math.max( h( i ), at( q.x, q.y ) + lift ) : h( i ) ) : graded && kind !== 'path' ? onto( q, acrossAt( at, roadNumber - 1, q.x, q.y, h( i ) - lift, at( q.x, q.y ) ) + lift ) : Math.max( at( q.x, q.y ), level[ i ] - 0.6 ) + crown[ i ] + lift;
			const corners = [ [ - la.x, edge( la, i ), la.y ], [ - ra.x, edge( ra, i ), ra.y ], [ - rb.x, edge( rb, i + 1 ), rb.y ], [ - lb.x, edge( lb, i + 1 ), lb.y ] ];
			// (What it ends in at a joint: any gap left between the pieces there is filled in, below.)
			for ( const [ end, from ] of [ [ i === 0 && joined[ 0 ], 0 ], [ i === p.length - 2 && joined[ 1 ], 2 ] ] ) if ( end ) {

				if ( ! ending.has( end.key ) ) ending.set( end.key, [] );
				ending.get( end.key ).push( { at: corners.slice( from, from + 2 ), path: kind === 'path', deck: !! heights, high: heights ? clear[ from ? i + 1 : i ] > 0.35 : false } );

			}

			const tile = 6;
			if ( target.road ) {

				const u = width / 2 / tile, v0 = along / tile, v1 = ( along + length ) / tile;
				target.strip( i > 0, corners, [ [ - u, v0 ], [ u, v0 ], [ u, v1 ], [ - u, v1 ] ], [ ...wear, meeting[ i ] ], [ ...wear, meeting[ i + 1 ] ], heights ? 0 : length );

			} else if ( region && kind === 'path' && ! heights ) {

				// (Not over a street: a footway's line runs on across it. Nor on a pier's planks, which are walk enough.)
				const pieces = Math.max( 1, Math.ceil( length / 1.3 ) ), [ p0, p1, p2, p3 ] = corners, mix = ( q, r, t ) => q.map( ( v, k ) => v + ( r[ k ] - v ) * t );
				const ta = townAt( a.x, a.y ), tb = townAt( b.x, b.y ), within = [ [ ta, 0 ], [ ta, 0 ], [ tb, 0 ], [ tb, 0 ] ];
				let from = 0;
				for ( let k = 0; k <= pieces; k ++ ) {

					const t = ( k + 0.5 ) / pieces, open = k < pieces && ( field.near( a.x + ( b.x - a.x ) * t, a.y + ( b.y - a.y ) * t )?.edge ?? 9 ) > 0 && ! onBoards( a.x + ( b.x - a.x ) * t, a.y + ( b.y - a.y ) * t );
					if ( open ) continue;
					if ( k > from ) target.quad( mix( p0, p3, from / pieces ), mix( p1, p2, from / pieces ), mix( p1, p2, k / pieces ), mix( p0, p3, k / pieces ), within );
					from = k + 1;

				}

			} else if ( timber && Math.max( clear[ i ], clear[ i + 1 ] ) > 0.35 && townAt( ( a.x + b.x ) / 2, ( a.y + b.y ) / 2 ) < 0.4 ) {

				const u0 = along / 2, u1 = ( along + length ) / 2;
				foot[ planks ].quad( ...corners, [ [ u0, 0.01 ], [ u0, 0.49 ], [ u1, 0.49 ], [ u1, 0.01 ] ] );

			} else target.quad( ...corners, kind === 'path' ? PAVED_WALK : target.uv ? [ [ 0, along / tile ], [ width / tile, along / tile ], [ width / tile, ( along + length ) / tile ], [ 0, ( along + length ) / tile ] ] : null );
			// (A street with heights of its own, road-profiles.js: the gravel bank it stands on, down to the land each side.)
			const shelf = shelves?.get( roadNumber - 1 );
			if ( shelf !== undefined && close && ! heights && kind !== 'path' ) for ( const side of [ 1, - 1 ] ) {

				// (Lying on the ground at each step out, so that one leg of a hairpin's never lies over the other's sidewalk; and
				// under its own, which at a corner's ramp is only a hand above the ground.)
				const bank = ( v, i, corner ) => {

					const way = sides[ i ].clone().multiplyScalar( side ), long = way.length();
					let out = shelf;
					const spot = d => [ v.x + way.x * ( 1 + d / long ), v.y + way.y * ( 1 + d / long ) ], land = d => landHeight( city.ground, ...spot( d ) ), over = level[ i ] - land( shelf );
					if ( over > 0.05 ) while ( out < shelf + 6 && level[ i ] - ( out - shelf ) * BANK > land( out ) ) out += 0.4;
					const down = ( d, under ) => { const [ x, y ] = spot( d ); return [ - x, Math.min( level[ i ], at( x, y ) ) - under, y ]; };
					return { over, at: [ [ corner[ 0 ], corner[ 1 ] - ( shelf > 0.5 ? lift + 0.04 : 0.03 ), corner[ 2 ] ], down( shelf, shelf > 0.5 ? 0.04 : 0.02 ), down( ( shelf + out ) / 2, 0.02 ), down( Math.max( out, shelf + 0.1 ), 0.15 ) ] };

				};
				const [ c0, c1 ] = side > 0 ? [ corners[ 0 ], corners[ 3 ] ] : [ corners[ 1 ], corners[ 2 ] ], f0 = bank( a, i, c0 ), f1 = bank( b, i + 1, c1 );
				const high = Math.max( f0.over, f1.over );
				if ( high < ( shelf > 0.5 ? 0.12 : 0.05 ) ) continue;
				// (Of concrete in the middle of a town, where a strip of gravel by the sidewalk was out of place.)
				const wide = 0.5 / tile, v0 = along / tile, v1 = ( along + length ) / tile, bed = laid[ townAt( ( a.x + b.x ) / 2, ( a.y + b.y ) / 2 ) > 0.5 ? 1 : 3 ];
				// (A low one's a strip or two, a town has tens of thousands: none under a sidewalk.)
				const steps = high > 0.8 ? [ 0, 1, 2, 3 ] : shelf > 0.5 ? high > 0.35 ? [ 0, 1, 3 ] : [ 1, 3 ] : [ 0, 3 ];
				for ( let k = 0; k + 1 < steps.length; k ++ ) {

					const [ n0, n1, o0, o1 ] = [ f0.at[ steps[ k ] ], f1.at[ steps[ k ] ], f0.at[ steps[ k + 1 ] ], f1.at[ steps[ k + 1 ] ] ];
					// (None of it over another street, its rounded corner or its sidewalk: by one it's laid in short lengths, up to there.)
					const mix = ( q, r, t ) => q.map( ( v, e ) => v + ( r[ e ] - v ) * t ), over = t => { const [ x, , y ] = mix( o0, o1, t ); return asphaltNear( - x, y, 0.05 ) || ( field?.near( - x, y )?.edge ?? 9 ) < shelf - 0.25; };
					const hit = ( length > 4 ? [ 0, 0.25, 0.5, 0.75, 1 ] : [ 0, 0.5, 1 ] ).map( over );
					if ( ! hit.includes( false ) ) break;
					const pieces = hit.includes( true ) ? Math.max( 4, Math.ceil( length ) ) : 1;
					for ( let p = 0; p < pieces; p ++ ) {

						const t0 = p / pieces, t1 = ( p + 1 ) / pieces;
						if ( pieces > 1 && ( over( t0 ) || over( t1 ) ) ) continue;
						const [ a0, a1, b0, b1 ] = [ mix( n0, n1, t0 ), mix( n0, n1, t1 ), mix( o0, o1, t0 ), mix( o0, o1, t1 ) ], w0 = v0 + ( v1 - v0 ) * t0, w1 = v0 + ( v1 - v0 ) * t1;
						bed.strip( false, side > 0 ? [ b0, a0, a1, b1 ] : [ a0, b0, b1, a1 ], [ [ - wide, w0 ], [ wide, w0 ], [ wide, w1 ], [ - wide, w1 ] ], [ 0, 0, 0, 0 ], [ 0, 0, 0, 0 ], 0 );

					}

				}

			}

			if ( walk ) {

				// A strip down each side, from just under the asphalt's edge out to the ground there:
				// tilted as the street is across a slope, and nothing of it under the street to show
				// through the asphalt's lower side (one flat slab at the middle's height did).
				const wa = sides[ i ].clone().multiplyScalar( walk ), wb = sides[ i + 1 ].clone().multiplyScalar( walk );
				const l0 = a.clone().add( wa ), r0 = a.clone().sub( wa ), l1 = b.clone().add( wb ), r1 = b.clone().sub( wb );
				const out = ( q, i ) => Math.max( at( q.x, q.y ), level[ i ] - 0.6 ) + crown[ i ] + LIFT.walk;
				const under = c => [ c[ 0 ], c[ 1 ] - ( lift - LIFT.walk ), c[ 2 ] ];
				// (None where it would lie across another street's asphalt, at a junction's mouth.)
				const onStreet = ( p0, p1, c0, c1 ) => asphaltNear( ( p0.x + p1.x - c0[ 0 ] - c1[ 0 ] ) / 4, ( p0.y + p1.y + c0[ 2 ] + c1[ 2 ] ) / 4, - 1 );
				if ( ! onStreet( l0, l1, corners[ 0 ], corners[ 3 ] ) ) walks.quad( [ - l0.x, out( l0, i ), l0.y ], under( corners[ 0 ] ), under( corners[ 3 ] ), [ - l1.x, out( l1, i + 1 ), l1.y ] );
				if ( ! onStreet( r0, r1, corners[ 1 ], corners[ 2 ] ) ) walks.quad( under( corners[ 1 ] ), [ - r0.x, out( r0, i ), r0.y ], [ - r1.x, out( r1, i + 1 ), r1.y ], under( corners[ 2 ] ) );

			}
			// (2: a bridge with a file of its own, place.js's trueUp, has its own deck, walks and railings.)
			if ( heights && deckWalks !== 2 && Math.max( clear[ i ], clear[ i + 1 ] ) > 0.35 ) {

				// The deck's sides and underside, a metre deep (not where it's come down to the street); a footbridge's of timber less.
				const wood = timber && townAt( ( a.x + b.x ) / 2, ( a.y + b.y ) / 2 ) < 0.4, deep = wood ? 0.45 : footed ? 0.7 : 1;
				const down = c => [ c[ 0 ], c[ 1 ] - deep, c[ 2 ] ];
				let [ c0, c1, c2, c3 ] = corners;
				if ( deckWalks ) {

					// A bridge that carries its sidewalks (scripts/patch-bridges.py): a raised strip each
					// side, kerb to railing, part of the one deck.
					const grow = ( half + 2.2 ) / half, kerb = 0.16;
					const wa = sides[ i ].clone().multiplyScalar( grow ), wb = sides[ i + 1 ].clone().multiplyScalar( grow );
					const o0 = a.clone().add( wa ), o1 = a.clone().sub( wa ), o2 = b.clone().sub( wb ), o3 = b.clone().add( wb );
					const outer = [ [ - o0.x, h( i ) + kerb, o0.y ], [ - o1.x, h( i ) + kerb, o1.y ], [ - o2.x, h( i + 1 ) + kerb, o2.y ], [ - o3.x, h( i + 1 ) + kerb, o3.y ] ];
					const lifted = corners.map( c => [ c[ 0 ], c[ 1 ] + kerb, c[ 2 ] ] );
					walks.quad( outer[ 0 ], lifted[ 0 ], lifted[ 3 ], outer[ 3 ] );
					walks.quad( lifted[ 1 ], outer[ 1 ], outer[ 2 ], lifted[ 2 ] );
					walks.quad( corners[ 0 ], lifted[ 0 ], lifted[ 3 ], corners[ 3 ] );
					walks.quad( corners[ 1 ], lifted[ 1 ], lifted[ 2 ], corners[ 2 ] );
					[ c0, c1, c2, c3 ] = outer;

				}

				if ( ramp ) {

					// A ramp up to a bridge (scripts/patch-bridges.py): walled down into the ground each
					// side, as an embankment's retaining walls, with nothing to see under it.
					const foot = c => [ c[ 0 ], Math.min( c[ 1 ] - 0.4, at( - c[ 0 ], c[ 2 ] ) - 0.5 ), c[ 2 ] ];
					decks.quad( c0, c3, foot( c3 ), foot( c0 ) );
					decks.quad( c1, c2, foot( c2 ), foot( c1 ) );

				} else {

					const under = wood ? foot[ planks ] : decks, uv = wood ? [ [ 0.1, 0.1 ], [ 0.13, 0.1 ], [ 0.13, 0.2 ], [ 0.1, 0.2 ] ] : null;
					under.quad( c0, c3, down( c3 ), down( c0 ), uv );
					under.quad( c1, c2, down( c2 ), down( c1 ), uv );
					under.quad( down( c0 ), down( c1 ), down( c2 ), down( c3 ), uv );

				}
				// Railings.
				const up = ( c, by ) => [ c[ 0 ], c[ 1 ] + by, c[ 2 ] ];
				// (None across another deck at the same height: two carriageways side by side, or a slip road
				// joining, a hand's breadth between them or none. A footway beside the road keeps the road's own railing between them.)
				const railed = i => i >= 0 && i + 1 < clear.length && Math.max( clear[ i ], clear[ i + 1 ] ) > 0.35, starts = ! railed( i - 1 ), ends = ! railed( i + 1 );
				for ( const [ from, to ] of [ [ c0, c3 ], [ c1, c2 ] ] ) {

					const pieces = Math.max( 1, Math.ceil( length / 2 ) ), mix = t => from.map( ( v, k ) => v + ( to[ k ] - v ) * t );
					let start = 0;
					for ( let k = 0; k <= pieces; k ++ ) {

						const m = mix( ( k + 0.5 ) / pieces );
						if ( k < pieces && ! others.on( - m[ 0 ], m[ 2 ], m[ 1 ] - lift, roadNumber - 1, { path: kind === 'path', inset: kind === 'path' ? 0.25 : - 0.35 } ) && ! others.across( - m[ 0 ], m[ 2 ], m[ 1 ] - lift, roadNumber - 1 ) ) continue;
						// (A scrap of one, alone between two openings, is left out.)
						// (Nor one at the bridge's very end, up to an opening: a stub of wall in the middle of a junction.)
						if ( k > start && ( start || starts ) && ( k < pieces || start && ends ) && ( k - start ) * length / pieces < 4 ) { start = k + 1; continue; }
						if ( k > start && kind === 'path' ) {

							const p0 = mix( start / pieces ), p1 = mix( k / pieces ), u0 = ( along + length * start / pieces ) / 2, u1 = ( along + length * k / pieces ) / 2;
							if ( footed ) foot[ wood ? planks : 'steel' ].quad( p0, p1, up( p1, 1.05 ), up( p0, 1.05 ), [ [ u0, 0.505 ], [ u1, 0.505 ], [ u1, 0.995 ], [ u0, 0.995 ] ] );
							else decks.quad( p0, p1, up( p1, 0.9 ), up( p0, 0.9 ) );

						}
						else if ( k > start ) {

							// (A concrete parapet, outside the deck's edge and hung over its side.)
							const t0 = start / pieces, t1 = k / pieces, sign = from === c0 ? 0.28 / half : - 0.28 / half;
							const out = t => { const m = mix( t ), sx = sides[ i ].x + ( sides[ i + 1 ].x - sides[ i ].x ) * t, sy = sides[ i ].y + ( sides[ i + 1 ].y - sides[ i ].y ) * t; return [ m[ 0 ] - sx * sign, m[ 1 ], m[ 2 ] + sy * sign ]; };
							const p0 = mix( t0 ), p1 = mix( t1 ), o0 = out( t0 ), o1 = out( t1 ), TOP = 0.86, HANG = - 0.45;
							decks.quad( p0, p1, up( p1, TOP ), up( p0, TOP ) );
							decks.quad( up( p0, TOP ), up( p1, TOP ), up( o1, TOP ), up( o0, TOP ) );
							decks.quad( up( o0, HANG ), up( o1, HANG ), up( o1, TOP ), up( o0, TOP ) );
							decks.quad( up( p0, HANG ), up( p1, HANG ), up( o1, HANG ), up( o0, HANG ) );
							if ( start ) decks.quad( up( p0, HANG ), up( o0, HANG ), up( o0, TOP ), up( p0, TOP ) );
							if ( k < pieces ) decks.quad( up( p1, HANG ), up( o1, HANG ), up( o1, TOP ), up( p1, TOP ) );

						}
						start = k + 1;

					}

				}

			}

			// The street's paint: a yellow line down the middle (two, unbroken, on a main street; dashes
			// on a lesser one) and white dashes between the lanes of the wide ones. Each on the
			// street's own surface there (its two triangles), a little proud of it.
			if ( ( cycles || kind !== 'path' && width >= ( highway ? 6 : region?.studs ? 5 : 7 ) ) && length > 0.5 && ! bare ) {

				const dir = b.clone().sub( a ).normalize();
				const normal = new Vector2( - dir.y, dir.x );
				const [ yl0, yr0, yr1, yl1 ] = corners.map( c => c[ 1 ] );
				const surface = ( u, t ) => ( u >= t ? yl0 + u * ( yr0 - yl0 ) + t * ( yr1 - yr0 ) : yl0 + t * ( yl1 - yl0 ) + u * ( yr1 - yl1 ) ) + 0.035;
				// A line at the kerb: whole pieces of it, between what it stops for. (`none`: there's road past it there, not a kerb: a corner cut round, another road's mouth.)
				const none = ( x, y, side ) => ( field?.near( x + normal.x * side * 0.75, y + normal.y * side * 0.75 )?.edge ?? 1 ) < 0.12;
				const kerbLine = ( { paint, off }, s0, s1 ) => {

					const pieces = Math.max( 1, Math.ceil( ( s1 - s0 ) / 1.5 ) ), at = k => s0 + ( s1 - s0 ) * k / pieces, wx = normal.x * 0.05, wy = normal.y * 0.05;
					for ( let k = 0, from = 0; k <= pieces; k ++ ) {

						const mid = at( k + 0.5 );
						if ( k < pieces && ! near.some( j => mid > j.s - j.before && mid < j.s + j.after ) && ! none( a.x + dir.x * mid + normal.x * off, a.y + dir.y * mid + normal.y * off, Math.sign( off ) ) && ! crossed( a.x + dir.x * mid + normal.x * off, a.y + dir.y * mid + normal.y * off, dir.x, dir.y, roadNumber, 0 )
							&& ! besideAnother( a.x + dir.x * mid + normal.x * off, a.y + dir.y * mid + normal.y * off, a.x + dir.x * mid, a.y + dir.y * mid, dir.x, dir.y, roadNumber ) ) continue;
						if ( k > from ) {

							const p0 = a.clone().addScaledVector( dir, at( from ) ).addScaledVector( normal, off ), p1 = a.clone().addScaledVector( dir, at( k ) ).addScaledVector( normal, off ), y0 = surface( 0.5 - off / width, at( from ) / length ), y1 = surface( 0.5 - off / width, at( k ) / length );
							lines[ paint ].quad( [ - ( p0.x + wx ), y0, p0.y + wy ], [ - ( p0.x - wx ), y0, p0.y - wy ], [ - ( p1.x - wx ), y1, p1.y - wy ], [ - ( p1.x + wx ), y1, p1.y + wy ] );

						}

						from = k + 1;

					}

				};

				// A stripe of a line from s0 to s1 m along this stretch.
				const stripe = ( spec, s0, s1 ) => {

					if ( spec.kerb ) return kerbLine( spec, s0, s1 );
					const paint = lines[ spec.paint ], pieces = Math.max( 1, Math.ceil( ( s1 - s0 ) / ( near.length || spec.j0 !== null || spec.j1 !== null ? 0.8 : 1.5 ) ) );
					for ( let k = 0; k < pieces; k ++ ) {

						const from = s0 + ( s1 - s0 ) * k / pieces, to = s0 + ( s1 - s0 ) * ( k + 1 ) / pieces;
						const mid = ( from + to ) / 2;
						if ( near.some( j => mid > j.s - j.before && mid < j.s + j.after ) ) continue;
						const off0 = offAt( spec, travelled + from ), off1 = offAt( spec, travelled + to ), off = ( off0 + off1 ) / 2;
						if ( crossed( a.x + dir.x * mid + normal.x * off, a.y + dir.y * mid + normal.y * off, dir.x, dir.y, roadNumber, heights ? 1 : 0 ) || ! heights && ! highway && inWider( a.x + dir.x * mid + normal.x * off, a.y + dir.y * mid + normal.y * off, dir.x, dir.y, roadNumber - 1 ) ) continue;
						const p0 = a.clone().addScaledVector( dir, from ).addScaledVector( normal, off0 ), p1 = a.clone().addScaledVector( dir, to ).addScaledVector( normal, off1 );
						if ( highway ) {

							if ( spec.scraps?.some( ( [ s0, s1 ] ) => travelled + mid >= s0 && travelled + mid <= s1 ) ) continue;
							if ( ! spec.edge && ! laneKept( off, dir.x, dir.y, highways.at( ( p0.x + p1.x ) / 2, ( p0.y + p1.y ) / 2, roadNumber - 1 ).filter( o => Math.abs( o.up - level[ i ] - ( level[ i + 1 ] - level[ i ] ) * mid / length ) < 1 ), roadNumber - 1, hand ) ) continue;
							const lost = merged( ( p0.x + p1.x ) / 2, ( p0.y + p1.y ) / 2, level[ i ] + ( level[ i + 1 ] - level[ i ] ) * mid / length, roadNumber, highway );
							if ( lost === 2 && ( spec.edge || highway === SLIP ) || lost === 1 && spec.edge && ( along + mid ) % 4 > 1.6 ) continue;

						}
						const y0 = surface( 0.5 - off0 / width, from / length ), y1 = surface( 0.5 - off1 / width, to / length );
						const thick = highway ? 0.1 : 0.07, wx = normal.x * thick, wy = normal.y * thick;	// (Wider on a highway, as they are, to be read at speed.)
						paint.quad( [ - ( p0.x + wx ), y0, p0.y + wy ], [ - ( p0.x - wx ), y0, p0.y - wy ], [ - ( p1.x - wx ), y1, p1.y - wy ], [ - ( p1.x + wx ), y1, p1.y + wy ] );

					}

				};

				// The junctions by this stretch: how far along it each is.
				const near = [];
				for ( const j of junctions ) {

					const s = ( j.at.x - a.x ) * dir.x + ( j.at.y - a.y ) * dir.y;
					if ( s < - j.after - 1 || s > length + j.before + 1 ) continue;
					if ( Math.abs( ( j.at.x - a.x ) * normal.x + ( j.at.y - a.y ) * normal.y ) > 2 ) continue;
					near.push( { s, before: j.before, after: j.after, bar: j.lit || j.ends, lit: j.lit } );

				}

				// (None across a crossing away from any junction.)
				for ( const d of plan?.on( roadNumber - 1 ) ?? [] ) if ( d - travelled > - 4 && d - travelled < length + 4 ) near.push( { s: d - travelled, before: 3, after: 3 } );

				// Britain's give way line, where there are no lights: two rows of dashes.
				const giveWay = ( s, off0, off1 ) => {

					const many = Math.max( 1, Math.round( ( Math.abs( off1 - off0 ) + 0.3 ) / 0.9 ) ), each = ( off1 - off0 ) / many;
					for ( let k = 0; k < many; k ++ ) for ( const t of [ - 0.25, 0.15 ] ) {

						const q = ( o, t ) => { const v = a.clone().addScaledVector( dir, s + t ).addScaledVector( normal, o ); return [ - v.x, surface( 0.5 - o / width, Math.min( 1, Math.max( 0, ( s + t ) / length ) ) ), v.y ]; };
						const o0 = off0 + each * ( k + 0.16 ), o1 = off0 + each * ( k + 0.84 );
						lines.white.quad( q( o0, t ), q( o1, t ), q( o1, t + 0.2 ), q( o0, t + 0.2 ) );

					}

				};

				// A stop line across the lanes coming up to each junction.
				const bar = ( s, off0, off1, lit = true ) => {

					if ( ! heights && noStop( [ 0.1, 0.3, 0.5, 0.7, 0.9 ].map( t => { const o = off0 + ( off1 - off0 ) * t; return [ a.x + dir.x * s + normal.x * o, a.y + dir.y * s + normal.y * o ]; } ), dir.x, dir.y, roadNumber - 1 ) ) return;
					if ( ! lit ) return giveWay( s, off0, off1 );
					const pieces = Math.max( 1, Math.ceil( Math.abs( off1 - off0 ) / ( plan ? 1 : 2 ) ) );
					for ( let k = 0; k < pieces; k ++ ) {

						const o0 = off0 + ( off1 - off0 ) * k / pieces, o1 = off0 + ( off1 - off0 ) * ( k + 1 ) / pieces;
						const o = ( o0 + o1 ) / 2, x = a.x + dir.x * s + normal.x * o, y = a.y + dir.y * s + normal.y * o;
						if ( plan && ! heights ) {

							if ( onBars( x, y, roadNumber - 1 ) || throughStop( x, y, roadNumber ) ) continue;
							const cell = `${ Math.floor( x / 2 ) },${ Math.floor( y / 2 ) }`;
							if ( ! stopped.has( cell ) ) stopped.set( cell, [] );
							stopped.get( cell ).push( [ x, y, roadNumber ] );

						}

						const q = ( o, t ) => {

							const v = a.clone().addScaledVector( dir, s + t ).addScaledVector( normal, o );
							return [ - v.x, surface( 0.5 - o / width, Math.min( 1, Math.max( 0, ( s + t ) / length ) ) ), v.y ];

						};

						lines.white.quad( q( o0, - 0.2 ), q( o1, - 0.2 ), q( o1, 0.2 ), q( o0, 0.2 ) );

					}

				};

				// A bus lane's red and a kept bike lane's green, as far as the crossings.
				// (A cycleway that isn't clear of a street's kerb, all of its width, isn't drawn there.)
				const onStreet = s => ( field?.near( a.x + dir.x * s, a.y + dir.y * s )?.edge ?? 9 ) < width / 2 + 0.2;
				const fill = ( strip, paint, edge = 0.12 ) => {

					const pieces = Math.max( 1, Math.ceil( length / ( cycles ? 1.5 : 2.5 ) ) ), l = - strip.x0 - edge, r = - strip.x1 + edge;
					let from = 0;
					for ( let k = 0; k <= pieces; k ++ ) {

						const mid = length * ( k + 0.5 ) / pieces, off = ( l + r ) / 2;
						const open = k < pieces && ! ( cycles && onStreet( mid ) ) && ! near.some( j => mid > j.s - j.before && mid < j.s + j.after ) && ! crossed( a.x + dir.x * mid + normal.x * off, a.y + dir.y * mid + normal.y * off, dir.x, dir.y, roadNumber, heights ? 1 : 0 );
						if ( open && k - from < ( cycles ? 1 : 3 ) ) continue;
						if ( k > from ) {

							const q = ( o, s ) => { const v = a.clone().addScaledVector( dir, s ).addScaledVector( normal, o ); return [ - v.x, surface( 0.5 - o / width, s / length ) - 0.012, v.y ]; };
							const s0 = length * from / pieces, s1 = length * k / pieces;
							if ( ! cycles && close && field && ! heights ) fills.push( [ lines[ paint ], [ q( l, s0 ), q( r, s0 ), q( r, s1 ), q( l, s1 ) ] ] );
							else if ( ! cycles ) lines[ paint ].quad( q( l, s0 ), q( r, s0 ), q( r, s1 ), q( l, s1 ) );
							// (In narrow pieces near a street, to lie on its sidewalk's slope.)
							else for ( let c = 0, many = field && field.near( a.x + dir.x * s0, a.y + dir.y * s0 )?.edge < width + 5 ? Math.max( 1, Math.round( width / 0.8 ) ) : 1; c < many; c ++ ) { const [ o0, o1 ] = [ c, c + 1 ].map( i => l + ( r - l ) * i / many ); cycling.push( [ paint, [ q( o0, s0 ), q( o1, s0 ), q( o1, s1 ), q( o0, s1 ) ] ] ); }

						}

						from = open ? k : k + 1;

					}

				};

				for ( const strip of section ?? [] ) if ( strip.kind === 'bus' ) fill( strip, marked.bus ); else if ( strip.kind === 'bike' ) fill( strip, cycles ? marked.path : marked.bike, cycles ? 0.02 : 0.12 );
				if ( section && close ) laying.push( {
					from: travelled, length,
					open: ( off, s ) => ! ( cycles && onStreet( s ) ) && ! near.some( j => s > j.s - j.before && s < j.s + j.after ) && ! crossed( a.x + dir.x * s + normal.x * off, a.y + dir.y * s + normal.y * off, dir.x, dir.y, roadNumber, heights ? 1 : 0 ),
					spot: ( off, s, up = 0 ) => { const v = a.clone().addScaledVector( dir, s ).addScaledVector( normal, off ); return [ - v.x, surface( 0.5 - off / width, s / length ) + 0.004 + up, v.y ]; },
				} );

				const kerb = width / 2 - ( width >= 13 && kind !== 'major' ? 2.3 : 0.3 );
				if ( width >= ( region ? region.studs ? 5 : 7 : 9 ) ) for ( const j of near ) {

					if ( ! j.bar || region && j.lit && j.before === j.after && width < 9 ) continue;

					const before = j.s - j.before + 0.3, after = j.s + j.after - 0.3;
					if ( driven ) {

						const ahead = driven.filter( strip => strip.way > 0 ), back = driven.filter( strip => strip.way < 0 );
						if ( ahead.length && before >= 0 && before < length ) bar( before, - ahead[ 0 ].x0 - 0.2, - ahead.at( - 1 ).x1 + 0.1 );
						if ( back.length && after >= 0 && after < length ) bar( after, - back[ 0 ].x0 - 0.1, - back.at( - 1 ).x1 + 0.2 );
						continue;

					}

					// (Up a slip road every lane comes to the street.)
					if ( highway && oneway ) { if ( before >= 0 && before < length ) bar( before, ( kerb - 0.4 ) * hand, ( 1.3 - kerb ) * hand, j.lit ); continue; }

					if ( before >= 0 && before < length ) bar( before, - 0.3 * hand, - kerb * hand, j.lit );
					if ( after >= 0 && after < length ) bar( after, 0.3 * hand, kerb * hand, j.lit );

				}

				for ( const spec of specs ) {

					if ( ! spec.on ) { stripe( spec, 0, length ); continue; }
					const period = spec.on + ( spec.gap ?? 6 );
					for ( let s = ( period - ( along % period ) ) % period - spec.on; s < length; s += period ) {

						const s0 = Math.max( 0, s ), s1 = Math.min( length, s + spec.on );
						if ( s1 - s0 > 0.2 ) stripe( spec, s0, s1 );

					}

				}

				// Turn arrows, one a lane, where this stretch holds their row.
				for ( const arrow of arrows ) {

					const s = arrow.at - travelled;
					if ( s < 0 || s >= length ) continue;
					const count = arrow.lanes.length;
					const wide = arrow.wide || each || Math.min( 3.6, ( width - 0.8 ) / ( ( oneway ? 1 : 2 ) * count ) );
					// (They're told from left to right: from the middle out, or from the kerb in where they drive on the left.)
					const from = total && hand > 0 ? parting : oneway ? wide * count / 2 : hand > 0 ? 0 : ( total ? parting : 0 ) + arrow.sign * wide * count;
					for ( const [ i, letters ] of arrow.lanes.entries() ) {

						if ( ! letters ) continue;
						const off = arrow.offs ? arrow.offs[ i ] : from - arrow.sign * wide * ( i + 0.5 );
						const origin = a.clone().addScaledVector( dir, s ).addScaledVector( normal, off );
						// A point x m to the lane's right and y m on along it, on the street's surface.
						const q = ( [ x, y ] ) => {

							const v = origin.clone().addScaledVector( dir, y * arrow.sign ).addScaledVector( normal, - x * arrow.sign );
							const across = ( v.x - a.x ) * normal.x + ( v.y - a.y ) * normal.y, on = ( v.x - a.x ) * dir.x + ( v.y - a.y ) * dir.y;
							return [ - v.x, surface( Math.min( 1, Math.max( 0, 0.5 - across / width ) ), Math.min( 1, Math.max( 0, on / length ) ) ) + 0.005, v.y ];

						};

						for ( const shape of arrowShapes( letters ) ) lines.white.quad( ...shape.map( q ) );

					}

				}

			}

			travelled += length;
			along += length;

		}

		// (A bicycle or BUS in its lanes, and the posts beside a bike lane.)
		if ( laying.length ) layMarks( laying, section, marked, ( ...corners ) => cycles ? cycling.push( [ 'white', corners ] ) : lines.white.quad( ...corners ) );

	}

	// A concrete barrier's shape, foot to top: [ half its width, how far up it ]; and a steel rail on its posts.
	const across = ( run, i ) => { const [ ax, ay ] = run[ Math.max( 0, i - 1 ) ], [ bx, by ] = run[ Math.min( run.length - 1, i + 1 ) ], long = Math.hypot( bx - ax, by - ay ) || 1; return [ - ( by - ay ) / long, ( bx - ax ) / long ]; };
	for ( const run of barriers ) {

		const SHAPE = [ [ 0.32, 0.86 ], [ 0.29, 0.76 ], [ 0.13, 0.5 ], [ 0.09, 0 ] ];	// (m below its top)
		const ring = run.map( ( [ x, y, foot, top ], i ) => { const [ nx, ny ] = across( run, i ), side = s => SHAPE.map( ( [ w, down ], k ) => [ - ( x + nx * w * s ), k ? top - down : foot, y + ny * w * s ] ); return [ ...side( - 1 ), ...side( 1 ).reverse() ]; } );
		for ( let i = 1; i < ring.length; i ++ ) for ( let k = 1; k < ring[ i ].length; k ++ ) decks.quad( ring[ i - 1 ][ k - 1 ], ring[ i - 1 ][ k ], ring[ i ][ k ], ring[ i ][ k - 1 ] );
		for ( const end of [ ring[ 0 ], ring[ ring.length - 1 ] ] ) for ( let k = 0; k < 3; k ++ ) decks.quad( end[ k ], end[ k + 1 ], end[ 6 - k ], end[ 7 - k ] );

	}

	for ( const run of rails ) run.forEach( ( [ x, y, foot, top ], i ) => {

		const [ nx, ny ] = across( run, i ), post = 0.05, at_ = ( dx, h ) => [ - ( x + nx * dx ), h, y + ny * dx ], ux = ny, uy = - nx;
		decks.quad( [ - ( x - ux * post ), foot, y - uy * post ], [ - ( x + ux * post ), foot, y + uy * post ], [ - ( x + ux * post ), top, y + uy * post ], [ - ( x - ux * post ), top, y - uy * post ] );
		if ( ! i ) return;
		// (Folded along its length, so it takes the light as a rail does.)
		const [ px, py, , ptop ] = run[ i - 1 ], [ mx, my ] = across( run, i - 1 ), was = ( dx, h ) => [ - ( px + mx * dx ), h, py + my * dx ];
		for ( const [ d0, h0, d1, h1 ] of [ [ 0.02, 0, 0.09, 0.08 ], [ 0.09, 0.08, 0.02, 0.16 ], [ 0.02, 0.16, 0.09, 0.24 ], [ 0.09, 0.24, 0.02, 0.32 ] ] ) decks.quad( was( d0, ptop - h0 ), at_( d0, top - h0 ), at_( d1, top - h1 ), was( d1, ptop - h1 ) );

	} );

	// The joints' gaps: at a bend or a fork the pieces' ends leave a wedge open, down to the water.
	for ( const ends of ending.values() ) for ( const path of [ false, true ] ) {

		const list = ends.filter( e => e.path === path );
		if ( list.length < 2 || ! list.some( e => e.deck ) ) continue;
		const heights = list.flatMap( e => e.at.map( c => c[ 1 ] ) );
		if ( Math.max( ...heights ) - Math.min( ...heights ) > 0.8 ) continue;
		// (A hair under the pieces themselves, which lie over most of it.)
		const ring = outline( list.flatMap( e => e.at ) ).map( ( [ x, y, z ] ) => [ x, y - 0.02, z ] );
		if ( ring.length < 3 ) continue;
		let area = 0;
		for ( let i = 1; i + 1 < ring.length; i ++ ) area += Math.abs( ( ring[ i ][ 0 ] - ring[ 0 ][ 0 ] ) * ( ring[ i + 1 ][ 2 ] - ring[ 0 ][ 2 ] ) - ( ring[ i + 1 ][ 0 ] - ring[ 0 ][ 0 ] ) * ( ring[ i ][ 2 ] - ring[ 0 ][ 2 ] ) ) / 2;
		if ( area < 0.02 ) continue;
		if ( path || ! roads.fill ) for ( let i = 1; i + 1 < ring.length; i ++ ) ( path ? paths : roads ).tri( ring[ 0 ], ring[ i + 1 ], ring[ i ] );
		else roads.fill( ring );
		if ( list.some( e => e.high ) ) for ( let i = 1; i + 1 < ring.length; i ++ ) decks.tri( ...[ ring[ 0 ], ring[ i ], ring[ i + 1 ] ].map( ( [ x, y, z ] ) => [ x, y - 1, z ] ) );

	}

	if ( close ) {

		const add = ( to, mesh, name ) => mesh && to.add( Object.assign( mesh, { name, renderOrder: orderOf( mesh.material ) } ) );
		let onWalk = null;
		if ( region ) {

			paintCrossings( plan.crossings, region, field, lines.white );
			const made = buildPavement( { roads: city.roads, size: city.size, crossings: plan.crossings, field, built: close.built, land: close.land, at, walkMaterial: materialOf( `walk-${ region.laid }` ), landMaterial: close.material, fill: ( ring, s ) => surfaceBy( s.road ).fill( ring, surfaceBy( s.road ) === roads || isRed( s.road ) ? null : s ), surfaceOf: surfaceBy, onLot: lotTest( city.lots ) } );
			add( colliders, made.walks, 'sidewalks' );
			add( colliders, made.verges, 'land' );
			onWalk = walksOf( city, made.test );
			if ( city.street?.plazas?.length ) add( colliders, layPlazas( city.street.plazas, { field, at, keep, sheet: new Sheet( [ [ 'uv', 2 ], [ 'laid', 1 ] ] ) } ).mesh( materialOf( 'plaza' ) ), 'plazas' );
			// The car parks (car-parks.js), and their stalls' lines.
			if ( city.lots?.length || city.golf ) {

				const sheet = new Sheet( [ [ 'pave', 4 ] ] );
				if ( city.golf ) layGolf( city.golf, { ground: city.ground, at, sheet, rough: ( close.dry ?? 0 ) > 0.3 } );
				add( colliders, layLots( city.lots ?? [], city.bays, { ground: city.ground, at, sheet, white: ( ...corners ) => lines.white.quad( ...corners ) } ).mesh( materialOf( 'lot' ) ), 'lots' );

			}
			if ( city.airport ) {

				const { apron, taxi, runway, white, yellow } = layAirfield( city.airport, { at, half: city.size[ 0 ] / 2 } );
				for ( const [ part, sheet ] of Object.entries( { apron, taxi, runway } ) ) add( colliders, sheet.mesh( materialOf( `air-${ part }` ) ), 'airfield' );
				add( group, yellow.mesh( materialOf( 'air-yellow' ) ), 'airfield lines' );
				add( group, white.mesh( materialOf( 'air-white' ) ), 'airfield lines' );

			}

		} else {

			add( colliders, walks.mesh( materialOf( 'deck-walk' ) ), 'sidewalks' );
			// (A ready-made city's golf courses: its car parks are extras.js's.)
			if ( city.golf ) add( colliders, layGolf( city.golf, { ground: city.ground, at, sheet: new Sheet( [ [ 'pave', 4 ] ] ), rough: ( close.dry ?? 0 ) > 0.3 } ).mesh( materialOf( 'lot' ) ), 'lots' );

		}
		if ( region && walks.position.length ) add( colliders, walks.mesh( materialOf( 'deck-walk' ) ), 'deck-walks' );
		if ( fills.length ) layFills( fills, onWalk?.top ?? ( () => null ) );
		if ( cycling.length ) { const over = onWalk && field ? overWalks( field, at, onWalk ) : ( e, n, y ) => y; for ( const [ paint, corners ] of cycling ) lines[ paint ].quad( ...corners.map( ( [ x, y, z ] ) => [ x, over( - x, z, y, paint === 'white' ? 0.065 : 0.05 ), z ] ) ); }
		add( colliders, roads.mesh( materialOf( 'road' ) ), 'roads' );
		for ( const kind of [ 1, 2, 3, 4 ] ) if ( laid[ kind ].flush(), laid[ kind ].position.length ) add( colliders, laid[ kind ].mesh( materialOf( `laid-${ kind }` ) ), 'roads' );
		add( colliders, paths.mesh( materialOf( 'path' ) ), 'paths' );
		for ( const k of [ 'timber', 'steel', 'pier' ] ) if ( foot[ k ].position.length ) add( colliders, foot[ k ].mesh( materialOf( `foot-${ k }` ) ), 'bridges' );
		add( colliders, decks.mesh( materialOf( region?.bank ? 'deck-stone' : 'deck' ) ), 'bridges' );	// (Stone in a city of quays.)
		add( group, lines.yellow.mesh( materialOf( 'paint-yellow' ) ), 'lines' );
		add( group, lines.white.mesh( materialOf( 'paint-white' ) ), 'lines' );
		for ( const colour of [ 'red', 'green', 'blue', 'brick', 'tar' ] ) if ( lines[ colour ].position.length ) add( group, lines[ colour ].mesh( materialOf( `paint-${ colour }` ) ), 'lines' );
		return { onWalk, crossings: plan?.crossings ?? null };

	}

	const asphalt = asphaltTexture();
	colliders.add( Object.assign( roads.mesh( worn( new MeshLambertMaterial( { map: asphalt, side: DoubleSide } ) ) ), { name: 'roads' } ) );
	for ( const [ i, texture ] of [ concreteTexture(), paverTexture(), gravelTexture() ].entries() ) {

		if ( ! laid[ i + 1 ].position.length ) continue;
		colliders.add( Object.assign( laid[ i + 1 ].mesh( slabbed( new MeshLambertMaterial( { map: texture, side: DoubleSide } ), i + 1 ) ), { name: 'roads' } ) );

	}

	colliders.add( paths.mesh( new MeshLambertMaterial( { color: 0xd8d0bd, side: DoubleSide } ) ) );
	colliders.add( Object.assign( walks.mesh( new MeshLambertMaterial( { color: 0xcac6bc, side: DoubleSide } ) ), { name: 'sidewalks' } ) );
	colliders.add( Object.assign( decks.mesh( new MeshLambertMaterial( { color: 0x9a9c9e, side: DoubleSide } ) ), { name: 'bridges' } ) );
	group.add( Object.assign( lines.yellow.mesh( new MeshLambertMaterial( { color: 0xe8c547, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } ) ), { name: 'lines' } ) );
	group.add( Object.assign( lines.white.mesh( new MeshLambertMaterial( { color: 0xf1f1ec, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: - 2, polygonOffsetUnits: - 2 } ) ), { name: 'lines' } ) );

}

// Streets' strips with their wear (ground-materials.js): uv in metres across from the middle and along, over 6,
// and `road`, four numbers a corner. Pieces that run straight on into one another are drawn as one.
class RoadBuilder extends Builder {

	constructor() {

		super( { uv: true } );
		this.road = new Numbers( Uint8Array );
		this.held = null;

	}

	// The next piece of a street (`on`: from where the last one ended): its corners, their uvs, and the
	// wear at each end; `length` 0 for one to leave as it is.
	strip( on, corners, uvs, from, to, length ) {

		const held = this.held, [ , , c, d ] = corners;
		if ( on && held && length && held.length && held.length + length < 24 && Math.abs( held.to[ 3 ] - to[ 3 ] ) < 0.004 && Math.abs( held.from[ 3 ] - to[ 3 ] ) < 0.004 ) {

			const [ a, b ] = held.corners, whole = held.length + length;
			const straight = held.passed.concat( [ [ held.length, held.corners[ 3 ], held.corners[ 2 ] ] ] ).every( ( [ at, l, r ] ) => [ [ a, d, l ], [ b, c, r ] ].every( ( [ p, q, m ] ) => Math.hypot( p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * at / whole - m[ 0 ], p[ 2 ] + ( q[ 2 ] - p[ 2 ] ) * at / whole - m[ 2 ] ) < 0.03 && Math.abs( p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * at / whole - m[ 1 ] ) < 0.012 ) );
			if ( straight ) {

				held.passed.push( [ held.length, held.corners[ 3 ], held.corners[ 2 ] ] );
				held.corners = [ a, b, c, d ];
				held.uvs = [ held.uvs[ 0 ], held.uvs[ 1 ], uvs[ 2 ], uvs[ 3 ] ];
				held.to = to;
				held.length = whole;
				return;

			}

		}

		this.flush();
		this.held = { corners, uvs, from, to, length, passed: [] };

	}

	wear( a, b, c, d ) { this.road.four( Math.round( a * 255 ), Math.round( b * 255 ), Math.round( c * 255 ), Math.round( d * 255 ) ); }

	flush() {

		if ( ! this.held ) return;
		const { corners, uvs, from, to } = this.held;
		this.quad( ...corners, uvs );
		for ( const at of [ from, from, to, from, to, to ] ) this.wear( at[ 0 ], at[ 1 ], at[ 2 ], at[ 3 ] );
		this.held = null;

	}

	// A bit of asphalt between streets: a flat ring of [ x, y, z, east, north ], alike all over; or of stone, laid
	// the way a street { ux, uy } is.
	fill( ring, along = null ) {

		const uv = p => along ? [ ( p[ 3 ] * along.uy - p[ 4 ] * along.ux ) / 6, ( p[ 3 ] * along.ux + p[ 4 ] * along.uy ) / 6 ] : [ 0, 0 ];

		this.flush();
		for ( let i = 1; i + 1 < ring.length; i ++ ) {

			let [ a, b, c ] = [ ring[ 0 ], ring[ i ], ring[ i + 1 ] ];
			if ( ( b[ 2 ] - a[ 2 ] ) * ( c[ 0 ] - a[ 0 ] ) - ( b[ 0 ] - a[ 0 ] ) * ( c[ 2 ] - a[ 2 ] ) < 0 ) [ b, c ] = [ c, b ];
			this.tri( a, b, c, [ uv( a ), uv( b ), uv( c ) ] );
			for ( let k = 0; k < 3; k ++ ) this.wear( 0.4, 0.2, 0.5, 1 );

		}

	}

	mesh( material ) {

		this.flush();
		const mesh = super.mesh( material );
		mesh.geometry.setAttribute( 'road', new BufferAttribute( taken( this, 'road' ), 4, true ) );
		return mesh;

	}

}

// Crossings, painted the region's way on the streets' own surface: bars along the street, and at a busy
// one a line either side of them.
function paintCrossings( crossings, region, field, white ) {

	const { bar, gap, long } = region;
	// (Two streets that run together have a crossing each, side by side at a slant: no bar of one goes through the other's.)
	const top = topOf( field ), painted = new Map(), cellOf = ( e, n ) => Math.floor( e / 2 ) * 65536 + Math.floor( n / 2 );
	const across = ( e, n, by ) => { for ( let dx = - 2; dx <= 2; dx += 2 ) for ( let dy = - 2; dy <= 2; dy += 2 ) for ( const o of painted.get( cellOf( e + dx, n + dy ) ) ?? [] ) if ( o.by !== by && Math.hypot( o.e - e, o.n - n ) < bar ) return true; return false; };
	for ( const [ by, [ x10, y10, turn, width10, off10, style, road ] ] of crossings.entries() ) {

		// (3: only the give way line, drawn with the street's own.)
		if ( style === 3 ) continue;
		const busy = style === 1;

		const h = turn / 1800 * Math.PI, x = x10 / 10, y = y10 / 10, ux = Math.sin( h ), uy = Math.cos( h ), half = width10 / 20 - 0.45;
		// (Its own street's middle is off10 to the left of it, where it goes over others beside that too.)
		const mx = x - uy * off10 / 10, my = y + ux * off10 / 10;
		const s = field.listAt( mx, my ).filter( o => o.road === road ).sort( ( a, b ) => field.edgeOf( a, mx, my ) - field.edgeOf( b, mx, my ) )[ 0 ];
		if ( ! s ) continue;
		// (o m to its left, a m on along the street, on the asphalt as it's drawn there: by each street's own slope, a bar
		// where two run into each other was half under it, or bent up over it.)
		const q = ( o, a ) => { const e = x + ux * a - uy * o, n = y + uy * a + ux * o; return [ - e, ( top( e, n ) ?? field.surface( s, e, n ) ) + 0.034, n ]; };
		const piece = ( o0, o1, a0, a1 ) => { const steps = Math.ceil( ( a1 - a0 ) / 1.7 ); for ( let k = 0; k < steps; k ++ ) { const b0 = a0 + ( a1 - a0 ) * k / steps, b1 = a0 + ( a1 - a0 ) * ( k + 1 ) / steps; white.quad( q( o0, b0 ), q( o1, b0 ), q( o1, b1 ), q( o0, b1 ) ); } };
		if ( region.studs ) {

			// Britain's: at the lights, a row of studs either side of where people cross; anywhere else a zebra, a give way line
			// before it and zigzags along the kerbs and the middle.
			const slant = ( o0, a0, o1, a1, w = 0.05 ) => white.quad( q( o0 - w, a0 ), q( o0 + w, a0 ), q( o1 + w, a1 ), q( o1 - w, a1 ) );
			if ( busy ) for ( const a of [ - 1.6, 1.6 ] ) for ( let o = - half + 0.2; o < half; o += 0.5 ) piece( o - 0.06, o + 0.06, a - 0.06, a + 0.06 );
			else for ( const way of [ - 1, 1 ] ) {

				for ( let o = - half + 0.1; o + 0.5 < half; o += 0.75 ) piece( o, o + 0.5, way > 0 ? 2.5 : - 2.7, way > 0 ? 2.7 : - 2.5 );
				for ( const at of [ - half + 0.1, 0, half - 0.1 ] ) for ( let k = 0; k < 5; k ++ ) slant( at + ( k % 2 ? 0.13 : - 0.13 ), way * ( 3.3 + k * 2 ), at + ( k % 2 ? - 0.13 : 0.13 ), way * ( 3.3 + k * 2 + 1.9 ) );

			}

			if ( busy ) continue;

		}

		const lined = region.plain && ! busy && half < 4.6;
		if ( ! lined ) {

			const bars = Math.max( 2, Math.floor( ( half * 2 + gap ) / ( bar + gap ) ) ), from = - ( bars * ( bar + gap ) - gap ) / 2;
			for ( let k = 0; k < bars; k ++ ) {

				const o = from + k * ( bar + gap ), spots = [];
				for ( let a = - long / 2 + bar / 2; a < long / 2; a += bar * 0.8 ) spots.push( [ x + ux * a - uy * ( o + bar / 2 ), y + uy * a + ux * ( o + bar / 2 ) ] );
				if ( spots.some( ( [ e, n ] ) => across( e, n, by ) ) ) continue;
				for ( const [ e, n ] of spots ) { const cell = cellOf( e, n ); if ( ! painted.has( cell ) ) painted.set( cell, [] ); painted.get( cell ).push( { e, n, by } ); }
				piece( o, o + bar, - long / 2, long / 2 );

			}

		}
		if ( lined || busy && region.plain ) for ( const a of [ - long / 2, long / 2 ] ) piece( - half, half, a - 0.15, a + 0.15 );

	}

}

// A turn arrow's pieces for a lane that goes left (l), straight on (t) and right (r): four-cornered
// shapes of [ m to the right, m ahead ], pointing ahead from the lane's middle.
function arrowShapes( letters ) {

	const shapes = [];
	const straight = letters.includes( 't' );
	shapes.push( [ [ - 0.09, 0 ], [ 0.09, 0 ], [ 0.09, straight ? 2.3 : 1.75 ], [ - 0.09, straight ? 2.3 : 1.75 ] ] );
	if ( straight ) shapes.push( [ [ - 0.38, 2.3 ], [ 0.38, 2.3 ], [ 0, 3.4 ], [ 0, 3.4 ] ] );
	for ( const [ letter, side ] of [ [ 'l', - 1 ], [ 'r', 1 ] ] ) {

		if ( ! letters.includes( letter ) ) continue;
		shapes.push( [ [ 0, 1.57 ], [ side * 0.75, 1.57 ], [ side * 0.75, 1.75 ], [ 0, 1.75 ] ] );
		shapes.push( [ [ side * 0.75, 1.28 ], [ side * 0.75, 2.04 ], [ side * 1.6, 1.66 ], [ side * 1.6, 1.66 ] ] );

	}

	return shapes;

}

// A bus or a bike lane's paint, in pieces of up to 3 m by 8: where another street lies over its own, as where two run
// into each other, that one's asphalt came up through it in rags, so there it's laid in small ones on whichever is on top.
export function layFills( fills, top ) {

	for ( const [ sheet, [ a, b, c, d ] ] of fills ) {

		const at = ( u, t ) => [ 0, 1, 2 ].map( k => ( a[ k ] * ( 1 - u ) + b[ k ] * u ) * ( 1 - t ) + ( d[ k ] * ( 1 - u ) + c[ k ] * u ) * t );
		const over = p => { const h = top( - p[ 0 ], p[ 2 ] ); return h === null ? p : [ p[ 0 ], Math.max( p[ 1 ], h + 0.023 ), p[ 2 ] ]; };
		const long = Math.hypot( d[ 0 ] - a[ 0 ], d[ 2 ] - a[ 2 ] ), wide = Math.hypot( b[ 0 ] - a[ 0 ], b[ 2 ] - a[ 2 ] ), n = Math.max( 1, Math.ceil( long / 1.2 ) ), m = Math.max( 1, Math.ceil( wide / 1.2 ) );
		let under = false;
		for ( let i = 0; i <= n && ! under; i ++ ) for ( const u of [ 0.02, 0.5, 0.98 ] ) { const p = at( u, i / n ); if ( over( p )[ 1 ] > p[ 1 ] + 0.012 ) { under = true; break; } }
		if ( ! under ) { sheet.quad( a, b, c, d ); continue; }
		for ( let i = 0; i < n; i ++ ) for ( let j = 0; j < m; j ++ ) sheet.quad( ...[ [ j, i ], [ j + 1, i ], [ j + 1, i + 1 ], [ j, i + 1 ] ].map( ( [ u, t ] ) => over( at( u / m, t / n ) ) ) );

	}

}

// Points along a line at most DRAPE m apart.
function drape( p ) {

	const out = [ p[ 0 ] ];
	for ( let i = 1; i < p.length; i ++ ) {

		const steps = Math.ceil( p[ i - 1 ].distanceTo( p[ i ] ) / DRAPE );
		for ( let s = 1; s <= steps; s ++ ) out.push( p[ i - 1 ].clone().lerp( p[ i ], s / steps ) );

	}

	return out;

}

// Buildings, dressed in the walls' kit (walls.js: a bay of a floor of each style): every wall gets a whole number of bays and floors so no window
// is cut at a corner, the ground floor gets shopfronts, lobbies and doors, and glass reflects the
// sky. Houses and sheds get pitched roofs (gabled, hipped or pyramidal, from OSM or picked), flat
// roofs gravel and a parapet, and towers a plant room on top. Each stands on the lowest ground round
// its footprint (its heights are from there), its walls reaching a little below so a slope never
// shows under it. All the walls are one mesh and all the roofs another.

const PARAPET = 0.9;

// Wall colours: make-city.py's palettes for walls OpenStreetMap gives no colour are near-white and
// near-beige, so whole districts read as one pale block. Those (only those: a colour OSM maps stays)
// are swapped here for a Vancouver street's range: creams, sands, ochres, terracottas, sage and slate
// greys, and the warmer and bolder ones on shopfronts. Picked per building.
const WALL_SWAPS = Object.fromEntries( Object.entries( {
	stucco_apartments: [ [ '#efe9dc', '#e2dccf', '#d9d3c6', '#f2efe8', '#cdbfa8', '#bfc5c6' ], [ '#e8dcc4', '#d9c7a7', '#c9b79c', '#bfc7c9', '#e3d3b8', '#cfa98a', '#9fb3b0', '#f0ebe0', '#d6c09a', '#b8b0a3', '#c7b8c0' ] ],
	concrete_office: [ [ '#d6d4cf', '#c8c6c1', '#bdbab3', '#e0ddd6', '#aeb0b0' ], [ '#cfcac0', '#b9b4aa', '#a9a59e', '#d8d2c4', '#9ea3a4', '#c2b8a5', '#b4aa9a' ] ],
	balcony_tower: [ [ '#f2f2ef', '#e6e7e4', '#d9dcdc' ], [ '#eeeeea', '#dfe2e1', '#cfd6d8', '#e6dfd2', '#c9cdc8', '#d8d0c2' ] ],
	shopfront: [ [ '#e9e2d3', '#c7b9a0', '#9fb1ad', '#d8c3a5', '#b8846e', '#efece6', '#7f8c8d' ], [ '#e8dcc4', '#c9a27e', '#a8bfb8', '#d9b48f', '#b5654f', '#7d8f99', '#e5d7b5', '#8c6f5c', '#6f8a7a', '#d8c3a5', '#c98f5a', '#5f6f7d' ] ],
	house_stucco: [ [ '#efe8da', '#e4dccb', '#d8d4cc', '#f3efe6', '#cfc3ad' ], [ '#efe5cf', '#e1d3b5', '#d4dcd7', '#f2e6d0', '#cbbba0', '#e7d7c1', '#dcc7b8' ] ],
	civic: [ [ '#d9cfbd', '#cbbfa8', '#e3dccd' ], [ '#d9c6a5', '#c4ad8a', '#e1d6c2', '#b9a58a' ] ],
} ).map( ( [ style, [ from, to ] ] ) => [ style, { from: new Set( from ), to } ] ) );
// The kit's extra styles (scripts/blender/city-kit.py, atlas rows after make-city's), in its order,
// and which of make-city's styles each can stand in for: about half the buildings of a style get
// one of its variants instead, picked per building, so a street isn't the same front over and over.
// Towers' variants only on tall buildings, the wood-frame low-rise and heritage stone only on low ones.
const KIT_VARIANTS = [ 'glass_green', 'glass_banded', 'tower_white', 'tower_rails', 'masonry_cream', 'heritage_stone',
	'house_shingle', 'house_special', 'metal_panel', 'lowrise_wood' ];
const VARIANTS = {
	glass_teal: [ 'glass_green', 'glass_banded' ],
	glass_blue: [ 'glass_banded', 'glass_green', 'tower_rails' ],
	glass_dark: [ 'metal_panel', 'glass_green' ],
	balcony_tower: [ 'tower_white', 'tower_rails', 'glass_green' ],
	concrete_office: [ 'metal_panel', 'glass_banded', 'tower_white' ],
	stucco_apartments: [ 'lowrise_wood', 'tower_white', 'tower_rails' ],
	brick_red: [ 'masonry_cream', 'heritage_stone' ],
	brick_brown: [ 'masonry_cream', 'heritage_stone' ],
	house_siding: [ 'house_shingle', 'house_special' ],
	house_stucco: [ 'house_special', 'house_shingle' ],
	civic: [ 'heritage_stone', 'masonry_cream' ],
	industrial: [ 'metal_panel' ],
};
const TALL = new Set( [ 'tower_white', 'tower_rails' ] );
const LOW = new Set( [ 'lowrise_wood', 'heritage_stone', 'masonry_cream' ] );
function variantOf( style, index, height ) {

	const options = ( VARIANTS[ style ] ?? [] ).filter( v => ! ( TALL.has( v ) && height < 22 ) && ! ( LOW.has( v ) && height > 26 ) );
	if ( ! options.length ) return style;
	return pick( [ style, style, ...options.flatMap( v => [ v, v ] ) ].slice( 0, 2 + options.length * 2 ), index * 1.731 + 0.37 );

}

const pick = ( list, i ) => list[ Math.floor( ( Math.sin( i * 12.9898 ) * 43758.5453 % 1 + 1 ) % 1 * list.length ) ];

// Grows the walls' arrays: position, normal, cell (bay, floor), facade (row, seed, column or -1),
// tint.
// (`bare`: all plain so far, so a corner's cell and facade are left out, and the material's own say them: walls.js. A phone's
// parapets and mouldings were a third heavier for it.)
class Walls {

	constructor( bare = false ) {

		this.bare = bare;
		this.position = new Numbers(); this.normal = new Numbers(); this.cell = new Numbers(); this.facade = new Numbers(); this.tint = new Numbers();

	}

	// A wall quad from a (bottom) to b (bottom) up to the tops, in bays and floors.
	// (`ways`: the decks that run through the building it's part of, left open: deck-gates.js.)
	quad( a, b, y0, y1, ya, yb, cells, facade, tint ) {

		const open = this.ways && ya === null && yb === null ? wallOpenings( [ - a[ 0 ], a[ 1 ] ], [ - b[ 0 ], b[ 1 ] ], this.ways ).filter( ( [ , , low, high ] ) => low < y1 && high > y0 ) : null;
		if ( open?.length ) {

			const ways = this.ways, mix = ( p, q, t ) => [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * t, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * t ];
			const cell = ( u, y ) => mix( mix( cells[ 0 ], cells[ 1 ], u ), mix( cells[ 3 ], cells[ 2 ], u ), ( y - y0 ) / ( y1 - y0 ) );
			this.ways = null;
			for ( const [ t0, t1, low, high ] of wallAround( y0, y1, open ) ) this.quad( mix( a, b, t0 ), mix( a, b, t1 ), low, high, null, null, [ cell( t0, low ), cell( t1, low ), cell( t1, high ), cell( t0, high ) ], facade, tint );
			this.ways = ways;
			return;

		}

		const [ ax, az ] = a, [ bx, bz ] = b;
		const p = [ [ ax, y0, az ], [ bx, ya ?? y0, bz ], [ bx, yb ?? y1, bz ], [ ax, y1, az ] ];
		this.tri( p[ 0 ], p[ 1 ], p[ 2 ], [ cells[ 0 ], cells[ 1 ], cells[ 2 ] ], facade, tint );
		this.tri( p[ 0 ], p[ 2 ], p[ 3 ], [ cells[ 0 ], cells[ 2 ], cells[ 3 ] ], facade, tint );

	}

	// Any flat quad, four [ x, y, z ] corners: plain, or with cells for its corners.
	slab( a, b, c, d, tint, cells = null, facade = PLAIN ) {

		const at = cells ?? [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ];
		this.tri( a, b, c, [ at[ 0 ], at[ 1 ], at[ 2 ] ], facade, tint );
		this.tri( a, c, d, [ at[ 0 ], at[ 2 ], at[ 3 ] ], facade, tint );

	}

	tri( a, b, c, cells, facade, tint ) {

		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], uz = b[ 2 ] - a[ 2 ];
		const vx = c[ 0 ] - a[ 0 ], vy = c[ 1 ] - a[ 1 ], vz = c[ 2 ] - a[ 2 ];
		let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
		const length = Math.hypot( nx, ny, nz ) || 1;
		nx /= length; ny /= length; nz /= length;
		if ( this.bare && facade !== PLAIN ) {

			this.bare = false;
			for ( let i = 0; i < this.position.length; i += 3 ) { this.cell.two( ...PLAIN_CELL ); this.facade.three( ...PLAIN ); }

		}
		for ( let i = 0; i < 3; i ++ ) {

			const p = i ? i === 1 ? b : c : a;
			this.position.three( p[ 0 ], p[ 1 ], p[ 2 ] );
			this.normal.three( nx, ny, nz );
			this.tint.three( tint.r, tint.g, tint.b );
			if ( this.bare ) continue;
			this.cell.two( cells[ i ][ 0 ], cells[ i ][ 1 ] );
			this.facade.three( facade[ 0 ], facade[ 1 ], facade[ 2 ] );

		}

	}

	mesh( material ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( taken( this, 'position' ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( taken( this, 'normal' ), 3 ) );
		if ( ! this.bare ) geometry.setAttribute( 'cell', new BufferAttribute( taken( this, 'cell' ), 2 ) ).setAttribute( 'facade', new BufferAttribute( taken( this, 'facade' ), 3 ) );
		geometry.setAttribute( 'tint', new BufferAttribute( taken( this, 'tint' ), 3 ) );
		geometry.computeBoundingBox();
		geometry.computeBoundingSphere();
		return new Mesh( geometry, material );

	}

}

// Roofs: position, normal, colour (the tint) and roof (u, v in tiles, which tile).
class Roofs extends Builder {

	constructor() {

		super( { colour: true } );
		this.roof = new Numbers();
		// How white with snow the next ones are, 0 to 1: kept with what they're laid in (walls.js's roofMaterial).
		this.white = 0;

	}

	face( points, tile, rgb, uvOf ) {

		// A convex face as a fan.
		for ( let i = 1; i < points.length - 1; i ++ ) {

			const tri = [ points[ 0 ], points[ i ], points[ i + 1 ] ];
			this.tri( ...tri, null, rgb );
			for ( const p of tri ) this.roof.push( ...uvOf( p ), tile + this.white * 0.4 );

		}

	}

	flatRoof( polygon, y, rgb, tile = 0 ) {

		const before = this.position.length;
		this.flat( polygon, y, rgb );
		for ( let i = before; i < this.position.length; i += 3 ) this.roof.three( - this.position.list[ i ] / 4, this.position.list[ i + 2 ] / 4, tile + this.white * 0.4 );

	}

	mesh( material ) {

		const mesh = super.mesh( material );
		mesh.geometry.setAttribute( 'roof', new BufferAttribute( taken( this, 'roof' ), 3 ) );
		return mesh;

	}

}

// A footprint pulled in toward its middle by a few centimetres, so the walls of buildings that
// touch (or of a building and the parts on it) never lie in one plane and flicker.
function inset( p, by ) {

	const middle = new Vector2();
	for ( const v of p ) middle.add( v );
	middle.divideScalar( p.length );
	return p.map( v => {

		const d = middle.clone().sub( v );
		const length = d.length();
		return length > by * 4 ? v.clone().addScaledVector( d, by / length ) : v;

	} );

}

// The smallest rectangle round a footprint (rotating calipers over its hull): its middle, its long
// axis (unit), and its half length and half width.
export function footprintBox( p ) {

	const hull = convexHull( p );
	let best = null;
	for ( let i = 0; i < hull.length; i ++ ) {

		const a = hull[ i ], b = hull[ ( i + 1 ) % hull.length ];
		const dir = b.clone().sub( a );
		if ( dir.lengthSq() < 1e-6 ) continue;
		dir.normalize();
		const across = new Vector2( - dir.y, dir.x );
		let minU = Infinity, maxU = - Infinity, minV = Infinity, maxV = - Infinity;
		for ( const q of hull ) {

			const u = q.dot( dir ), v = q.dot( across );
			minU = Math.min( minU, u ); maxU = Math.max( maxU, u ); minV = Math.min( minV, v ); maxV = Math.max( maxV, v );

		}

		const area = ( maxU - minU ) * ( maxV - minV );
		if ( ! best || area < best.area ) best = { area, dir, across, minU, maxU, minV, maxV };

	}

	if ( ! best ) return null;
	let { dir, across, minU, maxU, minV, maxV } = best;
	if ( maxV - minV > maxU - minU ) {

		[ dir, across ] = [ across, dir.clone().negate() ];
		[ minU, maxU, minV, maxV ] = [ minV, maxV, - maxU, - minU ];

	}

	const middle = dir.clone().multiplyScalar( ( minU + maxU ) / 2 ).addScaledVector( across, ( minV + maxV ) / 2 );
	return { middle, dir, across, halfLength: ( maxU - minU ) / 2, halfWidth: ( maxV - minV ) / 2 };

}

export function convexHull( points ) {

	const p = points.slice().sort( ( a, b ) => a.x - b.x || a.y - b.y );
	const cross = ( o, a, b ) => ( a.x - o.x ) * ( b.y - o.y ) - ( a.y - o.y ) * ( b.x - o.x );
	const lower = [], upper = [];
	for ( const q of p ) {

		while ( lower.length >= 2 && cross( lower[ lower.length - 2 ], lower[ lower.length - 1 ], q ) <= 0 ) lower.pop();
		lower.push( q );

	}

	for ( const q of p.reverse() ) {

		while ( upper.length >= 2 && cross( upper[ upper.length - 2 ], upper[ upper.length - 1 ], q ) <= 0 ) upper.pop();
		upper.push( q );

	}

	return lower.slice( 0, - 1 ).concat( upper.slice( 0, - 1 ) );

}

// Whether a street on the ground goes under a building whose base is up in the air: ( index ) => boolean.
function overStreets( city ) {

	const LEAST = 25, C = 50, cells = new Map();	// how high its base is (dm) to go under it; the squares (m) the streets are kept by
	const build = () => {

		for ( const road of city.roads ?? [] ) {

			if ( road[ 2 ] === 'path' || road[ 3 ] || road[ 6 ] ) continue;
			const line = road[ 0 ];
			for ( let i = 2; i < line.length; i += 2 ) {

				const n = Math.max( 1, Math.ceil( Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ) / 20 ) );
				for ( let k = 0; k < n; k ++ ) {

					const t = ( k + 0.5 ) / n, x = ( line[ i - 2 ] + ( line[ i ] - line[ i - 2 ] ) * t ) / 10, y = ( line[ i - 1 ] + ( line[ i + 1 ] - line[ i - 1 ] ) * t ) / 10;
					const key = Math.floor( x / C ) * 100003 + Math.floor( y / C );
					if ( ! cells.has( key ) ) cells.set( key, [] );
					cells.get( key ).push( x, y );

				}

			}

		}

	};
	return index => {

		const [ ring, base10 ] = city.buildings[ index ];
		if ( ! ( base10 >= LEAST ) ) return false;
		if ( ! cells.size ) build();
		const p = points( ring );
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) { x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y ); }
		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) {

			const list = cells.get( cx * 100003 + cy ) ?? [];
			for ( let i = 0; i < list.length; i += 2 ) if ( insideRing( p, list[ i ], list[ i + 1 ] ) ) return true;

		}

		return false;

	};

}

// Each building's ground: the middle of its corners' lowest and highest ground; a raised part's (one
// whose base is off the ground) is that of the building on the ground under its middle, if any; or, where a street goes
// under it (a mall across a road on two feet, as Singapore's Change Alley is), its own.
export function buildingGrades( city, at ) {

	const C = 40;
	const cells = new Map();
	const rings = [];
	const spanned = overStreets( city );
	const own = p => {

		let lo = Infinity, hi = - Infinity;
		for ( const v of p ) {

			const h = at( v.x, v.y );
			lo = Math.min( lo, h );
			hi = Math.max( hi, h );

		}

		return ( lo + hi ) / 2;

	};

	for ( const [ index, [ ring, base10 ] ] of city.buildings.entries() ) {

		if ( base10 > 0 ) continue;
		const p = points( ring );
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		rings[ index ] = { p, ground: own( p ) };
		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) {

			const key = cx * 100003 + cy;
			if ( ! cells.has( key ) ) cells.set( key, [] );
			cells.get( key ).push( index );

		}

	}

	const inside = ( p, x, y ) => {

		let hit = false;
		for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) {

			if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;

		}

		return hit;

	};

	return ( index, p ) => {

		if ( rings[ index ] ) return { ground: rings[ index ].ground, under: true };
		// (A real one's part with nothing under it, an awning or a crane's arm: from the ground at the building's own spot.)
		const hung = city.buildings[ index ][ 7 ]?.o;
		let x = hung ? dm( hung[ 0 ] ) : 0, y = hung ? dm( hung[ 1 ] ) : 0;
		if ( ! hung ) for ( const v of p ) {

			x += v.x / p.length;
			y += v.y / p.length;

		}

		for ( const other of cells.get( Math.floor( x / C ) * 100003 + Math.floor( y / C ) ) ?? [] ) {

			if ( inside( rings[ other ].p, x, y ) ) return { ground: rings[ other ].ground, under: true };

		}

		return hung ? { ground: at( x, y ), under: true } : { ground: own( p ), under: spanned( index ) };

	};

}

// Walls from a ring `p` up to another, `T`, of as many points (two of either can be in one place: a square can
// turn into another as One World Trade Center's does, or come to a point): in floors and bays by how
// high and how far along each corner is.
function leaning( walls, p, T, y0, y1, { ccw, facade, tint, across, up, foot, offset } ) {

	for ( let i = 0; i < p.length; i ++ ) {

		const j = ( i + 1 ) % p.length, a = p[ i ], b = p[ j ], c = T[ j ], d = T[ i ];
		const low = a.distanceTo( b ), high = d.distanceTo( c ), length = Math.max( low, high );
		if ( length < 0.05 ) continue;
		const [ from, to ] = low >= high ? [ a, b ] : [ d, c ], ux = ( to.x - from.x ) / length, uy = ( to.y - from.y ) / length;
		const bays = Math.max( 1, Math.round( length / across ) );
		const cell = ( q, y ) => { const u = ( ( q.x - from.x ) * ux + ( q.y - from.y ) * uy ) / length * bays; return [ offset + ( ccw ? u : bays - u ), ( y - foot ) / up ]; };
		const A = [ - a.x, y0, a.y ], B = [ - b.x, y0, b.y ], C = [ - c.x, y1, c.y ], D = [ - d.x, y1, d.y ];
		if ( low > 0.05 ) walls.tri( A, B, C, [ cell( a, y0 ), cell( b, y0 ), cell( c, y1 ) ], facade, tint );
		if ( high > 0.05 ) walls.tri( A, C, D, [ cell( a, y0 ), cell( c, y1 ), cell( d, y1 ) ], facade, tint );

	}

}

// Flat roofs' finishes (the gravel tile's tint): gravel, dark membrane, white membrane, tan ballast,
// and now and then a planted roof or red-brown felt. Picked per building.
// (Each its colour and roofMaterial's finish.)
const { gravel: GRAVEL, membrane: FELT, terrace: PAVED, dust: DUST, metal: METAL } = ROOFING;
const FLAT_ROOFS = [ [ 0.30, 0.29, 0.27, GRAVEL ], [ 0.36, 0.34, 0.31, GRAVEL ], [ 0.075, 0.08, 0.09, FELT ], [ 0.12, 0.125, 0.13, FELT ], [ 0.58, 0.58, 0.56, FELT ], [ 0.46, 0.46, 0.45, FELT ],
	[ 0.35, 0.29, 0.21, GRAVEL ], [ 0.21, 0.21, 0.21, FELT ], [ 0.14, 0.21, 0.09, GRAVEL ], [ 0.19, 0.11, 0.09, FELT ] ];
// Old American cities' (tar, silver paint, gravel), the south's walked-on ones, and dry places' bare concrete.
const TAR_ROOFS = [ [ 0.07, 0.07, 0.075, FELT ], [ 0.10, 0.10, 0.10, FELT ], [ 0.50, 0.51, 0.51, FELT ], [ 0.40, 0.41, 0.41, FELT ], [ 0.17, 0.16, 0.15, GRAVEL ], [ 0.27, 0.25, 0.22, GRAVEL ], [ 0.14, 0.13, 0.125, FELT ], [ 0.60, 0.60, 0.58, FELT ], [ 0.17, 0.14, 0.12, FELT ] ];
const TERRACE_ROOFS = [ [ 0.40, 0.19, 0.12, PAVED ], [ 0.44, 0.25, 0.17, PAVED ], [ 0.42, 0.39, 0.34, PAVED ], [ 0.30, 0.28, 0.25, FELT ], [ 0.52, 0.49, 0.43, PAVED ], [ 0.36, 0.33, 0.28, GRAVEL ] ];
// Paris's: zinc, a little gravel and lead.
const ZINC_ROOFS = [ [ 0.31, 0.33, 0.35, METAL ], [ 0.38, 0.40, 0.42, METAL ], [ 0.25, 0.27, 0.30, METAL ], [ 0.34, 0.36, 0.38, METAL ], [ 0.42, 0.41, 0.38, GRAVEL ], [ 0.33, 0.32, 0.30, GRAVEL ], [ 0.20, 0.205, 0.21, FELT ] ];
// An airport's terminals and hangars: pale sheets of metal and membrane.
const HANGAR_ROOFS = [ [ 0.58, 0.58, 0.56, FELT ], [ 0.46, 0.47, 0.48, METAL ], [ 0.52, 0.53, 0.53, FELT ], [ 0.36, 0.37, 0.38, FELT ] ];
const DUSTY_ROOFS = [ [ 0.47, 0.40, 0.29, DUST ], [ 0.42, 0.36, 0.27, PAVED ], [ 0.52, 0.45, 0.34, PAVED ], [ 0.36, 0.32, 0.26, DUST ], [ 0.56, 0.52, 0.45, DUST ] ];
const ZINC = new Color( 0x868f95 ), SLATE = new Color( 0x5a626b );
// Buildings standing over the water (boathouses, net lofts, wharf sheds): their looks and paint.
const WHARF_STYLES = [ 'industrial', 'shed', 'lowrise_wood', 'house_shingle', 'house_siding' ];
const WHARF_PAINT = [ '#e9e5db', '#9db3bf', '#a8483c', '#6f8fa3', '#d8c8a2', '#5d7a6c', '#c9d2d4' ];
const CONCRETE = new Color( 0.93, 0.92, 0.89 );
// Buildings on industrial and port land (warehouses, sheds, plants), and big stores.
const WORKS_STYLES = [ 'industrial', 'metal_panel', 'shed', 'industrial', 'metal_panel' ];
const WORKS_PAINT = [ '#b9bcbd', '#8f989c', '#c9c2b0', '#6f7f8a', '#a39a8a', '#d6d8d6', '#7d8b7c', '#9c6a55' ];
const STORE_PAINT = [ '#ffffff', '#f3efe6', '#e6e9ea', '#f0e9da' ];
const rand = ( i, k ) => ( Math.sin( i * 12.9898 + k * 78.233 ) * 43758.5453 % 1 + 1 ) % 1;

// Which of some [ ring, kind ] areas a spot is in: ( east, north ) => kind or null.
export function zones( areas ) {

	const list = areas.map( ( [ ring, kind ] ) => {

		const p = points( ring );
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		return { p, kind, x0, y0, x1, y1 };

	} );
	return ( x, y ) => list.find( z => x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1 && insideRing( z.p, x, y ) )?.kind ?? null;

}

export function insideRing( p, x, y ) {

	let hit = false;
	for ( let i = 0, j = p.length - 1; i < p.length; j = i ++ ) {

		if ( ( p[ i ].y > y ) !== ( p[ j ].y > y ) && x < ( p[ j ].x - p[ i ].x ) * ( y - p[ i ].y ) / ( p[ j ].y - p[ i ].y ) + p[ i ].x ) hit = ! hit;

	}

	return hit;

}

// What's built onto a flat roof: a stair or lift head on the taller ones (the rest, air handlers
// and all, is rooftops.js's).
function roofUnits( plain, roofs, p, box, y, index, tall, units ) {

	if ( ! box || box.halfLength < 5 || box.halfWidth < 4 ) return;
	const { middle, dir, across } = box;
	const count = Math.min( 5, 1 + Math.floor( rand( index, 1 ) * box.halfLength * box.halfWidth / 60 ) );
	for ( let n = 0; n < count; n ++ ) {

		const head = n === 0 && tall > 11;
		if ( ! head ) break;
		const u = ( rand( index, n * 3 + 2 ) - 0.5 ) * 1.3 * box.halfLength, v = ( rand( index, n * 3 + 3 ) - 0.5 ) * 1.3 * box.halfWidth;
		const hl = head ? 2.6 : 0.8 + rand( index, n * 3 + 4 ) * 1.4, hw = head ? 2 : 0.7 + rand( index, n * 3 + 5 ) * 0.8;
		const c = [ [ - hl, - hw ], [ hl, - hw ], [ hl, hw ], [ - hl, hw ] ].map( ( [ a, b ] ) => middle.clone().addScaledVector( dir, u + a ).addScaledVector( across, v + b ) );
		if ( ! c.every( q => insideRing( p, q.x, q.y ) ) ) continue;
		const top = y + ( head ? 2.9 : 1 + rand( index, n * 3 + 6 ) * 0.9 );
		const shade = head ? 0.8 : 0.62 + rand( index, n + 9 ) * 0.25;
		const rgb = new Color( shade, shade, shade * 1.02 );
		for ( let i = 0; i < 4; i ++ ) plain.quad( [ - c[ i ].x, c[ i ].y ], [ - c[ ( i + 1 ) % 4 ].x, c[ ( i + 1 ) % 4 ].y ], y, top, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, rgb );
		roofs.flatRoof( [ c.flatMap( q => [ q.x * 10, q.y * 10 ] ) ], top, rgb.clone().multiplyScalar( 0.85 ), 2 );
		units.push( [ middle.x + dir.x * u + across.x * v, middle.y + dir.y * u + across.y * v, 3.6 ] );

	}

}

function buildBuildings( city, colliders, at, exclude, { parkades = [], wet = null, works = null, stores = [], tanks = [], grade = buildingGrades( city, at ), group = colliders, basins = city.ground?.basins } = {} ) {

	const styles = city.styles ?? [];
	// A place somewhere in the world (regions.js) has its buildings' styles picked for it already; the
	// listed cities' (make-city's styles) are varied here, with the kit's others.
	const part = REGIONS[ city.region ] ?? null;
	// (A whole city's thousands of low roofs go without the parapet's inner side, seen only from the air: tens of MB.)
	const rims = city.buildings.length < 20000;
	const kit = currentKit();
	const field = airfieldTest( city.airport );
	// (What's in front of an old house's door: how far the street is, and whether it's a big one. front-walls.js.)
	const inFront = FRONTS[ city.region ] ? frontRoom( city.roads ) : null;
	const flats = part?.zinc ? ZINC_ROOFS : part?.dusty ? DUSTY_ROOFS : part?.terraces ? TERRACE_ROOFS : part?.setback ? TAR_ROOFS : FLAT_ROOFS;
	const walls = new Walls();
	const roofs = new Roofs();
	const plain = new Walls( true ), iron = new Builder( { uv: true, colour: true } ), signs = new Builder( { uv: true, colour: true } );
	const tint = new Color(), roofTint = new Color(), edge = new Color();
	let seed = 0;
	// Each building's footprint (east, north, inset as drawn), lowest ground and top, for shops.js.
	const footprints = [];
	footprints.region = city.region ?? null;
	// Parkades' top decks (their footprints and heights), for extras.js to park cars on.
	footprints.decks = [];
	// The streets that run through buildings (scripts/make-passages.py): where one crosses a wall,
	// the wall's ground floor is left open its width, so it can be driven through (passages.js
	// lines the way inside). Their stretches, by 50 m square.
	const through = new Map();
	// (And a car tunnel's mouth, or its way down, under a house: `level`, how high it runs at both ends, as only a wall it comes out through is left open.)
	const bored = city.roads.filter( road => road[ 6 ] && road[ 3 ] && road[ 2 ] !== 'path' );
	for ( const [ flat, width, , level = null ] of [ ...city.passages ?? [], ...bored ] ) for ( let i = 0; i + 3 < flat.length; i += 2 ) {

		let ax = flat[ i ] / 10, ay = flat[ i + 1 ] / 10, bx = flat[ i + 2 ] / 10, by = flat[ i + 3 ] / 10;
		const l = Math.hypot( bx - ax, by - ay );
		if ( l < 0.1 ) continue;
		// (A little past each end: the way stops at the wall's line, and the wall is drawn a touch inside it.)
		const ex = ( bx - ax ) / l * 1.5, ey = ( by - ay ) / l * 1.5;
		ax -= ex; ay -= ey; bx += ex; by += ey;
		const seg = { ax, ay, bx, by, half: width / 2 + 0.45, level: level ? [ level[ i / 2 ] / 10, level[ i / 2 + 1 ] / 10 ] : null };
		for ( let x = Math.floor( Math.min( ax, bx ) / 50 ); x <= Math.floor( Math.max( ax, bx ) / 50 ); x ++ ) for ( let y = Math.floor( Math.min( ay, by ) / 50 ); y <= Math.floor( Math.max( ay, by ) / 50 ); y ++ ) {

			const key = `${ x },${ y }`;
			if ( ! through.has( key ) ) through.set( key, [] );
			through.get( key ).push( seg );

		}

	}

	const { snow = null, columns = 0, rows = 0, spacing = 1, west = 0, north = 0 } = city.ground ?? {};
	const snowOver = ( x, y ) => snow ? snow[ Math.min( rows - 1, Math.max( 0, Math.round( ( north - y ) / spacing ) ) ) * columns + Math.min( columns - 1, Math.max( 0, Math.round( ( x - west ) / spacing ) ) ) ] / 255 : 0;
	// The passages that might cross a building's walls.
	const gatesOf = deckGates( city.roads, at );
	const waysOf = p => {

		let ways = null, x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of p ) { x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y ); }
		for ( let x = Math.floor( x0 / 50 ); x <= Math.floor( x1 / 50 ); x ++ ) for ( let y = Math.floor( y0 / 50 ); y <= Math.floor( y1 / 50 ); y ++ ) {

			for ( const seg of through.get( `${ x },${ y }` ) ?? [] ) ( ways ??= new Set() ).add( seg );

		}

		return ways;

	};

	// (`own`: what a real building has of its own, real-looks.js: g its glass (walls.js's GLASSES), f and b
	// its floors' height and its bays' width (dm), t the ring its walls lean in or out to at the top, m a finish in place of
	// windows (walls.js's FINISH); r: the city's records say only how high its floors are, and the rest is as for any other; o: where its ground is, for a part with nothing under it; d: a road runs over it, on top; w: a boat, river-boats.js.)
	for ( const [ index, [ ring, base10, top10, colour, made = 0, roofOf = 0, facing = - 1, own = null, streets = null ] ] of city.buildings.entries() ) {

		if ( exclude?.has( index ) ) continue;
		const real = own && ! own.r;
		let roof = roofOf;
		const p = own?.t || own?.c ? points( ring ) : inset( points( ring ), 0.02 + ( seed % 7 ) * 0.025 );
		if ( p.length < 3 ) continue;
		// The open map's rings all run clockwise. Turned round, so the walls' normals face the street: the sun's shadow
		// is looked up a hand's width along them, and with them facing in every sunny wall was in its own shade.
		const turned = ShapeUtils.area( p ) < 0, front = turned && facing >= 0 ? ( 2 * p.length - 2 - facing ) % p.length : facing;
		if ( turned ) p.reverse();
		seed ++;
		// Its walls go down into the ground at its lowest corner; its height counts from its ground
		// (the middle of its slope), so a building on a hill isn't shorter for it. A raised part (a
		// tower's upper part, a bridge between two) counts from the building it stands on.
		// (One with nothing mapped under it comes down to the ground rather than float.)
		const { ground, under } = grade( index, p );
		roofs.white = snowOver( p[ 0 ].x, p[ 0 ].y );
		const raised = base10 > 0 && under;
		const foot = raised ? ground : Math.min( ...p.map( v => at( v.x, v.y ) ) );
		const base = raised ? ground + dm( base10 ) : foot - 1.5;
		let top = ground + dm( top10 );
		// A bridge's deck that runs through it.
		const gate = own?.t || own?.d ? null : gatesOf( p, base, top, styles[ made ] === 'plain' );
		if ( gate?.top !== undefined ) { top = Math.min( top, gate.top ); if ( top < ( raised ? base : foot ) + 2 ) continue; }
		walls.ways = plain.ways = gate?.ways ?? null;
		if ( gate?.ways ) for ( const [ a, b, c, d ] of gateLining( p, gate.ways ) ) plain.slab( ...[ a, b, c, d ].map( ( [ x, y, h ] ) => [ - x, h, y ] ), edge.set( colour ).multiplyScalar( 0.82 ) );
		tint.set( ! real && WALL_SWAPS[ styles[ made ] ]?.from.has( colour ) ? pick( WALL_SWAPS[ styles[ made ] ].to, index ) : colour ).lerp( WHITE, 0.03 );
		let name = part || styles[ made ] === 'plain' ? styles[ made ] : variantOf( styles[ made ], index, dm( top10 ) );
		// A multi-storey car park (OpenStreetMap's, extras.js), or a building out over the water.
		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity, mx = 0, my = 0, area = 0;
		for ( const [ i, v ] of p.entries() ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );
			mx += v.x / p.length; my += v.y / p.length;
			const w = p[ ( i + 1 ) % p.length ];
			area += ( v.x * w.y - w.x * v.y ) / 2;

		}

		area = Math.abs( area );
		// A silo or tank that district.js draws round: not a box as well.
		if ( area < 2500 && tanks.some( t => Math.hypot( t.x - mx, t.y - my ) < t.r * 0.7 && area < t.r * t.r * 6 ) ) continue;
		const here = q => q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1 && insideRing( p, q.x, q.y );

		const parkade = ! real && ! raised && top - foot > 5 && parkades.some( here );
		const onWorks = ! real && ! raised && top - foot < 30 && !! works?.( mx, my );
		// (India's stores are in buildings like the rest, and Asian cities' malls are glass and stone.)
		const store = ! real && ! part?.dusty && ! asian( city.region ) && ! southeastern( city.region ) && ! parkade && ! raised && ! onWorks && top - foot < 26 && ( stores.some( here ) || ( area > 6000 && top - foot < 16 && styles[ made ] !== 'civic' ) ) && ! own?.y;
		const onWater = ! real && ! raised && base10 === 0 && !! wet?.( mx, my );
		// Cars park on some big stores' roofs.
		const carRoof = store && area > 2200 && rand( index, 5 ) < 0.45;
		if ( parkade ) tint.copy( CONCRETE );
		else if ( onWater && top - foot < 16 && ! part?.inTown && name !== 'plain' && ! own?.y ) {

			// (Not a pleasure pier's pavilions, `y`: they have their colours.)
			// (`wharf`: a city whose piers have buildings of their own kind: its styles and colours.)
			name = pick( ( part?.wharf?.[ 0 ] ?? WHARF_STYLES ).filter( kit.has ), index * 2.3 + 0.7 );
			tint.set( pick( part?.wharf?.[ 1 ] ?? WHARF_PAINT, index * 3.1 + 0.2 ) );

		}

		else if ( store ) tint.set( pick( STORE_PAINT, index * 1.9 + 0.4 ) );
		else if ( onWorks ) {

			name = pick( WORKS_STYLES.filter( kit.has ), index * 2.9 + 0.3 );
			tint.set( pick( WORKS_PAINT, index * 1.7 + 0.6 ) );

		}

		const house = ! parkade && ! store && HOMES.has( name );
		if ( parkade || store ) roof = 0;
		// Floors: a whole number between the ground and the top (so the top floor isn't cut).
		const ringed = roof && ( roof[ 0 ] === 'skirt' || roof[ 0 ] === 'mansard' );
		const box = roof ? footprintBox( p ) : null;
		const roofHeight = box ? Math.min( dm( roof[ 1 ] ), ( top - foot ) * 0.6 ) : 0;
		const eave = top - roofHeight;
		const floors = Math.max( 1, Math.round( ( eave - foot ) / ( own?.f ? dm( own.f ) : part && FLOORS[ name ] || FLOOR ) ) );
		const storey = ( eave - foot ) / floors;
		// Its old street front, if it has one (front-walls.js): where the door is and how high up, and the fire escape's bay.
		const ways = through.size ? waysOf( p ) : null;
		const plan = inFront && ! raised && ! parkade && ! store && ! onWater && ! onWorks && ! ways && ! own?.t && ! own?.m && ! ringed ? frontPlan( { region: city.region, name, p, front, foot, eave, storey, bayOf: own?.b ? dm( own.b ) : BAYS[ name ] ?? BAY, at }, inFront ) : null;
		// (Where the ground floor stands, how high it is, and the floors over it.)
		const split = plan?.split ?? { base: foot, first: storey, up: storey, floors };
		const layout = parkade ? 7 : store ? 6 : house && ! part ? - 1 : layoutOf( name, split.floors ), first0 = kit.base( name );
		// (Its style's first layer, and how many floors these walls have: walls.js.)
		const pane = 32 * ( own?.g ?? 0 );
		const facadeOf = ( n, column = layout ) => [ first0 + 256 * Math.max( 1, Math.min( 250, n ) ), seed % 997, column + pane ];
		const facade = facadeOf( split.floors );
		const bayOf = own?.b ? dm( own.b ) : parkade || store ? BAY : part ? BAYS[ name ] ?? BAY : BAY;
		// (Whether it's of a sort that stands on paved ground: street-fronts.js.)
		const lot = !! ( inFront && ! raised && ! onWater && ! onWorks && FRONTS[ city.region ].paved.includes( name ) );
		// Each wall's bays run left to right as seen from outside, or the kit's tiles (shop signs' lettering) read mirrored.
		let twice = 0;
		for ( let i = 0; i < p.length; i ++ ) twice += p[ i ].x * p[ ( i + 1 ) % p.length ].y - p[ ( i + 1 ) % p.length ].x * p[ i ].y;
		const ccw = twice > 0;
		// (`roofY`: a flat roof's height, for rooftops.js to stand things on; `units`: what's already there; `low`: where a
		// raised part begins; `finish`, `leans`: a real building's piece with no windows, or with walls that aren't upright;
		// `laid`, `hedges`: what's before its built-out fronts (fronts.js), `pots`: the rows of chimney pots on their stacks, for rooftops.js; `style`, `storey`: its walls' style and its floors' height, for the shopfronts.)
		footprints.push( { p, foot, style: name, storey, low: raised ? base : foot, finish: own?.m ?? 0, sacred: !! ( own?.c || own?.k ), leans: !! own?.t, ccw, top, index, raised: !! raised, wet: onWater, parkade, house: house && ! onWater && ! onWorks && ! raised, area, front: plan ? { style: name, hue: tint.getHex(), trim: 0, ...split, door: plan.door, escape: plan.escape, entrance: plan.entrance } : null, lot, roofY: ! roof && ! house && ! parkade && ! carRoof && ! raised ? eave + 0.15 : null, carRoof, eave, units: [] } );
		// A real building's piece whose walls lean, or that has no windows (a crown, a spire, a dome).
		if ( own?.t || own?.m ) {

			const T = own.t ? points( own.t ) : p, facade_ = own.m ? [ 0, seed % 997, own.m ] : facade;
			if ( turned && own.t ) T.reverse();
			leaning( own.m ? plain : walls, p, T, raised ? base : foot, eave, { ccw, facade: facade_, tint, across: own.m ? BAY : bayOf, up: own.m ? FLOOR : storey, foot, offset: ( seed * 7 ) % 5 } );
			if ( ! raised ) for ( let i = 0; i < p.length; i ++ ) {

				const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
				if ( a.distanceTo( b ) > 0.05 ) plain.quad( [ - a.x, a.y ], [ - b.x, b.y ], base, foot, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, edge.copy( tint ).lerp( FOUNDATION, own.w ? 0 : 0.75 ) );

			}

			const cap = T.filter( ( v, i ) => v.distanceTo( T[ ( i + 1 ) % T.length ] ) > 0.05 );
			if ( cap.length > 2 ) roofs.flatRoof( [ cap.flatMap( v => [ v.x * 10, v.y * 10 ] ) ], eave, own.m ? roofTint.copy( tint ).multiplyScalar( 0.85 ) : roofTint.setRGB( 0.3, 0.3, 0.3 ), ROOFING.membrane );
			if ( raised ) roofs.flatRoof( [ p.flatMap( v => [ v.x * 10, v.y * 10 ] ) ], base, roofTint.setRGB( 0.5, 0.5, 0.5 ), 0 );
			footprints[ footprints.length - 1 ].roofY = null;
			continue;

		}

		// A bridge's tower or pier: big blocks of stone or plates of steel, and no windows.
		if ( name === 'plain' ) {

			const high = own?.c && box ? eave : top, wall = [ 0, seed % 997, own?.k ?? 8 ];
			for ( let i = 0; i < p.length; i ++ ) {

				const a = p[ i ], b = p[ ( i + 1 ) % p.length ], u = a.distanceTo( b ) / BAY;
				if ( u > 0.01 ) walls.quad( [ - a.x, a.y ], [ - b.x, b.y ], base, high, null, null, [ [ 0, base / FLOOR ], [ u, base / FLOOR ], [ u, high / FLOOR ], [ 0, high / FLOOR ] ], wall, tint );

			}

			// (A church's nave: a pitched roof over it, its ridge the way `c` says: worship-plan.js.)
			if ( own?.c && box ) pitchedRoof( roofs, walls, box, roof[ 0 ], eave, roofHeight, roofTint.set( roof[ 2 ] ), wall, tint, FLOOR, 0, { turn: ! own.c.length || Math.abs( box.dir.x * own.c[ 0 ] + box.dir.y * own.c[ 1 ] ) > 0.7 ? 0 : 2, over: 0.3, home: false } );
			else roofs.flatRoof( [ p.flatMap( v => [ v.x * 10, v.y * 10 ] ) ], top, roofTint.copy( tint ).multiplyScalar( 0.8 ), ROOFING.gravel );
			continue;

		}

		// Its walls on a street, built out from the wall (fronts.js).
		const mine = footprints[ footprints.length - 1 ];
		const fronts = streets && ! raised && ! parkade && ! store && ! onWater && ! onWorks && hasFront( name ) ? new Map() : null;
		if ( fronts ) for ( let k = 0; k < streets.length; k += 3 ) fronts.set( turned ? ( 2 * p.length - 2 - streets[ k ] ) % p.length : streets[ k ], { room: streets[ k + 1 ] / 10, shop: !! streets[ k + 2 ], busy: streets[ k + 2 ] === 2, quiet: streets[ k + 2 ] === 3 } );
		for ( let i = 0; i < p.length; i ++ ) {

			const a = p[ i ], b = p[ ( i + 1 ) % p.length ];
			const length = a.distanceTo( b );
			if ( length < 0.05 ) continue;
			// Where a passage crosses this wall: the stretch to leave open, as fractions of the wall.
			const openings = [];
			if ( ways ) for ( const w of ways ) {

				const rx = b.x - a.x, ry = b.y - a.y, sx = w.bx - w.ax, sy = w.by - w.ay;
				const cross = rx * sy - ry * sx, sl = Math.hypot( sx, sy );
				const sin = Math.abs( cross ) / ( length * sl );
				if ( sin < 0.35 ) continue;
				const t = ( ( w.ax - a.x ) * sy - ( w.ay - a.y ) * sx ) / cross, u = ( ( w.ax - a.x ) * ry - ( w.ay - a.y ) * rx ) / cross;
				if ( u < 0 || u > 1 || t < - 0.05 || t > 1.05 ) continue;
				if ( w.level && Math.abs( at( a.x + rx * t, a.y + ry * t ) - w.level[ 0 ] - ( w.level[ 1 ] - w.level[ 0 ] ) * u ) > 2.2 ) continue;
				const reach = w.half / sin / length;
				openings.push( [ Math.max( 0, t - reach ), Math.min( 1, t + reach ) ] );

			}

			if ( fronts?.has( i ) && ! openings.length ) {

				const lean = roof ? ( ( b.x - a.x ) * box.dir.x + ( b.y - a.y ) * box.dir.y ) / length : 0, end = roof && roof[ 0 ] === 'gabled' && Math.abs( lean ) < 0.3;
				// (A gable's own wall is the footprint's box's end, which can stand a little out from this one.)
				const past = end ? Math.abs( ( box.middle.x - a.x ) * ( b.y - a.y ) - ( box.middle.y - a.y ) * ( b.x - a.x ) ) / length * - 1 + box.halfLength + Math.abs( lean ) * box.halfWidth : 0;
				// (How the line of the street turns at each end, where the next wall's on it too.)
				const along = Math.atan2( b.y - a.y, b.x - a.x ), turnTo = ( j, way ) => { if ( ! fronts.has( j ) ) return null; const c = p[ j ], d = p[ ( j + 1 ) % p.length ], t = ( Math.atan2( d.y - c.y, d.x - c.x ) - along ) * way; return Math.atan2( Math.sin( t ), Math.cos( t ) ); };
				const turns = [ turnTo( ( i + p.length - 1 ) % p.length, - 1 ), turnTo( ( i + 1 ) % p.length, 1 ) ];
				const pots = [], yard = raiseFront( { pots, walls, plain, iron, signs, sheet: part?.sheet, kit, name, tint, at, foot, floors, storey, eave, seed, index, turns, facade: facadeOf, inside: ( e, n ) => insideRing( p, e, n ), deep: box ? box.halfWidth * 2 : 9, roof: roof ? { gable: end, height: roofHeight, over: FLUSH.has( name ) ? 0.02 : part.eaves ?? 0.35, past: Math.max( 0, Math.min( 1, past ) ) } : null }, a, b, fronts.get( i ) );
				( mine.laid ??= [] ).push( ...yard.laid );
				( mine.hedges ??= [] ).push( ...yard.hedges );
				if ( pots.length ) ( mine.pots ??= [] ).push( ...pots );
				continue;

			}
			const bays = Math.max( 1, Math.round( length / ( house && ! part ? BAY * 1.15 : bayOf ) ) );
			const face = house && part && i === front ? frontOf( name, bays, seed, part ) : null;
			const planned = plan?.walls.get( i ) ?? null;
			const offset = ( seed * 7 + i * 3 ) % 5;
			const cells = ( u0, u1, v0, v1 ) => ccw ? [ [ offset + u0, v0 ], [ offset + u1, v0 ], [ offset + u1, v1 ], [ offset + u0, v1 ] ] : [ [ offset + bays - u0, v0 ], [ offset + bays - u1, v0 ], [ offset + bays - u1, v1 ], [ offset + bays - u0, v1 ] ];
			if ( raised ) {

				const v0 = ( base - foot ) / storey, v1 = ( eave - foot ) / storey;
				walls.quad( [ - a.x, a.y ], [ - b.x, b.y ], base, eave, null, null, cells( 0, bays, v0, v1 ), facade, tint );

			} else {

				// On a slope the building steps: each stretch of wall (a couple of bays where the ground
				// runs up or down along it) has its ground floor standing on the ground there, a little
				// taller or shorter to meet the floors above (which stay level right round), with a
				// foundation wall under it down into the slope. So no shopfront is half buried uphill.
				const ga = at( a.x, a.y ), gb = at( b.x, b.y );
				const pieces = face ? bays : Math.abs( ga - gb ) > 0.4 ? Math.ceil( bays / 2 ) : 1;
				const cuts = [];
				if ( ! planned ) for ( let s = 0; s <= pieces; s ++ ) cuts.push( Math.round( s * bays / pieces ) );
				for ( const [ t0, t1 ] of openings ) cuts.push( t0 * bays, t1 * bays );
				if ( openings.length ) cuts.sort( ( x, y ) => x - y );
				for ( const { s0, s1, u0, u1, ground, upper } of planned ?? [] ) {

					// (A bay or two at a time on a slope, as below; a house with steps up to its door stands level.)
					const parts = plan.door || Math.abs( ga - gb ) < 0.4 ? 1 : Math.ceil( ( u1 - u0 ) / 2 );
					for ( let s = 0; s < parts; s ++ ) {

						const v0 = u0 + Math.round( ( u1 - u0 ) * s / parts ), v1 = s + 1 === parts ? u1 : u0 + Math.round( ( u1 - u0 ) * ( s + 1 ) / parts );
						const pa = a.clone().lerp( b, ( s0 + ( s1 - s0 ) * ( v0 - u0 ) / ( u1 - u0 ) ) / length ), pb = a.clone().lerp( b, ( s0 + ( s1 - s0 ) * ( v1 - u0 ) / ( u1 - u0 ) ) / length );
						const g0 = at( pa.x, pa.y ), g1 = at( pb.x, pb.y ), first = split.base + split.first;
						const g = plan.door ? split.base + ( split.lift ?? 0 ) : Math.min( Math.max( g0, g1, at( ( pa.x + pb.x ) / 2, ( pa.y + pb.y ) / 2 ) ) - 0.06, first - split.first * 0.5 );
						const A = [ - pa.x, pa.y ], B = [ - pb.x, pb.y ];
						walls.quad( A, B, g, first, null, null, cells( v0, v1, 0, 1 ), facadeOf( split.floors, ground ?? undefined ), tint );
						walls.quad( A, B, first, eave, null, null, cells( v0, v1, 1, split.floors ), facadeOf( split.floors, upper ?? undefined ), tint );
						edge.copy( tint ).lerp( FOUNDATION, split.lift ? 0.15 : 0.75 );
						plain.quad( A, B, Math.min( g0, g1 ) - 1.5, g, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, edge );

					}

				}
				for ( let s = 0; s + 1 < cuts.length; s ++ ) {

					const u0 = cuts[ s ], u1 = cuts[ s + 1 ];
					if ( u1 - u0 < 1e-4 ) continue;
					const mid = ( u0 + u1 ) / 2 / bays;
					const open = openings.some( ( [ t0, t1 ] ) => mid > t0 && mid < t1 );
					const pa = a.clone().lerp( b, u0 / bays ), pb = a.clone().lerp( b, u1 / bays );
					const g0 = at( pa.x, pa.y ), g1 = at( pb.x, pb.y );
					const low = Math.min( g0, g1 ) - 1.5;
					// Its ground floor's foot: the higher end's ground (so none of it is underground).
					let g = Math.max( g0, g1, at( ( pa.x + pb.x ) / 2, ( pa.y + pb.y ) / 2 ) ) - 0.06;
					const under = Math.min( split.floors - 1, Math.max( 0, Math.floor( ( g - split.base ) / split.up + 0.65 ) ) );
					const first = split.base + split.first + under * split.up;
					g = Math.min( g, first - split.first * 0.5 );
					const A = [ - pa.x, pa.y ], B = [ - pb.x, pb.y ];
					if ( open ) {

						// A way through: nothing up to its headroom, a plain lintel from there to the floor above.
						const head = Math.min( g0, g1 ) + HEADROOM;
						if ( head < first - 0.05 ) plain.quad( A, B, head, first, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, tint );

					} else {

						const own = face && ! openings.length ? face[ s ] : null;
						walls.quad( A, B, g, first, null, null, cells( u0, u1, 0, 1 ), own === null ? facadeOf( split.floors - under, plan?.ground ?? undefined ) : facadeOf( split.floors - under, own ), tint );
						if ( own === 3 && ! TOUCH && ! roof?.[ 3 ] && rand( index, 31 ) < ( part.porches ?? 0 ) ) porch( plain, roofs, pa, pb, ccw, Math.min( g0, g1 ), first, roof ? roofTint.set( roof[ 2 ] ) : tint );

					}
					if ( under + 1 < split.floors ) walls.quad( A, B, first, eave, null, null, cells( u0, u1, 1, split.floors - under ), facadeOf( split.floors - under ), tint );
					if ( open ) continue;
					edge.copy( tint ).lerp( FOUNDATION, 0.75 );
					plain.quad( A, B, low, g, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, edge );

				}

			}
			if ( ! roof && ! house && ! carRoof && ! part ) {

				// A parapet round the flat roof (parking.js's own round a roof cars drive up to), the wall's colour, a shade darker on top.
				edge.copy( tint ).multiplyScalar( SHEER.has( name ) ? 0.55 : 0.92 );
				plain.quad( [ - a.x, a.y ], [ - b.x, b.y ], eave, eave + PARAPET, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 1 ], [ 0, 1 ] ], PLAIN, edge );

			}

		}

		// A cornice, a parapet with some thickness to it, or a mansard or tiled roof following the walls round.
		if ( part && ! carRoof && ( ! house || ringed ) ) {

			edge.copy( tint ).multiplyScalar( SHEER.has( name ) ? 0.55 : 0.95 );
			// (Its cornice's colour, and how far that stands out: cornices.js.)
			if ( plan ) Object.assign( footprints[ footprints.length - 1 ].front, { trim: trimOf( TRIM, edge, part.accents, index, name ).getHex(), cornice: ! roof && floors > 2 && top - foot > 8 && base10 === 0 ? CORNICES[ name ] ?? 0 : 0 } );
			if ( ringed ) ringedRoof( walls, plain, roofs, p, roof, eave, roofHeight, { name, tint, edge, seed, index, kit, floors, bayOf, ccw, part, fronts } );
			else flatTop( plain, p, eave, floors > 2 && top - foot > 8 && base10 === 0 | raised ? CORNICES[ name ] ?? 0 : 0, edge, part.accents, index, name, rims || top - foot > 25 || name === 'castle', fronts?.size && ( TOUCH || Math.hypot( p[ 0 ].x, p[ 0 ].y ) > SMALL_THINGS ) ? fronts : null );

		}

		roofTint.set( roof && roof[ 2 ][ 0 ] === '#' ? roof[ 2 ] : colour );
		if ( ringed ) {

			// (Built above.)

		} else if ( roof && box ) {

			pitchedRoof( roofs, walls, box, roof[ 0 ], eave, roofHeight, roofTint, [ first0 + 256, seed % 997, HOMES.has( name ) ? 2 : 1 ], tint, storey, foot, { turn: roof[ 3 ] ?? 0, over: FLUSH.has( name ) ? 0.02 : part?.eaves ?? 0.35, tin: TIN.includes( roof[ 2 ] ), slates: part?.slates, home: ! part || HOMES.has( name ), chimneys: part?.chimneys } );

		} else {

			// Its finish picked per building, whatever the walls; a parkade's top deck is asphalt (and
			// extras.js parks cars on it).
			const [ red, green, blue, finish ] = parkade || carRoof ? [ 0.12, 0.12, 0.125, ROOFING.gravel ] : pick( field && ! house && p.some( v => field.off( v.x, v.y ).apron < 12 ) ? HANGAR_ROOFS : flats, index * 1.37 + 0.11 );
			roofs.flatRoof( [ p.flatMap( v => [ v.x * 10, v.y * 10 ] ) ], eave + ( house ? 0 : 0.15 ), roofTint.setRGB( red, green, blue ), finish );
			if ( parkade || carRoof ) footprints.decks.push( { p, y: eave + 0.17, index } );
			else if ( ! house && top - foot > 45 && p.length >= 4 && ! own?.n ) {

				const plant = footprintBox( p );
				plantRoom( walls, plant, eave, PLAIN, roofs, part && ! SHEER.has( name ) ? edge.copy( tint ).multiplyScalar( 0.8 ) : part ? edge.setRGB( ...pick( [ [ 0.42, 0.43, 0.44 ], [ 0.2, 0.21, 0.22 ], [ 0.55, 0.55, 0.54 ] ], index * 2.1 ) ) : PLANT );
				if ( plant ) footprints[ footprints.length - 1 ].units.push( [ plant.middle.x, plant.middle.y, Math.max( plant.halfLength, plant.halfWidth ) * 0.62 ] );

			}
			else if ( ! house && ! raised && top - foot > 6 && p.length >= 4 ) roofUnits( plain, roofs, p, footprintBox( p ), eave + 0.15, index, top - foot, footprints[ footprints.length - 1 ].units );

		}

		if ( base10 > 0 && ! gate?.ways ) roofs.flatRoof( [ p.flatMap( v => [ v.x * 10, v.y * 10 ] ) ], base, roofTint.setRGB( 0.5, 0.5, 0.5 ), 0 );

	}

	if ( basins?.length ) raiseBasins( plain, basins, at, city.region );
	const facadeMat = materialOf( 'facade' );
	colliders.add( Object.assign( walls.mesh( facadeMat ), { name: 'buildings' } ) );
	colliders.add( Object.assign( plain.mesh( facadeMat ), { name: 'parapets' } ) );
	// (Railings and fire escapes: only looked at, never run into.)
	if ( iron.position.length ) group.add( Object.assign( iron.mesh( materialOf( 'iron' ) ), { name: 'ironwork' } ) );
	if ( signs.position.length ) { const sheet = part?.sheet ?? 'tokyo-signs'; group.add( Object.assign( signs.mesh( materialOf( sheet ) ), { name: sheet.replace( '-', ' ' ) } ) ); }
	colliders.add( Object.assign( roofs.mesh( materialOf( 'roof' ) ), { name: 'roofs' } ) );
	return footprints;

}

// (Styles whose roofs stop behind a gable of brick, with nothing hanging over the wall.)
const FLUSH = new Set( [ 'gracht' ] );

// A pitched roof over a footprint's box (overhanging a little), its gable ends walled in the
// building's facade (column `facade[2]`: a plain bit of wall).
// `turn`: a house in a row, its party walls across the box's long side (2) or its short one (1): the
// ridge runs from party wall to party wall, with no overhang there. `tin`: sheet metal.
function pitchedRoof( roofs, walls, box, shape, eave, height, rgb, facade, tint, storey, foot, { turn = 0, over = 0.35, tin = false, slates = false, home = true, chimneys = null } = {} ) {

	if ( turn === 2 ) box = { middle: box.middle, dir: box.across, across: box.dir.clone().negate(), halfLength: box.halfWidth, halfWidth: box.halfLength };
	const { middle, dir, across } = box;
	const L = box.halfLength + ( turn ? 0.02 : over ), Wd = box.halfWidth + over;
	const at = ( u, v, y ) => {

		const q = middle.clone().addScaledVector( dir, u ).addScaledVector( across, v );
		return [ - q.x, y, q.y ];

	};

	const ridge = eave + height;
	const tile = roofingOf( rgb, tin || shape === 'skillion' || shape === 'dome', slates );
	// Tiles run along the eaves (u) and up the slope (v), 4 m each.
	const slope = ( p, origin, along, up ) => {

		const d = [ p[ 0 ] - origin[ 0 ], p[ 1 ] - origin[ 1 ], p[ 2 ] - origin[ 2 ] ];
		return [ ( d[ 0 ] * along[ 0 ] + d[ 2 ] * along[ 2 ] ) / 4, Math.hypot( d[ 0 ] * up[ 0 ] + d[ 2 ] * up[ 2 ], d[ 1 ] ) / 4 ];

	};

	const along = [ - dir.x, 0, dir.y ];
	const side = v => [ - across.x * Math.sign( v ), 0, across.y * Math.sign( v ) ];
	const e = eave - 0.1;
	if ( shape === 'pyramidal' || shape === 'dome' || box.halfLength - box.halfWidth < 0.3 && shape === 'hipped' ) {

		const apex = at( 0, 0, ridge );
		const c = [ at( - L, - Wd, e ), at( L, - Wd, e ), at( L, Wd, e ), at( - L, Wd, e ) ];
		for ( let i = 0; i < 4; i ++ ) roofs.face( [ c[ i ], c[ ( i + 1 ) % 4 ], apex ], tile, rgb, p => slope( p, c[ i ], along, side( - 1 ) ) );
		return;

	}

	const hip = shape === 'hipped' ? Math.min( Wd, L * 0.8 ) : 0;
	const r0 = at( - L + hip, 0, ridge ), r1 = at( L - hip, 0, ridge );
	if ( turn && chimneys ) partyChimneys( walls, roofs, at, { L: box.halfLength, eave, height, Wd, seed: facade[ 1 ], share: chimneys } );
	else if ( home && shape !== 'skillion' && box.halfWidth < 7.5 && box.halfWidth > 2.2 && height > 1 ) houseRoofExtras( roofs, walls, box, at, slope, { L, Wd, hip, eave, e, height, tile, rgb, facade, tint, storey, foot } );
	for ( const v of [ - Wd, Wd ] ) {

		const a = at( - L, v, e ), b = at( L, v, e );
		roofs.face( [ a, b, r1, r0 ], tile, rgb, p => slope( p, a, along, side( v ) ) );

	}

	if ( hip ) {

		for ( const u of [ - L, L ] ) {

			const a = at( u, - Wd, e ), b = at( u, Wd, e ), r = u < 0 ? r0 : r1;
			roofs.face( [ a, b, r ], tile, rgb, p => slope( p, a, [ across.x, 0, across.y ], [ dir.x, 0, dir.y ] ) );

		}

	} else {

		// Gable ends: the wall carried up to the ridge, under the overhang.
		const hw = box.halfWidth, hl = box.halfLength;
		for ( const u of [ - hl, hl ] ) {

			const a = at( u, - hw, eave ), b = at( u, hw, eave ), r = at( u, 0, ridge - 0.15 );
			const v0 = ( eave - foot ) / storey, v1 = ( ridge - foot ) / storey;
			walls.tri( a, b, r, [ [ 0, v0 ], [ 2 * hw / BAY, v0 ], [ hw / BAY, v1 ] ], facade, tint );

		}

	}

}

const roofingOf = ( rgb, tin, slates ) => tin ? ROOFING.metal : rgb.r > rgb.g * 1.3 && rgb.r > 0.06 ? ROOFING.tile : slates ? ROOFING.slate : ROOFING.shingles;

// A box standing on a roof: four plain walls and a cap. `corner( u, v )` gives its corners from -1 to 1.
function standing( walls, corner, y0, y1, colour, cap = null, roofs = null ) {

	const c = [ [ - 1, - 1 ], [ 1, - 1 ], [ 1, 1 ], [ - 1, 1 ] ].map( ( [ u, v ] ) => corner( u, v ) );
	for ( let i = 0; i < 4; i ++ ) {

		const a = c[ i ], b = c[ ( i + 1 ) % 4 ];
		walls.slab( [ a[ 0 ], y0, a[ 1 ] ], [ b[ 0 ], y0, b[ 1 ] ], [ b[ 0 ], y1, b[ 1 ] ], [ a[ 0 ], y1, a[ 1 ] ], colour );

	}
	walls.slab( ...c.map( q => [ q[ 0 ], y1, q[ 1 ] ] ), cap ?? colour );

}

// Chimney stacks on the walls a terrace's houses share, a row of clay pots along each.
const POTS = new Color( 0x875444 );
function partyChimneys( walls, roofs, at, { L, eave, height, Wd, seed, share } ) {

	if ( ( seed * 7919 % 1009 ) / 1009 > share || Wd < 2 ) return;
	const colour = CHIMNEYS[ seed % 3 ], v = ( seed % 5 - 2 ) * 0.14 * Wd, top = eave + height + 0.7;
	const spot = ( hu, hv, along = 0 ) => ( a, b ) => { const q = at( L - 0.3 + a * hu, v + along + b * hv, 0 ); return [ q[ 0 ], q[ 2 ] ]; };
	standing( walls, spot( 0.28, 0.85 ), eave + height * ( 1 - ( Math.abs( v ) + 0.85 ) / Wd ) - 0.2, top, colour );
	if ( ! TOUCH ) for ( const along of [ - 0.55, 0, 0.55 ] ) standing( walls, spot( 0.12, 0.12, along ), top, top + 0.36, POTS );

}

// What a house's front has on its ground floor, a tile to a bay: its door, in many places its garage
// (at one end), windows for the rest.
function frontOf( name, bays, seed, part ) {

	const out = new Array( bays ).fill( 0 ), left = seed % 2 === 0;
	const spot = k => left ? k : bays - 1 - k;
	if ( bays >= 3 && /^house_(siding|stucco|brick)$/.test( name ) && ( seed * 31 % 100 ) / 100 < ( part.garages ?? 0 ) ) {

		const wide = bays >= 4 && seed % 3 ? 2 : 1;
		for ( let k = 0; k < wide; k ++ ) out[ spot( k ) ] = 4;
		out[ spot( wide ) ] = 3;

	} else out[ bays === 1 ? 0 : name === 'terrace' ? spot( 0 ) : Math.floor( bays / 2 ) ] = 3;
	return out;

}

// A porch over a front door: a lean-to roof on two white posts, a step under it.
const POST = new Color( 0xe9e7e0 ), STEP = new Color( 0x9d9a92 );
function porch( plain, roofs, a, b, ccw, ground, first, rgb ) {

	const l = a.distanceTo( b ) || 1, ux = ( b.x - a.x ) / l, uy = ( b.y - a.y ) / l, s = ccw ? 1 : - 1, nx = uy * s, ny = - ux * s;
	const spot = ( u, out, y ) => [ - ( a.x + ux * u + nx * out ), y, a.y + uy * u + ny * out ];
	const u0 = - 0.15, u1 = l + 0.15, D = 1.7, low = Math.min( first - 0.35, ground + 2.6 ), high = low + 0.5;
	const lid = [ spot( u0, 0, high ), spot( u1, 0, high ), spot( u1, D, low ), spot( u0, D, low ) ];
	roofs.face( lid, ROOFING.shingles, rgb, q => [ ( ( - q[ 0 ] - a.x ) * ux + ( q[ 2 ] - a.y ) * uy ) / 4, ( ( - q[ 0 ] - a.x ) * nx + ( q[ 2 ] - a.y ) * ny ) / 4 ] );
	plain.slab( spot( u0, D, low - 0.22 ), spot( u1, D, low - 0.22 ), spot( u1, D, low ), spot( u0, D, low ), POST );
	for ( const [ u, o ] of [ [ u0, 1 ], [ u1, 1 ] ] ) plain.slab( spot( u, 0, low - 0.22 ), spot( u, D, low - 0.22 ), spot( u, D * o, low ), spot( u, 0, high ), POST );
	for ( const u of [ u0 + 0.12, u1 - 0.12 ] ) standing( plain, ( i, j ) => { const q = spot( u + i * 0.07, D - 0.14 + j * 0.07, 0 ); return [ q[ 0 ], q[ 2 ] ]; }, ground - 0.4, low - 0.1, POST );
	standing( plain, ( i, j ) => { const q = spot( ( u0 + u1 ) / 2 + i * ( u1 - u0 ) / 2, D / 2 + j * D / 2, 0 ); return [ q[ 0 ], q[ 2 ] ]; }, ground - 0.8, ground + 0.16, STEP );

}

const flat2 = ( ring, by ) => pullIn( ring.map( v => [ v.x, v.y ] ), by );
const TRIM = new Color();

function trimOf( colour, tint, accents, index, name ) {

	colour.copy( tint );
	if ( name === 'tenement' ) colour.set( accents[ index % accents.length ] ).lerp( tint, 0.25 );
	return colour;

}

// A flat roof's edge: a cornice standing out from the wall where the style has one, and a parapet a
// hand's breadth thick, so from the air a roof has a rim. `streets`: its walls on a street, where only those have a cornice
// (the walls between two houses and the ones on a court do without, on a phone and a way off: a third of old Barcelona's walls).
function flatTop( plain, p, eave, out, tint, accents, index, name, rim = true, streets = null ) {

	const n = p.length, O = out ? flat2( p, - out ) : null, I = rim ? flat2( p, 0.32 ) : null;
	const top = eave + PARAPET;
	// (Tenements' cornices are painted tin.)
	trimOf( TRIM, tint, accents, index, name );
	for ( let i = 0; i < n; i ++ ) {

		const j = ( i + 1 ) % n, a = p[ i ], b = p[ j ];
		if ( O && ( ! streets || streets.has( i ) ) ) {

			const low = eave - 0.28, mid = eave - 0.02, high = eave + 0.32;
			plain.slab( [ - a.x, low, a.y ], [ - b.x, low, b.y ], [ - O[ j ][ 0 ], mid, O[ j ][ 1 ] ], [ - O[ i ][ 0 ], mid, O[ i ][ 1 ] ], TRIM );
			plain.slab( [ - O[ i ][ 0 ], mid, O[ i ][ 1 ] ], [ - O[ j ][ 0 ], mid, O[ j ][ 1 ] ], [ - O[ j ][ 0 ], high, O[ j ][ 1 ] ], [ - O[ i ][ 0 ], high, O[ i ][ 1 ] ], TRIM );
			plain.slab( [ - O[ i ][ 0 ], high, O[ i ][ 1 ] ], [ - O[ j ][ 0 ], high, O[ j ][ 1 ] ], [ - b.x, high + 0.12, b.y ], [ - a.x, high + 0.12, a.y ], TRIM );

		}

		plain.quad( [ - a.x, a.y ], [ - b.x, b.y ], eave, top, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 1 ], [ 0, 1 ] ], PLAIN, tint );
		if ( ! I ) continue;
		plain.slab( [ - a.x, top, a.y ], [ - b.x, top, b.y ], [ - I[ j ][ 0 ], top, I[ j ][ 1 ] ], [ - I[ i ][ 0 ], top, I[ i ][ 1 ] ], tint );
		// (A phone does without its inner face: from the roof you see the back of the outer one. That's a tenth of a city's walls.)
		if ( ! TOUCH ) plain.slab( [ - I[ i ][ 0 ], top, I[ i ][ 1 ] ], [ - I[ j ][ 0 ], top, I[ j ][ 1 ] ], [ - I[ j ][ 0 ], eave, I[ j ][ 1 ] ], [ - I[ i ][ 0 ], eave, I[ i ][ 1 ] ], tint );
		if ( name === 'castle' ) battlements( plain, a, b, top, tint );

	}

}

// The teeth along the top of a castle's wall, from `a` to `b` (its outside on the right).
const TOOTH = 1.5, NOTCH = 0.85, TOOTH_HIGH = 0.95, TOOTH_THICK = 0.5;
function battlements( plain, a, b, y, tint ) {

	const L = a.distanceTo( b ), n = Math.round( ( L + NOTCH ) / ( TOOTH + NOTCH ) );
	if ( n < 1 || L < 1.2 ) return;
	const ux = ( b.x - a.x ) / L, uy = ( b.y - a.y ) / L, gap = n > 1 ? ( L - n * Math.min( TOOTH, L ) ) / ( n - 1 ) : 0, wide = n > 1 ? TOOTH : L;
	const spot = ( u, out, h ) => [ - ( a.x + ux * u + uy * out ), h, a.y + uy * u - ux * out ];
	for ( let k = 0; k < n; k ++ ) {

		const u0 = k * ( wide + gap ), u1 = u0 + wide, c = [ [ u0, 0 ], [ u1, 0 ], [ u1, - TOOTH_THICK ], [ u0, - TOOTH_THICK ] ];
		for ( let i = 0; i < 4; i ++ ) {

			const p = c[ i ], q = c[ ( i + 1 ) % 4 ];
			plain.slab( spot( p[ 0 ], p[ 1 ], y ), spot( q[ 0 ], q[ 1 ], y ), spot( q[ 0 ], q[ 1 ], y + TOOTH_HIGH ), spot( p[ 0 ], p[ 1 ], y + TOOTH_HIGH ), tint );

		}

		plain.slab( ...c.map( ( [ u, out ] ) => spot( u, out, y + TOOTH_HIGH ) ), tint );

	}

}

// A roof that follows the walls round, whatever the shape of the building: a mansard (steep zinc or
// slate with dormers in it, and flat on top) or a tiled one, sloped in from the eaves as far as it goes.
function ringedRoof( walls, plain, roofs, p, roof, eave, height, o ) {

	const { name, tint, edge, seed, index, kit, floors, bayOf, ccw, part, fronts } = o;
	const steep = roof[ 0 ] === 'mansard', n = p.length;
	let by = steep ? 1.25 : height / ( roof[ 4 ] || 0.45 ), I = null;
	for ( let tries = 0; tries < 6 && ! ( I = flat2( p, by ) ); tries ++ ) by *= 0.66;
	if ( ! I ) {

		flatTop( plain, p, eave, 0, edge, part.accents, index, name );
		roofs.flatRoof( [ p.flatMap( v => [ v.x * 10, v.y * 10 ] ) ], eave + 0.15, TRIM.setRGB( 0.2, 0.2, 0.2 ), ROOFING.membrane );
		return;

	}

	const slate = roof[ 2 ] === 'slate', high = steep ? eave + height : eave + Math.min( height, by * ( roof[ 4 ] || 0.45 ) );
	const rgb = steep ? new Color().copy( slate ? SLATE : ZINC ) : new Color( roof[ 2 ] );
	const tile = steep ? ROOFING.metal : roofingOf( rgb, TIN.includes( roof[ 2 ] ), part.slates );
	const out = steep ? CORNICES[ name ] ?? 0.3 : part.eaves ?? 0.5, O = flat2( p, - out );
	const top = q => [ - q[ 0 ], high, q[ 1 ] ];
	const start = kit.base( 'mansard' ) + 256;
	for ( let i = 0; i < n; i ++ ) {

		const j = ( i + 1 ) % n, a = p[ i ], b = p[ j ], length = a.distanceTo( b );
		if ( length < 0.05 ) continue;
		const lip = eave + 0.12;
		if ( O ) {

			const oa = [ - O[ i ][ 0 ], O[ i ][ 1 ] ], ob = [ - O[ j ][ 0 ], O[ j ][ 1 ] ];
			plain.slab( [ - a.x, eave - 0.3, a.y ], [ - b.x, eave - 0.3, b.y ], [ ob[ 0 ], eave - 0.08, ob[ 1 ] ], [ oa[ 0 ], eave - 0.08, oa[ 1 ] ], edge );
			plain.slab( [ oa[ 0 ], eave - 0.08, oa[ 1 ] ], [ ob[ 0 ], eave - 0.08, ob[ 1 ] ], [ ob[ 0 ], lip, ob[ 1 ] ], [ oa[ 0 ], lip, oa[ 1 ] ], edge );
			if ( steep ) plain.slab( [ oa[ 0 ], lip, oa[ 1 ] ], [ ob[ 0 ], lip, ob[ 1 ] ], [ - b.x, lip, b.y ], [ - a.x, lip, a.y ], edge );

		}

		const A = steep || ! O ? [ - a.x, lip, a.y ] : [ - O[ i ][ 0 ], lip, O[ i ][ 1 ] ], B = steep || ! O ? [ - b.x, lip, b.y ] : [ - O[ j ][ 0 ], lip, O[ j ][ 1 ] ];
		if ( steep ) {

			const bays = Math.max( 1, Math.round( length / bayOf ) ), offset = ( seed * 7 + i * 3 ) % 5;
			const at = ccw ? [ offset, offset + bays ] : [ offset + bays, offset ];
			// (On the street its dormers stand out of it: fronts-paris.js.)
			const real = fronts?.has( i ) && ( name === 'haussmann' || LONDON.has( name ) || AMERICA.has( name ) ) && ! TOUCH && length > 2.4 && floors > 2;
			walls.slab( A, B, top( I[ j ] ), top( I[ i ] ), WHITE, [ [ at[ 0 ], 0 ], [ at[ 1 ], 0 ], [ at[ 1 ], 1 ], [ at[ 0 ], 1 ] ], [ start, seed % 997, ( slate ? 0 : 2 ) + ( ! real && length > 3.2 && floors > 2 ? 0 : 1 ) ] );
			if ( real ) dormers( { walls, plain, kit, seed, index, face: tint }, a, b, lip, by, high - lip, LONDON.has( name ) ? LONDON_DORMERS : AMERICA.has( name ) ? AMERICA_DORMERS : undefined );

		} else {

			const ux = ( b.x - a.x ) / length, uy = ( b.y - a.y ) / length;
			roofs.face( [ A, B, top( I[ j ] ), top( I[ i ] ) ], tile, rgb, q => { const x = - q[ 0 ] - a.x, y = q[ 2 ] - a.y; return [ ( x * ux + y * uy ) / 4, Math.hypot( x * uy - y * ux, q[ 1 ] - lip ) / 4 ]; } );

		}

	}

	roofs.flatRoof( [ I.flatMap( q => [ q[ 0 ] * 10, q[ 1 ] * 10 ] ) ], high, steep ? TRIM.copy( ZINC ).multiplyScalar( 0.72 + 0.4 * rand( index, 19 ) ) : rgb, steep ? ROOFING.metal : tile === ROOFING.tile ? ROOFING.tile : ROOFING.gravel );
	// Chimney stacks: long ones across, a row of pots on each.
	const count = steep ? 1 + Math.floor( rand( index, 21 ) * 3 ) : rand( index, 21 ) < 0.5 ? 1 : 0;
	const box = count ? footprintBox( I.map( q => new Vector2( q[ 0 ], q[ 1 ] ) ) ) : null;
	if ( box && box.halfWidth > 2 ) for ( let k = 0; k < count; k ++ ) {

		const u = ( rand( index, 22 + k ) - 0.5 ) * 1.6 * box.halfLength, v = ( rand( index, 25 + k ) - 0.5 ) * box.halfWidth, long = Math.min( 1.6, box.halfWidth * 0.5 );
		const corner = ( hu, hv, along = 0 ) => ( i, j ) => { const e = box.middle.x + box.dir.x * ( u + i * hu ) + box.across.x * ( v + along + j * hv ), m = box.middle.y + box.dir.y * ( u + i * hu ) + box.across.y * ( v + along + j * hv ); return [ - e, m ]; };
		const q = corner( 0, 0 )( 0, 0 );
		if ( ! insideRing( p, - q[ 0 ], q[ 1 ] ) ) continue;
		standing( plain, corner( 0.32, long ), high - 0.1, high + 1.35, edge );
		if ( ! TOUCH ) for ( const along of [ - 0.62, 0, 0.62 ] ) standing( plain, corner( 0.12, 0.12, along * long ), high + 1.35, high + 1.72, POTS );

	}

}

// What tells one house from the next: a chimney through the slope, and on a long enough roof a
// cross gable (a smaller roof at right angles, its own gable wall flush with the house's) or a
// dormer. All picked by the house's own number, so a street is a mix that never changes.
const CHIMNEYS = [ new Color( 0x7c5042 ), new Color( 0x856252 ), new Color( 0x77706a ), new Color( 0xb9b2a6 ) ];
function houseRoofExtras( roofs, walls, box, at, slope, o ) {

	const { L, Wd, hip, eave, e, height, tile, rgb, facade, tint, storey, foot } = o;
	const { dir, across } = box;
	const seed = facade[ 1 ];
	const chance = n => ( ( seed * 7919 + n * 104729 ) % 1009 ) / 1009;
	const up = points => {

		const [ a, b, c ] = points;
		const ny = ( b[ 2 ] - a[ 2 ] ) * ( c[ 0 ] - a[ 0 ] ) - ( b[ 0 ] - a[ 0 ] ) * ( c[ 2 ] - a[ 2 ] );
		return ny < 0 ? points.slice().reverse() : points;

	};
	const flatUv = p => [ p[ 0 ] / 4, p[ 2 ] / 4 ];
	const roofAt = v => eave + height * Math.max( 0, 1 - Math.abs( v ) / Wd );
	const run = L - hip;	// half the ridge's length
	// A box standing through the roof, plain walls and a flat cap.
	const stack = ( u, v, hu, hv, y0, y1, colour ) => {

		const c = [ [ - hu, - hv ], [ hu, - hv ], [ hu, hv ], [ - hu, hv ] ].map( ( [ du, dv ] ) => at( u + du, v + dv, y1 ) );
		for ( let i = 0; i < 4; i ++ ) {

			const a = c[ i ], b = c[ ( i + 1 ) % 4 ];
			walls.quad( [ b[ 0 ], b[ 2 ] ], [ a[ 0 ], a[ 2 ] ], y0, y1, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, colour );
			walls.quad( [ a[ 0 ], a[ 2 ] ], [ b[ 0 ], b[ 2 ] ], y0, y1, null, null, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, colour );

		}
		roofs.face( up( c ), ROOFING.metal, colour, flatUv );

	};

	let crossAt = null, crossSpan = 0;
	const sign = chance( 1 ) < 0.5 ? - 1 : 1;
	if ( ! hip && run > Wd * 0.9 && run > 3.4 && chance( 2 ) < 0.42 ) {

		// A cross gable: ridge at right angles to the house's, its roof meeting the main slope in two valleys.
		const s = Math.min( Wd * 0.8, run * 0.5, 3.6 ), u0 = ( chance( 3 ) - 0.5 ) * 2 * ( run - s - 0.3 );
		const h2 = height * s / Wd, y = eave + h2, v1 = sign * Wd, v0 = sign * ( Wd - s );
		const inner = at( u0, v0, y + 0.02 ), outer = at( u0, v1 + sign * 0.15, y + 0.02 );
		for ( const d of [ - 1, 1 ] ) {

			const corner = at( u0 + d * s, v1 + sign * 0.15, e );
			roofs.face( up( [ corner, outer, inner ] ), tile, rgb, p => slope( p, corner, [ - across.x, 0, across.y ], [ - dir.x * d, 0, dir.y * d ] ) );

		}
		const hw = sign * box.halfWidth, w = s - 0.35;
		const a = at( u0 - w, hw, eave ), b = at( u0 + w, hw, eave ), r = at( u0, hw, eave + h2 * w / s - 0.05 );
		const v0c = ( eave - foot ) / storey, v1c = ( eave + h2 - foot ) / storey;
		for ( const t of [ [ a, b, r ], [ b, a, r ] ] ) walls.tri( ...t, [ [ 0, v0c ], [ 2 * w / BAY, v0c ], [ w / BAY, v1c ] ], facade, tint );
		crossAt = u0; crossSpan = s;

	} else if ( run > 2.6 && Wd > 3 && chance( 4 ) < 0.3 ) {

		// A dormer: a small windowed box half way up one slope, under its own little roof.
		const u0 = ( chance( 5 ) - 0.5 ) * ( run - 1.4 ), hu = 0.95;
		const vIn = sign * Wd * 0.3, vOut = sign * Wd * 0.72, top = roofAt( vIn ) - 0.05, base = roofAt( vOut );
		if ( top - base > 0.7 ) {

			const fa = at( u0 - hu, vOut, 0 ), fb = at( u0 + hu, vOut, 0 );
			const v0c = ( base - foot ) / storey;
			for ( const [ A, B ] of [ [ fa, fb ], [ fb, fa ] ] ) walls.quad( [ A[ 0 ], A[ 2 ] ], [ B[ 0 ], B[ 2 ] ], base, top - 0.1, null, null, [ [ 0.2, v0c ], [ 0.8, v0c ], [ 0.8, v0c + 0.62 ], [ 0.2, v0c + 0.62 ] ], [ facade[ 0 ], facade[ 1 ], - 1 ], tint );
			for ( const d of [ - 1, 1 ] ) {

				const p0 = at( u0 + d * hu, vOut, base ), p1 = at( u0 + d * hu, vOut, top - 0.1 ), p2 = at( u0 + d * hu, vIn, top - 0.1 );
				for ( const t of [ [ p0, p1, p2 ], [ p0, p2, p1 ] ] ) walls.tri( ...t, [ [ 0, 0 ], [ 0, 0.5 ], [ 0, 0.5 ] ], PLAIN, tint );

			}
			const lid = [ at( u0 - hu - 0.2, vOut + sign * 0.3, top - 0.12 ), at( u0 + hu + 0.2, vOut + sign * 0.3, top - 0.12 ), at( u0 + hu + 0.2, vIn - sign * 0.2, top + 0.08 ), at( u0 - hu - 0.2, vIn - sign * 0.2, top + 0.08 ) ];
			roofs.face( up( lid ), tile, rgb, p => slope( p, lid[ 0 ], [ - dir.x, 0, dir.y ], [ - across.x * sign, 0, across.y * sign ] ) );
			crossAt = u0; crossSpan = hu + 0.4;

		}

	}

	if ( chance( 6 ) < 0.58 ) {

		// A chimney, clear of the cross gable or dormer, on the other slope.
		let u = ( chance( 7 ) < 0.5 ? - 1 : 1 ) * run * ( 0.35 + 0.5 * chance( 8 ) );
		const v = - sign * Wd * ( 0.12 + 0.3 * chance( 9 ) );
		if ( crossAt !== null && Math.abs( u - crossAt ) < crossSpan + 0.6 ) u = - u;
		const colour = CHIMNEYS[ Math.floor( chance( 10 ) * CHIMNEYS.length ) ];
		stack( u, v, 0.38, 0.5, roofAt( Math.abs( v ) + 0.5 ) - 0.2, eave + height + 0.55 + 0.5 * chance( 11 ), colour );

	}

}

// A tower's plant room: a box on its roof, a third of its footprint, 5 m tall.
function plantRoom( walls, box, roofY, facade, roofs, tint = PLANT ) {

	if ( ! box ) return;
	const { middle, dir, across } = box;
	const hl = box.halfLength * 0.4, hw = box.halfWidth * 0.45;
	if ( hl < 2 || hw < 2 ) return;
	const c = [ [ - hl, - hw ], [ hl, - hw ], [ hl, hw ], [ - hl, hw ] ].map( ( [ u, v ] ) => middle.clone().addScaledVector( dir, u ).addScaledVector( across, v ) );
	const top = roofY + 5.5;
	for ( let i = 0; i < 4; i ++ ) {

		const a = c[ i ], b = c[ ( i + 1 ) % 4 ];
		const bays = Math.max( 1, Math.round( a.distanceTo( b ) / BAY ) );
		walls.quad( [ - a.x, a.y ], [ - b.x, b.y ], roofY, top, null, null, [ [ 0, 1 ], [ bays, 1 ], [ bays, 2.7 ], [ 0, 2.7 ] ], facade, tint );

	}

	roofs.flatRoof( [ c.flatMap( q => [ q.x * 10, q.y * 10 ] ) ], top, new Color( 0.3, 0.3, 0.3 ), ROOFING.membrane );

}

const WHITE = new Color( 1, 1, 1 );
const PLANT = new Color( 0.78, 0.79, 0.79 );
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// The room left over a street that runs through a building (passages.js lines it to the same height).
export const HEADROOM = 4.4;
const FOUNDATION = new Color( 0x8d8a84 );

// Trees scattered over the parks and woods (the ground's green points), about one per 200 m², as
// two instanced meshes (trunks and crowns). Not collided with: driven through, as in an arcade game.
function buildTrees( city, at ) {

	const group = new Group();
	group.name = 'trees';
	const { columns, rows, spacing, west, north, kinds } = city.ground;
	const green = ( city.ground.kinds_names ?? [ 'land', 'sea', 'green' ] ).indexOf( 'green' );
	const spots = [];
	let seed = 99;
	const random = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;
	const roadsNear = roadGrid( city );
	const each = spacing * spacing / 200;
	for ( let r = 0; r < rows && spots.length < 60000; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		if ( kinds[ r * columns + c ] !== green ) continue;
		for ( let n = each; n > 0; n -- ) {

			if ( n < 1 && random() > n ) break;
			const x = west + ( c + random() - 0.5 ) * spacing, y = north - ( r + random() - 0.5 ) * spacing;
			if ( ! roadsNear( x, y, 1.5 ) ) spots.push( [ x, y, 0.7 + random() * 0.6 ] );

		}

	}

	const trunk = new InstancedMesh( new CylinderGeometry( 0.18, 0.25, 2.4, 4 ).translate( 0, 1.2, 0 ), new MeshLambertMaterial( { color: 0x5a4632 } ), spots.length );
	const crown = new InstancedMesh( new ConeGeometry( 2.4, 7, 6 ).translate( 0, 5.5, 0 ), new MeshLambertMaterial( { color: 0x3f6b3a } ), spots.length );
	const m = new Matrix4();
	spots.forEach( ( [ x, y, s ], i ) => {

		m.makeScale( s, s, s ).setPosition( - x, at( x, y ) - 0.2, y );
		trunk.setMatrixAt( i, m );
		crown.setMatrixAt( i, m );

	} );
	group.add( trunk, crown );
	return group;

}

// The roads' points every 2 m, in 8 m squares: a list of numbers, `size` to a point, sorted by the
// square they're in, and where each square's start and end. The city's builders ask for the same
// ones over and over (all the roads, the wide ones, those with no paths), so each is made once and
// shared: a WeakMap by the roads' first line, so a city's go when it does.
const roadPoints = new WeakMap();
const roadIds = new WeakMap();
let roadCount = 0;
const squareKey = ( cx, cy ) => ( cx + 32768 ) * 65536 + cy + 32768;

function pointsOf( roads, paths ) {

	if ( ! paths ) roads = roads.filter( road => road[ 2 ] !== 'path' );
	if ( ! roads.length ) return { cells: new Map(), list: new Float32Array( 0 ), widest: 0 };
	// (Which roads these are, in order: two lists of the same ones are one.)
	let sum = 0, mix = 1;
	for ( const road of roads ) {

		let id = roadIds.get( road );
		if ( ! id ) roadIds.set( road, id = ++ roadCount );
		sum += id;
		mix = Math.imul( mix ^ id, 16777619 );

	}

	const name = `${ roads.length },${ sum },${ mix }`;
	let made = roadPoints.get( roads[ 0 ] );
	if ( ! made ) roadPoints.set( roads[ 0 ], made = new Map() );
	if ( made.has( name ) ) return made.get( name );

	let loose = new Float32Array( 1 << 16 ), at = 0, keys = new Float64Array( 1 << 14 ), widest = 0;
	for ( const [ line, width ] of roads ) {

		const p = points( line );
		widest = Math.max( widest, width / 2 );
		for ( let i = 0; i < p.length - 1; i ++ ) {

			const a = p[ i ], b = p[ i + 1 ], len = a.distanceTo( b ), steps = Math.ceil( len / 2 );
			const ux = ( b.x - a.x ) / ( len || 1 ), uy = ( b.y - a.y ) / ( len || 1 );
			for ( let s = 0; s <= steps; s ++ ) {

				const t = steps ? s / steps : 0, x = a.x + ( b.x - a.x ) * t, y = a.y + ( b.y - a.y ) * t;
				if ( ( at + 1 ) * 5 > loose.length ) { const more = new Float32Array( loose.length * 2 ); more.set( loose ); loose = more; }
				if ( at + 1 > keys.length ) { const more = new Float64Array( keys.length * 2 ); more.set( keys ); keys = more; }
				keys[ at ] = squareKey( Math.floor( x / 8 ), Math.floor( y / 8 ) );
				loose[ at * 5 ] = x; loose[ at * 5 + 1 ] = y; loose[ at * 5 + 2 ] = width; loose[ at * 5 + 3 ] = ux; loose[ at * 5 + 4 ] = uy;
				at ++;

			}

		}

	}

	// Square by square, each square's points in the order they came.
	const cells = new Map();
	for ( let i = 0; i < at; i ++ ) { const c = cells.get( keys[ i ] ); if ( c ) c[ 1 ] ++; else cells.set( keys[ i ], [ 0, 1 ] ); }
	let start = 0;
	for ( const c of cells.values() ) { const n = c[ 1 ]; c[ 0 ] = c[ 1 ] = start * 5; start += n; }
	const list = new Float32Array( at * 5 );
	for ( let i = 0; i < at; i ++ ) {

		const c = cells.get( keys[ i ] );
		for ( let k = 0; k < 5; k ++ ) list[ c[ 1 ] ++ ] = loose[ i * 5 + k ];

	}

	const found = { cells, list, widest };
	made.set( name, found );
	return found;

}

// (Not the tunnels: what's over one stands on the ground there. The very same roads, not copies of
// them: pointsOf knows a list it's made before by its roads, and each one is 25 MB in Vancouver.)
// (Kept, so that every list of the same ones is one.)
const tracks = new WeakMap();
const tracksOf = trams => { if ( ! trams?.length ) return []; if ( ! tracks.has( trams ) ) tracks.set( trams, trams.map( line => [ line, 2.7, 'tram' ] ) ); return tracks.get( trams ); };
const overground = roads => roads.filter( road => road[ 6 ] !== 1 && road[ 6 ] !== 3 );

// The nearest point of a road (not a path) to a spot, within `reach` m: [ east, north, the road's
// width, its direction there (east, north) ], or null.
export function roadIndex( city ) {

	const { cells, list } = pointsOf( overground( city.roads ), false );
	// (`byEdge`: the road whose edge is nearest, not whose middle is: the street a thing at a kerb
	// stands on, where a lane or a narrower street's middle is nearer.)
	return ( x, y, reach = 20, byEdge = false ) => {

		let best = - 1, bestD = byEdge ? reach : reach * reach;
		const r = Math.ceil( reach / 8 );
		const cx = Math.floor( x / 8 ), cy = Math.floor( y / 8 );
		for ( let dx = - r; dx <= r; dx ++ ) for ( let dy = - r; dy <= r; dy ++ ) {

			const cell = cells.get( squareKey( cx + dx, cy + dy ) );
			if ( ! cell ) continue;
			for ( let i = cell[ 0 ]; i < cell[ 1 ]; i += 5 ) {

				let d = ( list[ i ] - x ) ** 2 + ( list[ i + 1 ] - y ) ** 2;
				if ( byEdge ) d = d > reach * reach ? Infinity : Math.abs( Math.sqrt( d ) - list[ i + 2 ] / 2 );
				if ( d < bestD ) {

					bestD = d;
					best = i;

				}

			}

		}

		return best < 0 ? null : [ list[ best ], list[ best + 1 ], list[ best + 2 ], list[ best + 3 ], list[ best + 4 ] ];

	};

}

// What's in front of a spot on a wall (front-walls.js): how far off the edge of the nearest street is, and
// whether that's a big one, with shops along it. Null where there's no street within 24 m.
function frontRoom( roads ) {

	const streets = roads.filter( road => road[ 2 ] !== 'path' && road[ 1 ] > 5 && ! road[ 3 ] );
	const nearest = roadIndex( { roads: streets } ), big = roadIndex( { roads: streets.filter( road => road[ 2 ] === 'major' ) } );
	const edge = ( road, e, n ) => road ? Math.hypot( road[ 0 ] - e, road[ 1 ] - n ) - road[ 2 ] / 2 : Infinity;
	return ( e, n ) => {

		const gap = edge( nearest( e, n, 24, true ), e, n );
		return gap < 24 ? { gap, big: edge( big( e, n, 24, true ), e, n ) < gap + 1.5 } : null;

	};

}

// Whether a point is on a road: within `margin` m of its edge, by the road's own width (the one
// rule for what gives way to a road: trees, furniture, pitches, gardens and yards all ask this).
export function roadGrid( city ) {

	// (And its streetcars' tracks, where `city` has them: no planter or lamp stands on those either.)
	const { cells, list, widest } = pointsOf( [ ...overground( city.roads ), ...tracksOf( city.trams ) ], true );
	return ( x, y, margin = 0.3 ) => {

		const r = Math.ceil( ( widest + margin ) / 8 );
		const cx = Math.floor( x / 8 ), cy = Math.floor( y / 8 );
		for ( let dx = - r; dx <= r; dx ++ ) for ( let dy = - r; dy <= r; dy ++ ) {

			const cell = cells.get( squareKey( cx + dx, cy + dy ) );
			if ( ! cell ) continue;
			for ( let i = cell[ 0 ]; i < cell[ 1 ]; i += 5 ) {

				const reach = list[ i + 2 ] / 2 + margin;
				if ( ( list[ i ] - x ) ** 2 + ( list[ i + 1 ] - y ) ** 2 < reach * reach ) return true;

			}

		}

		return false;

	};

}

// The same, of its streets on the ground alone: no paths, bridges or tunnels.
export const streetGrid = city => roadGrid( { roads: city.roads.filter( road => road[ 2 ] !== 'path' && ! road[ 3 ] && ! road[ 6 ] ) } );

/**
 * Nothing stands on a road: a spot on one (within `margin` of its edge) goes to the nearest clear
 * ground within `reach` m, or nowhere (null). `roadsNear` is roadGrid()'s.
 */
export function besideRoads( roadsNear ) {

	return ( x, y, margin = 0.3, reach = 5 ) => {

		if ( ! roadsNear( x, y, margin ) ) return [ x, y ];
		for ( let r = 0.75; r <= reach; r += 0.75 ) for ( let k = 0; k < 12; k ++ ) {

			const a = k * Math.PI / 6, px = x + Math.sin( a ) * r, py = y + Math.cos( a ) * r;
			if ( ! roadsNear( px, py, margin ) ) return [ px, py ];

		}

		return null;

	};

}
