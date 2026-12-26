// How a field of corn, wheat or a crop in flower is drawn (farms.js sets the fields out; farm-art.js has every other farm): plants modelled in Blender
// (scripts/blender/city-crops.py), three ways by how far off they are:
// - right beside the camera, plant by plant: corn's real leaves, stalks and tassels, or small cards of a few stems;
// - round about, rows of cards with a row's picture on each, both ways, and the tops laid over them;
// - further off, the closed top of the crop as one slab.
// All one material: one picture, sways in the wind with the gusts running over the field, and lies down where it's been
// driven over (Trodden) and out of the way of the camera behind the car.
import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, MeshLambertMaterial, RGBAFormat, SRGBColorSpace, TextureLoader, Vector3, Vector4 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ROW_CELLS, TREE_CELLS } from './farm-cells.js';
import { WIND } from './wind.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const KIT = '/cities/kit/';
// How far round the camera (m) plants stand one by one.
export const BESIDE = TOUCH ? 8 : 13;

// Where each picture is on the sheet (px of 2048: left, top, wide, high) and what it shows (m).
const SHEET = 2048;
export const CELLS = {
	...ROW_CELLS, ...TREE_CELLS,
	corn: { at: [ 0, 0, 1024, 896 ], long: 3, tall: 2.625 }, corn2: { at: [ 1024, 0, 1024, 896 ], long: 3, tall: 2.625 }, cornTop: { at: [ 0, 1408, 640, 512 ] },
	wheat: { at: [ 0, 896, 1024, 512 ], long: 2, tall: 1 }, wheatTop: { at: [ 704, 1408, 512, 512 ] },
	flower: { at: [ 1024, 896, 1024, 512 ], long: 2, tall: 1 }, flowerTop: { at: [ 1280, 1408, 512, 512 ] },
};
const WHITE = [ 2016 / SHEET, 2016 / SHEET ];
// The kinds: their pictures, how high the closed top is, and how deep the shade is at the foot.
const KINDS = {
	corn: { side: [ 'corn', 'corn2' ], top: 'cornTop', crown: 1.95, high: 2.3, foot: 0.36 },
	wheat: { side: [ 'wheat' ], top: 'wheatTop', crown: 0.8, high: 0.92, foot: 0.55 },
	flower: { side: [ 'flower' ], top: 'flowerTop', crown: 0.8, high: 0.92, foot: 0.4 },
};

// Which kind a farm's crop is drawn as, its colour over the picture's, and its height; or null, for farms.js's own shapes.
export function cropKind( type ) {

	if ( type?.shape === 'corn' ) return type.id === 'corn' ? { kind: 'corn', scale: 1, tint: 0xffffff } : { kind: 'corn', scale: 1.15, tint: 0xf2ffb8 };
	if ( type?.shape !== 'crop' ) return null;
	return type.flower === undefined ? { kind: 'wheat', scale: 1, tint: 0xffffff } : { kind: 'flower', scale: type.bands ? 0.55 : 1, tint: type.flower };

}

// How light the plants beside the camera are, their colours not being a picture's with its shade in it.
const PLANT = [ 0.73, 0.79, 0.6 ];

export function random( seed ) { return () => ( seed = seed * 16807 % 2147483647 ) / 2147483647; }

// Points as they're gathered. root: where a plant (or that bit of a card) stands, which it sways and lies down about;
// look: 1 a picture whose whites are the flowers' colour; 1 solid, nothing seen through, and 0.5 one lying flat (either's
// root is the middle of its picture, whose colour it fades to far off; DEEP's for corn, whose shade shows from above);
// how near the camera (m, over 255) it's left out for the plants there; and how stiff it is: 0.45 a tree, 0.55 a vine on its
// wires: they only stir, and fall over when they're driven into, 1 a thing that stands as it is.
const UP = [ 0, 1, 0 ];
export const DEEP = { solid: 0.8, lid: 0.35 };
export class Points {

