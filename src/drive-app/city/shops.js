import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector2 } from 'three';
import { NIGHT } from './lighting.js';
import { SURFACE_GLSL } from './surface.js';

// Shopfronts at street level: each named shop, cafe, restaurant or bar in OpenStreetMap
// (scripts/make-shops.py, <city>.shops.json) gets, on the wall of its building nearest to it, a lit
// shop window you can see into, a sign board with its name, and (most of them) an awning. All the
// windows are one mesh, the boards another and the awnings a third. The boards' names are drawn on
// one canvas, a slot a sign, for the signs nearest the camera only (update), so thousands of shops
// cost one 2048 px texture.

const BOARD_SLOTS = 128; // 4 across by 32 down, 512 by 64 px each; slot 0 is a blank board.
const SLOT_W = 512, SLOT_H = 64;
const SHOP_H = 2.85; // the top of the window, metres above the pavement
const BOARD = [ 2.92, 3.5 ];
const AWNING = { top: 2.86, low: 2.32, out: 1.35, drop: 0.22 };
const MAX_WIDTH = 6.4;
// What a kind of shop looks like: board colour, lettering, awning colours to pick from.
const LOOKS = {
	cafe: { board: '#1f3a2f', text: '#f3ead7', awnings: [ '#2f5d46', '#7a2e2a', '#1e2b3a' ] },
	food: { board: '#3a1d1a', text: '#f6e7c8', awnings: [ '#a1312b', '#c76a1e', '#2f5d46', '#7a2e2a' ] },
	bar: { board: '#141414', text: '#e9c46a', awnings: [ '#1c1c1c', '#4a1f2e' ] },
	shop: { board: '#1d2633', text: '#ffffff', awnings: [ '#244a6b', '#3b3b3b', '#7a6a4f', '#2f5d46', '#8c2f39' ] },
	health: { board: '#f4f6f6', text: '#1d6b52', awnings: [] },
	bank: { board: '#16325c', text: '#ffffff', awnings: [] },
	other: { board: '#222222', text: '#ffffff', awnings: [ '#3b3b3b' ] },
};

// How a shop's sign is done, picked per shop so a street isn't one sign repeated: the lettering's
// face, a board (dark, light, coloured, framed) or letters straight on the wall, and the board's
// length (the window's width, or shorter and centred).
const FONTS = [
	'600 SIZEpx Georgia, "Times New Roman", serif',
	'700 SIZEpx "Helvetica Neue", Arial, sans-serif',
	'800 SIZEpx "Arial Narrow", "Roboto Condensed", Arial, sans-serif',
	'400 SIZEpx "Brush Script MT", "Segoe Script", cursive',
	'700 SIZEpx "Courier New", monospace',
	'italic 700 SIZEpx Georgia, serif',
	'300 SIZEpx "Helvetica Neue", Arial, sans-serif',
];
const BOARDS = [ '#16202b', '#1f3a2f', '#3a1d1a', '#111111', '#f2efe8', '#e7d9b8', '#6b1f24', '#20405f', '#2b2b2b', '#efe6d2', '#0f5257', '#d9482b', '#f6c344', '#3e2a5c' ];
const INKS = { dark: [ '#ffffff', '#f3ead7', '#e9c46a', '#f6d8a8', '#bfe3d9' ], light: [ '#1d1d1d', '#1d6b52', '#7a1f1f', '#16325c', '#3b2a1a' ] };

function signStyle( n, kind ) {

	const r = k => hash( n * 31 + k );
	const health = kind === 'health' || kind === 'bank';
	const board = health && r( 1 ) < 0.6 ? LOOKS[ kind ].board : BOARDS[ Math.floor( r( 2 ) * BOARDS.length ) ];
	const light = parseInt( board.slice( 1 ), 16 ) % 256 > 150 && parseInt( board.slice( 1, 3 ), 16 ) > 150;
	const inks = INKS[ light ? 'light' : 'dark' ];
	return {
		board,
		ink: inks[ Math.floor( r( 3 ) * inks.length ) ],
		font: FONTS[ Math.floor( r( 4 ) * FONTS.length ) ],
		upper: r( 5 ) < 0.6,
		frame: r( 6 ) < 0.45,
		// Letters on the wall itself, no board (a quarter of shops).
		bare: ! health && r( 7 ) < 0.25,
		// A board shorter than the window, centred.
		short: r( 8 ) < 0.35 ? 0.55 + r( 9 ) * 0.25 : 1,
	};

}

