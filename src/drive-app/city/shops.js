import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector2 } from 'three';
import { NIGHT } from './lighting.js';
import { taken } from './lists.js';
import { roadGrid } from './build.js';
import { planCanopies } from './canopies.js';
import { buildingTest } from './district.js';
import { sendParts } from './part-send.js';
import { hash, regionOf, streetFronts, tongueOf } from './shop-fronts.js';
import { blank, ready, roomPictures } from './shop-rooms.js';
import { SIGN_PLACES } from './signs.js';
import { characterOf } from './street-character.js';
import { FRONT_RULES } from './york-fronts.js';
import { buildYorkShops, yorkShops } from './york-shops.js';
import { NEWEST } from '../fetch-again.js';

// Shopfronts at street level: each named shop, cafe, restaurant or bar (a listed city's from
// OpenStreetMap: scripts/make-shops.py, <city>.shops.json, on the wall nearest to it; a built place's
// from Overture's places: place-shops.js, laid along the streets by shop-fronts.js) gets a front with
// posts, a fascia and a low wall standing out from the building, a glazed front with a door, a room
// behind it that moves as you pass (scripts/blender/shop-rooms.py's pictures, stacked in depth by the
// window's shader), a sign with its name, and by its kind and country an awning, a sign hung out over
// the sidewalk, a chemist's cross, a tall lit sign up the wall, or its shutter down.
// Four meshes in all: windows, joinery, signs, awnings. The names are drawn on one canvas, a slot a
// sign, for the signs nearest the camera only (update), so thousands of shops cost one texture.

const SMALL = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SCALE = SMALL ? 0.5 : 1; // of the names' canvas: 2048 px, a phone's 1024
const COLUMNS = 4, ROWS = 32, SLOTS = COLUMNS * ROWS;
const SLOT_W = 512, SLOT_H = 64;
// The slots kept: 0 is plain white, 1 clear, the last two rows the hung signs' sixteen pictures.
const FIRST = 2, LAST = SLOTS - 8;
const SHOP_H = 2.95; // the top of the window, metres above the pavement
const BOARD = [ 3.0, 3.56 ];
const SILL = 0.52;
const AWNING = { top: 2.94, low: 2.36, drop: 0.24 };
const MAX_WIDTH = 6.6;
// The rooms' rows in the picture (shop-rooms.py's KINDS), and each one's picture on a hung sign.
const ROOMS = [ 'cafe', 'food', 'bar', 'fashion', 'grocery', 'health', 'office', 'goods' ];
// What a kind of shop's awning may be: colours to pick from.
const AWNINGS = {
	cafe: [ '#2f5d46', '#7a2e2a', '#1e2b3a', '#b5562f' ], food: [ '#a1312b', '#b5601e', '#2f5d46', '#7a2e2a' ], bar: [ '#1c1c1c', '#4a1f2e', '#22382f' ],
	fashion: [ '#26333f', '#3b3b3b', '#7a6a4f', '#8c2f39' ], grocery: [ '#2f6b3f', '#b03a2e', '#d08a2a' ], goods: [ '#244a6b', '#2f5d46', '#8c2f39', '#c49a3a' ],
};
// The joinery's paint, by country.
const PAINT = {
	any: [ '#23282d', '#33261d', '#1f3a2f', '#54201f', '#d2cab8', '#24405c', '#e2ded2', '#474d50', '#6d5b45', '#17181a' ],
	fr: [ '#651a1c', '#1d3b2c', '#1b2a45', '#2a1d16', '#141415', '#7d5f28', '#e2d9c4', '#5a1420', '#24483a' ],
	uk: [ '#17181a', '#1b3a5a', '#21463a', '#5a1d24', '#d9d4c6', '#4b5a52', '#2a2440' ],
	jp: [ '#dedcd4', '#2b2b2b', '#83878a', '#c2bcae', '#443022', '#6a5038' ],
};

// How a shop's sign is done, picked per shop so a street isn't one sign repeated: the lettering's
// face, a board (dark, light, coloured, framed) or letters straight on the wall, and the board's
// length (the window's width, or shorter and centred). (The browser finds the characters a face
// hasn't got, Japanese or Arabic, in the system's own fonts.)
const FONTS = [
	'600 SIZEpx Georgia, "Times New Roman", serif',
	'700 SIZEpx "Helvetica Neue", Arial, sans-serif',
	'800 SIZEpx "Arial Narrow", "Roboto Condensed", Arial, sans-serif',
	'400 SIZEpx "Brush Script MT", "Segoe Script", cursive',
	'700 SIZEpx "Courier New", monospace',
	'italic 700 SIZEpx Georgia, serif',
	'300 SIZEpx "Helvetica Neue", Arial, sans-serif',
];
const PLAIN = '700 SIZEpx "Hiragino Sans", "Noto Sans CJK JP", "Yu Gothic", "Noto Sans", Arial, sans-serif';
const BOARDS = [ '#16202b', '#1f3a2f', '#3a1d1a', '#111111', '#f2efe8', '#e7d9b8', '#6b1f24', '#20405f', '#2b2b2b', '#efe6d2', '#0f5257', '#c4452b', '#e0b040', '#3e2a5c' ];
const LIT_BOARDS = [ '#f4f1e8', '#f4f1e8', '#c8281e', '#1d4fa0', '#f0b820', '#1f7a46', '#e8641e', '#201d1c', '#a01c48' ];
const INKS = { dark: [ '#ffffff', '#f3ead7', '#e9c46a', '#f6d8a8', '#e6efe9' ], light: [ '#1d1d1d', '#1d6b52', '#7a1f1f', '#16325c', '#3b2a1a' ] };
const lightness = hex => 0.3 * parseInt( hex.slice( 1, 3 ), 16 ) + 0.59 * parseInt( hex.slice( 3, 5 ), 16 ) + 0.11 * parseInt( hex.slice( 5, 7 ), 16 );

function signStyle( n, kind, paint, region, wooden ) {

	const r = k => hash( n * 31 + k );
	const east = region === 'jp' || region === 'cn' || region === 'kr';
	const board = wooden ? paint : ( east ? LIT_BOARDS : BOARDS )[ Math.floor( r( 2 ) * ( east ? LIT_BOARDS : BOARDS ).length ) ];
	const inks = INKS[ lightness( board ) > 135 ? 'light' : 'dark' ];
	return {
		board,
		ink: inks[ Math.floor( r( 3 ) * inks.length ) ],
		font: east ? PLAIN : wooden && r( 4 ) < 0.5 ? FONTS[ r( 4 ) < 0.25 ? 0 : 5 ] : FONTS[ Math.floor( r( 4 ) * FONTS.length ) ],
		upper: r( 5 ) < 0.6,
		frame: r( 6 ) < 0.4,
		// Letters on the wall itself, no board.
		bare: ! wooden && ! east && kind !== 'bank' && r( 7 ) < 0.28,
		// A board shorter than the window, centred.
		short: ! wooden && r( 8 ) < 0.3 ? 0.6 + r( 9 ) * 0.25 : 1,
	};

}

// What's behind the window of a shop the list doesn't say it of.
function roomFor( kind, name, n ) {

	if ( ROOMS.includes( kind ) ) return kind;
	if ( kind === 'bank' || kind === 'other' ) return 'office';
	if ( /market|grocer|produce|food|7-eleven|convenience|deli|tea\b/i.test( name ) ) return 'grocery';
	if ( /flor|flower|photo|phone|mobile|comput|gallery/i.test( name ) ) return 'office';
	if ( /book|toy|gift|art|music|bike|home|game|jewel/i.test( name ) ) return 'goods';
	if ( /salon|hair|nail|beauty|spa|barber/i.test( name ) ) return 'health';
	return hash( n * 5 + 2 ) < 0.7 ? 'fashion' : 'goods';

}