	constructor( look ) { this.position = []; this.uv = []; this.color = []; this.root = []; this.look = []; this.normal = []; this.index = []; this.own = look; }
	add( x, y, z, u, v, colour, rx, rz, solid = 0, normal = UP ) {

		this.position.push( x, y, z ); this.uv.push( u, v ); this.color.push( ...colour ); this.root.push( rx, rz ); this.look.push( this.own[ 0 ], solid, this.own[ 1 ], this.own[ 2 ] ?? 0 );
		for ( const n of normal ) this.normal.push( Math.round( n * 127 ) );
		return this.position.length / 3 - 1;

	}
	quad( a, b, c, d ) { this.index.push( a, b, c, a, c, d ); }
	done() {

		const geometry = new BufferGeometry(), bytes = list => Uint8Array.from( list, x => Math.round( Math.min( 1, Math.max( 0, x ) ) * 255 ) );
		geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		geometry.setAttribute( 'normal', new BufferAttribute( new Int8Array( this.normal ), 3, true ) );
		geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		geometry.setAttribute( 'color', new BufferAttribute( bytes( this.color ), 3, true ) );
		geometry.setAttribute( 'root', new BufferAttribute( new Float32Array( this.root ), 2 ) );
		geometry.setAttribute( 'look', new BufferAttribute( bytes( this.look ), 4, true ) );
		geometry.setIndex( this.index );
		return geometry;

	}

}

export const uvAt = ( name, u, v ) => { const [ x, y, w, h ] = CELLS[ name ].at; return [ ( x + 1.5 + u * ( w - 3 ) ) / SHEET, ( y + 1.5 + ( 1 - v ) * ( h - 3 ) ) / SHEET ]; };
export const grey = k => [ k, k, k ];

// A standing card from (x0, z0) to (x1, z1), its picture from u0 to u1; root: where it stands, else each end by itself.
export function card( p, name, x0, z0, x1, z1, u0, u1, { foot, scale, light = 1, root = null, solid = 0, tall = CELLS[ name ].tall, lean = [ 0, 0 ] } ) {

	const v = tall / CELLS[ name ].tall, put = ( x, z, u, up ) => p.add( x + lean[ 0 ] * up, up * tall * scale, z + lean[ 1 ] * up, ...uvAt( name, u, up * v ), grey( light * ( up ? 1 : foot ) ), ...solid ? uvAt( name, 0.5, 0.7 ) : root ?? [ x, z ], solid );
	p.quad( put( x0, z0, u0, 0 ), put( x1, z1, u1, 0 ), put( x1, z1, u1, 1 ), put( x0, z0, u0, 1 ) );

}

export function lid( p, name, x0, z0, x1, z1, y, light, solid = 0 ) {

	const put = ( x, z, u, v ) => p.add( x, y, z, ...uvAt( name, u, v ), grey( light ), ...uvAt( name, 0.5, 0.5 ), solid || 0.5 );
	p.quad( put( x0, z0, 0, 0 ), put( x1, z0, 1, 0 ), put( x1, z1, 1, 1 ), put( x0, z1, 0, 1 ) );

}

