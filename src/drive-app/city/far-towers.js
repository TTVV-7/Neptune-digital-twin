// A big city's tall buildings, seen from all round it: Manhattan's from Brooklyn, Queens, the harbour and New Jersey, past where
// its real ones are drawn and past the plain blocks that stand near the busiest places (skyline.js). The best known have their own
// shapes (famous-towers.js), the rest are the open map's as plain blocks, and all have their lights on at night. One small file a city
// (scripts/make-far-towers.mjs), two things drawn. The haze thins up where they stand (haze.js's `aloft`), or none would show.
import { BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, BoxGeometry, Quaternion, Vector3 } from 'three';
import { NEW_YORK_TOWERS } from './famous-towers.js';
import { NIGHT } from './lighting.js';
import { towerLights } from './tower-lights.js';

const R = 6371008.8, RAD = Math.PI / 180;
// reach: how far (m) from its middle they're still worth drawing.
export const FAR_CITIES = [ { id: 'new-york', lat: 40.735, lon: - 73.985, reach: 27000, famous: NEW_YORK_TOWERS } ];
// The least one is (m high) to be in the file, and on a phone.
export const TALL = 90, SMALL_TALL = 130;
export const towersFile = id => `cities/skyline/${ id }-towers.gz`;

// The city whose towers a drive that starts at ( lat, lon ) sees, or null.
export const farCityAt = ( lat, lon ) => FAR_CITIES.find( c => Math.hypot( ( lat - c.lat ) * RAD * R, ( lon - c.lon ) * RAD * R * Math.cos( lat * RAD ) ) < c.reach ) ?? null;

// ( east, north ) => whether a famous tower's own shape stands there, of a drive with its middle at ( lat0, lon0 ): null past them all.
export function famousAt( { lat0, lon0 } ) {

	const city = farCityAt( lat0, lon0 );
	if ( ! city ) return null;
	const cos = Math.cos( lat0 * RAD ), own = city.famous.map( ( { at: [ lat, lon ], own: r } ) => [ ( lon - lon0 ) * RAD * R * cos, ( lat - lat0 ) * RAD * R, r ] );
	return ( east, north ) => own.some( ( [ e, n, r ] ) => Math.hypot( e - east, n - north ) < r );

}

// A ring's eight corners, metres ( across, deep ): a square's, each cut off by so much of it.
function corners( [ , w, d, cut = 0, x = 0, z = 0 ] ) {

	const a = w / 2, b = d / 2, u = a * ( 1 - cut ), v = b * ( 1 - cut );
	return [ [ u, - b ], [ a, - v ], [ a, v ], [ u, b ], [ - u, b ], [ - a, v ], [ - a, - v ], [ - u, - b ] ].map( ( [ p, q ] ) => [ p + x, q + z ] );

}

/**
 * A famous tower's faces: { position, normal, colour, glow } as plain lists, in metres east, up and north of its own foot, four corners a face.
 * lights: the day's floodlights (tower-lights.js).
 */
