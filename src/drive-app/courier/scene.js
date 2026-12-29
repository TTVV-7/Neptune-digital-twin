// The courier race's few blocks in 3D (three.js), made of City Drive's own things: its cars (fleet.js), its trees
// (foliage.js) and its cyclist (cyclists.js), so it looks like the city it loads in front of. The streets and buildings
// are a few meshes of the course's own. The world's x is east and its z south; a heading is radians clockwise from north.
import { ACESFilmicToneMapping, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Fog, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, Scene, ShaderMaterial, ShapeUtils, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer } from 'three';
import { bicycle, paints } from '../city/cyclists.js';
import { fleetPaint, loadFleet } from '../city/fleet.js';
import { loadFoliage, Planting } from '../city/foliage.js';
import { updateWind } from '../city/wind.js';
import { createRoute, lightAt } from './sim.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

const HORIZON = 0xcfdfee, ZENITH = 0x4f8ac9, LIT = { green: 0x35ff7a, amber: 0xffb020, red: 0xff2a2a }, SUN = new Vector3( 0.45, 0.8, 0.35 ).normalize();

// Flat shapes gathered into one mesh.
function gatherer() {

	const position = [], colour = [], uv = [];
	const c = new Color();
	return {
		// a, b, c: [ x, y, z ]; t: their places on the picture, when there's one
		tri( a, b, d, hex, t ) {

			c.set( hex );
			position.push( ...a, ...b, ...d );
			for ( let i = 0; i < 3; i ++ ) colour.push( c.r, c.g, c.b );
			uv.push( ...( t ?? [ 0, 0, 0, 0, 0, 0 ] ) );

		},
		mesh( material ) {

			const geometry = new BufferGeometry();
			for ( const [ name, list, size ] of [ [ 'position', position, 3 ], [ 'color', colour, 3 ], [ 'uv', uv, 2 ] ] ) geometry.setAttribute( name, new BufferAttribute( new Float32Array( list ), size ) );
			geometry.computeVertexNormals();
			return new Mesh( geometry, material );

		},
	};

}

// A street as a flat strip `wide` across, `y` up, with round ends to close its joins.
function strip( to, p, wide, y, hex, round = true ) {

	const half = wide / 2;
	for ( let i = 0; i + 3 < p.length; i += 2 ) {

		const ax = p[ i ], az = - p[ i + 1 ], bx = p[ i + 2 ], bz = - p[ i + 3 ], long = Math.hypot( bx - ax, bz - az ) || 1;
		const nx = - ( bz - az ) / long * half, nz = ( bx - ax ) / long * half;
		to.tri( [ ax + nx, y, az + nz ], [ bx + nx, y, bz + nz ], [ bx - nx, y, bz - nz ], hex );
		to.tri( [ ax + nx, y, az + nz ], [ bx - nx, y, bz - nz ], [ ax - nx, y, az - nz ], hex );

	}
	for ( let i = 0; round && i < p.length; i += 2 ) for ( let k = 0; k < 8; k ++ ) {

		const a = k * Math.PI / 4, b = ( k + 1 ) * Math.PI / 4, x = p[ i ], z = - p[ i + 1 ];
		to.tri( [ x, y, z ], [ x + Math.cos( b ) * half, y, z + Math.sin( b ) * half ], [ x + Math.cos( a ) * half, y, z + Math.sin( a ) * half ], hex );

	}

}

// A picture drawn on a canvas, repeating.
function picture( w, h, draw ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = w; canvas.height = h;
	draw( canvas.getContext( '2d' ), w, h );
	const texture = new CanvasTexture( canvas );
	texture.wrapS = texture.wrapT = RepeatWrapping;
	texture.colorSpace = SRGBColorSpace;
	texture.minFilter = LinearMipmapLinearFilter;
	texture.anisotropy = 4;
	return texture;

}

// The same numbers every time, for speckle.
const speckled = ( g, w, h, count, dark, light ) => {

	for ( let i = 0; i < count; i ++ ) {

		const x = ( Math.sin( i * 12.9898 ) * 43758.5453 % 1 + 1 ) % 1, y = ( Math.sin( i * 78.233 ) * 24634.6345 % 1 + 1 ) % 1;
		g.fillStyle = i % 2 ? dark : light;
		g.fillRect( x * w, y * h, 2, 2 );

	}

};

// Glass with the sky in it, darker lower down.
const pane = ( g, x, y, w, h ) => {

	const sky = g.createLinearGradient( x, y, x + w * 0.4, y + h );
	sky.addColorStop( 0, '#cfe3f3' ); sky.addColorStop( 0.45, '#7d9ab5' ); sky.addColorStop( 1, '#4f6a83' );
	g.fillStyle = sky; g.fillRect( x, y, w, h );

};

