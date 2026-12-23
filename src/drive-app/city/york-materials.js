import { DoubleSide, MeshStandardMaterial } from 'three';
import { NIGHT } from './lighting.js';
import { blank, ready, roomPictures } from './shop-rooms.js';
import { PICTURES, SIDE, yorkWords } from './york-words.js';

// The three materials New York's shopfronts are drawn with (york-shops.js): what's solid, by a finish
// said at each corner ( york-shapes.js's FINISH ); the signs, two colours and a word or picture off the
// lettering sheet; and the glass, with the room behind it.

const SMALL = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const SCALE = SMALL ? 0.5 : 1;
// Seconds, for the bulbs that run round a theatre's marquee.
export const CLOCK = { value: 0 };

const COLOURS = 'vec3 yorkPaint( vec3 c ) { return pow( c, vec3( 2.2 ) ); }';

export function solidMaterial() {

	const material = new MeshStandardMaterial( { roughness: 0.6, metalness: 0 } );
	material.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.uniforms.yorkClock = CLOCK;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec4 tint;\nattribute vec2 along;\nvarying vec3 vTint;\nvarying float vFinish;\nvarying vec2 vAlong;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvTint = tint.rgb; vFinish = floor( tint.a * 255.0 + 0.5 ); vAlong = along;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform float cityDark, yorkClock;
varying vec3 vTint;
varying float vFinish;
varying highp vec2 vAlong;
float yorkRough, yorkMetal; vec3 yorkGlow;
${ COLOURS }
// A line each \`gap\` metres, \`thick\` wide, gone where it's finer than a pixel.
float yorkLine( highp float at, float gap, float thick, float px ) {
	float d = abs( fract( at / gap + 0.5 ) - 0.5 ) * gap;
	return ( 1.0 - smoothstep( thick * 0.5, thick * 0.5 + px, d ) ) * clamp( 1.6 - px * 2.2 / gap, 0.0, 1.0 );
}` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	vec3 c = yorkPaint( vTint );
	vec2 px = max( fwidth( vAlong ), vec2( 1e-4 ) );
	float f = floor( vFinish + 0.5 ), close = clamp( 1.5 - max( px.x, px.y ) / 0.02, 0.0, 1.0 );
	yorkRough = 0.78; yorkMetal = 0.0; yorkGlow = vec3( 0.0 );
	if ( f < 0.5 ) {}
	else if ( f < 1.5 ) yorkRough = 0.36;
	else if ( f < 2.5 ) { yorkRough = 0.22; yorkMetal = 0.85; }
	else if ( f < 3.5 ) {
		// Cloth over a frame: its seams, and a sag between them.
		float rib = abs( fract( vAlong.x / 1.3 ) - 0.5 ) * 2.0;
		c *= 0.88 + 0.14 * rib * rib - 0.16 * yorkLine( vAlong.x, 1.3, 0.02, px.x );
		yorkRough = 0.9; yorkGlow = c * 0.16;
	}
	else if ( f < 4.5 ) { yorkGlow = c * 1.5; c *= 0.4; }
	else if ( f < 5.5 ) yorkGlow = c * ( 0.12 + 1.3 * cityDark );
	else if ( f < 6.5 ) {
		// Bulbs in rows on dark metal, the lit ones running along; from far off, their glow.
		highp vec2 q = vAlong / 0.16, cell = floor( q );
		float r = length( fract( q ) - 0.5 ), run = mod( cell.x + cell.y - floor( yorkClock * 7.0 ), 4.0 );
		float on = run < 1.5 ? 1.0 : 0.45, fine = clamp( max( px.x, px.y ) / 0.16 * 1.8 - 0.4, 0.0, 1.0 );
		float bulb = mix( ( smoothstep( 0.36, 0.2, r ) + 0.35 * smoothstep( 0.5, 0.3, r ) ) * on, 0.36, fine );
		yorkGlow = c * bulb * mix( 1.5, 2.2, cityDark );
		c = mix( vec3( 0.09, 0.07, 0.05 ), c, bulb );
	}
	else if ( f < 7.5 ) {
		// Glazed tiles, set like bricks.
		float row = floor( vAlong.y / 0.1 );
		float joint = max( yorkLine( vAlong.y, 0.1, 0.006, px.y ), yorkLine( vAlong.x + 0.1 * mod( row, 2.0 ), 0.2, 0.006, px.x ) );
		c = mix( c * ( 0.93 + 0.12 * fract( sin( dot( vec2( floor( vAlong.x / 0.2 + 0.5 * mod( row, 2.0 ) ), row ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) * close ), c * 0.45, joint );
		yorkRough = 0.18;
	}
	else if ( f < 8.5 ) { c *= 1.0 - 0.45 * yorkLine( vAlong.y, 0.075, 0.018, px.y ); yorkRough = 0.45; yorkMetal = 0.3; }
	else if ( f < 9.5 ) {
		c *= 1.0 - 0.35 * max( yorkLine( vAlong.y, 0.62, 0.012, px.y ), yorkLine( vAlong.x, 0.95, 0.012, px.x ) );
		c *= 0.95 + 0.08 * sin( vAlong.x * 7.0 + sin( vAlong.y * 5.0 ) * 2.0 ) * close;
		yorkRough = 0.42;
	}
	else if ( f < 10.5 ) { c *= 0.8 + 0.25 * smoothstep( 0.1, 0.6, abs( fract( vAlong.x / 0.0375 ) - 0.5 ) * 2.0 ) * close + 0.12 * ( 1.0 - close ); yorkRough = 0.5; }
	else if ( f < 11.5 ) {
		float row = floor( vAlong.y / 0.075 );
		float joint = max( yorkLine( vAlong.y, 0.075, 0.011, px.y ), yorkLine( vAlong.x + 0.1 * mod( row, 2.0 ), 0.21, 0.011, px.x ) );
		c *= 0.86 + 0.26 * fract( sin( dot( vec2( floor( vAlong.x / 0.21 + 0.48 * mod( row, 2.0 ) ), row ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) * close + 0.13 * ( 1.0 - close );
		c = mix( c, vec3( 0.42, 0.39, 0.35 ), joint * 0.7 );
		yorkRough = 0.86;
	}
	else {
		// Steel with a pattern pressed in it, worn by feet.
		vec2 q = mat2( 0.707, - 0.707, 0.707, 0.707 ) * vAlong / 0.05;
		c *= 0.8 + 0.4 * step( 0.68, abs( fract( q.x ) - 0.5 ) + abs( fract( q.y ) - 0.5 ) ) * close;
		yorkRough = 0.4; yorkMetal = 0.6;
	}
	diffuseColor.rgb = c;
}` )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = yorkRough;' )
			.replace( '#include <metalnessmap_fragment>', 'float metalnessFactor = yorkMetal;' )
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += yorkGlow;' );

	};
	material.customProgramCacheKey = () => 'york-solid';
	return material;

}