export function shapeOf( { turn, hue, stacks, hues = [], lit = [] }, lights ) {

	const s = Math.sin( turn * RAD ), c = Math.cos( turn * RAD ), out = { position: [], normal: [], colour: [], glow: [] }, plain = new Color(), glow = new Color();
	const put = ( points, mid ) => {

		const [ a, b, , d ] = points, u = b.map( ( v, k ) => v - a[ k ] ), w = d.map( ( v, k ) => v - a[ k ] );
		// ( east, up, north ) is left-handed: the way round is the scene's, once east is turned to -x.
		const n = [ u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ], long = Math.hypot( ...n ) || 1;
		plain.set( hues.find( ( [ from, to ] ) => mid >= from && mid < to )?.[ 2 ] ?? hue );
		const by = lit.find( ( [ from, to ] ) => mid >= from && mid < to )?.[ 2 ];
		if ( by === undefined ) glow.setRGB( 0, 0, 0 ); else glow.set( lights[ by ] ?? by );
		for ( const p of points ) { out.position.push( ...p ); out.normal.push( n[ 0 ] / long, n[ 1 ] / long, n[ 2 ] / long ); out.colour.push( plain.r, plain.g, plain.b ); out.glow.push( glow.r, glow.g, glow.b ); }

	};
	for ( const rings of stacks ) {

		const at = rings.map( ring => corners( ring ).map( ( [ x, z ] ) => [ x * c + z * s, ring[ 0 ], z * c - x * s ] ) );
		for ( let i = 0; i + 1 < rings.length; i ++ ) for ( let k = 0; k < 8; k ++ ) {

			const j = ( k + 1 ) % 8, [ a, b, e, f ] = [ at[ i ][ k ], at[ i ][ j ], at[ i + 1 ][ j ], at[ i + 1 ][ k ] ];
			// (A corner that isn't cut has no width.)
			if ( Math.hypot( a[ 0 ] - b[ 0 ], a[ 2 ] - b[ 2 ] ) < 0.05 && Math.hypot( e[ 0 ] - f[ 0 ], e[ 2 ] - f[ 2 ] ) < 0.05 ) continue;
			const flat = rings[ i ][ 0 ] === rings[ i + 1 ][ 0 ];
			put( Math.hypot( a[ 0 ] - b[ 0 ], a[ 2 ] - b[ 2 ] ) < 0.05 ? [ f, a, b, e ] : [ a, b, e, f ], flat ? rings[ i ][ 0 ] - 0.1 : ( rings[ i ][ 0 ] + rings[ i + 1 ][ 0 ] ) / 2 );

		}

		const top = at.at( - 1 ), high = rings.at( - 1 )[ 0 ] - 0.1;
		put( [ top[ 0 ], top[ 1 ], top[ 2 ], top[ 3 ] ], high );
		put( [ top[ 0 ], top[ 3 ], top[ 4 ], top[ 7 ] ], high );
		put( [ top[ 4 ], top[ 5 ], top[ 6 ], top[ 7 ] ], high );

	}

	return out;

}

// Greys and browns for those the map has no colour for.
const PLAIN = [ 0x9a968f, 0xaaa59c, 0x868a90, 0x9b8878, 0xb7b1a7, 0x7f8a96, 0x8ea0ac ];

const WINDOWS = `
if ( cityDark > 0.01 ) {
	if ( vGlow.r + vGlow.g + vGlow.b > 0.01 ) totalEmissiveRadiance += vGlow * cityDark * 0.85;
	else if ( abs( vUp ) < 0.6 ) {
		// Its rooms with the lights on; from further off, several to a light, so that they never shimmer.
		vec2 at = vFace / vec2( 4.4, 3.9 );
		float level = max( 0.0, log2( max( fwidth( at.x ), fwidth( at.y ) ) * 2.4 + 1e-5 ) ), whole = floor( level );
		vec3 lamp = mix( vec3( 1.0, 0.72, 0.42 ), vec3( 0.86, 0.92, 1.0 ), farChance( vec2( vOwn * 91.0, 3.0 ) ) * 0.75 );
		totalEmissiveRadiance += lamp * mix( farRooms( at, whole ), farRooms( at, whole + 1.0 ), level - whole ) * cityDark;
	}
}
`;
const CHANCE = `
varying vec3 vGlow;
varying vec2 vFace;
varying float vUp;
varying float vOwn;
uniform float cityDark;
float farChance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1130 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); }
float farRooms( vec2 at, float level ) {
	vec2 cell = floor( at / exp2( level ) );
	float own = farChance( cell + level * 17.0 + floor( vOwn * 400.0 ) ), row = farChance( vec2( cell.y + 5.0, floor( vOwn * 700.0 ) ) );
	// (More of them make a smoother light.)
	return mix( step( 0.62, own * 0.75 + row * 0.25 ) * ( 0.3 + 0.55 * own ), 0.1 + 0.32 * own, clamp( level * 0.3, 0.0, 0.7 ) );
}
`;