// One floor, one bay, of four kinds of wall: white where the building's own colour shows.
const WALLS = [
	// brick, sash windows with sills
	( g, w, h ) => {

		g.fillStyle = '#f4f1ee'; g.fillRect( 0, 0, w, h );
		g.strokeStyle = 'rgba(70,40,30,0.22)'; g.lineWidth = 1;
		for ( let y = 0, row = 0; y < h; y += 8, row ++ ) { g.beginPath(); g.moveTo( 0, y ); g.lineTo( w, y ); g.stroke(); for ( let x = row % 2 * 8; x < w; x += 16 ) { g.beginPath(); g.moveTo( x, y ); g.lineTo( x, y + 8 ); g.stroke(); } }
		for ( const x of [ 16, 76 ] ) { g.fillStyle = '#d9d2c8'; g.fillRect( x - 4, 20, 44, 8 ); g.fillRect( x - 4, 98, 44, 7 ); g.fillStyle = '#3a3330'; g.fillRect( x, 28, 36, 70 ); pane( g, x + 3, 31, 30, 64 ); g.fillStyle = '#e8e4dc'; g.fillRect( x, 61, 36, 3 ); g.fillRect( x + 17, 31, 2, 64 ); }

	},
	// glass tower: mullions and a spandrel
	( g, w, h ) => {

		pane( g, 0, 0, w, h );
		g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect( 0, h - 20, w, 20 ); g.fillRect( 0, h - 24, w, 2 );
		g.fillStyle = 'rgba(230,240,248,0.8)'; for ( let x = 0; x < w; x += 32 ) g.fillRect( x, 0, 2, h );

	},
	// concrete, ribbon windows
	( g, w, h ) => {

		g.fillStyle = '#eceae5'; g.fillRect( 0, 0, w, h ); speckled( g, w, h, 300, 'rgba(0,0,0,0.07)', 'rgba(255,255,255,0.5)' );
		g.fillStyle = '#4a4f55'; g.fillRect( 0, 30, w, 62 ); pane( g, 0, 34, w, 54 );
		g.fillStyle = '#c9cdd0'; for ( let x = 0; x < w; x += 42 ) g.fillRect( x, 30, 3, 62 );
		g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect( 0, 92, w, 4 );

	},
	// stucco flats with balconies
	( g, w, h ) => {

		g.fillStyle = '#f7f5f0'; g.fillRect( 0, 0, w, h ); speckled( g, w, h, 240, 'rgba(0,0,0,0.05)', 'rgba(255,255,255,0.6)' );
		g.fillStyle = '#394450'; g.fillRect( 14, 22, 70, 82 ); pane( g, 17, 25, 30, 76 ); pane( g, 51, 25, 30, 76 ); pane( g, 100, 36, 18, 44 );
		g.fillStyle = 'rgba(40,52,64,0.85)'; g.fillRect( 8, 80, 82, 3 ); for ( let x = 10; x < 90; x += 7 ) g.fillRect( x, 80, 2, 24 );
		g.fillStyle = '#cfc8bb'; g.fillRect( 4, 104, 90, 8 );

	},
];

// The street floor: shop windows, doors, awnings and signs, or a plain way in (eight bays of 4.4 m to the picture).
function shops() {

	return picture( 1024, 128, ( g, w, h ) => {

		g.fillStyle = '#d9d4cc'; g.fillRect( 0, 0, w, h );
		const fronts = [ [ '#7c2d22', 'CAFE', true ], [ '#8d8a83', '', false ], [ '#1f4d3a', 'BOOKS', false ], [ '#26324a', 'CYCLES', true ], [ '#77736b', '', false ], [ '#8a5a17', 'NOODLES', true ], [ '#41444a', 'GALLERY', false ], [ '#5b2a4e', 'FLOWERS', true ] ];
		fronts.forEach( ( [ colour, word, awning ], i ) => {

			const x = i * 128;
			g.fillStyle = '#2b2d30'; g.fillRect( x + 8, 42, 112, 86 );
			const glass = g.createLinearGradient( 0, 46, 0, 128 ); glass.addColorStop( 0, '#b9d0e0' ); glass.addColorStop( 0.4, '#5d707d' ); glass.addColorStop( 1, '#8a7652' );
			g.fillStyle = glass; g.fillRect( x + 12, 46, word ? 68 : 104, 74 );
			if ( word ) g.fillRect( x + 86, 46, 30, 82 ); else { g.fillStyle = '#2b2d30'; for ( let k = 1; k < 4; k ++ ) g.fillRect( x + 12 + k * 26, 46, 3, 74 ); }
			if ( ! word ) return;
			g.fillStyle = colour; g.fillRect( x + 14, 16, 100, 20 );
			if ( awning ) for ( let k = 0; k < 8; k ++ ) { g.fillStyle = k % 2 ? colour : '#efe8da'; g.fillRect( x + 8 + k * 14, 40, 14, 12 ); }
			g.fillStyle = '#fff7e8'; g.font = '700 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText( word, x + 64, 27 );

		} );
		g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect( 0, 122, w, 6 );

	} );

}