// A length of the crop, `step` along x and `gap` across, at a level: 'beside', 'near' or 'far'.
export function cropShape( { kind, scale }, { step, gap }, level, plants = null, sparse = TOUCH ) {

	const { side, top, crown, foot, high } = KINDS[ kind ], corn = kind === 'corn', bloom = kind === 'flower' ? 1 : 0;
	const p = new Points( [ bloom, level === 'near' ? BESIDE / 255 : 0 ] ), roll = random( 77 );
	if ( level === 'far' ) {

		const y = crown * scale, x = step / 2, z = gap / 2, sides = { foot, scale, solid: corn ? DEEP.solid : 1, tall: crown };
		for ( let i = 0; i < 2; i ++ ) lid( p, top, - x + i * x, - z, i * x, z, y, 1, sides.solid );
		card( p, side[ 0 ], - x, z, x, z, 0, 1, sides ); card( p, side[ 0 ], x, - z, - x, - z, 0, 1, sides );
		card( p, side[ 0 ], x, z, x, - z, 0, 0.7, sides ); card( p, side[ 0 ], - x, - z, - x, z, 0.2, 0.9, sides );

	} else if ( level === 'near' ) {

		// Rows along, a bit at a time (each lies down by itself), then cards across them, not quite square to the rows.
		const rows = corn ? 3 : 5, long = CELLS[ side[ 0 ] ].long, bits = corn ? 3 : Math.ceil( step / 1.25 );
		for ( let r = 0; r < rows; r ++ ) for ( let i = 0; i < bits; i ++ ) {

			const z = ( ( r + 0.5 ) / rows - 0.5 ) * gap, x0 = ( i / bits - 0.5 ) * step, wide = step / bits, u = ( i * wide / long + r * 0.37 * ( corn ? 0 : 1 ) ) % 1, u0 = u + wide / long > 1.001 ? 1 - wide / long : u;
			card( p, side[ r % side.length ], x0, z, x0 + wide, z, ...r === 2 ? [ 1 - u0, 1 - u0 - wide / long ] : [ u0, u0 + wide / long ], { foot, scale } );

		}

		const across = Math.max( 2, Math.round( step / ( corn ? 0.8 : 1.05 ) ) );
		for ( let i = 0; i < across; i ++ ) {

			const x = ( ( i + 0.5 ) / across - 0.5 ) * step, skew = ( roll() - 0.5 ) * ( corn ? 0.5 : 1.5 ), half = gap / 2, share = Math.min( 0.5, half / long ), u0 = roll() * ( 1 - share * 2 );
			card( p, side[ i % side.length ], x - skew, - half, x, 0, u0, u0 + share, { foot, scale } );
			card( p, side[ i % side.length ], x, 0, x + skew, half, u0 + share, u0 + share * 2, { foot, scale } );

		}

		const lids = corn ? 1 : Math.max( 1, Math.round( step / 1.3 ) ), lanes = corn ? 1 : 2;
		for ( let i = 0; i < lids; i ++ ) for ( let r = 0; r < lanes; r ++ ) lid( p, top, ( i / lids - 0.5 ) * step, ( r / lanes - 0.5 ) * gap, ( ( i + 1 ) / lids - 0.5 ) * step, ( ( r + 1 ) / lanes - 0.5 ) * gap, crown * ( corn ? 0.88 : 1 ) * scale, 1, corn ? DEEP.lid : 0 );

	} else if ( corn && plants?.length ) {

		const n = Math.round( step / ( sparse ? 0.33 : 0.25 ) ), at = new Vector3();
		for ( let r = 0; r < 3; r ++ ) for ( let i = 0; i < n; i ++ ) {

			const plant = plants[ Math.floor( roll() * plants.length ) ], x = ( ( i + 0.5 ) / n - 0.5 ) * step + ( roll() - 0.5 ) * 0.07, z = ( ( r + 0.5 ) / 3 - 0.5 ) * gap + ( roll() - 0.5 ) * 0.07;
			const turn = roll() * Math.PI * 2, c = Math.cos( turn ), s = Math.sin( turn ), size = ( 0.92 + roll() * 0.14 ) * scale, own = 0.9 + roll() * 0.2, first = p.position.length / 3;
			for ( let k = 0; k < plant.position.length / 3; k ++ ) {

				at.fromArray( plant.position, k * 3 );
				const shade = own * ( foot + ( 1 - foot ) * Math.min( 1, at.y / high ) ** 0.8 );
				p.add( x + ( at.x * c - at.z * s ) * size, at.y * size, z + ( at.x * s + at.z * c ) * size, ...WHITE, [ 0, 1, 2 ].map( j => plant.color[ k * 3 + j ] * shade * PLANT[ j ] ), x, z );

			}

			for ( const k of plant.index ) p.index.push( first + k );

		}

	} else {

		// Small cards, each a few stems, every way round.
		const long = CELLS[ side[ 0 ] ].long, wide = corn ? 0.8 : 0.62, n = Math.round( step * gap * ( corn ? 5 : sparse ? 16 : 27 ) );
		for ( let i = 0; i < n; i ++ ) {

			// (Spread evenly: a low-discrepancy pair, not chance alone.)
			const x = ( ( i * 0.7548777 + 0.31 ) % 1 - 0.5 ) * step, z = ( ( i * 0.5698403 + 0.17 ) % 1 - 0.5 ) * gap, turn = roll() * Math.PI, dx = Math.cos( turn ) * wide / 2, dz = Math.sin( turn ) * wide / 2, u = roll() * ( 1 - wide / long );
			const tip = ( roll() - 0.5 ) * 0.24;
			card( p, side[ i % side.length ], x - dx, z - dz, x + dx, z + dz, u, u + wide / long, { foot, scale: scale * ( 0.9 + roll() * 0.16 ), light: 0.9 + roll() * 0.1, root: [ x, z ], lean: [ - Math.sin( turn ) * tip, Math.cos( turn ) * tip ] } );

		}

	}

	return p.done();

}

// Where a crop's been driven over: half-metre squares of the ground, each lying the way the car went, kept a good while,
// and a picture of those round the camera for the crop to read.
export class Trodden {