export async function loadShops( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.shops.json' ), NEWEST );
		return res.ok ? await res.json() : [];

	} catch {

		return [];

	}

}

// Finds the wall each shop faces: the building it's in (or within a few metres of), then that
// building's wall nearest to it. Shops on one wall share it side by side.
function placeShops( shops, footprints ) {

	const CELL = 50;
	const grid = new Map();
	const key = ( x, y ) => `${ Math.floor( x / CELL ) },${ Math.floor( y / CELL ) }`;
	footprints.forEach( ( f, i ) => {

		let x0 = Infinity, y0 = Infinity, x1 = - Infinity, y1 = - Infinity;
		for ( const v of f.p ) {

			x0 = Math.min( x0, v.x ); y0 = Math.min( y0, v.y ); x1 = Math.max( x1, v.x ); y1 = Math.max( y1, v.y );

		}

		for ( let gx = Math.floor( ( x0 - 6 ) / CELL ); gx <= Math.floor( ( x1 + 6 ) / CELL ); gx ++ ) {

			for ( let gy = Math.floor( ( y0 - 6 ) / CELL ); gy <= Math.floor( ( y1 + 6 ) / CELL ); gy ++ ) {

				const k = `${ gx },${ gy }`;
				if ( ! grid.has( k ) ) grid.set( k, [] );
				grid.get( k ).push( i );

			}

		}

	} );

	const q = new Vector2(), d = new Vector2();
	const used = new Map(); // "building:wall" -> [ [ t0, t1 ] ]
	const fronts = [];
	shops.forEach( ( [ x10, y10, name, kind, room ], n ) => {

		q.set( x10 / 10, y10 / 10 );
		let best = null;
		for ( const i of grid.get( key( q.x, q.y ) ) ?? [] ) {

			const f = footprints[ i ];
			// (Not one that only starts higher up, over what stands on the street.)
			if ( f.top - f.foot < 3.6 || f.low - f.foot > 2 ) continue;
			let inside = false;
			for ( let j = 0, k = f.p.length - 1; j < f.p.length; k = j ++ ) {

				const a = f.p[ j ], b = f.p[ k ];
				if ( ( a.y > q.y ) !== ( b.y > q.y ) && q.x < ( b.x - a.x ) * ( q.y - a.y ) / ( b.y - a.y ) + a.x ) inside = ! inside;

			}

			for ( let j = 0; j < f.p.length; j ++ ) {

				const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ];
				const length = a.distanceTo( b );
				if ( length < 2.6 ) continue;
				d.subVectors( b, a ).divideScalar( length );
				const t = Math.min( Math.max( q.clone().sub( a ).dot( d ), 0 ), length );
				const gap = a.clone().addScaledVector( d, t ).distanceTo( q );
				if ( ! inside && gap > 6 ) continue;
				// A shop inside a building prefers its building's walls to a neighbour's.
				const score = gap - ( inside ? 1000 : 0 );
				if ( ! best || score < best.score ) best = { score, i, j, t, length };

			}

		}

		if ( ! best ) return;
		const f = footprints[ best.i ];
		const width = Math.min( MAX_WIDTH, best.length - 0.5, 3.8 + hash( n ) * 2.8 );
		if ( width < 2.2 ) return;
		let t0 = Math.min( Math.max( best.t - width / 2, 0.25 ), best.length - 0.25 - width );
		const slot = `${ best.i }:${ best.j }`;
		const taken = used.get( slot ) ?? [];
		// Beside the shops already on this wall, if there's room.
		for ( const [ s0, s1 ] of taken ) {

			if ( t0 < s1 && t0 + width > s0 ) t0 = t0 + width / 2 < ( s0 + s1 ) / 2 ? s0 - width - 0.3 : s1 + 0.3;

		}

		if ( t0 < 0.25 || t0 + width > best.length - 0.25 ) return;
		if ( taken.some( ( [ s0, s1 ] ) => t0 < s1 && t0 + width > s0 ) ) return;
		taken.push( [ t0, t0 + width ] );
		used.set( slot, taken );
		fronts.push( { f, j: best.j, t0, t1: t0 + width, name, kind, room: room ?? roomFor( kind, name, n ), n, real: true, tall: f.top - f.foot } );

	} );
	return fronts;

}

// Which way a front looks and the height of its sidewalk: { out, right, g }.
function faceOf( { f, j, t0, t1 }, at ) {

	const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ], long = a.distanceTo( b ), dx = ( b.x - a.x ) / long, dy = ( b.y - a.y ) / long;
	const out = f.ccw ? [ dy, - dx ] : [ - dy, dx ];
	return { out, right: [ - out[ 1 ], out[ 0 ] ], g: Math.max( f.foot, ...[ t0, t1, ( t0 + t1 ) / 2 ].map( t => at( a.x + dx * t, a.y + dy * t ) ) ) };

}

// Faces gathered into one mesh. Corners are [ x, y, z ] in the scene.
class Quads {

	constructor() {

		this.position = []; this.normal = []; this.uv = []; this.colour = []; this.extra = [];

	}