// A sign: `place` its word's or picture's box on the sheet, `at` where on that ( past 0 to 1 there's
// nothing ), the board's colour ( and how it glows ), the paint's ( and which of the three sheets, how it's made ).
export function signMaterial() {

	const material = new MeshStandardMaterial( { roughness: 0.45, metalness: 0, side: DoubleSide } );
	const words = { value: yorkWords().texture };
	material.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.uniforms.yorkWords = words;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec4 place;\nattribute vec4 board;\nattribute vec4 ink;\nattribute vec2 at;\nvarying vec4 vPlace;\nvarying vec4 vBoard;\nvarying vec4 vInk;\nvarying vec2 vAt;' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvPlace = place * 65535.0 / 32.0; vBoard = board; vInk = vec4( ink.rgb, floor( ink.a * 255.0 + 0.5 ) ); vAt = at;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
uniform float cityDark;
uniform sampler2D yorkWords;
varying highp vec4 vPlace;
varying vec4 vBoard, vInk;
varying highp vec2 vAt;
vec3 yorkGlow;
${ COLOURS }` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	float code = floor( vInk.a + 0.5 );
	float picture = step( 15.5, code ); code -= 16.0 * picture;
	float neon = step( 7.5, code ); code -= 8.0 * neon;
	float cut = step( 3.5, code ); code -= 4.0 * cut;
	highp vec2 q = vPlace.xy + vec2( vAt.x, 1.0 - vAt.y ) * vPlace.zw;
	vec2 inside = step( vec2( 0.004 ), vAt ) * step( vAt, vec2( 0.996 ) );
	highp vec2 uv = vec2( q.x, ${ SIDE.toFixed( 1 ) } - q.y ) / ${ SIDE.toFixed( 1 ) };
	vec3 pick = code < 0.5 ? vec3( 1.0, 0.0, 0.0 ) : code < 1.5 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 0.0, 0.0, 1.0 );
	// ( Read with its own slope, so the jump at the slot's edge doesn't blur it. )
	vec2 dx = dFdx( vAt ) * vPlace.zw / ${ SIDE.toFixed( 1 ) }, dy = dFdy( vAt ) * vPlace.zw / ${ SIDE.toFixed( 1 ) };
	float mask = dot( textureGrad( yorkWords, uv, dx, dy ).rgb, pick ) * inside.x * inside.y;
	// Seen close to, its edges are sharpened: the sheet's a little soft there.
	float pixel = max( length( dx ), length( dy ) ) * ${ ( SIDE * SCALE ).toFixed( 1 ) };
	float sharp = clamp( 1.0 - pixel * 1.4, 0.0, 0.72 ) * ( 1.0 - picture );
	mask = smoothstep( sharp * 0.5, 1.0 - sharp * 0.5, mask );
	if ( cut > 0.5 && mask < mix( 0.42, 0.16, clamp( pixel - 1.0, 0.0, 1.0 ) ) ) discard;
	vec3 b = yorkPaint( vBoard.rgb ), i = yorkPaint( vInk.rgb );
	vec3 c = mix( b, i, max( mask, cut ) );
	float glow = vBoard.a;
	yorkGlow = c * ( glow * mix( 0.42, 1.25, cityDark ) + 0.1 * cityDark );
	if ( neon > 0.5 ) {
		float halo = dot( textureLod( yorkWords, uv, 4.0 ).rgb, pick ) * inside.x * inside.y;
		yorkGlow = b * glow * 0.1 + i * ( mask * mix( 1.3, 2.0, cityDark ) + halo * mix( 0.12, 0.4, cityDark ) );
	}
	diffuseColor.rgb = c;
}` )
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += yorkGlow;' );

	};
	material.customProgramCacheKey = () => 'york-sign';
	return material;

}