	constructor( side = TOUCH ? 128 : 256, most = 24000 ) {

		this.side = side; this.most = most; this.cells = new Map(); this.data = new Uint8Array( side * side * 4 ); this.dirty = true;
		this.texture = new DataTexture( this.data, side, side, RGBAFormat );
		this.texture.minFilter = this.texture.magFilter = LinearFilter;
		// (Its corner in half metres, and its side.)
		this.window = { value: new Vector4( 0, 0, side, 0 ) };

	}
	// x, z in the scene, and which way (a unit's worth); wide and long the car's.
	press( x, z, dx, dz, wide = 2.1, long = 4.4 ) {

		const reach = Math.ceil( Math.hypot( wide, long ) ) + 1, cx = Math.floor( x * 2 ), cz = Math.floor( z * 2 );
		for ( let i = cx - reach; i <= cx + reach; i ++ ) for ( let j = cz - reach; j <= cz + reach; j ++ ) {

			const ox = ( i + 0.5 ) / 2 - x, oz = ( j + 0.5 ) / 2 - z;
			if ( Math.abs( ox * dx + oz * dz ) > long / 2 || Math.abs( oz * dx - ox * dz ) > wide / 2 + 0.2 ) continue;
			const key = i * 1048576 + j;
			if ( this.cells.has( key ) ) continue;
			// (Pushed the way it went, and a little out to the sides.)
			const out = Math.sign( oz * dx - ox * dz ) * 0.35, lx = dx - dz * out, lz = dz + dx * out;
			this.cells.set( key, [ i, j, 128 + lx * 100, 128 + lz * 100 ] );
			this.dirty = true;

		}

		if ( this.cells.size > this.most ) { let n = this.most / 8; for ( const key of this.cells.keys() ) { if ( n -- <= 0 ) break; this.cells.delete( key ); } this.dirty = true; }

	}
	update( x, z ) {

		const { side, data, window: { value } } = this, i = Math.floor( x * 2 ) - side / 2, j = Math.floor( z * 2 ) - side / 2;
		if ( Math.max( Math.abs( i - value.x ), Math.abs( j - value.y ) ) > side / 6 ) { value.x = i; value.y = j; this.dirty = this.dirty || this.cells.size > 0; }
		if ( ! this.dirty ) return;
		this.dirty = false;
		for ( let k = 0; k < data.length; k += 4 ) { data[ k ] = data[ k + 1 ] = 128; data[ k + 2 ] = 0; data[ k + 3 ] = 255; }
		for ( const [ a, b, r, g ] of this.cells.values() ) {

			const u = a - value.x, v = b - value.y;
			// (Never at the picture's edge, which is all there is past it.)
			if ( u < 1 || v < 1 || u >= side - 1 || v >= side - 1 ) continue;
			data.set( [ r, g, 255 ], ( v * side + u ) * 4 );

		}

		this.texture.needsUpdate = true;

	}
	clear() { if ( this.cells.size ) { this.cells.clear(); this.dirty = true; } }
	dispose() { this.texture.dispose(); }

}

// The crops' material. eye: the camera's spot (x, z) and whether plants stand one by one round it; ride: the car's.
function cropMaterial( map, trodden, eye, ride ) {

	const material = new MeshLambertMaterial( { map, side: DoubleSide, alphaTest: 0.42, vertexColors: true } );
	if ( TOUCH ) material.alphaToCoverage = true;
	material.name = 'crops';
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { windTime: WIND.time, windPush: WIND.push, windSpeed: WIND.speed, cropEye: eye, cropRide: ride, cropTrod: { value: trodden.texture }, cropWindow: trodden.window } );
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', `#include <common>
uniform float windTime;
uniform vec2 windPush;
uniform float windSpeed;
// (eye: the camera's x and z, 1 where plants stand one by one round it, and its height; ride: the car's x and z, 1 when there's one.)
uniform vec4 cropEye;
uniform vec4 cropRide;
uniform sampler2D cropTrod;
uniform vec4 cropWindow;
attribute vec2 root;
attribute vec4 look;
varying vec3 vBloom;
varying vec3 vLook;
varying vec2 vMiddle;` )
			.replace( '#include <color_vertex>', `
vLook = vec3( look.xy, step( abs( look.y - 0.35 ), 0.05 ) + step( abs( look.y - 0.8 ), 0.05 ) );
vBloom = vec3( 1.0 );
vColor = vec4( color, 1.0 );
#ifdef USE_INSTANCING_COLOR
	vBloom = mix( vec3( 1.0 ), instanceColor.rgb, look.x );
	vColor.rgb *= mix( instanceColor.rgb, vec3( 1.0 ), look.x );