	// Corners in order (bottom left, bottom right, top right, top left as seen from the front).
	quad( corners, normal, uvs = CORNERS, colour = [ 1, 1, 1 ], extra = [ 0, 0, 0, 0 ] ) {

		for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) {

			this.position.push( ...corners[ i ] );
			this.normal.push( ...normal );
			this.uv.push( ...uvs[ i ] );
			this.colour.push( ...colour );
			this.extra.push( ...extra );

		}

	}

	// A box against the wall, a0 to a1 along the front, o0 to o1 out from it, y0 to y1 up: the faces
	// asked for (f front, l left, r right, t top, b bottom). `side`: a front's frame().
	box( side, a0, a1, o0, o1, y0, y1, colour, faces = 'flrtb' ) {

		const { at, out, right } = side;
		if ( faces.includes( 'f' ) ) this.quad( [ at( a0, o1, y0 ), at( a1, o1, y0 ), at( a1, o1, y1 ), at( a0, o1, y1 ) ], out, CORNERS, colour );
		if ( faces.includes( 'l' ) ) this.quad( [ at( a0, o0, y0 ), at( a0, o1, y0 ), at( a0, o1, y1 ), at( a0, o0, y1 ) ], right.map( v => - v ), CORNERS, colour );
		if ( faces.includes( 'r' ) ) this.quad( [ at( a1, o1, y0 ), at( a1, o0, y0 ), at( a1, o0, y1 ), at( a1, o1, y1 ) ], right, CORNERS, colour );
		if ( faces.includes( 't' ) ) this.quad( [ at( a0, o1, y1 ), at( a1, o1, y1 ), at( a1, o0, y1 ), at( a0, o0, y1 ) ], [ 0, 1, 0 ], CORNERS, colour );
		if ( faces.includes( 'b' ) ) this.quad( [ at( a0, o0, y0 ), at( a1, o0, y0 ), at( a1, o1, y0 ), at( a0, o1, y0 ) ], [ 0, - 1, 0 ], CORNERS, colour );

	}

	mesh( material, name ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( taken( this, 'position' ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( taken( this, 'normal' ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( taken( this, 'uv' ), 2 ) );
		geometry.setAttribute( 'color', new BufferAttribute( taken( this, 'colour' ), 3 ) );
		geometry.setAttribute( 'shop', new BufferAttribute( taken( this, 'extra' ), 4 ) );
		geometry.computeBoundingSphere();
		return Object.assign( new Mesh( geometry, material ), { name } );

	}

}

const CORNERS = [ [ 0, 0 ], [ 1, 0 ], [ 1, 1 ], [ 0, 1 ] ];

// The windows. `shop`: the front's width, a number of its own, its room (and 16 more with its
// shutter down), and where its door's middle is; its colour is the frames'.
function windowMaterial() {

	const pictures = roomPictures();
	pictures.value ??= blank;
	const material = new MeshStandardMaterial( { roughness: 0.1, metalness: 0.0, envMapIntensity: 1.2 } );
	material.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.uniforms.shopRooms = pictures;
		shader.uniforms.shopReady = ready;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec4 shop;
attribute vec3 color;
varying vec4 vShop;
varying vec3 vFrame;
varying vec2 vMetres;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vShop = shop; vMetres = uv; vFrame = color;
vWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying highp vec4 vShop;
varying vec3 vFrame;
varying highp vec2 vMetres;
varying highp vec3 vWorldPos;
varying highp vec3 vWorldNormal;
uniform float cityDark;
uniform float shopReady;
uniform sampler2D shopRooms;
float shopGlass; vec3 shopRoom;
const float ROOM_WIDE = 5.6, ROOM_DEEP = 5.0;
// One of a room's four pictures ( 0 back, 1 middle, 2 window, 3 side ) at q, 0..1 each way.
vec4 shopPicture( float row, float column, highp vec2 q, float lod ) {
	vec2 edge = 0.6 * exp2( lod ) / vec2( ${ ( 512 * SCALE ).toFixed( 1 ) }, ${ ( 256 * SCALE ).toFixed( 1 ) } );
	q = clamp( q, edge, 1.0 - edge );
	return textureLod( shopRooms, vec2( ( column + q.x ) / 4.0, 1.0 - ( row + 1.0 - q.y ) / 8.0 ), lod );
}
// Across the room to across its picture: over the picture's edge it runs back the other way.
float shopAcross( highp float x, float turn ) { highp float t = fract( ( x / ROOM_WIDE + 0.5 ) * 0.5 ) * 2.0; t = 1.0 - abs( 1.0 - t ); return mix( t, 1.0 - t, turn ); }
// The frames of a front at ( u, v ): 1 on wood or metal. d: which side of its middle the door is.
float shopFrame( vec2 at, float width, float door ) {
	float u = at.x, v = at.y;
	float fromDoor = u - door;
	float inDoor = step( abs( fromDoor ), 0.56 );
	// (The glass either side of the door is shared out in panes about a metre and a half wide.)
	float left = door - 0.56, right = width - door - 0.56;
	float run = fromDoor < 0.0 ? left : right, along = fromDoor < 0.0 ? u : u - door - 0.56;
	float panes = max( 1.0, floor( run / 1.55 + 0.5 ) );
	float cell = run / panes;
	float pane = mod( along, cell );
	float bar = 1.0 - smoothstep( 0.026, 0.034, min( pane, cell - pane ) );
	bar = max( bar, 1.0 - step( 0.07, min( u, width - u ) ) );
	bar = max( bar, step( 2.24, v ) * step( v, 2.31 ) );
	bar = max( bar, 1.0 - step( 0.06, ${ SHOP_H.toFixed( 2 ) } - v ) );
	bar = max( bar, 1.0 - step( 0.06, v - ${ SILL.toFixed( 2 ) } ) );
	float leaf = max( 1.0 - step( 0.09, 0.56 - abs( fromDoor ) ), max( 1.0 - step( 0.24, v ), step( 2.16, v ) * step( v, 2.31 ) ) );
	leaf = max( leaf, 1.0 - step( 0.06, ${ SHOP_H.toFixed( 2 ) } - v ) );
	return mix( bar, leaf, inDoor );
}` )
			.replace( '#include <map_fragment>', `
{
	float width = vShop.x, door = vShop.w;
	float shut = step( 15.5, vShop.z ), row = vShop.z - 16.0 * shut;
	highp float u = vMetres.x, v = vMetres.y;
	highp vec3 n = normalize( vWorldNormal );
	highp float far = max( 0.1, length( vWorldPos - cameraPosition ) );
	highp vec3 view = ( vWorldPos - cameraPosition ) / far;
	highp vec3 across = normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) );
	highp vec3 dir = vec3( dot( view, across ), view.y, max( 0.02, dot( view, - n ) ) );
	float frame = shopFrame( vec2( u, v ), width, door );
	// The side of a glazing bar that's turned to you, seen past its front.
	float turned = shopFrame( vec2( u, v ) + dir.xy / dir.z * 0.07, width, door ) * ( 1.0 - frame );
	float brass = step( abs( abs( u - door ) - 0.4 ), 0.018 ) * step( abs( v - 1.12 ), 0.2 );
	vec3 c = vFrame * mix( 1.0, 0.45, turned );
	c = mix( c, vec3( 0.55, 0.47, 0.32 ), brass );
	shopGlass = ( 1.0 - max( frame, turned ) ) * ( 1.0 - brass );
	// How many metres a pixel covers here, for which size of the pictures to read.
	highp vec2 wide = fwidth( vMetres );
	float pixel = max( 1e-5, sqrt( wide.x * wide.y ) * 0.8 );
	shopRoom = vec3( 0.32, 0.27, 0.21 );
	if ( shopGlass > 0.0 && shut < 0.5 && shopReady > 0.5 ) {

		float seed = fract( vShop.y * 0.617 ), turn = step( 0.5, seed );
		highp vec3 p = vec3( u - width * 0.5, v, 0.0 );
		highp float back = ROOM_DEEP / dir.z;
		highp float wall = dir.x > 0.0 ? ( width * 0.5 - p.x ) / max( dir.x, 1e-4 ) : ( width * 0.5 + p.x ) / max( - dir.x, 1e-4 );
		highp float flat_ = dir.y > 0.0 ? ( ${ SHOP_H.toFixed( 2 ) } - v ) / max( dir.y, 1e-4 ) : v / max( - dir.y, 1e-4 );
		highp float hitAt = min( back, min( wall, flat_ ) );
		highp vec3 hit = p + dir * hitAt;
		float lod = max( 0.0, log2( pixel * ( far + hitAt ) / far * ${ ( 512 / 5.6 * SCALE ).toFixed( 2 ) } ) );
		float dim = row > 0.5 && row < 2.5 ? 0.6 : 1.0;
		vec3 room;
		if ( hitAt == back ) room = shopPicture( row, 0.0, vec2( shopAcross( hit.x, turn ), hit.y / ${ SHOP_H.toFixed( 2 ) } ), lod ).rgb;
		else if ( hitAt == wall ) room = shopPicture( row, 3.0, vec2( hit.z / ROOM_DEEP, hit.y / ${ SHOP_H.toFixed( 2 ) } ), lod ).rgb * 0.85;
		else if ( dir.y < 0.0 ) room = shopPicture( row, 0.0, vec2( shopAcross( hit.x, turn ), 0.02 ), 3.0 ).rgb * mix( 0.95, 0.7, hit.z / ROOM_DEEP );
		else {

			// The ceiling, with its lights in rows.
			vec2 lamp = abs( fract( vec2( hit.x / 1.7 + 0.5, hit.z / 1.6 ) ) - 0.5 ) * vec2( 1.7, 1.6 );
			float on = smoothstep( 0.04, 0.0, max( lamp.x - 0.5, lamp.y - 0.12 ) );
			room = mix( vec3( 0.62, 0.6, 0.56 ) * dim * dim, vec3( 2.2, 2.0, 1.7 ) * dim, on );

		}
		${ SMALL ? '' : `// What stands in the middle of the room.
		highp float midAt = ROOM_DEEP * 0.5 / dir.z;
		if ( midAt < hitAt ) {

			highp vec3 m = p + dir * midAt;
			vec4 thing = shopPicture( row, 1.0, vec2( shopAcross( m.x + seed, turn ), m.y / ${ SHOP_H.toFixed( 2 ) } ), max( 0.0, log2( pixel * ( far + midAt ) / far * ${ ( 512 / 5.6 * SCALE ).toFixed( 2 ) } ) ) );
			room = mix( room, thing.rgb, thing.a );

		}` }
		// What's set out in the window.
		highp float frontAt = 0.45 / dir.z;
		if ( frontAt < hitAt ) {

			highp vec3 w = p + dir * frontAt;
			vec4 thing = shopPicture( row, 2.0, vec2( shopAcross( w.x, turn ), w.y / ${ SHOP_H.toFixed( 2 ) } ), max( 0.0, log2( pixel * ( far + frontAt ) / far * ${ ( 512 / 5.6 * SCALE ).toFixed( 2 ) } ) ) );
			// (Nothing stands in the doorway.)
			thing.a *= smoothstep( 0.45, 0.6, abs( w.x + width * 0.5 - door ) );
			room = mix( room, thing.rgb, thing.a );

		}
		// No two shops lit quite alike.
		shopRoom = room * mix( 0.8, 1.15, fract( vShop.y * 0.377 ) ) * mix( vec3( 1.04, 1.0, 0.93 ), vec3( 0.98, 1.0, 1.02 ), fract( vShop.y * 0.731 ) );

	}
	if ( shut > 0.5 ) {

		// Its shutter down: steel slats, grey or painted.
		float slat = fract( v / 0.11 );
		float shade = mix( 0.86, mix( 0.62, 1.08, smoothstep( 0.0, 0.8, slat ) ), clamp( 1.4 - pixel / 0.03, 0.0, 1.0 ) );
		float rim = max( 1.0 - step( 0.07, min( u, width - u ) ), step( ${ ( SHOP_H - 0.28 ).toFixed( 2 ) }, v ) );
		c = mix( mix( vec3( 0.36, 0.37, 0.38 ), vFrame + 0.06, step( 0.6, fract( vShop.y * 0.531 ) ) * 0.7 ) * shade, vFrame, rim );
		shopGlass = 0.0;

	}
	diffuseColor.rgb = mix( c, shopRoom * 0.1, shopGlass );
}` )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.55, 0.04, shopGlass );' )
			.replace( '#include <metalnessmap_fragment>', 'float metalnessFactor = 0.0;' )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// (Not so bright by day that it looks like a screen: the street outside is in the sun.)
totalEmissiveRadiance += shopRoom * shopGlass * mix( 0.62, 1.15, cityDark );` );

	};

	material.customProgramCacheKey = () => 'shopwindow3';
	return material;

}