export async function loadShops( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.shops.json' ) );
		return res.ok ? await res.json() : [];

	} catch {

		return [];

	}

}

function hash( n ) {

	n = Math.imul( n ^ ( n >>> 16 ), 0x45d9f3b );
	n = Math.imul( n ^ ( n >>> 16 ), 0x45d9f3b );
	return ( ( n ^ ( n >>> 16 ) ) >>> 0 ) / 4294967296;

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
	shops.forEach( ( [ x10, y10, name, kind ], n ) => {

		q.set( x10 / 10, y10 / 10 );
		let best = null;
		for ( const i of grid.get( key( q.x, q.y ) ) ?? [] ) {

			const f = footprints[ i ];
			if ( f.top - f.foot < 3.6 ) continue;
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
		const width = Math.min( MAX_WIDTH, best.length - 0.5, 3.6 + hash( n ) * 3 );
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
		fronts.push( { f, j: best.j, t0, t1: t0 + width, name, kind: LOOKS[ kind ] ? kind : 'other', n } );

	} );
	return fronts;

}

class Quads {

	constructor() {

		this.position = []; this.normal = []; this.uv = []; this.colour = []; this.extra = [];

	}

	// Corners in order (bottom left, bottom right, top right, top left as seen from the front).
	quad( corners, normal, uvs, colour = [ 1, 1, 1 ], extra = [ 0, 0, 0, 0 ] ) {

		for ( const i of [ 0, 1, 2, 0, 2, 3 ] ) {

			this.position.push( ...corners[ i ] );
			this.normal.push( ...normal );
			this.uv.push( ...uvs[ i ] );
			this.colour.push( ...colour );
			this.extra.push( ...extra );

		}

	}

	tri( corners, normal, colour ) {

		for ( const c of corners ) {

			this.position.push( ...c ); this.normal.push( ...normal ); this.uv.push( 0, 0 ); this.colour.push( ...colour ); this.extra.push( 0, 0, 0, 0 );

		}

	}

	mesh( material, name ) {

		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Float32Array( this.normal ), 3 ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		geometry.setAttribute( 'color', new BufferAttribute( new Float32Array( this.colour ), 3 ) );
		geometry.setAttribute( 'shop', new BufferAttribute( new Float32Array( this.extra ), 4 ) );
		geometry.computeBoundingSphere();
		return Object.assign( new Mesh( geometry, material ), { name } );

	}

}

// The shop windows: frames, a dark panel below, and through the glass a lit room, deeper than a
// flat's (interior mapping, as surface.js's roomColour), seen from where the camera is.
function windowMaterial() {

	const material = new MeshStandardMaterial( { roughness: 0.1, metalness: 0.0, envMapIntensity: 1 } );
	material.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
attribute vec4 shop;
varying vec4 vShop;
varying vec2 vMetres;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;` )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vShop = shop; vMetres = uv;
vWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec4 vShop;
varying vec2 vMetres;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
uniform float cityDark;
${ SURFACE_GLSL }
float shopGlass; vec3 shopRoom;` )
			.replace( '#include <map_fragment>', `
{
	float width = vShop.x;
	float u = vMetres.x, v = vMetres.y;
	// Mullions: the window in panes about 1.6 m wide, a door at one end, a transom near the top.
	float panes = max( 1.0, floor( width / 1.6 + 0.5 ) );
	float pane = fract( u / width * panes );
	float edge = min( pane, 1.0 - pane ) * width / panes;
	float frame = 1.0 - step( 0.05, edge );
	frame = max( frame, 1.0 - step( 0.07, min( u, width - u ) ) );
	frame = max( frame, step( 2.22, v ) * step( v, 2.3 ) );
	frame = max( frame, 1.0 - step( 0.06, SHOP_TOP - v ) );
	float sill = 1.0 - step( 0.45, v );
	vec3 frameColour = vShop.w > 0.5 ? vec3( 0.06 ) : vec3( 0.16, 0.13, 0.1 );
	shopGlass = ( 1.0 - frame ) * ( 1.0 - sill );
	vec3 n = normalize( vWorldNormal );
	vec3 view = normalize( vWorldPos - cameraPosition );
	vec3 across = normalize( cross( vec3( 0.0, 1.0, 0.0 ), n ) + 1e-5 );
	vec3 dir = vec3( dot( view, across ) / 2.4, view.y / 2.4, dot( view, - n ) / 5.0 );
	vec2 room = vec2( u / 2.4, ( v - 0.45 ) / 2.4 );
	shopRoom = roomColour( fract( room ), dir, floor( room ) + floor( vShop.y + 0.5 ) * 7.31 );
	vec3 c = mix( frameColour, vec3( 0.12, 0.12, 0.13 ), sill );
	diffuseColor.rgb = mix( c, shopRoom * 0.12, shopGlass );
}` )
			.replace( '#include <roughnessmap_fragment>', `float roughnessFactor = mix( 0.6, 0.05, shopGlass );` )
			.replace( '#include <metalnessmap_fragment>', `float metalnessFactor = 0.25 * shopGlass;` )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
	float facing = abs( dot( normalize( vWorldPos - cameraPosition ), normalize( vWorldNormal ) ) );
	float fade = 1.0 - smoothstep( 80.0, 200.0, length( vWorldPos - cameraPosition ) );
	totalEmissiveRadiance += shopRoom * shopGlass * mix( 0.25, 0.75, facing ) * mix( 0.5, 1.0, fade ) * vec3( 1.05, 1.0, 0.9 ) * ( 1.0 + 0.9 * cityDark );
}` )
			.replaceAll( 'SHOP_TOP', SHOP_H.toFixed( 2 ) );

	};

	material.customProgramCacheKey = () => 'shopwindow2';
	return material;

}

// small: a phone: the names drawn at half the size (a quarter of the picture to keep and to send to
// the graphics card each time one changes) and on the nearer shops only.
export function buildShops( shops, footprints, at, { small = false } = {} ) {


	const group = new Group();
	group.name = 'shops';
	const fronts = placeShops( shops, footprints );
	const glass = new Quads(), boards = new Quads(), awnings = new Quads();
	const awningColour = new Color(), boardColour = new Color();
	// Scene corners from (east, north, up).
	const P = ( e, n, y ) => [ - e, y, n ];
	for ( const front of fronts ) {

		const { f, j, t0, t1, kind, n } = front;
		const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ];
		const d = b.clone().sub( a ).normalize();
		const out = f.ccw ? new Vector2( d.y, - d.x ) : new Vector2( - d.y, d.x );
		// Seen from outside, left to right runs along `right`.
		const right = new Vector2( - out.y, out.x );
		const flip = right.dot( d ) < 0;
		const w0 = a.clone().addScaledVector( d, flip ? t1 : t0 ), w1 = a.clone().addScaledVector( d, flip ? t0 : t1 );
		const middle = w0.clone().add( w1 ).multiplyScalar( 0.5 );
		const g = Math.max( at( middle.x, middle.y ), f.foot );
		const width = t1 - t0;
		const normal = [ - out.x, 0, out.y ];
		const at2 = ( w, off, y ) => P( w.x + out.x * off, w.y + out.y * off, g + y );
		const look = LOOKS[ kind ];
		const dark = hash( n * 7 + 1 ) < 0.5 ? 1 : 0;
		// The window, from the pavement to the board.
		glass.quad( [ at2( w0, 0.05, 0 ), at2( w1, 0.05, 0 ), at2( w1, 0.05, SHOP_H ), at2( w0, 0.05, SHOP_H ) ], normal,
			[ [ 0, 0 ], [ width, 0 ], [ width, SHOP_H ], [ 0, SHOP_H ] ], [ 1, 1, 1 ], [ width, n % 997, 0, dark ] );
		// The board, a little wider than the window, standing out from the wall; its name is drawn
		// in later (update) as a slot of the canvas.
		const style = front.style = signStyle( n, kind );
		const boardWidth = front.boardWidth = ( width + 0.24 ) * style.short;
		const middleW = w0.clone().add( w1 ).multiplyScalar( 0.5 );
		const b0 = middleW.clone().addScaledVector( right, - boardWidth / 2 ), b1 = middleW.clone().addScaledVector( right, boardWidth / 2 );
		const stand = style.bare ? 0.03 : 0.14;
		const face = [ at2( b0, stand, BOARD[ 0 ] ), at2( b1, stand, BOARD[ 0 ] ), at2( b1, stand, BOARD[ 1 ] ), at2( b0, stand, BOARD[ 1 ] ) ];
		front.board = boards.position.length / 3;
		boards.quad( face, normal, [ [ 0, 0 ], [ 0, 0 ], [ 0, 0 ], [ 0, 0 ] ], [ 1, 1, 1 ], [ boardWidth, 0, 0, 0 ] );
		if ( ! style.bare ) {

			// Its top and bottom edges, in its own colour a shade darker (a solid bit of slot 0).
			const edge = boardColour.set( style.board ).multiplyScalar( 0.7 ).toArray(), blank = [ [ 0.002, 0.999 ], [ 0.002, 0.999 ], [ 0.002, 0.999 ], [ 0.002, 0.999 ] ];
			boards.quad( [ at2( b0, 0.0, BOARD[ 1 ] ), at2( b1, 0.0, BOARD[ 1 ] ), at2( b1, 0.14, BOARD[ 1 ] ), at2( b0, 0.14, BOARD[ 1 ] ) ], [ 0, 1, 0 ], blank, edge );
			boards.quad( [ at2( b0, 0.0, BOARD[ 0 ] ), at2( b1, 0.0, BOARD[ 0 ] ), at2( b1, 0.14, BOARD[ 0 ] ), at2( b0, 0.14, BOARD[ 0 ] ) ], [ 0, - 1, 0 ], blank, edge );

		}
		// An awning over most shops' windows (not banks' or pharmacies').
		if ( look.awnings.length && hash( n * 13 + 5 ) < 0.72 ) {

			awningColour.set( look.awnings[ Math.floor( hash( n * 3 + 2 ) * look.awnings.length ) ] );
			const c = awningColour.toArray(), shade = awningColour.clone().multiplyScalar( 0.78 ).toArray();
			const { top, low, out: reach, drop } = AWNING;
			const sloped = [ at2( w0, reach, low ), at2( w1, reach, low ), at2( w1, 0.16, top ), at2( w0, 0.16, top ) ];
			awnings.quad( sloped, [ normal[ 0 ] * 0.4, 0.9, normal[ 2 ] * 0.4 ], [ [ 0, 0 ], [ width, 0 ], [ width, 1 ], [ 0, 1 ] ], c );
			awnings.quad( [ at2( w0, reach, low - drop ), at2( w1, reach, low - drop ), at2( w1, reach, low ), at2( w0, reach, low ) ], normal, [ [ 0, 0 ], [ width, 0 ], [ width, 1 ], [ 0, 1 ] ], shade );
			awnings.tri( [ at2( w0, 0.16, top ), at2( w0, reach, low ), at2( w0, reach, low - drop ) ], [ right.x, 0, - right.y ], shade );
			awnings.tri( [ at2( w1, 0.16, top ), at2( w1, reach, low - drop ), at2( w1, reach, low ) ], [ - right.x, 0, right.y ], shade );

		}

	}

	// The names' canvas.
	const canvas = document.createElement( 'canvas' );
	const share = small ? 0.5 : 1, reach = small ? 130 : 220;
	canvas.width = SLOT_W * 4 * share;
	canvas.height = SLOT_H * ( BOARD_SLOTS / 4 ) * share;
	const ctx = canvas.getContext( '2d' );
	ctx.scale( share, share );
	const names = new CanvasTexture( canvas );
	names.colorSpace = SRGBColorSpace;
	names.anisotropy = 8;
	names.minFilter = LinearMipmapLinearFilter;
	const boardMat = new MeshStandardMaterial( { map: names, roughness: 0.55, metalness: 0.05, vertexColors: true, side: DoubleSide, alphaTest: 0.4 } );
	// (Lit after dark, as most shop signs are: their own colours, glowing.)
	boardMat.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nuniform float cityDark;' )
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * cityDark * 0.85;' );

	};
	boardMat.customProgramCacheKey = () => 'shopsign-lit';
	const awningMat = new MeshStandardMaterial( { roughness: 0.92, metalness: 0, vertexColors: true, side: DoubleSide } );
	if ( fronts.length ) {

		group.add( glass.mesh( windowMaterial(), 'shop windows' ) );
		group.add( boards.mesh( boardMat, 'shop signs' ) );
		if ( awnings.position.length ) group.add( awnings.mesh( awningMat, 'awnings' ) );

	}

	const boardMesh = group.getObjectByName( 'shop signs' );
	const slots = new Array( BOARD_SLOTS ).fill( null ); // slot -> front
	const centres = fronts.map( front => {

		const { f, j, t0, t1 } = front;
		const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ];
		const m = a.clone().lerp( b, ( t0 + t1 ) / 2 / a.distanceTo( b ) );
		return [ - m.x, m.y ];

	} );

	function draw( slot, front ) {

		const x = ( slot % 4 ) * SLOT_W, y = Math.floor( slot / 4 ) * SLOT_H;
		const style = front?.style ?? { board: '#ffffff', ink: '#000', font: FONTS[ 0 ], upper: true, frame: false, bare: false };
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

		if ( front ) {

			// The board's shape isn't the slot's: draw the name squeezed so it reads right on it.
			const boardWidth = front.boardWidth;
			const stretch = ( SLOT_W / SLOT_H ) / ( boardWidth / ( BOARD[ 1 ] - BOARD[ 0 ] ) );
			ctx.beginPath();
			ctx.rect( x, y, SLOT_W, SLOT_H );
			ctx.clip();
			ctx.translate( x + SLOT_W / 2, y + SLOT_H / 2 + 2 );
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
			let size = 38;
			const label = style.upper ? front.name.toUpperCase() : front.name;
			do {

				ctx.font = style.font.replace( 'SIZE', size );
				size -= 2;

			} while ( size > 14 && ctx.measureText( label ).width * stretch > SLOT_W - 40 );
			ctx.fillText( label, 0, 0 );

		}

		ctx.restore();

	}

	// Slot 0 is plain white, slot 1 clear: a board too far off for its name is its own colour
	// (white times the board's colour), letters on a wall nothing.
	const tint = new Color();
	function setUv( front, slot ) {

		if ( slot === 0 && front.style.bare ) slot = 1;
		const colour = boardMesh.geometry.attributes.color;
		tint.set( slot > 1 ? '#ffffff' : front.style.board );
		for ( let k = 0; k < 6; k ++ ) colour.setXYZ( front.board + k, tint.r, tint.g, tint.b );
		colour.needsUpdate = true;
		const uv = boardMesh.geometry.attributes.uv;
		const x0 = ( slot % 4 ) / 4, x1 = x0 + 1 / 4;
		const rows = BOARD_SLOTS / 4;
		const y1 = 1 - Math.floor( slot / 4 ) / rows, y0 = y1 - 1 / rows;
		const inset = 0.5 / canvas.width;
		const corners = [ [ x0 + inset, y0 ], [ x1 - inset, y0 ], [ x1 - inset, y1 ], [ x0 + inset, y1 ] ];
		[ 0, 1, 2, 0, 2, 3 ].forEach( ( c, k ) => uv.setXY( front.board + k, ...corners[ c ] ) );
		uv.needsUpdate = true;

	}

	ctx.fillStyle = '#ffffff';
	ctx.fillRect( 0, 0, SLOT_W, SLOT_H );
	for ( const front of fronts ) if ( boardMesh ) setUv( front, 0 );
	names.needsUpdate = true;

	let last = - Infinity;
	// Names on the boards nearest `position` (a Vector3 in the scene), checked a couple of times a
	// second.
	function update( position, now = performance.now() ) {

		if ( ! boardMesh || now - last < 500 ) return;
		last = now;
		const near = centres.map( ( [ x, z ], i ) => [ ( x - position.x ) ** 2 + ( z - position.z ) ** 2, i ] )
			.filter( ( [ d2 ] ) => d2 < reach * reach ).sort( ( p, q ) => p[ 0 ] - q[ 0 ] ).slice( 0, BOARD_SLOTS - 2 ).map( ( [ , i ] ) => fronts[ i ] );
		const wanted = new Set( near );
		let changed = false;
		for ( let s = 2; s < BOARD_SLOTS; s ++ ) {

			if ( slots[ s ] && ! wanted.has( slots[ s ] ) ) {

				setUv( slots[ s ], 0 );
				slots[ s ].slot = 0;
				slots[ s ] = null;

			}

		}

		for ( const front of near ) {

			if ( front.slot ) continue;
			const s = slots.indexOf( null, 2 );
			if ( s < 0 ) break;
			slots[ s ] = front;
			front.slot = s;
			draw( s, front );
			setUv( front, s );
			changed = true;

		}

		if ( changed ) names.needsUpdate = true;

	}

	return { group, update, count: fronts.length, lights: fronts.map( ( { f, j, t0, t1 }, i ) => {

		// Where each one's light falls: the sidewalk a metre and a half before it.
		const a = f.p[ j ], b = f.p[ ( j + 1 ) % f.p.length ], d = b.clone().sub( a ).normalize();
		const out = f.ccw ? [ d.y, - d.x ] : [ - d.y, d.x ];
		return [ - centres[ i ][ 0 ] + out[ 0 ] * 1.5, centres[ i ][ 1 ] + out[ 1 ] * 1.5, t1 - t0 ];

	} ) };

}