// The glass and what's behind it, as shops.js's windows, with a height of its own to each front, and:
// a shutter down with scrawls on it, paper stuck up inside, a bank's dark panes, a hall two floors high.
// `shop`: the width between its posts, a number of its own, its room's row ( and 16 for each way it may be:
// york-shapes.js's GLASS ), where its door is; `more`: how high, its sill, its panes' width ( 0 the usual ).
export function glassMaterial() {

	const pictures = roomPictures(), words = { value: yorkWords().texture };
	pictures.value ??= blank;
	const material = new MeshStandardMaterial( { roughness: 0.1, metalness: 0, envMapIntensity: 1.2 } );
	const [ sx, sy, sw, sh ] = PICTURES.scrawl[ 0 ];
	material.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.uniforms.shopRooms = pictures;
		shader.uniforms.shopReady = ready;
		shader.uniforms.yorkWords = words;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec4 shop;
attribute vec4 more;
attribute vec4 tint;
attribute vec2 along;
varying vec4 vShop;
varying vec4 vMore;
varying vec3 vFrame;
varying vec2 vMetres;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vShop = shop; vMore = more; vMetres = along; vFrame = pow( tint.rgb, vec3( 2.2 ) );
vWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying highp vec4 vShop;
varying highp vec4 vMore;
varying vec3 vFrame;
varying highp vec2 vMetres;
varying highp vec3 vWorldPos;
varying highp vec3 vWorldNormal;
uniform float cityDark;
uniform float shopReady;
uniform sampler2D shopRooms, yorkWords;
float shopGlass; vec3 shopRoom; float shopRough;
const float ROOM_WIDE = 5.6, ROOM_DEEP = 5.0;
vec4 shopPicture( float row, float column, highp vec2 q, float lod ) {
	vec2 edge = 0.6 * exp2( lod ) / vec2( ${ ( 512 * SCALE ).toFixed( 1 ) }, ${ ( 256 * SCALE ).toFixed( 1 ) } );
	q = clamp( q, edge, 1.0 - edge );
	return textureLod( shopRooms, vec2( ( column + q.x ) / 4.0, 1.0 - ( row + 1.0 - q.y ) / 8.0 ), lod );
}
float shopAcross( highp float x, float turn ) { highp float t = fract( ( x / ROOM_WIDE + 0.5 ) * 0.5 ) * 2.0; t = 1.0 - abs( 1.0 - t ); return mix( t, 1.0 - t, turn ); }
// The frames of a front at ( u, v ): 1 on metal or wood.
float shopFrame( vec2 at, float width, float door, float high, float sill, float pane, float hall ) {
	float u = at.x, v = at.y, fromDoor = u - door, inDoor = step( abs( fromDoor ), 0.56 );
	float left = door - 0.56, right = width - door - 0.56;
	float run = fromDoor < 0.0 ? left : right, along = fromDoor < 0.0 ? u : u - door - 0.56;
	float panes = max( 1.0, floor( run / pane + 0.5 ) ), cell = run / panes, p = mod( along, cell );
	float bar = 1.0 - smoothstep( 0.026, 0.034, min( p, cell - p ) );
	bar = max( bar, 1.0 - step( 0.06, min( u, width - u ) ) );
	// (A bar over the door's height runs right along where there's more glass above; a tall hall's at its floors.)
	bar = max( bar, step( 2.24, v ) * step( v, 2.31 ) * step( 2.75, high ) * ( 1.0 - hall ) );
	bar = max( bar, hall * step( abs( v - high * 0.5 ), 0.16 ) );
	bar = max( bar, 1.0 - step( 0.06, high - v ) );
	bar = max( bar, 1.0 - step( 0.06, v - sill ) );
	float leaf = max( 1.0 - step( 0.08, 0.56 - abs( fromDoor ) ), max( 1.0 - step( 0.2, v ), step( 2.16, v ) * step( v, 2.31 ) ) );
	leaf = max( leaf, 1.0 - step( 0.06, high - v ) );
	leaf = max( leaf, hall * step( abs( v - high * 0.5 ), 0.16 ) );
	return mix( bar, leaf, inDoor );
}
float shopScrawl( vec2 q, float k ) { return texture2D( yorkWords, vec2( ( ${ sx.toFixed( 1 ) } + ( k + clamp( q.x, 0.01, 0.99 ) ) * ${ sw.toFixed( 1 ) } ) / ${ SIDE.toFixed( 1 ) }, 1.0 - ( ${ sy.toFixed( 1 ) } + ( 1.0 - clamp( q.y, 0.01, 0.99 ) ) * ${ sh.toFixed( 1 ) } ) / ${ SIDE.toFixed( 1 ) } ) ).b * step( abs( q.x - 0.5 ), 0.49 ) * step( abs( q.y - 0.5 ), 0.49 ); }
vec3 shopHue( float t ) { return clamp( abs( fract( t + vec3( 0.0, 0.667, 0.333 ) ) * 6.0 - 3.0 ) - 1.0, 0.0, 1.0 ); }` )
			.replace( '#include <map_fragment>', `
{
	float width = vShop.x, door = vShop.w, high = vMore.x, sill = vMore.y;
	float way = floor( vShop.z / 16.0 + 0.01 ), row = vShop.z - 16.0 * way;
	float bank = step( 2.5, way ) * step( way, 3.5 ), hall = step( 3.5, way ), pane = vMore.z > 0.1 ? vMore.z : 1.5 + 0.7 * bank + 0.35 * hall;
	highp float u = vMetres.x, v = vMetres.y;
	highp vec3 n = normalize( vWorldNormal );
	highp float far = max( 0.1, length( vWorldPos - cameraPosition ) );
	highp vec3 view = ( vWorldPos - cameraPosition ) / far;
	highp vec3 across = normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) );
	highp vec3 dir = vec3( dot( view, across ), view.y, max( 0.02, dot( view, - n ) ) );
	float frame = shopFrame( vec2( u, v ), width, door, high, sill, pane, hall );
	float turned = shopFrame( vec2( u, v ) + dir.xy / dir.z * 0.07, width, door, high, sill, pane, hall ) * ( 1.0 - frame );
	vec3 c = vFrame * mix( 1.0, 0.45, turned );
	shopGlass = 1.0 - max( frame, turned );
	shopRough = 0.04;
	highp vec2 wide = fwidth( vMetres );
	float pixel = max( 1e-5, sqrt( wide.x * wide.y ) * 0.8 );
	shopRoom = vec3( 0.32, 0.27, 0.21 );
	if ( way > 0.5 && way < 1.5 ) {

		// Its shutter down: steel slats, grey or painted, and scrawled on.
		float slat = fract( v / 0.09 );
		float shade = mix( 0.86, mix( 0.6, 1.1, smoothstep( 0.0, 0.8, slat ) ), clamp( 1.4 - pixel / 0.026, 0.0, 1.0 ) );
		float rim = max( 1.0 - step( 0.07, min( u, width - u ) ), step( high - 0.24, v ) );
		vec3 steel = vFrame * ( 0.9 + 0.12 * sin( u * 3.1 + vShop.y ) );
		float own = fract( vShop.y * 0.531 );
		if ( own > 0.22 ) {

			float mark = shopScrawl( vec2( ( u - width * ( 0.38 + 0.24 * own ) ) / min( 4.4, width * 0.92 ) + 0.5, ( v - 0.25 ) / 1.95 ), floor( own * 4.0 ) );
			vec3 fill = mix( vec3( 0.75 ), shopHue( vShop.y * 0.137 ), 0.62 ) * 0.8, edge = own > 0.6 ? vec3( 0.02 ) : vec3( 0.85, 0.86, 0.88 );
			steel = mix( mix( steel, fill, smoothstep( 0.2, 0.4, mark ) * 0.9 ), edge, smoothstep( 0.6, 0.85, mark ) );
			// ( And a quick line or two of one colour, lower down. )
			float line = shopScrawl( vec2( ( u - width * fract( vShop.y * 0.71 ) ) / 1.7 + 0.5, ( v - 0.15 ) / 0.62 ), mod( floor( own * 4.0 ) + 1.0, 4.0 ) );
			steel = mix( steel, vec3( 0.03, 0.03, 0.05 ), smoothstep( 0.6, 0.85, line ) * 0.85 );

		}
		c = mix( steel * shade, vFrame * 0.6, rim );
		shopGlass = 0.0; shopRough = 0.5;

	} else if ( way > 1.5 && way < 2.5 ) {

		// Paper stuck up inside, a sheet at a time, not quite straight.
		float sheet = u + sin( v * 0.9 + vShop.y ) * 0.03;
		float join = 1.0 - smoothstep( 0.008, 0.008 + wide.x, abs( fract( sheet / 0.92 ) - 0.5 ) * 0.92 );
		float tone = 0.88 + 0.2 * fract( sin( floor( sheet / 0.92 + 0.5 ) * 12.9 + vShop.y ) * 437.5 );
		c = mix( vFrame * tone * ( 1.0 - 0.35 * join ) * ( 0.94 + 0.06 * sin( u * 9.0 + v * 4.0 ) ), vec3( 0.045, 0.047, 0.05 ), frame );
		shopGlass = 0.0; shopRough = 0.12;

	} else if ( shopGlass > 0.0 && shopReady > 0.5 ) {

		float seed = fract( vShop.y * 0.617 ), turn = step( 0.5, seed );
		// ( A hall's two floors are two rooms, one over the other. )
		float tall = hall > 0.5 ? high * 0.5 : max( high, 2.7 ), up = hall > 0.5 ? step( tall, v ) : 0.0;
		highp float vv = v - up * tall;
		highp vec3 p = vec3( u - width * 0.5, vv, 0.0 );
		float deep = ROOM_DEEP + 3.0 * hall;
		highp float back = deep / dir.z;
		highp float wall = dir.x > 0.0 ? ( width * 0.5 - p.x ) / max( dir.x, 1e-4 ) : ( width * 0.5 + p.x ) / max( - dir.x, 1e-4 );
		highp float flat_ = dir.y > 0.0 ? ( tall - vv ) / max( dir.y, 1e-4 ) : vv / max( - dir.y, 1e-4 );
		highp float hitAt = min( back, min( wall, flat_ ) );
		highp vec3 hit = p + dir * hitAt;
		float lod = max( 0.0, log2( pixel * ( far + hitAt ) / far * ${ ( 512 / 5.6 * SCALE ).toFixed( 2 ) } ) );
		float dim = row > 0.5 && row < 2.5 ? 0.6 : 1.0;
		vec3 room;
		if ( hitAt == back ) room = shopPicture( row, 0.0, vec2( shopAcross( hit.x + up * 2.3, turn ), hit.y / tall ), lod ).rgb;
		else if ( hitAt == wall ) room = shopPicture( row, 3.0, vec2( hit.z / deep, hit.y / tall ), lod ).rgb * 0.85;
		else if ( dir.y < 0.0 ) room = shopPicture( row, 0.0, vec2( shopAcross( hit.x, turn ), 0.02 ), 3.0 ).rgb * mix( 0.95, 0.7, hit.z / deep );
		else {

			vec2 lamp = abs( fract( vec2( hit.x / 1.7 + 0.5, hit.z / 1.6 ) ) - 0.5 ) * vec2( 1.7, 1.6 );
			float on = smoothstep( 0.04, 0.0, max( lamp.x - 0.5, lamp.y - 0.12 ) );
			room = mix( vec3( 0.62, 0.6, 0.56 ) * dim * dim, vec3( 2.2, 2.0, 1.7 ) * dim, on );

		}
		${ SMALL ? '' : `highp float midAt = deep * 0.5 / dir.z;
		if ( midAt < hitAt ) {

			highp vec3 m = p + dir * midAt;
			vec4 thing = shopPicture( row, 1.0, vec2( shopAcross( m.x + seed + up, turn ), m.y / tall ), max( 0.0, log2( pixel * ( far + midAt ) / far * ${ ( 512 / 5.6 * SCALE ).toFixed( 2 ) } ) ) );
			room = mix( room, thing.rgb, thing.a );

		}` }
		highp float frontAt = 0.45 / dir.z;
		if ( frontAt < hitAt ) {

			highp vec3 w = p + dir * frontAt;
			vec4 thing = shopPicture( row, 2.0, vec2( shopAcross( w.x + up * 1.4, turn ), w.y / min( tall, 3.0 ) ), max( 0.0, log2( pixel * ( far + frontAt ) / far * ${ ( 512 / 5.6 * SCALE ).toFixed( 2 ) } ) ) );
			thing.a *= max( up, smoothstep( 0.45, 0.6, abs( w.x + width * 0.5 - door ) ) ) * step( w.y, 3.0 );
			room = mix( room, thing.rgb, thing.a );

		}
		shopRoom = room * mix( 0.8, 1.15, fract( vShop.y * 0.377 ) ) * mix( vec3( 1.04, 1.0, 0.93 ), vec3( 0.98, 1.0, 1.02 ), fract( vShop.y * 0.731 ) );
		shopRoom *= mix( mix( 1.0, 0.34, bank ), 1.5, hall );

	}
	diffuseColor.rgb = mix( c, shopRoom * 0.1, shopGlass );
}` )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = mix( max( shopRough, 0.3 ), 0.04, shopGlass );' )
			.replace( '#include <metalnessmap_fragment>', 'float metalnessFactor = 0.0;' )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += shopRoom * shopGlass * mix( 0.62, 1.15, cityDark );` );

	};
	material.customProgramCacheKey = () => 'york-glass';
	return material;

}