// The awnings: stretched cloth, plain or striped, with its seams and the frame's pull in it, a
// scalloped or straight hem, and the day coming through it from below. `shop`: width, stripes'
// width (0 none), 0 the slope 1 the hem 2 an end, a number of its own.
function awningMaterial() {

	const material = new MeshStandardMaterial( { roughness: 0.95, metalness: 0, vertexColors: true, side: DoubleSide } );
	material.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nattribute vec4 shop;\nvarying vec4 vCloth;\nvarying vec2 vClothAt;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvCloth = shop; vClothAt = uv;' );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', `#include <common>
uniform float cityDark;
varying highp vec4 vCloth;
varying highp vec2 vClothAt;` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	float u = vClothAt.x, blur = max( 1e-4, fwidth( vClothAt.x ) );
	if ( vCloth.y > 0.0 && vCloth.z < 1.5 ) {

		float at = abs( fract( u / vCloth.y / 2.0 ) - 0.5 ) * 2.0 * vCloth.y;
		float light = smoothstep( - blur, blur, at - vCloth.y * 0.5 ) ;
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.82, 0.78, 0.69 ), mix( light, 0.5, clamp( blur / vCloth.y - 0.4, 0.0, 1.0 ) ) );

	}
	float near = clamp( 1.5 - blur / 0.02, 0.0, 1.0 );
	float gap = vCloth.x / max( 1.0, floor( vCloth.x / 1.25 + 0.5 ) );
	float rib = abs( fract( u / gap ) - 0.5 ) * 2.0;
	if ( vCloth.z < 0.5 ) {

		// Taut over the frame's arms, sagging a little between, wrinkled where it's pulled.
		diffuseColor.rgb *= 0.9 + 0.14 * rib * rib;
		diffuseColor.rgb *= 1.0 - near * 0.22 * smoothstep( 0.955, 0.985, rib );
		diffuseColor.rgb *= 1.0 - near * 0.07 * sin( u * 23.0 + vCloth.w * 6.0 + vClothAt.y * 4.0 ) * ( 1.0 - vClothAt.y );
		diffuseColor.rgb *= mix( 0.82, 1.0, smoothstep( 1.0, 0.8, vClothAt.y ) );

	} else if ( vCloth.z < 1.5 ) {

		// The hem: scallops on some.
		if ( vCloth.w > 0.45 ) { float q = abs( fract( u / 0.24 ) - 0.5 ) * 2.0; if ( vClothAt.y < 0.42 * ( 1.0 - sqrt( max( 0.0, 1.0 - q * q ) ) ) ) discard; }
		diffuseColor.rgb *= 0.86 + 0.1 * near * sin( u * 17.0 + vCloth.w * 9.0 );

	}
	if ( ! gl_FrontFacing ) diffuseColor.rgb *= 0.55;
}` )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if ( ! gl_FrontFacing ) totalEmissiveRadiance += diffuseColor.rgb * mix( 0.35, 0.3, cityDark );` );

	};
	material.customProgramCacheKey = () => 'shopawning';
	return material;

}

// The hung signs' pictures, 16 along the canvas's last two rows: each room's, dark on light and
// light on dark. ( c: the canvas, x, y: its corner, s: its side. )
function drawPicture( c, room, x, y, s, light ) {

	c.save();
	c.translate( x, y );
	c.scale( s / 100, s / 100 );
	c.fillStyle = light ? '#ffffff' : '#101112';
	c.fillRect( 0, 0, 100, 100 );
	c.strokeStyle = c.fillStyle = light ? '#17181a' : '#ffffff';
	c.lineWidth = 3;
	c.strokeRect( 6, 6, 88, 88 );
	c.lineWidth = 6;
	c.lineCap = c.lineJoin = 'round';
	const line = ( ...p ) => { c.beginPath(); c.moveTo( p[ 0 ], p[ 1 ] ); for ( let i = 2; i < p.length; i += 2 ) c.lineTo( p[ i ], p[ i + 1 ] ); c.stroke(); };
	const ring = ( px, py, r, from = 0, to = 7 ) => { c.beginPath(); c.arc( px, py, r, from, to ); c.stroke(); };
	if ( room === 'cafe' ) {

		c.beginPath(); c.moveTo( 27, 44 ); c.lineTo( 65, 44 ); c.quadraticCurveTo( 64, 72, 46, 72 ); c.quadraticCurveTo( 28, 72, 27, 44 ); c.fill();
		ring( 67, 53, 8, - 1.4, 1.7 ); line( 24, 80, 70, 80 ); line( 40, 34, 43, 27, 40, 20 ); line( 53, 34, 56, 27, 53, 20 );

	} else if ( room === 'food' ) {

		line( 36, 22, 36, 80 ); line( 27, 22, 27, 38, 36, 45, 45, 38, 45, 22 ); line( 64, 80, 64, 22 );
		c.beginPath(); c.ellipse( 66, 36, 9, 16, 0, 0, 7 ); c.fill();

	} else if ( room === 'bar' ) {

		c.fillRect( 28, 38, 34, 42 ); ring( 65, 57, 11, - 1.5, 1.5 ); for ( const px of [ 32, 45, 58 ] ) { c.beginPath(); c.arc( px, 34, 9, 0, 7 ); c.fill(); }

	} else if ( room === 'fashion' ) { line( 50, 40, 82, 66, 18, 66, 50, 40, 50, 34 ); ring( 50, 28, 6.5, 2.6, 7.7 ); }
	else if ( room === 'grocery' ) {

		c.beginPath(); c.arc( 40, 58, 18, 0, 7 ); c.arc( 60, 58, 18, 0, 7 ); c.fill(); line( 50, 42, 54, 24 ); c.beginPath(); c.ellipse( 64, 29, 11, 6, - 0.4, 0, 7 ); c.fill();

	} else if ( room === 'health' ) { c.fillRect( 40, 20, 20, 60 ); c.fillRect( 20, 40, 60, 20 ); }
	else if ( room === 'office' ) { line( 22, 40, 50, 22, 78, 40, 22, 40 ); for ( const px of [ 30, 43, 57, 70 ] ) line( px, 48, px, 68 ); line( 22, 78, 78, 78 ); }
	else { c.strokeRect( 24, 44, 52, 34 ); line( 50, 44, 50, 78 ); line( 20, 44, 80, 44 ); line( 50, 42, 34, 24, 28, 36, 50, 42, 66, 24, 72, 36, 50, 42 ); }
	c.restore();

}