function label( text, colour ) {

	const canvas = document.createElement( 'canvas' );
	canvas.width = 256; canvas.height = 64;
	const g = canvas.getContext( '2d' );
	g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
	g.lineWidth = 7; g.strokeStyle = '#071018'; g.strokeText( text, 128, 32, 250 );
	g.fillStyle = colour; g.fillText( text, 128, 32, 250 );
	const texture = new CanvasTexture( canvas );
	texture.colorSpace = SRGBColorSpace;
	const sprite = new Sprite( new SpriteMaterial( { map: texture, depthTest: false, transparent: true } ) );
	sprite.scale.set( 2.2, 0.55, 1 );
	sprite.renderOrder = 5;
	return sprite;

}

const box = ( w, h, d, colour, x = 0, y = 0, z = 0, material = null ) => {

	const mesh = new Mesh( new BoxGeometry( w, h, d ), material ?? new MeshLambertMaterial( { color: colour } ) );
	mesh.position.set( x, y, z );
	return mesh;

};

const inside = ( x, y, p ) => {

	let yes = false;
	for ( let i = 0, j = p.length - 2; i < p.length; j = i, i += 2 ) if ( p[ i + 1 ] > y !== p[ j + 1 ] > y && x < ( p[ j ] - p[ i ] ) * ( y - p[ i + 1 ] ) / ( p[ j + 1 ] - p[ i + 1 ] ) + p[ i ] ) yes = ! yes;
	return yes;

};
const toStreet = ( x, y, p ) => {

	let best = Infinity;
	for ( let i = 0; i + 3 < p.length; i += 2 ) {

		const dx = p[ i + 2 ] - p[ i ], dy = p[ i + 3 ] - p[ i + 1 ], t = Math.max( 0, Math.min( 1, ( ( x - p[ i ] ) * dx + ( y - p[ i + 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		best = Math.min( best, Math.hypot( x - p[ i ] - dx * t, y - p[ i + 1 ] - dy * t ) );

	}
	return best;

};

// Where street trees and lamps go: along every street's two kerbs, not in a building nor in another street (the
// ridden one above all).
function kerbSpots( course, route, every, off, shift ) {

	const spots = [], streets = course.streets.filter( s => s.k );
	const free = ( x, y ) => {

		if ( course.buildings.some( ( [ , , p ] ) => inside( x, y, p ) ) ) return false;
		if ( streets.some( ( { p, w } ) => toStreet( x, y, p ) < w / 2 + 0.7 ) ) return false;
		for ( let i = 0; i < route.points.length; i += 3 ) if ( Math.hypot( x - route.points[ i ][ 0 ], y - route.points[ i ][ 1 ] ) < route.points[ i ][ 2 ] + 0.9 ) return false;
		return true;

	};
	for ( let s = shift; s < route.long; s += every ) for ( const side of [ - 1, 1 ] ) {

		// (The street may be wider than the part ridden.)
		const on = route.at( s ), across = Math.max( on.half, ...streets.filter( ( { p } ) => toStreet( on.x, on.y, p ) < 1.5 ).map( ( { w } ) => w / 2 ) );
		const p = route.place( s, side * ( across + off ) );
		if ( free( p.x, p.y ) && ! spots.some( o => Math.hypot( o.x - p.x, o.y - p.y ) < every * 0.6 ) ) spots.push( { x: p.x, y: p.y, heading: p.heading, side } );

	}
	return spots;

}

// The city's cyclist, one of them: `look` picks its colours; with `ghost`, see-through, its bag the rider's colour.
function cyclist( look, bag, ghost ) {

	const own = bicycle(), geometry = new BufferGeometry(), group = new Group();
	for ( const name of Object.keys( own.attributes ) ) geometry.setAttribute( name, own.attributes[ name ] );
	const ride = new InstancedBufferAttribute( new Float32Array( [ 0, 0, look ] ), 3 ).setUsage( DynamicDrawUsage );
	geometry.setAttribute( 'ride', ride );
	const { material, depth } = paints();
	let mine = material;
	if ( ghost ) {

		mine = material.clone();
		mine.onBeforeCompile = material.onBeforeCompile; mine.customProgramCacheKey = material.customProgramCacheKey;
		mine.transparent = true; mine.opacity = 0.5; mine.depthWrite = false;

	}
	const body = new InstancedMesh( geometry, mine, 1 );
	body.setMatrixAt( 0, new Matrix4() );
	body.customDepthMaterial = depth;
	body.castShadow = ! ghost;
	body.frustumCulled = false;
	// (The courier's bag on their back.)
	const pack = box( 0.36, 0.38, 0.22, bag, 0, 1.3, - 0.3, new MeshLambertMaterial( { color: bag, transparent: ghost, opacity: ghost ? 0.7 : 1 } ) );
	pack.rotation.x = 0.55;
	pack.castShadow = ! ghost;
	group.add( body, pack );
	let was = null;
	group.userData.pedal = ( x, z, moving ) => {

		const gone = was ? Math.min( 2, Math.hypot( x - was[ 0 ], z - was[ 1 ] ) ) : 0;
		was = [ x, z ];
		if ( ! moving && ! gone ) return;
		ride.setXY( 0, ( ride.getX( 0 ) + gone / 0.85 ) % ( Math.PI * 2 ), ( ride.getY( 0 ) + gone / 0.34 ) % ( Math.PI * 2 ) );
		ride.needsUpdate = true;

	};
	return group;

}

/**
 * @param canvas the page's
 * @param course the course's file, with its start and drops
 */
export function createScene( canvas, course ) {

	const renderer = new WebGLRenderer( { canvas, antialias: true, powerPreference: 'high-performance' } );
	renderer.setPixelRatio( Math.min( TOUCH ? 1.5 : 1.75, devicePixelRatio || 1 ) );
	renderer.toneMapping = ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.18;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = PCFShadowMap;
	const scene = new Scene();
	scene.background = new Color( HORIZON );
	scene.fog = new Fog( HORIZON, 120, 420 );
	const camera = new PerspectiveCamera( 62, 1, 0.5, 1600 );
	const sun = new DirectionalLight( 0xffe7c2, 2.7 );
	sun.castShadow = true;
	sun.shadow.mapSize.setScalar( TOUCH ? 1024 : 2048 );
	Object.assign( sun.shadow.camera, { left: - 55, right: 55, top: 55, bottom: - 55, near: 1, far: 320 } );
	sun.shadow.bias = - 0.0004; sun.shadow.normalBias = 0.6;
	scene.add( new HemisphereLight( 0xbfd7f5, 0x8a7f70, 1.7 ), sun, sun.target );
	const sky = new Mesh( new SphereGeometry( 900, 24, 12 ), new ShaderMaterial( {
		side: BackSide, depthWrite: false, fog: false, toneMapped: false,
		uniforms: { low: { value: new Color( HORIZON ) }, high: { value: new Color( ZENITH ) } },
		vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
		fragmentShader: 'uniform vec3 low; uniform vec3 high; varying vec3 v; void main() { gl_FragColor = vec4( mix( low, high, smoothstep( 0.02, 0.45, normalize( v ).y ) ), 1.0 ); \n#include <colorspace_fragment>\n }',
	} ) );
	sky.renderOrder = - 1;
	scene.add( sky );

	const route = createRoute( course.route );
	const [ wide, tall ] = course.size;
	const paving = picture( 128, 128, ( g, w, h ) => { g.fillStyle = '#d8d5ce'; g.fillRect( 0, 0, w, h ); speckled( g, w, h, 500, 'rgba(0,0,0,0.08)', 'rgba(255,255,255,0.35)' ); g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2; for ( let i = 0; i <= w; i += 64 ) { g.beginPath(); g.moveTo( i, 0 ); g.lineTo( i, h ); g.moveTo( 0, i ); g.lineTo( w, i ); g.stroke(); } } );
	const tar = picture( 256, 256, ( g, w, h ) => { g.fillStyle = '#c9cbce'; g.fillRect( 0, 0, w, h ); speckled( g, w, h, 1800, 'rgba(0,0,0,0.07)', 'rgba(255,255,255,0.08)' ); } );
	const ground = new Mesh( new PlaneGeometry( wide * 2 + 500, tall * 2 + 500 ), new MeshLambertMaterial( { color: 0x9d9a90, map: paving } ) );
	paving.repeat.set( ( wide * 2 + 500 ) / 3, ( tall * 2 + 500 ) / 3 );
	ground.rotation.x = - Math.PI / 2; ground.position.y = - 0.05;
	ground.receiveShadow = true;
	scene.add( ground );

	// The streets: sidewalk, kerb, asphalt, one over another; their pictures laid by where they are.
	const walk = gatherer(), road = gatherer(), lines = gatherer();
	for ( const { p, w, k } of course.streets ) if ( k ) strip( walk, p, w + 5, 0.01 + k * 0.001, 0xd9d6cf ); else strip( walk, p, w * 0.7, 0.005, 0xbdb29c );
	for ( const { p, w, k } of course.streets ) if ( k ) strip( road, p, w + 0.5, 0.03, 0xe6e3da );
	for ( const { p, w, k } of course.streets ) if ( k ) strip( road, p, w, 0.045 + k * 0.001, 0x646a73 );
	const onRoute = [];
	for ( let s = 0; s <= route.long; s += 3 ) { const p = route.at( s ); onRoute.push( p.x, p.y ); }
	for ( let s = 0, i = 0; s < route.long; s += 2, i ++ ) {

		const bit = ( d, len, wideAs, hex ) => { const a = route.place( s, d ), b = route.place( Math.min( route.long, s + len ), d ); strip( lines, [ a.x, a.y, b.x, b.y ], wideAs, 0.06, hex, false ); };
		bit( - 0.17, 2, 0.14, 0xf2c230 ); bit( 0.17, 2, 0.14, 0xf2c230 );
		if ( i % 4 < 2 ) { bit( 3.3, 2, 0.12, 0xdfe3e6 ); bit( - 3.4, 2, 0.12, 0xdfe3e6 ); }

	}
	// (Crossings at the lights.)
	for ( const stop of course.stops ) for ( const at of [ stop.s + 1.2, stop.s + stop.r * 2 - 1.2 ] ) for ( let d = - route.at( at ).half + 0.5; d < route.at( at ).half; d += 1.1 ) {

		const a = route.place( at - 1.1, d ), b = route.place( at + 1.1, d );
		strip( lines, [ a.x, a.y, b.x, b.y ], 0.55, 0.065, 0xeef0f2, false );

	}
	const laid = ( gathered, map, every ) => {

		const mesh = gathered.mesh( new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, map } ) );
		const { position, uv } = mesh.geometry.attributes;
		for ( let i = 0; i < position.count; i ++ ) uv.setXY( i, position.getX( i ) / every, position.getZ( i ) / every );
		mesh.receiveShadow = true;
		scene.add( mesh );

	};
	laid( walk, paving, 3 );
	laid( road, tar, 14 );
	laid( lines, tar, 9 );

	// The buildings: a floor of shops, the walls of one of four kinds, a parapet, and things on the roof.
	const walls = WALLS.map( () => gatherer() ), ground3 = gatherer(), trim = gatherer(), roofs = gatherer();
	const SHOP = 3.8;
	course.buildings.forEach( ( [ high, colour, p ], n ) => {

		const points = [];
		for ( let i = 0; i < p.length; i += 2 ) points.push( new Vector2( p[ i ], p[ i + 1 ] ) );
		if ( points.length > 3 && points[ 0 ].distanceTo( points[ points.length - 1 ] ) < 0.5 ) points.pop();
		if ( ShapeUtils.isClockWise( points ) ) points.reverse();
		const h = Math.max( 4.5, high ), tint = new Color( colour ).offsetHSL( 0, 0.06, ( n % 5 - 2 ) * 0.025 );
		const kind = h > 36 ? 1 : h < 14 ? ( n % 3 ? 0 : 3 ) : [ 0, 2, 3, 1 ][ n % 4 ];
		const paint = kind === 1 ? tint.clone().lerp( new Color( 0xbcd4e6 ), 0.6 ) : tint;
		const trimmed = tint.clone().multiplyScalar( 0.62 );
		let run = 0;
		points.forEach( ( a, i ) => {

			const b = points[ ( i + 1 ) % points.length ], long = a.distanceTo( b );
			const quad = ( to, y0, y1, u0, u1, v0, v1, hex, out = 0 ) => {

				const nx = ( b.y - a.y ) / ( long || 1 ) * out, ny = - ( b.x - a.x ) / ( long || 1 ) * out;
				const A = [ a.x + nx, y0, - a.y - ny ], B = [ b.x + nx, y0, - b.y - ny ], C = [ b.x + nx, y1, - b.y - ny ], D = [ a.x + nx, y1, - a.y - ny ];
				to.tri( A, B, C, hex, [ u0, v0, u1, v0, u1, v1 ] );
				to.tri( A, C, D, hex, [ u0, v0, u1, v1, u0, v1 ] );

			};
			const bays = Math.max( 1, Math.round( long / 3.6 ) );
			quad( ground3, 0, SHOP, ( n % 8 * 4.4 + run ) / 35.2, ( n % 8 * 4.4 + run + long ) / 35.2, 0, 1, kind === 1 ? 0xe8f0f6 : tint.clone().lerp( new Color( 0xffffff ), 0.45 ) );
			quad( walls[ kind ], SHOP, h, 0, bays, 0, Math.max( 1, Math.round( ( h - SHOP ) / 3.2 ) ), paint );
			quad( trim, SHOP - 0.1, SHOP + 0.3, 0, 0, 0, 0, trimmed, 0.18 );
			quad( trim, h - 0.2, h + 0.8, 0, 0, 0, 0, trimmed, 0.15 );
			run += long;

		} );
		const roof = tint.clone().multiplyScalar( 0.5 );
		for ( const [ a, b, d ] of ShapeUtils.triangulateShape( points, [] ) ) roofs.tri( [ points[ a ].x, h, - points[ a ].y ], [ points[ b ].x, h, - points[ b ].y ], [ points[ d ].x, h, - points[ d ].y ], roof );
		if ( h > 9 ) {

			const c = points.reduce( ( sum, q ) => sum.add( q ), new Vector2() ).divideScalar( points.length );
			if ( inside( c.x, c.y, p ) ) { const unit = box( 3, 2, 2.4, 0x9aa0a6, c.x, h + 1, - c.y ); unit.castShadow = true; scene.add( unit ); }

		}

	} );
	const solid = ( gathered, extra ) => {

		const mesh = gathered.mesh( new MeshLambertMaterial( { vertexColors: true, side: DoubleSide, ...extra } ) );
		mesh.castShadow = mesh.receiveShadow = true;
		scene.add( mesh );

	};
	walls.forEach( ( w, i ) => solid( w, { map: picture( 128, 128, WALLS[ i ] ) } ) );
	solid( ground3, { map: shops() } );
	solid( trim ); solid( roofs );

	// Lamp posts and hydrants along the ridden street, and its trees (City Drive's own, once they're in).
	const posts = kerbSpots( course, route, 28, 1.1, 14 );
	const many = ( geometry, hex, spots ) => {

		const mesh = new InstancedMesh( geometry, new MeshLambertMaterial( { color: hex } ), Math.max( 1, spots.length ) ), m = new Matrix4(), q = new Quaternion(), v = new Vector3(), one = new Vector3( 1, 1, 1 ), up = new Vector3( 0, 1, 0 );
		mesh.count = spots.length;
		spots.forEach( ( p, i ) => mesh.setMatrixAt( i, m.compose( v.set( p.x, 0, - p.y ), q.setFromAxisAngle( up, - p.heading + ( p.side > 0 ? 0 : Math.PI ) ), one ) ) );
		mesh.castShadow = true;
		mesh.frustumCulled = false;
		scene.add( mesh );

	};
	many( new CylinderGeometry( 0.07, 0.11, 6, 6 ).translate( 0, 3, 0 ), 0x3a434d, posts );
	many( new BoxGeometry( 1.4, 0.09, 0.09 ).translate( - 0.65, 6, 0 ), 0x3a434d, posts );
	many( new BoxGeometry( 0.55, 0.16, 0.28 ).translate( - 1.35, 5.95, 0 ), 0xf4ead0, posts );
	many( new CylinderGeometry( 0.16, 0.19, 0.7, 8 ).translate( 0, 0.35, 0 ), 0xd9462f, kerbSpots( course, route, 61, 0.7, 40 ) );
	let trees = null;
	const planted = loadFoliage().then( foliage => {

		if ( ! foliage ) return;
		trees = new Planting( foliage );
		kerbSpots( course, route, 9.5, 1.3, 6 ).forEach( ( p, i ) => { if ( Planting.has( foliage, 'maple' ) ) trees.add( 'maple', p.x, 0, - p.y, i * 1.7, 0.6 + ( i * 0.37 % 1 ) * 0.22 ); } );
		trees.build();
		scene.add( trees.group );

	} ).catch( () => {} );

	// The lights: over each side a post, its arm and a head of three lamps, and a stop line.
	const lamps = [];
	course.stops.forEach( ( stop, i ) => {

		const half = route.at( stop.s ).half, p = route.place( stop.s, 0 ), head = new Group();
		head.position.set( p.x, 0, - p.y ); head.rotation.y = - p.heading;
		const line = box( half - 0.2, 0.02, 0.6, 0, half / 2, 0.075, 0, new MeshBasicMaterial( { color: 0xffffff } ) );
		head.add( line );
		// (Far side of the junction, where a rider at the line sees it.)
		const at = - stop.r * 2 - 0.8;
		for ( const side of [ - 1, 1 ] ) {

			head.add( box( 0.22, 6.2, 0.22, 0x3a434d, side * ( half + 0.9 ), 3.1, at ), box( 3.2, 0.14, 0.14, 0x3a434d, side * ( half - 0.6 ), 6, at ), box( 0.55, 1.6, 0.35, 0x171a1e, side * ( half - 1.9 ), 5.4, at ) );
			[ 'red', 'amber', 'green' ].forEach( ( name, k ) => {

				const material = new MeshBasicMaterial( { fog: false, toneMapped: false } );
				const bulb = new Mesh( new SphereGeometry( 0.19, 12, 8 ), material );
				bulb.position.set( side * ( half - 1.9 ), 5.9 - k * 0.5, at + 0.2 );
				head.add( bulb );
				lamps.push( { material, i, name, line } );

			} );

		}
		scene.add( head );

	} );

	// The drops: an arch across the street with its number, the last one chequered.
	const chequers = picture( 128, 32, g => { for ( let x = 0; x < 8; x ++ ) for ( let y = 0; y < 2; y ++ ) { g.fillStyle = ( x + y ) % 2 ? '#111' : '#fff'; g.fillRect( x * 16, y * 16, 16, 16 ); } } );
	const arches = course.marks.map( ( s, i ) => {

		const last = i === course.marks.length - 1, half = route.at( s ).half, p = route.place( Math.min( s, route.long - 0.5 ), 0 ), arch = new Group();
		arch.position.set( p.x, 0, - p.y ); arch.rotation.y = - p.heading;
		const banner = box( half * 2 + 1.6, 1, 0.2, 0, 0, 4.9, 0, last ? new MeshBasicMaterial( { map: chequers, toneMapped: false } ) : new MeshLambertMaterial( { color: 0xffd60a, emissive: 0x6a5600 } ) );
		const words = label( last ? 'Finish' : `Drop ${ i + 1 }`, '#ffd60a' );
		words.position.y = 6.4; words.scale.set( 5, 1.25, 1 );
		arch.add( banner, words, box( 0.35, 5.2, 0.35, 0xffd60a, - half - 0.8, 2.6, 0 ), box( 0.35, 5.2, 0.35, 0xffd60a, half + 0.8, 2.6, 0 ) );
		scene.add( arch );
		return arch;

	} );

	const me = cyclist( 0.31, 0xff6b1a, false );
	scene.add( me );

	// The cars: City Drive's own, a draw a kind. Cones and swung doors beside them.
	const MOST = 40, m = new Matrix4(), q = new Quaternion(), up = new Vector3( 0, 1, 0 ), at = new Vector3(), one = new Vector3( 1, 1, 1 ), tint = new Color();
	const fleet = {};
	const ready = loadFleet().then( ( { kinds, map } ) => {

		const { material } = fleetPaint( map );
		for ( const kind of [ 'sedan', 'hatchback', 'suv', 'wagon', 'compact', 'minivan', 'taxi' ] ) {

			const mesh = new InstancedMesh( kinds[ kind ].close ?? kinds[ kind ].geometry, material, MOST );
			mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
			mesh.setColorAt( 0, tint.set( '#ffffff' ) );
			scene.add( mesh );
			fleet[ kind ] = mesh;

		}

	} );
	const loose = ( geometry, hex ) => {

		const mesh = new InstancedMesh( geometry, new MeshLambertMaterial( { color: hex } ), MOST );
		mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = true;
		mesh.setColorAt( 0, tint.set( '#ffffff' ) );
		scene.add( mesh );
		return mesh;

	};
	const cones = loose( new CylinderGeometry( 0.05, 0.2, 0.75, 10 ).translate( 0, 0.38, 0 ), 0xff6a13 ), feet = loose( new BoxGeometry( 0.46, 0.06, 0.46 ).translate( 0, 0.03, 0 ), 0x222427 );
	// (A door, hinged at its front edge, swinging out to the car's left.)
	const doors = loose( new BoxGeometry( 0.07, 0.55, 1.05 ).translate( 0, 0.7, - 0.52 ), 0xffffff ), panes = loose( new BoxGeometry( 0.05, 0.4, 0.82 ).translate( 0, 1.18, - 0.56 ), 0x26333f );

	const others = new Map();	// name -> its rider and label
	const eye = new Vector3(), look = new Vector3();
	let following = false, last = 0;

	function ghosts( list ) {

		const seen = new Set();
		list.forEach( ( g, i ) => {

			const key = i + g.name + g.colour;
			seen.add( key );
			let one = others.get( key );
			if ( ! one ) {

				const group = new Group(), body = cyclist( ( i * 0.618 + 0.13 ) % 1, new Color( g.colour ).getHex(), true ), name = label( g.name, g.colour );
				name.position.y = 2.4;
				group.add( body, name );
				scene.add( group );
				others.set( key, one = { group, body, name } );

			}
			one.group.position.set( g.x, 0, - g.y );
			one.group.rotation.y = Math.PI - g.heading;
			one.body.userData.pedal( g.x, g.y, false );
			// (Never in the lens, and a name only from far enough to sit small.)
			const off = Math.hypot( g.x - camera.position.x, - g.y - camera.position.z );
			one.group.visible = ! following || off > 7;
			one.name.visible = ! following || off > 16;

		} );
		for ( const [ key, o ] of others ) if ( ! seen.has( key ) ) o.group.visible = false;

	}

	// The sun's shadows are drawn round what's looked at.
	const sunOn = ( x, z ) => { sun.target.position.set( x, 0, z ); sun.position.copy( sun.target.position ).addScaledVector( SUN, 160 ); };

	return {

		// The cars are in (the trees can come later).
		ready,
		planted,

		resize( w, h ) {

			renderer.setSize( w, h, false );
			camera.aspect = w / h;
			camera.updateProjectionMatrix();

		},

		// The lights at `clock` s, the drops from `next` on, and the riders [ { name, colour, x, y, heading } ].
		set( { clock, next, riders, time } ) {

			for ( const lamp of lamps ) {

				const shows = lightAt( lamp.i, clock );
				lamp.material.color.setHex( shows === lamp.name ? LIT[ shows ] : 0x2c2f33 );
				lamp.line.material.color.setHex( shows === 'green' ? 0xffffff : LIT[ shows ] );

			}
			arches.forEach( ( arch, i ) => { arch.visible = i >= next; } );
			ghosts( riders );
			updateWind( Math.min( 0.1, ( time - last ) / 1000 || 0 ), null );
			last = time;

		},

		// The ride's things: parked and moving cars, cones, open doors.
		traffic( things, s ) {

			const used = Object.fromEntries( Object.keys( fleet ).map( k => [ k, 0 ] ) );
			let coned = 0, open = 0;
			for ( const car of things ) {

				if ( car.s - s < - 25 || car.s - s > 190 || car.s > route.long + 12 ) continue;
				const p = route.place( car.s, car.d );
				const heading = car.type === 'oncoming' ? p.heading + Math.PI : car.type === 'cross' ? p.heading + car.side * Math.PI / 2 : p.heading;
				q.setFromAxisAngle( up, Math.PI - heading );
				m.compose( at.set( p.x, 0, - p.y ), q, one );
				if ( car.type === 'cone' ) { if ( coned < MOST ) { cones.setMatrixAt( coned, m ); feet.setMatrixAt( coned ++, m ); } continue; }
				const mesh = fleet[ car.kind ];
				if ( ! mesh || used[ car.kind ] >= MOST ) continue;
				mesh.setMatrixAt( used[ car.kind ], m );
				mesh.setColorAt( used[ car.kind ] ++, tint.set( car.colour ) );
				if ( car.door > 0 && open < MOST ) {

					const hinge = route.place( car.s + 0.75, car.d - car.wide );
					q.setFromAxisAngle( up, Math.PI - p.heading - car.door * 1.15 );
					doors.setMatrixAt( open, m.compose( at.set( hinge.x, 0, - hinge.y ), q, one ) );
					panes.setMatrixAt( open, m );
					doors.setColorAt( open ++, tint.set( car.colour ) );

				}

			}
			for ( const [ mesh, count ] of [ ...Object.entries( fleet ).map( ( [ k, mesh ] ) => [ mesh, used[ k ] ] ), [ cones, coned ], [ feet, coned ], [ doors, open ], [ panes, open ] ] ) {

				mesh.count = count;
				mesh.instanceMatrix.needsUpdate = true;
				if ( mesh.instanceColor ) mesh.instanceColor.needsUpdate = true;

			}

		},

		// Behind and above the rider, over the street all the way: along the route, not through the corners.
		follow( bike, s, d, lean, stunned, dt, snap = false ) {

			me.visible = true;
			me.position.set( bike.x, 0, - bike.y );
			me.rotation.set( 0, Math.PI - bike.heading, lean * 0.28, 'YXZ' );
			if ( stunned ) me.rotation.z = 1.15;
			me.userData.pedal( bike.x, bike.y, true );
			const upright = camera.aspect < 0.8, back = upright ? 5 : 4.8;
			const behind = route.place( Math.max( 0, s - back ), d * 0.92 ), ahead = route.place( Math.min( route.long, s + 9 ), d * 0.7 );
			// (Before the start there's no route behind: straight back from it.)
			const short = Math.max( 0, back - s );
			behind.x -= Math.sin( behind.heading ) * short; behind.y -= Math.cos( behind.heading ) * short;
			const k = snap || ! following ? 1 : 1 - Math.exp( - dt * 9 );
			eye.lerp( at.set( behind.x, upright ? 3.2 : 2.6, - behind.y ), k );
			look.lerp( at.set( ahead.x, 0.9, - ahead.y ), k );
			following = true;
			camera.position.copy( eye );
			camera.lookAt( look );
			camera.fov = ( upright ? 68 : 60 ) + Math.max( 0, bike.speed - 11 ) * 2.4;
			camera.near = 0.3;
			camera.updateProjectionMatrix();
			scene.fog.near = 120; scene.fog.far = 420;
			sunOn( bike.x, - bike.y );

		},

		// The whole course from up high, turning slowly; `space` of the screen's height, from the top, to fit it in.
		overview( time, space = 1 ) {

			me.visible = false;
			following = false;
			for ( const mesh of [ ...Object.values( fleet ), cones, feet, doors, panes ] ) mesh.count = 0;
			const turn = Math.sin( time / 9000 ) * 0.35;
			// (Far enough that the whole route is in view.)
			const xs = route.points.map( p => p[ 0 ] ), ys = route.points.map( p => p[ 1 ] );
			const cx = ( Math.min( ...xs ) + Math.max( ...xs ) ) / 2, cy = ( Math.min( ...ys ) + Math.max( ...ys ) ) / 2;
			const reach = Math.max( Math.max( ...xs ) - Math.min( ...xs ), ( Math.max( ...ys ) - Math.min( ...ys ) ) * 0.8, 180 ) / 2 + 40;
			const half = Math.tan( camera.fov * Math.PI / 360 ), away = reach / half / Math.min( camera.aspect, space );
			camera.position.set( cx + Math.sin( turn ) * away * 0.5, away * 0.86, - cy + Math.cos( turn ) * away * 0.5 );
			camera.lookAt( cx, 0, - cy );
			// (Seen from far off, the streets' layers need the depth.)
			camera.near = away * 0.25;
			// (What's above the card, not the screen's middle, holds the course.)
			camera.setViewOffset( 1000 * camera.aspect, 1000, 0, ( 1 - space ) * 500, 1000 * camera.aspect, 1000 );
			scene.fog.near = away * 1.5; scene.fog.far = away * 3;
			for ( const o of others.values() ) o.group.scale.setScalar( away / 90 );
			sunOn( cx, - cy );

		},

		ride() {

			camera.clearViewOffset();
			for ( const o of others.values() ) o.group.scale.setScalar( 1 );
			following = false;

		},

		draw() {

			sky.position.copy( camera.position );
			trees?.update( camera );
			renderer.render( scene, camera );

		},

	};

}