#endif` )
			.replace( '#include <begin_vertex>', `
vec3 transformed = position;
mat4 cropWorld = modelMatrix;
#ifdef USE_INSTANCING
	cropWorld = modelMatrix * instanceMatrix;
#endif
vMiddle = root;
vec3 stands = ( cropWorld * ( look.w > 0.25 && look.w < 0.5 ? vec4( 0.0, 0.0, 0.0, 1.0 ) : look.y > 0.25 ? vec4( position.x, 0.0, position.z, 1.0 ) : vec4( root.x, 0.0, root.y, 1.0 ) ) ).xyz;
// Taller here and shorter there, over tens of metres, and greener or paler with it.
float patchy = sin( stands.x * 0.051 + 1.7 * sin( stands.z * 0.037 ) ) * sin( stands.z * 0.043 + 1.3 * sin( stands.x * 0.029 ) );
float stiff = look.w;
transformed.y *= 1.0 + 0.07 * patchy * ( 1.0 - stiff );
float tall = max( transformed.y, 0.0 );
// The gusts run over the field in waves, and what bends over shines a little.
float along = dot( stands.xz, windPush ), side = dot( stands.xz, vec2( - windPush.y, windPush.x ) );
float gust = 0.5 + 0.5 * sin( windTime * 1.1 - along * 0.16 + 1.4 * sin( side * 0.05 ) );
float quiver = sin( windTime * 3.1 - along * 0.9 + side * 1.7 );
vec2 sway = windPush * tall * tall / ( tall + 1.2 ) * ( 0.02 + 0.014 * windSpeed ) * ( 0.35 + gust + 0.18 * quiver ) * ( stiff > 0.75 ? 0.0 : stiff > 0.25 ? 0.22 : 1.0 );
vColor.rgb *= 1.0 + 0.09 * patchy + 0.09 * ( gust - 0.5 ) * min( 1.0, windSpeed / 5.0 );
// Where it's been driven over it lies the way the car went.
vec4 trod = texture2D( cropTrod, ( stands.xz * 2.0 - cropWindow.xy ) / cropWindow.z );
float flat_ = stiff > 0.75 ? 0.0 : trod.b;
vec2 lies = trod.rg * 2.0 - 1.0;
// (And it's parted between the car and a camera low behind it.)
if ( cropRide.z > 0.5 && stiff < 0.25 ) {
	vec2 line = cropRide.xy - cropEye.xy, from = stands.xz - cropEye.xy;
	float t = clamp( dot( from, line ) / max( dot( line, line ), 0.01 ), 0.0, 1.0 );
	vec2 off = from - line * t;
	float parted = 1.0 - smoothstep( 1.1, 1.9, length( off ) );
	parted *= 1.0 - smoothstep( 4.0, 7.0, cropEye.w - stands.y );
	if ( parted > flat_ ) { flat_ = parted; lies = normalize( line + vec2( 0.001 ) ) * 0.8 + normalize( off + vec2( 0.001 ) ) * 0.4; }
}
vec2 pushed = mix( sway, lies * tall, flat_ );
if ( stiff > 0.25 && flat_ > 0.0 ) {
	// (A tree goes over whole, about its foot, and what would be under the ground is crushed on it.)
	vec2 fall = normalize( lies + vec2( 0.001 ) ), out_ = ( cropWorld * vec4( position, 1.0 ) ).xz - stands.xz;
	float turn = flat_ * 1.5, reach = dot( out_, fall ), up = tall * cos( turn ) - reach * sin( turn );
	pushed = sway * ( 1.0 - flat_ ) + fall * ( reach * cos( turn ) + tall * sin( turn ) - reach );
	transformed.y = up > 0.0 ? up : 0.05 - up * 0.12;
} else transformed.y = transformed.y * ( 1.0 - 0.86 * flat_ ) + 0.04 * flat_;
vColor.rgb *= 1.0 - 0.22 * flat_;
transformed += transpose( mat3( cropWorld ) ) * vec3( pushed.x, 0.0, pushed.y );` )
			.replace( '#include <project_vertex>', `#include <project_vertex>
// (Beside the camera its plants stand there instead.)
// (And corn's laid tops are for looking down on: from low they're only flat strips among the leaves.)
if ( look.z > 0.0 && distance( cropWorld[ 3 ].xz, cropEye.xy ) < cropEye.z * look.z * 255.0 || abs( look.y - 0.35 ) < 0.05 && cropEye.w - stands.y < 9.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vBloom;\nvarying vec3 vLook;\nvarying vec2 vMiddle;' )
			.replace( '#include <map_fragment>', `
vec4 cropTexel = texture2D( map, vMapUv );
// (Leaves shrink out of a picture's small copies: their edge is let out the smaller the copy.)
vec2 cropDx = dFdx( vMapUv ) * vec2( textureSize( map, 0 ) ), cropDy = dFdy( vMapUv ) * vec2( textureSize( map, 0 ) );
float cropMip = max( 0.0, 0.5 * log2( max( dot( cropDx, cropDx ), dot( cropDy, cropDy ) ) ) );
diffuseColor.a = vLook.y > 0.75 ? 1.0 : min( 1.0, cropTexel.a * ( 1.0 + 0.32 * min( cropMip, 5.0 ) ) );
// (Far off it's the crop's middling colour: smaller copies still have the next picture's mixed in, and shimmer.)
if ( vLook.y > 0.25 ) {
	float farOff = smoothstep( 1.0, 3.5, cropMip );
	cropTexel.rgb = mix( cropTexel.rgb, textureLod( map, vMiddle, log2( float( textureSize( map, 0 ).x ) ) - 5.0 ).rgb, farOff );
	// (Looked down on, there's the shade between corn's rows: ground-materials.js has the same.)
	cropTexel.rgb *= 1.0 - 0.32 * vLook.z * farOff * smoothstep( 0.25, 0.65, abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ) );
}
// (The flowers are the picture's whites.)
float petal = smoothstep( 0.4, 0.8, min( cropTexel.r, cropTexel.b ) / max( cropTexel.g, 0.02 ) );
diffuseColor.rgb *= cropTexel.rgb * mix( vec3( 1.0 ), vBloom * 1.05, petal );` )
			.replace( '#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;' );

	};
	material.customProgramCacheKey = () => 'crops:4';
	return material;

}

const loading = new Map();

// A sheet's picture, and with the field crops' the plants, once each: { map, plants }, or null where they can't be had
// (farms.js's plain shapes, then). sheet: 'crops', 'farm-rows' or 'farm-trees'.
export function loadCrops( sheet = 'crops' ) {

	if ( typeof document === 'undefined' ) return Promise.resolve( null );
	if ( ! loading.has( sheet ) ) loading.set( sheet, Promise.all( [
		new TextureLoader().loadAsync( `${ KIT }${ sheet }${ TOUCH ? '-small' : '' }.webp` ),
		sheet === 'crops' ? new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( `${ KIT }${ sheet }.glb` ) : null,
	] ).then( ( [ map, gltf ] ) => {

		map.flipY = false;
		map.colorSpace = SRGBColorSpace;
		map.anisotropy = TOUCH ? 2 : 8;
		const plants = [], at = new Vector3();
		gltf?.scene.updateMatrixWorld( true );
		gltf?.scene.traverse( o => {

			if ( ! o.isMesh ) return;
			const { position, color } = o.geometry.attributes, one = { position: [], color: [], index: [ ...o.geometry.index.array ] };
			for ( let i = 0; i < position.count; i ++ ) { one.position.push( ...at.fromBufferAttribute( position, i ).applyMatrix4( o.matrixWorld ).toArray() ); one.color.push( color.getX( i ), color.getY( i ), color.getZ( i ) ); }
			plants.push( one );
			o.geometry.dispose();

		} );
		return { map, plants };

	} ).catch( err => { console.warn( `City Drive: no ${ sheet }`, err?.message ?? err ); loading.delete( sheet ); return null; } ) );
	return loading.get( sheet );

}

// What the fields go by as you drive, whichever sheet they're drawn from: where they've been driven over, the camera and the car.
export const cropSense = () => ( { trodden: new Trodden(), eye: { value: new Vector4() }, ride: { value: new Vector4() } } );
export const cropArt = ( { map, plants }, { trodden, eye, ride } ) => ( { material: cropMaterial( map, trodden, eye, ride ), plants } );

const mixed = new Color();
// A length of crop's own colour. roll: 0 to 1, its own.
export const cropColour = ( tint, roll, into = mixed ) => into.set( tint ).multiplyScalar( 0.93 + roll * 0.14 );