/**
 * @param shops the records, or null where they couldn't be had (made-up ones then, on the main streets)
 * @param footprints, at build.js's
 * @param place a built place's record (its roads, its middle, where the drive starts); a listed
 *   city's shops go on the walls nearest to them instead
 * @param city either's record, for what its streets are like (street-character.js)
 * @param small a phone: the names on the nearer shops only, at half the size
 * Afterwards `shops.fronts` says where each front is, for the tables outside (streetlife.js).
 * New York's are its own (york-shops.js), with all the same to say of them.
 */
export function buildShops( shops, footprints, at, { place = null, city = place, small = SMALL, porches = [], ways = null } = {} ) {

	if ( FRONT_RULES[ place?.region ] ) return buildYorkShops( shops, footprints, at, { place, small } );

	const reach = small ? 130 : 220;

	const group = new Group();
	group.name = 'shops';
	const off = new URLSearchParams( location.search ).get( 'shops' ) === '0';
	const region = place ? regionOf( place.origin ) : 'us', tongue = place ? tongueOf( place.origin ) : null, own = characterOf( city );
	let fronts = [];
	if ( place && ! off ) {

		const roads = place.roads.filter( road => road[ 2 ] !== 'path' && road[ 1 ] >= 5.5 );
		fronts = streetFronts( shops, footprints, {
			region, tongue, near: place.starts?.[ 0 ]?.at ?? [ 0, 0 ], most: SMALL ? 320 : 900, built: buildingTest( footprints ),
			street: roadGrid( { roads } ), main: roadGrid( { roads: roads.filter( road => road[ 2 ] === 'major' ) } ),
		} );

	} else if ( ! off && own?.fill ) {

		// (The listed city's shopping streets with shops side by side: its own where they're mapped, plain ones
		// between them.)
		const roads = city.roads.filter( road => road[ 2 ] !== 'path' && road[ 1 ] >= 5.5 );
		const all = streetFronts( shops.map( ( [ e, n, name, kind, room ], i ) => [ e, n, name, kind, room ?? roomFor( kind, name, i ) ] ), footprints, {
			region, reach: Infinity, most: Infinity, built: buildingTest( footprints ),
			street: roadGrid( { roads } ), main: roadGrid( { roads: roads.filter( road => road[ 2 ] === 'major' ) } ),
		} );
		// (Every real one, and as many of the plain ones as there's room for, those nearest where a drive starts.)
		const starts = ( city.starts ?? [] ).map( start => start.at ), off_ = ( { f } ) => Math.min( ...starts.map( ( [ e, n ] ) => Math.hypot( f.p[ 0 ].x - e, f.p[ 0 ].y - n ) ) );
		const real = all.filter( front => front.real ), plain = all.filter( front => ! front.real ).map( front => [ off_( front ), front ] ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
		fronts = [ ...real, ...plain.slice( 0, Math.max( 0, ( small ? 3400 : 5600 ) - real.length ) ).map( ( [ , front ] ) => front ) ];

	} else if ( ! off ) fronts = placeShops( shops ?? [], footprints );
	// (None where a hotel's or a cinema's own door is: trade-plan.js. Nor a made-up one where a tower's way in is, which
	// keeps clear of the real ones: entries.js's, settled once it's known where those are.)
	const spotOf = ( { f, j, t0, t1 } ) => { const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ], t = ( t0 + t1 ) / 2 / a.distanceTo( b ); return [ a.x + ( b.x - a.x ) * t, a.y + ( b.y - a.y ) * t ]; };
	const clear = porches => {

		const near = new Map(), key = ( x, y ) => Math.floor( x / 24 ) * 65536 + Math.floor( y / 24 );
		for ( const porch of porches ) for ( const dx of [ - 24, 0, 24 ] ) for ( const dy of [ - 24, 0, 24 ] ) { const k = key( porch.at[ 0 ] + dx, porch.at[ 1 ] + dy ); if ( near.has( k ) ) near.get( k ).push( porch ); else near.set( k, [ porch ] ); }
		return front => { const [ x, y ] = spotOf( front ), long = front.t1 - front.t0; return ! near.get( key( x, y ) )?.some( ( { at: [ px, py ], out: [ nx, ny ], wide } ) => Math.abs( ( x - px ) * nx + ( y - py ) * ny ) < 1.5 && Math.abs( ( y - py ) * nx - ( x - px ) * ny ) < ( wide + long ) / 2 - 0.25 ); };

	};
	if ( porches.length ) fronts = fronts.filter( clear( porches ) );
	const doors = ways?.( fronts.filter( front => front.real !== false ).map( front => ( { at: spotOf( front ), width: front.t1 - front.t0 } ) ) ) ?? [];
	if ( doors.length ) { const kept = clear( doors ); fronts = fronts.filter( front => front.real !== false || kept( front ) ); }
	// (No tall signs where the big screens hang: signs.js.)
	const screens = ! place ? [] : SIGN_PLACES.map( s => [ ( s.lon - place.origin[ 1 ] ) * 111195 * ( place.cos ?? Math.cos( place.origin[ 0 ] * Math.PI / 180 ) ), ( s.lat - place.origin[ 0 ] ) * 111195, s.reach + 10 ] );
	// Canopies over the sidewalk, in a city that has them: a shop under one has no awning.
	const canopies = own?.canopies ? planCanopies( fronts.map( front => Object.assign( front, faceOf( front, at ) ) ), own ) : [];
	const glass = new Quads(), boards = new Quads(), awnings = new Quads(), wood = new Quads();
	const colour = new Color();
	const rgb = ( hex, by = 1 ) => colour.set( hex ).multiplyScalar( by ).toArray();
	const labels = [];
	const east = region === 'jp' || region === 'cn' || region === 'kr';
	const paints = PAINT[ region ] ?? ( region === 'cn' || region === 'kr' ? PAINT.jp : PAINT.any );
	const hung = ( room, light ) => { const k = ROOMS.indexOf( room ) * 2 + ( light ? 1 : 0 ), x = k / 16, y = 2 / ROWS, i = 0.5 / 2048; return [ [ x + i, i ], [ x + 1 / 16 - i, i ], [ x + 1 / 16 - i, y - i ], [ x + i, y - i ] ]; };
	for ( const front of fronts ) {

		const { f, j, t0, t1, kind, room, n } = front;
		const r = k => hash( n * 17 + k );
		const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ];
		const d = b.clone().sub( a ).normalize();
		const out = f.ccw ? new Vector2( d.y, - d.x ) : new Vector2( - d.y, d.x );
		// Seen from outside, left to right runs along `right`.
		const right = new Vector2( - out.y, out.x );
		const flip = right.dot( d ) < 0;
		const w0 = a.clone().addScaledVector( d, flip ? t1 : t0 ), w1 = a.clone().addScaledVector( d, flip ? t0 : t1 );
		const width = t1 - t0;
		const g = Math.max( at( w0.x, w0.y ), at( w1.x, w1.y ), at( ( w0.x + w1.x ) / 2, ( w0.y + w1.y ) / 2 ), f.foot );
		front.at = [ ( w0.x + w1.x ) / 2, ( w0.y + w1.y ) / 2 ];
		front.out = [ out.x, out.y ];
		front.right = [ right.x, right.y ];
		// Scene corners from metres along the front, out from the wall and up.
		const side = {
			at: ( along, o, y ) => [ - ( w0.x + right.x * along + out.x * o ), g + y, w0.y + right.y * along + out.y * o ],
			out: [ - out.x, 0, out.y ], right: [ - right.x, 0, right.y ],
		};
		const P = side.at;
		// Old-fashioned joinery (posts, a low wall, a moulded fascia) or a plain glazed front.
		const wooden = r( 1 ) < ( region === 'fr' ? 0.8 : region === 'uk' ? 0.75 : east ? 0.12 : room === 'office' || room === 'health' ? 0.25 : f.top - f.foot > 45 ? 0.3 : 0.55 );
		const paint = paints[ Math.floor( r( 2 ) * paints.length ) ];
		const style = front.style = signStyle( n, kind, paint, region, wooden );
		const shut = front.shut = r( 3 ) < 0.05 && ! front.real;
		const joinery = rgb( wooden ? paint : r( 4 ) < 0.7 ? '#2b2e31' : '#8d9194' );
		const shade = joinery.map( v => v * 0.72 );
		// (A door at one end, or in the middle of a wide front.)
		const door = front.door = width > 4.6 && r( 5 ) < 0.4 ? width / 2 : r( 5 ) < 0.7 ? 1.0 : width - 1.0;
		glass.quad( [ P( 0, 0.05, 0 ), P( width, 0.05, 0 ), P( width, 0.05, SHOP_H ), P( 0, 0.05, SHOP_H ) ], side.out,
			[ [ 0, 0 ], [ width, 0 ], [ width, SHOP_H ], [ 0, SHOP_H ] ], joinery, [ width, n % 997, ROOMS.indexOf( room ) + ( shut ? 16 : 0 ), door ] );
		// The low wall under the glass, open at the door, down past the sidewalk on a slope; the step.
		const low = wooden ? SILL : room === 'fashion' || room === 'goods' ? 0.14 : 0.3;
		const base = wooden ? joinery : rgb( r( 6 ) < 0.5 ? '#8a8781' : '#2c2e30' );
		if ( ! shut ) for ( const [ s0, s1 ] of [ [ 0.02, door - 0.6 ], [ door + 0.6, width - 0.02 ] ] ) if ( s1 - s0 > 0.15 ) {

			wood.box( side, s0, s1, 0, 0.15, - 1.2, low, base, 'flrt' );
			if ( wooden ) {

				// (Its panels, a shade darker, and the sill over it.)
				const panels = Math.max( 1, Math.round( ( s1 - s0 ) / 1.3 ) ), wide = ( s1 - s0 ) / panels;
				for ( let k = 0; k < panels; k ++ ) wood.quad( [ P( s0 + k * wide + 0.09, 0.153, 0.16 ), P( s0 + ( k + 1 ) * wide - 0.09, 0.153, 0.16 ), P( s0 + ( k + 1 ) * wide - 0.09, 0.153, low - 0.09 ), P( s0 + k * wide + 0.09, 0.153, low - 0.09 ) ], side.out, CORNERS, shade );
				wood.box( side, s0, s1, 0, 0.21, low, low + 0.05, joinery, 'ftb' );

			}

		}
		wood.box( side, door - 0.6, door + 0.6, 0, 0.3, - 1.2, 0.03, rgb( '#77736c' ), 'flrt' );
		if ( wooden ) for ( const s of [ 0, width ] ) {

			const s0 = s ? width - 0.2 : - 0.02, s1 = s ? width + 0.02 : 0.2;
			wood.box( side, s0, s1, 0, 0.2, - 1.2, SHOP_H + 0.02, joinery, 'flr' );
			wood.box( side, s0 - 0.02, s1 + 0.02, 0, 0.25, - 1.2, 0.24, shade, 'flrt' );

		}
		// The sign over it, its name drawn in later (update).
		const long = front.boardWidth = ( width + 0.04 ) * style.short;
		const l0 = ( width - long ) / 2, l1 = l0 + long;
		const stand = style.bare ? 0.04 : 0.24;
		labels.push( { front, style, wide: long, start: boards.position.length / 3, at: [ - front.at[ 0 ], front.at[ 1 ] ] } );
		boards.quad( [ P( l0, stand, BOARD[ 0 ] ), P( l1, stand, BOARD[ 0 ] ), P( l1, stand, BOARD[ 1 ] ), P( l0, stand, BOARD[ 1 ] ) ], side.out, CORNERS.map( () => [ 0, 0 ] ), [ 1, 1, 1 ], [ east ? 1 : 0, 0, 0, 0 ] );
		if ( ! style.bare ) {

			const edge = rgb( style.board, 0.75 );
			wood.box( side, l0, l1, 0, 0.235, BOARD[ 0 ], BOARD[ 1 ], edge, 'lrtb' );
			if ( wooden ) wood.box( side, - 0.05, width + 0.05, 0, 0.36, BOARD[ 1 ], BOARD[ 1 ] + 0.1, joinery );

		} else wood.box( side, 0, width, 0, 0.1, SHOP_H, SHOP_H + 0.05, joinery, 'ftb' );
		// An awning over most shops' windows (not banks' or pharmacies').
		const cloths = AWNINGS[ room ], eats = room === 'cafe' || room === 'food';
		if ( cloths && ! shut && ! front.canopy && hash( n * 13 + 5 ) < ( east ? 0.22 : region === 'fr' && eats ? 0.92 : eats ? 0.7 : 0.45 ) ) {

			const cloth = region === 'fr' && eats ? [ '#8e1f22', '#1f5138', '#8e1f22', '#23365c' ][ Math.floor( r( 7 ) * 4 ) ] : cloths[ Math.floor( hash( n * 3 + 2 ) * cloths.length ) ];
			const c = rgb( cloth ), dark = rgb( cloth, 0.8 );
			const { top, low: hem, drop } = AWNING;
			const reach = region === 'fr' && eats ? 1.75 : 1.1 + r( 8 ) * 0.4;
			const stripes = r( 9 ) < ( room === 'grocery' ? 0.7 : 0.32 ) ? 0.3 : 0, own = r( 10 );
			const slope = Math.hypot( reach - 0.25, top - hem ), lean = ( top - hem ) / slope, up = ( reach - 0.25 ) / slope;
			awnings.quad( [ P( 0, reach, hem ), P( width, reach, hem ), P( width, 0.25, top ), P( 0, 0.25, top ) ], [ side.out[ 0 ] * lean, up, side.out[ 2 ] * lean ], [ [ 0, 0 ], [ width, 0 ], [ width, 1 ], [ 0, 1 ] ], c, [ width, stripes, 0, own ] );
			awnings.quad( [ P( 0, reach, hem - drop ), P( width, reach, hem - drop ), P( width, reach, hem ), P( 0, reach, hem ) ], side.out, [ [ 0, 0 ], [ width, 0 ], [ width, 1 ], [ 0, 1 ] ], c, [ width, stripes, 1, own ] );
			// (Its ends closed in on some, open on the folding kind.)
			if ( r( 11 ) < 0.5 ) for ( const [ s, way ] of [ [ 0, - 1 ], [ width, 1 ] ] ) {

				const tip = P( s, reach, hem ), wall = P( s, 0.25, top ), foot = P( s, 0.25, hem );
				awnings.quad( way < 0 ? [ foot, tip, tip, wall ] : [ tip, foot, wall, tip ], side.right.map( v => v * way ), CORNERS, dark, [ width, 0, 2, own ] );

			}
			// The roller it winds onto, and the bar along its hem.
			wood.box( side, 0, width, 0.05, 0.27, top - 0.03, top + 0.07, rgb( '#d9d6cc', 0.8 ), 'flrb' );

		}
		// Hung out over the sidewalk at one end: a square sign with its trade's picture (a chemist's green
		// cross, always), or in the far east a tall lit one with its name down it.
		const end = r( 12 ) < 0.5 ? 0.12 : width - 0.12;
		const open = ! screens.some( ( [ e, m, reach ] ) => Math.hypot( e - front.at[ 0 ], m - front.at[ 1 ] ) < reach );
		if ( east && front.tall > 7.5 && open && r( 13 ) < 0.62 ) {

			const high = Math.min( front.tall - 4.6, 2.2 + r( 14 ) * 2.4 ), y0 = 3.95, o0 = 0.12, o1 = o0 + 0.66;
			const tallStyle = { ...style, board: LIT_BOARDS[ Math.floor( r( 15 ) * LIT_BOARDS.length ) ], frame: false, bare: false };
			tallStyle.ink = lightness( tallStyle.board ) > 135 ? [ '#1d1d1d', '#b01c1c', '#16325c' ][ Math.floor( r( 16 ) * 3 ) ] : '#ffffff';
			for ( const way of [ - 1, 1 ] ) {

				const s = end + way * 0.09, c = way < 0 ? [ P( s, o0, y0 ), P( s, o1, y0 ), P( s, o1, y0 + high ), P( s, o0, y0 + high ) ] : [ P( s, o1, y0 ), P( s, o0, y0 ), P( s, o0, y0 + high ), P( s, o1, y0 + high ) ];
				labels.push( { front, style: tallStyle, tall: true, wide: high, high: o1 - o0, twin: way > 0, start: boards.position.length / 3, at: [ - front.at[ 0 ], front.at[ 1 ] ] } );
				boards.quad( c, side.right.map( v => v * way ), CORNERS.map( () => [ 0, 0 ] ), [ 1, 1, 1 ], [ 1, 0, 0, 0 ] );

			}
			wood.box( side, end - 0.088, end + 0.088, o0, o1, y0, y0 + high, rgb( '#6d7073' ), 'ftb' );

		} else if ( room === 'health' && kind === 'health' || r( 13 ) < ( region === 'us' ? 0.3 : region === 'uk' ? 0.5 : 0.36 ) ) {

			const chemist = kind === 'health', size = chemist ? 0.72 : 0.62, y0 = front.canopy ? 2.84 : 3.72, o0 = 0.22, light = chemist || r( 14 ) < 0.6;
			const tint = chemist ? [ 0.1, 0.62, 0.3 ] : light ? rgb( lightness( style.board ) > 90 ? style.board : style.ink ) : rgb( lightness( style.ink ) > 90 ? style.ink : '#f3ead7' );
			for ( const way of [ - 1, 1 ] ) {

				const s = end + way * 0.035, o1 = o0 + size, c = way < 0 ? [ P( s, o0, y0 ), P( s, o1, y0 ), P( s, o1, y0 + size ), P( s, o0, y0 + size ) ] : [ P( s, o1, y0 ), P( s, o0, y0 ), P( s, o0, y0 + size ), P( s, o1, y0 + size ) ];
				boards.quad( c, side.right.map( v => v * way ), hung( room === 'office' && kind === 'shop' ? 'goods' : room, chemist ? false : light ), chemist ? [ 0.25, 1, 0.5 ] : tint, [ chemist ? 1 : 0, 0, 0, 0 ] );

			}
			const iron = rgb( '#1c1d1f' );
			wood.box( side, end - 0.034, end + 0.034, o0, o0 + size, y0, y0 + size, iron, 'ftb' );
			wood.box( side, end - 0.02, end + 0.02, 0, o0 + size + 0.06, y0 + size, y0 + size + 0.045, iron, 'flrb' );

		}

	}

	// The names' canvas.
	const canvas = document.createElement( 'canvas' );
	canvas.width = fronts.length ? SLOT_W * COLUMNS * SCALE : 4;
	canvas.height = fronts.length ? SLOT_H * ROWS * SCALE : 4;
	const ctx = canvas.getContext( '2d' );
	ctx.scale( SCALE, SCALE );
	const names = new CanvasTexture( canvas );
	names.colorSpace = SRGBColorSpace;
	names.anisotropy = 8;
	names.minFilter = LinearMipmapLinearFilter;
	const boardMat = new MeshStandardMaterial( { map: names, roughness: 0.5, metalness: 0.0, vertexColors: true, side: DoubleSide, alphaTest: 0.4 } );
	// (Lit after dark, as most shop signs are: their own colours, glowing. Some are lit boxes by day too.)
	boardMat.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nattribute vec4 shop;\nvarying float vLitSign;' ).replace( '#include <begin_vertex>', '#include <begin_vertex>\nvLitSign = shop.x;' );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nuniform float cityDark;\nvarying float vLitSign;' )
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ( cityDark * ( 0.6 + 0.4 * vLitSign ) + 0.22 * vLitSign );' );

	};
	boardMat.customProgramCacheKey = () => 'shopsign-lit2';
	if ( fronts.length ) {

		group.add( glass.mesh( windowMaterial(), 'shop windows' ) );
		group.add( boards.mesh( boardMat, 'shop signs' ) );
		group.add( wood.mesh( new MeshStandardMaterial( { roughness: 0.55, metalness: 0, vertexColors: true } ), 'shop joinery' ) );
		if ( awnings.position.length ) group.add( awnings.mesh( awningMaterial(), 'awnings' ) );

	}

	const boardMesh = group.getObjectByName( 'shop signs' );
	const slots = new Array( SLOTS ).fill( null ); // slot -> label

	function draw( slot, label ) {

		const x = ( slot % COLUMNS ) * SLOT_W, y = Math.floor( slot / COLUMNS ) * SLOT_H;
		const { front, style } = label;
		ctx.save();
		ctx.clearRect( x, y, SLOT_W, SLOT_H );
		if ( ! style.bare ) {

			ctx.fillStyle = style.board;
			ctx.fillRect( x, y, SLOT_W, SLOT_H );

		}

		if ( style.frame && ! style.bare ) {

			ctx.strokeStyle = style.ink;
			ctx.globalAlpha = 0.6;
			ctx.lineWidth = 2;
			ctx.strokeRect( x + 6, y + 6, SLOT_W - 12, SLOT_H - 12 );
			ctx.globalAlpha = 1;

		}

		// The board's shape isn't the slot's: draw the name squeezed so it reads right on it.
		const stretch = ( SLOT_W / SLOT_H ) / ( label.wide / ( label.high ?? BOARD[ 1 ] - BOARD[ 0 ] ) );
		ctx.beginPath();
		ctx.rect( x, y, SLOT_W, SLOT_H );
		ctx.clip();
		ctx.translate( x + SLOT_W / 2, y + SLOT_H / 2 );
		ctx.scale( stretch, 1 );
		ctx.fillStyle = style.ink;
		if ( style.bare ) {

			// Letters on the wall: a soft shadow so they read on any wall.
			ctx.shadowColor = 'rgba(0,0,0,0.45)';
			ctx.shadowBlur = 3;
			ctx.shadowOffsetY = 2;

		}

		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		const text = ! style.upper ? front.name : front.name.toLocaleUpperCase( /[\u0370-\u03ff]/.test( front.name ) ? 'el' : tongue === 'tr' && ! front.real ? 'tr' : 'en' );
		const room = ( SLOT_W - 40 ) / stretch;
		if ( label.tall && /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test( text ) ) {

			// Down the sign a character at a time, each the right way up (the slot is the sign on its
			// side, its top at the left; a long mark stands up with the line).
			const letters = [ ...text.replace( /\s+/g, '' ) ].slice( 0, 12 );
			const step = Math.min( 54, room / letters.length );
			ctx.font = style.font.replace( 'SIZE', Math.round( Math.min( 46, step * 0.95 ) ) );
			letters.forEach( ( letter, i ) => {

				ctx.save();
				ctx.translate( ( i - ( letters.length - 1 ) / 2 ) * step, 0 );
				if ( ! /[ー〜～\-–—|]/.test( letter ) ) ctx.rotate( - Math.PI / 2 );
				ctx.fillText( letter, 0, 0 );
				ctx.restore();

			} );

		} else {

			let size = label.tall ? 40 : 40;
			do {

				ctx.font = style.font.replace( 'SIZE', size );
				size -= 2;

			} while ( size > 13 && ctx.measureText( text ).width > room );
			ctx.fillText( text, 0, 2, room );

		}

		ctx.restore();

	}

	// Slot 0 is plain white, slot 1 clear: a board too far off for its name is its own colour
	// (white times the board's colour), letters on a wall nothing.
	const tint = new Color();
	let settled = false;
	function setUv( label, slot ) {

		if ( slot === 0 && label.style.bare ) slot = 1;
		const { color, uv } = boardMesh.geometry.attributes;
		tint.set( slot > 1 ? '#ffffff' : label.style.board );
		const x0 = ( slot % COLUMNS ) / COLUMNS + 0.5 / 2048, x1 = x0 + 1 / COLUMNS - 1 / 2048;
		const y1 = 1 - Math.floor( slot / COLUMNS ) / ROWS - 0.5 / 2048, y0 = y1 - 1 / ROWS + 1 / 2048;
		// (A tall sign is its slot stood on end: its foot the slot's right, its left the slot's lower edge.)
		const corners = label.tall ? [ [ x1, y0 ], [ x1, y1 ], [ x0, y1 ], [ x0, y0 ] ] : [ [ x0, y0 ], [ x1, y0 ], [ x1, y1 ], [ x0, y1 ] ];
		[ 0, 1, 2, 0, 2, 3 ].forEach( ( c, k ) => {

			uv.setXY( label.start + k, ...corners[ c ] );
			color.setXYZ( label.start + k, tint.r, tint.g, tint.b );

		} );
		// (Past the first time, only its own points are sent.)
		if ( settled ) for ( const a of [ uv, color ] ) a.addUpdateRange( label.start * a.itemSize, 6 * a.itemSize );
		uv.needsUpdate = color.needsUpdate = true;

	}

	if ( boardMesh ) {

		ctx.fillStyle = '#ffffff';
		ctx.fillRect( 0, 0, SLOT_W, SLOT_H );
		ROOMS.forEach( ( room, i ) => [ false, true ].forEach( light => drawPicture( ctx, room, ( i * 2 + ( light ? 1 : 0 ) ) * 128, ( ROWS - 2 ) * SLOT_H, 128, light ) ) );
		for ( const label of labels ) setUv( label, 0 );
		names.needsUpdate = true;

	}

	// (The two faces of a tall sign show one slot: the second follows the first.)
	const twins = new Map();
	labels.forEach( ( label, i ) => { if ( label.twin ) twins.set( labels[ i - 1 ], label ); } );
	const drawn = labels.filter( label => ! label.twin );
	const show = ( label, slot ) => { setUv( label, slot ); label.slot = slot; if ( twins.has( label ) ) setUv( twins.get( label ), slot ); };

	let last = - Infinity, drew = 0, coming = [];
	// Names on the boards nearest `position` (a Vector3 in the scene), looked for a couple of times a
	// second, and drawn a few at a time (all of them the first time).
	function update( position, now = performance.now() ) {

		if ( ! boardMesh ) return;
		const first = last < 0;
		if ( now - last >= 500 ) {

			last = now;
			const near = [];
			for ( const label of drawn ) {

				const d2 = ( label.at[ 0 ] - position.x ) ** 2 + ( label.at[ 1 ] - position.z ) ** 2;
				if ( d2 < reach * reach ) near.push( [ d2, label ] );

			}

			near.sort( ( p, q ) => p[ 0 ] - q[ 0 ] );
			near.length = Math.min( near.length, LAST - FIRST );
			const wanted = new Set( near.map( ( [ , label ] ) => label ) );
			for ( let s = FIRST; s < LAST; s ++ ) if ( slots[ s ] && ! wanted.has( slots[ s ] ) ) {

				show( slots[ s ], 0 );
				slots[ s ] = null;

			}

			coming = near.map( ( [ , label ] ) => label ).filter( label => ! label.slot );

		}

		// (Three, or on a slow device as many as keep up 28 a second.)
		const parts = [], most = first ? Infinity : Math.max( 3, Math.min( 14, Math.ceil( ( now - drew ) * 0.028 ) ) );
		drew = now;
		while ( coming.length && parts.length < most ) {

			const s = slots.indexOf( null, FIRST );
			if ( s < 0 || s >= LAST ) { coming = []; break; }
			const label = coming.shift();
			slots[ s ] = label;
			draw( s, label );
			show( label, s );
			parts.push( [ ( s % COLUMNS ) * SLOT_W, Math.floor( s / COLUMNS ) * SLOT_H, SLOT_W, SLOT_H ].map( v => v * SCALE ) );

		}

		if ( first ) names.needsUpdate = true;
		else sendParts( names, parts );
		settled = true;

	}

	// Whether a spot's right before a shop (no flower bed goes there).
	// (Asked of thousands of spots in one go: each cell in reach is marked beforehand.)
	const cells = new Set(), cell = ( e, n ) => Math.round( e / 5 ) * 65536 + Math.round( n / 5 );
	for ( const { at: [ e, n ], out: [ x, y ] } of fronts ) for ( const o of [ 0, 3 ] ) for ( let i = - 1; i <= 1; i ++ ) for ( let j = - 1; j <= 1; j ++ ) cells.add( cell( e + x * o, n + y * o ) + i * 65536 + j );
	const before = ( e, n ) => cells.has( cell( e, n ) );
	const list = fronts.map( ( { at: spot, out, right, t0, t1, room, kind, door, real, shut } ) => ( { at: spot, out, right, width: t1 - t0, room, kind, door, real, shut } ) );
	if ( place || own ) console.info( 'City Drive: shops', JSON.stringify( { region, asked: shops?.length ?? null, fronts: fronts.length, real: fronts.filter( front => front.real ).length, canopies: canopies.length } ) );
	return {
		// (The signs' picture and the fronts' shapes, let go of: the pictures inside are every shop's.)
		bytes: canvas.width * canvas.height * 4 * 2.3,
		dispose() { names.dispose(); group.traverse( o => o.geometry?.dispose() ); },
		group, update, count: fronts.length, fronts: list, canopies, region, before,
		// Where each one's light falls: the sidewalk a metre and a half before it.
		lights: list.map( ( { at: [ e, n ], out: [ x, y ], width } ) => [ e + x * 1.5, n + y * 1.5, width ] ),
	};

}

// The same a part at a time, for a square set out under a drive (slices.js): New York's, with thousands to place.
export function* shopParts( shops, footprints, at, options ) {

	return FRONT_RULES[ options.place?.region ] ? yield* yorkShops( shops, footprints, at, { ...options, bits: true } ) : buildShops( shops, footprints, at, options );

}