// A tower's `until`: how near (m) it's left out, as its real one, or the plain block for it, is drawn there.
function material( key ) {

	const made = new MeshLambertMaterial( key === 'famous' ? { vertexColors: true } : {} );
	made.onBeforeCompile = shader => {

		shader.uniforms.cityDark = NIGHT;
		shader.vertexShader = shader.vertexShader.replace( '#include <common>', `#include <common>
attribute float until;
#ifndef USE_INSTANCING
attribute vec3 glow;
attribute vec2 middle;
#endif
varying vec3 vGlow;
varying vec2 vFace;
varying float vUp;
varying float vOwn;` ).replace( '#include <project_vertex>', `#include <project_vertex>
{
#ifdef USE_INSTANCING
	vec2 mid = instanceMatrix[ 3 ].xz;
	vec3 out_ = normalize( mat3( instanceMatrix ) * ( normal / vec3( dot( instanceMatrix[ 0 ], instanceMatrix[ 0 ] ), dot( instanceMatrix[ 1 ], instanceMatrix[ 1 ] ), dot( instanceMatrix[ 2 ], instanceMatrix[ 2 ] ) ) ) );
	vec3 stands = ( instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
	vGlow = vec3( 0.0 );
#else
	vec2 mid = middle;
	vec3 out_ = normal, stands = transformed;
	vGlow = glow;
#endif
	vUp = out_.y;
	vOwn = fract( dot( mid, vec2( 0.0137, 0.0291 ) ) );
	vec2 along = length( out_.xz ) > 0.01 ? normalize( vec2( - out_.z, out_.x ) ) : vec2( 1.0, 0.0 );
	vFace = vec2( dot( stands.xz - mid, along ), stands.y );
	if ( distance( mid, cameraPosition.xz ) < until ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
}` );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', `#include <common>${ CHANCE }` )
			.replace( '#include <color_fragment>', `#include <color_fragment>
{
	// Its floors and its bays, a little lighter and darker: no smooth slab.
	vec2 at = vFace / vec2( 9.0, 12.0 ), fine = fwidth( at );
	float shade = ( farChance( floor( at ) + floor( vOwn * 300.0 ) ) - 0.5 ) * 0.3 * ( 1.0 - smoothstep( 0.4, 1.4, max( fine.x, fine.y ) ) );
	diffuseColor.rgb *= 1.0 + shade * step( abs( vUp ), 0.6 );
}` )
			.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${ WINDOWS }` );

	};
	made.customProgramCacheKey = () => `far-towers-${ key }`;
	return made;

}

/**
 * @param city one of FAR_CITIES; blocks: its file's ( skyline-files.js's unpackSkyline: PER numbers each, m from its middle )
 * @param lat0, lon0 where the drive's place has its middle; ground( east, north ) => how high the land is there
 */
export function createFarTowers( { city, blocks, lat0, lon0, small = false, ground = () => 0, date = new Date() } ) {

	const PER = 7, cos = Math.cos( lat0 * RAD ), spot = ( lat, lon ) => [ ( lon - lon0 ) * RAD * R * cos, ( lat - lat0 ) * RAD * R ];
	const [ me, mn ] = spot( city.lat, city.lon ), lights = towerLights( date );
	const own = city.famous.map( tower => ( { tower, at: spot( ...tower.at ) } ) );

	// The famous ones, all in one piece.
	const parts = own.map( ( { tower, at } ) => ( { at, high: ground( ...at ) ?? 0, ...shapeOf( tower, lights ) } ) ), corners = parts.reduce( ( sum, p ) => sum + p.position.length / 3, 0 );
	const position = new Float32Array( corners * 3 ), normal = new Float32Array( corners * 3 ), colour = new Float32Array( corners * 3 ), glow = new Float32Array( corners * 3 ), middle = new Float32Array( corners * 2 ), famousUntil = new Float32Array( corners ), index = new Uint32Array( corners / 4 * 6 );
	let i = 0;
	for ( const p of parts ) p.from = i, i += p.position.length / 3;
	i = 0;
	for ( const p of parts ) for ( let k = 0; k < p.position.length; k += 3, i ++ ) {

		// (East is -x. A foot goes well down, as the ground's only roughly known.)
		const y = p.position[ k + 1 ];
		position.set( [ - p.at[ 0 ] - p.position[ k ], y <= 0 ? p.high - 12 : p.high + y, p.at[ 1 ] + p.position[ k + 2 ] ], i * 3 );
		normal.set( [ p.normal[ k ], - p.normal[ k + 1 ], - p.normal[ k + 2 ] ], i * 3 );
		colour.set( p.colour.slice( k, k + 3 ), i * 3 );
		glow.set( p.glow.slice( k, k + 3 ), i * 3 );
		middle.set( [ - p.at[ 0 ], p.at[ 1 ] ], i * 2 );

	}

	for ( let f = 0; f < corners / 4; f ++ ) index.set( [ 0, 1, 2, 0, 2, 3 ].map( k => f * 4 + k ), f * 6 );
	const shape = new BufferGeometry();
	for ( const [ name, list, size ] of [ [ 'position', position, 3 ], [ 'normal', normal, 3 ], [ 'color', colour, 3 ], [ 'glow', glow, 3 ], [ 'middle', middle, 2 ] ] ) shape.setAttribute( name, new BufferAttribute( list, size ) );
	shape.setAttribute( 'until', new BufferAttribute( famousUntil, 1 ) );
	shape.setIndex( new BufferAttribute( index, 1 ) );
	shape.computeBoundingSphere();
	const famous = new Mesh( shape, material( 'famous' ) );

	// The rest, a box each: not where a famous one stands.
	const kept = [];
	for ( let k = 0; k < blocks.length; k += PER ) {

		const e = blocks[ k ] + me, n = blocks[ k + 1 ] + mn;
		if ( blocks[ k + 5 ] >= ( small ? SMALL_TALL : TALL ) && ! own.some( ( { tower, at } ) => Math.hypot( at[ 0 ] - e, at[ 1 ] - n ) < tower.own ) ) kept.push( [ e, n, ...blocks.subarray( k + 2, k + PER ) ] );

	}

	const box = new BoxGeometry( 1, 1, 1 ).translate( 0, 0.5, 0 );
	// (Without its underside.)
	box.setIndex( [ ...box.index.array ].filter( ( _, j ) => j < 18 || j >= 24 ) );
	box.clearGroups();
	const rest = new InstancedMesh( box, material( 'rest' ), kept.length );
	const restUntil = new Float32Array( kept.length );
	box.setAttribute( 'until', new InstancedBufferAttribute( restUntil, 1 ) );
	const m = new Matrix4(), q = new Quaternion(), up = new Vector3( 0, 1, 0 ), at = new Vector3(), size = new Vector3(), hue = new Color();
	kept.forEach( ( [ e, n, along, across, turn, high, hex ], j ) => {

		m.compose( at.set( - e, ( ground( e, n ) ?? 0 ) - 12, n ), q.setFromAxisAngle( up, turn - Math.PI ), size.set( Math.max( 1, along - 1.5 ), high + 12, Math.max( 1, across - 1.5 ) ) );
		rest.setMatrixAt( j, m );
		rest.setColorAt( j, hue.set( hex || PLAIN[ j % PLAIN.length ] ).multiplyScalar( 0.9 ) );

	} );
	rest.computeBoundingSphere();
	const meshes = [ famous, rest ];
	for ( const mesh of meshes ) { mesh.name = 'skyline'; mesh.raycast = () => {}; mesh.matrixAutoUpdate = false; }

	// Which square each stands in: what it's left out for goes by whether that one has come yet.
	const squares = new Map();
	const squareOf = ( e, n, half, side ) => {

		const i = Math.floor( ( e + half ) / side ), j = Math.floor( ( n + half ) / side ), key = `${ i },${ j }`;
		if ( ! squares.has( key ) ) squares.set( key, { key, core: Math.abs( - half + ( i + 0.5 ) * side ) < half && Math.abs( - half + ( j + 0.5 ) * side ) < half, famous: [], rest: [], was: '' } );
		return squares.get( key );

	};
	let last = - Infinity, sorted = 0;

	return {
		until: { famous: famousUntil, rest: restUntil }, meshes, count: { famous: own.length, rest: kept.length, triangles: corners / 2 + kept.length * 10 },
		// Each frame. range: how far the real buildings are drawn; real() => the squares ( "i,j" ) that have come, round the first;
		// half, side: the first square's half side and the side of those round it (m; outskirts.js).
		// blocks( "i,j" ) => whether the plain blocks (skyline.js) of one stand. The famous stand in for theirs, near or far.
		update( { range, real = () => new Set(), blocks = () => false, shown = true, half = 600, side = 1200, now = performance.now() } ) {

			for ( const mesh of meshes ) mesh.visible = shown;
			if ( ! shown || now - last < 250 ) return;
			last = now;
			if ( sorted !== side ) {

				sorted = side;
				squares.clear();
				for ( const p of parts ) squareOf( ...p.at, half, side ).famous.push( p );
				kept.forEach( ( [ e, n ], j ) => squareOf( e, n, half, side ).rest.push( j ) );

			}

			const come = real();
			for ( const square of squares.values() ) {

				const there = square.core || come.has( square.key ) ? range : 0, block = blocks( square.key ), is = `${ there },${ block }`;
				if ( is === square.was ) continue;
				square.was = is;
				for ( const p of square.famous ) famousUntil.fill( there, p.from, p.from + p.position.length / 3 );
				for ( const j of square.rest ) restUntil[ j ] = block ? 1e9 : there;
				if ( square.famous.length ) shape.attributes.until.needsUpdate = true;
				if ( square.rest.length ) box.attributes.until.needsUpdate = true;

			}

		},
		dispose() { for ( const mesh of meshes ) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } },
	};

}
