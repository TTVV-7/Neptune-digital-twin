import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, FrontSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace, Vector3 } from 'three';
import { Numbers } from './lists.js';
import { whole } from './slices.js';
import { HIGH, PLATFORM, SLAB, STAIR, TRACK } from './underground.js';

// What's under the ground, built (underground.js works out where it is): the road tunnels, the ramps
// down to them in their open cuts, the ways under a street on foot, the subway's tunnels, its
// stations and the ways down to those. Every one is a "tube": a line with a floor, a width and a
// height, roofed wherever there's ground enough over it. Where two run into each other (a slip
// road, the other track, a station round its tracks) each leaves its wall out inside the other.
//
// Inside, the light is the tunnel's own: drawn by the material below from how far along, how high and
// how far in each spot is, so it costs no lamps. The roof's drawn but not solid (`cover`): the ground
// under a car is found by looking down from a little over it, and that look must not find a roof.

const PART = { road: 0, bed: 1, plain: 2, wall: 3, bore: 4, tile: 5, roof: 6, platform: 7, lamp: 8, metal: 9, rail: 10, face: 11 };
const KERB = 0.9;	// the walkway along each side of a road tunnel
const THICK = 0.3;	// a cut's wall
const RAIL_HALF = 2.35;
// How the walls turn over into the roof: [ in from the wall, down from the roof ], as in a real one.
const HAUNCH = { road: [ [ 0, 1.15 ], [ 0.4, 0.42 ], [ 1.25, 0 ] ], rail: [ [ 0, 1.7 ], [ 0.3, 0.75 ], [ 0.85, 0.2 ], [ 1.6, 0 ] ] };
const LAMPS = { road: 12, path: 8, rail: 18, hall: 6, stair: 5 };
const C = 16;
const cellOf = ( x, y ) => ( Math.floor( x / C ) + 32768 ) * 65536 + Math.floor( y / C ) + 32768;

// --- the tubes ---------------------------------------------------------------------------------

const halfOf = ( kind, width ) => kind === 'road' ? width / 2 + KERB : kind === 'path' ? Math.max( 1.7, width / 2 + 0.3 ) : kind === 'stair' ? STAIR / 2 : RAIL_HALF;

/**
 * The city's tubes, each cut where its roof begins.
 * @param city its record: roads (road[ 6 ]: 1 a tunnel, 2 an open cut, 3 a way down to a station) and under
 * @param at ( x, y ) => the ground's height
 */
export function tubesOf( city, at ) {

	const tubes = [];
	// (Whether a spot's in a station, or a few metres from one: its roof is over the tracks there, stretch by stretch.)
	const stations = ( city.under?.halls ?? [] ).map( ( { line, half } ) => {

		const p = [], far = half + 8;
		for ( let i = 0; i + 1 < line.length; i += 2 ) p.push( [ line[ i ] / 10, line[ i + 1 ] / 10 ] );
		const [ x0, x1, y0, y1 ] = [ 0, 1 ].flatMap( k => [ Math.min( ...p.map( q => q[ k ] ) ) - far, Math.max( ...p.map( q => q[ k ] ) ) + far ] );
		return ( x, y ) => x > x0 && x < x1 && y > y0 && y < y1 && p.some( ( a, i ) => {

			const b = p[ i + 1 ] ?? a, dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.max( 0, Math.min( 1, ( ( x - a[ 0 ] ) * dx + ( y - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
			return Math.hypot( a[ 0 ] + dx * t - x, a[ 1 ] + dy * t - y ) < far;

		} );

	} );
	const add = ( flat, heights, o ) => {

		const p = [], half = o.half, need = o.high + SLAB - 0.05;
		for ( let i = 0; i < heights.length; i ++ ) p.push( [ flat[ i * 2 ] / 10, flat[ i * 2 + 1 ] / 10, heights[ i ] / 10 ] );
		if ( p.length < 2 ) return;
		// How much ground's over it (the least, from side to side).
		const cover = p.map( ( [ x, y, h ], i ) => {

			const a = p[ Math.max( 0, i - 1 ) ], b = p[ Math.min( p.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, nx = - ( b[ 1 ] - a[ 1 ] ) / l * half, ny = ( b[ 0 ] - a[ 0 ] ) / l * half;
			return Math.min( at( x, y ), at( x + nx, y + ny ), at( x - nx, y - ny ) ) - h;

		} );
		const points = [], roofed = [];
		p.forEach( ( q, i ) => {

			if ( i ) {

				const a = p[ i - 1 ], ca = cover[ i - 1 ] - need, cb = cover[ i ] - need;
				if ( ! o.open && ca < 0 !== cb < 0 ) { const t = ca / ( ca - cb ); if ( t > 0.02 && t < 0.98 ) points.push( a.map( ( v, k ) => v + ( q[ k ] - v ) * t ) ); }

			}

			points.push( q );

		} );
		// (Which stretches have a roof, asked of each one's middle now that they're cut.)
		for ( let i = 0; i + 1 < points.length; i ++ ) {

			const [ x, y, h ] = [ 0, 1, 2 ].map( k => ( points[ i ][ k ] + points[ i + 1 ][ k ] ) / 2 ), a = points[ i ], b = points[ i + 1 ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, nx = - ( b[ 1 ] - a[ 1 ] ) / l * half, ny = ( b[ 0 ] - a[ 0 ] ) / l * half;
			roofed[ i ] = ! o.open && Math.min( at( x, y ), at( x + nx, y + ny ), at( x - nx, y - ny ) ) - h >= need;

		}

		// (A dip in the ground a few metres long, that the roof still just clears, doesn't open a hole in it.)
		for ( let i = 1; ! o.open && i < points.length - 1; i ++ ) if ( ! roofed[ i ] && roofed[ i - 1 ] ) {

			let j = i, long = 0, least = Infinity;
			for ( ; j < points.length - 1 && ! roofed[ j ]; j ++ ) { long += Math.hypot( points[ j + 1 ][ 0 ] - points[ j ][ 0 ], points[ j + 1 ][ 1 ] - points[ j ][ 1 ] ); least = Math.min( least, at( points[ j ][ 0 ], points[ j ][ 1 ] ) - points[ j ][ 2 ] ); }
			if ( j < points.length - 1 && long < 12 && least > o.high - 0.4 ) roofed.fill( true, i, j );

		}

		// (A railway's come with a point every few metres, straight on or not: only those that turn it are kept. A big city's subways were
		// a fifth of what a phone had to hold there.)
		if ( o.kind === 'rail' ) ease( points, roofed, points.map( ( [ x, y ] ) => stations.some( near => near( x, y ) ) ) );

		const along = [ 0 ];
		for ( let i = 1; i < points.length; i ++ ) along.push( along[ i - 1 ] + Math.hypot( points[ i ][ 0 ] - points[ i - 1 ][ 0 ], points[ i ][ 1 ] - points[ i - 1 ][ 1 ] ) );
		const sides = points.map( ( _, i ) => {

			const n = [ 0, 0 ];
			for ( const [ a, b ] of [ [ i - 1, i ], [ i, i + 1 ] ] ) if ( a >= 0 && b < points.length ) { const l = Math.hypot( points[ b ][ 0 ] - points[ a ][ 0 ], points[ b ][ 1 ] - points[ a ][ 1 ] ) || 1; n[ 0 ] -= ( points[ b ][ 1 ] - points[ a ][ 1 ] ) / l; n[ 1 ] += ( points[ b ][ 0 ] - points[ a ][ 0 ] ) / l; }
			const l = Math.hypot( ...n ) || 1;
			return [ n[ 0 ] / l, n[ 1 ] / l ];

		} );
		tubes.push( { ...o, id: tubes.length, points, roofed, along, sides, capped: o.capped ?? [ false, false ] } );

	};

	for ( const [ line, width, kind, heights, , , bored ] of city.roads ) {

		if ( ! bored || ! heights || line.length < 4 ) continue;
		const what = bored === 3 ? 'stair' : kind === 'path' ? 'path' : 'road';
		add( line, heights, { kind: what, high: HIGH[ what ], half: halfOf( what, width ), width, open: bored === 2, laid: bored === 2 } );

	}

	for ( const [ line, y, how, cap0, cap1 ] of city.under?.tracks ?? [] ) add( line, y, { kind: 'rail', high: HIGH.rail, half: RAIL_HALF, open: how === 2, capped: [ !! cap0, !! cap1 ] } );
	for ( const { line, y, half, tracks, name } of city.under?.halls ?? [] ) add( line, y, { kind: 'hall', high: HIGH.hall, half, tracks, name } );
	mitre( tubes );
	return tubes;

}

// Leaves out the points of a line that lie on it anyway (to a hand's breadth: they're only to the decimetre), under one roof all the way. (`kept`: which stay whatever they are.)
const OFF_LINE = 0.07, LONGEST = 40;
function ease( points, roofed, kept ) {

	const keep = [ 0 ], n = points.length;
	const straight = ( i, j ) => {

		const a = points[ i ], b = points[ j ], dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], l = Math.hypot( dx, dy );
		if ( l > LONGEST || l < 0.01 ) return false;
		for ( let k = i + 1; k < j; k ++ ) {

			const p = points[ k ], t = ( ( p[ 0 ] - a[ 0 ] ) * dx + ( p[ 1 ] - a[ 1 ] ) * dy ) / l / l;
			if ( t <= 0 || t >= 1 || Math.abs( ( p[ 0 ] - a[ 0 ] ) * dy - ( p[ 1 ] - a[ 1 ] ) * dx ) / l > OFF_LINE || Math.abs( a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t - p[ 2 ] ) > OFF_LINE ) return false;

		}

		return true;

	};
	for ( let i = 1; i < n - 1; i ++ ) if ( kept[ i ] || roofed[ i ] !== roofed[ i - 1 ] || ! roofed[ i ] || ! straight( keep[ keep.length - 1 ], i + 1 ) ) keep.push( i );
	if ( n > 1 ) keep.push( n - 1 );
	roofed.splice( 0, roofed.length, ...keep.slice( 0, - 1 ).map( i => roofed[ i ] ) );
	points.splice( 0, n, ...keep.map( i => points[ i ] ) );

}

// Where one tube's end is the next one's beginning, both end square to the bend between them, so
// their walls meet.
function mitre( tubes ) {

	const spots = new Map();
	for ( const tube of tubes ) if ( tube.kind !== 'hall' ) for ( const end of [ 0, tube.points.length - 1 ] ) {

		// (The heights are to the decimetre too: by the nearest metre or two of them either way.)
		const p = tube.points[ end ], x = Math.round( p[ 0 ] ), y = Math.round( p[ 1 ] );
		let ends = null;
		for ( let i = - 1; i <= 1 && ! ends; i ++ ) for ( let j = - 1; j <= 1 && ! ends; j ++ ) ends = spots.get( `${ tube.kind },${ x + i },${ y + j }` )?.find( e => { const q = e[ 0 ][ 0 ].points[ e[ 0 ][ 1 ] ]; return Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ) < 0.5 && Math.abs( q[ 2 ] - p[ 2 ] ) < 1; } ) ?? null;
		if ( ends ) { ends.push( [ tube, end ] ); continue; }
		const k = `${ tube.kind },${ x },${ y }`;
		if ( ! spots.has( k ) ) spots.set( k, [] );
		spots.get( k ).push( [ [ tube, end ] ] );

	}

	for ( const list of spots.values() ) for ( const ends of list ) {

		if ( ends.length !== 2 ) continue;
		const [ [ a, i ], [ b, j ] ] = ends, sa = a.sides[ i ], sb = b.sides[ j ], turn = ( i === 0 ) === ( j === 0 ) ? - 1 : 1;
		const x = sa[ 0 ] + sb[ 0 ] * turn, y = sa[ 1 ] + sb[ 1 ] * turn, l = Math.hypot( x, y );
		if ( l < 1.6 ) continue;	// (more than a bend: two ways side by side)
		a.sides[ i ] = [ x / l, y / l ];
		b.sides[ j ] = [ x / l * turn, y / l * turn ];
		b.points[ j ] = a.points[ i ].slice();	// (to the decimetre, before)

	}

}

// Asks which tube a spot's in.
function lookup( tubes ) {

	const cells = new Map();
	for ( const tube of tubes ) for ( let i = 0; i + 1 < tube.points.length; i ++ ) {

		const a = tube.points[ i ], b = tube.points[ i + 1 ], s = { tube, i, a, b, l: Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 0.01 }, pad = tube.half + 0.5;
		for ( let cx = Math.floor( ( Math.min( a[ 0 ], b[ 0 ] ) - pad ) / C ); cx <= Math.floor( ( Math.max( a[ 0 ], b[ 0 ] ) + pad ) / C ); cx ++ ) for ( let cy = Math.floor( ( Math.min( a[ 1 ], b[ 1 ] ) - pad ) / C ); cy <= Math.floor( ( Math.max( a[ 1 ], b[ 1 ] ) + pad ) / C ); cy ++ ) {

			const k = cellOf( cx * C + 1, cy * C + 1 );
			if ( ! cells.has( k ) ) cells.set( k, [] );
			cells.get( k ).push( s );

		}

	}

	// ( x, y, h ): the tube round that spot (its floor under it, its roof over it), and there its
	// floor, its ceiling, t along the stretch and how far off its middle. The lowest floor's, of several.
	return ( x, y, h, { not = null, inset = 0, only = null } = {} ) => {

		let best = null;
		for ( const { tube, i, a, b, l } of cells.get( cellOf( x, y ) ) ?? [] ) {

			if ( tube === not || only && ! only( tube, i ) ) continue;
			const ex = ( b[ 0 ] - a[ 0 ] ) / l, ey = ( b[ 1 ] - a[ 1 ] ) / l, d = ( x - a[ 0 ] ) * ex + ( y - a[ 1 ] ) * ey, off = - ( x - a[ 0 ] ) * ey + ( y - a[ 1 ] ) * ex;
			if ( d < - 0.02 || d > l + 0.02 ) {

				// (Round the outside of a bend, between one stretch's end and the next's.)
				if ( ! ( d < 0 && d > - 1 && i > 0 || d > l && d < l + 1 && i + 2 < tube.points.length ) ) continue;

			}

			if ( Math.abs( off ) > tube.half - inset ) continue;
			const t = Math.max( 0, Math.min( 1, d / l ) ), floor = a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t, ceiling = tube.roofed[ i ] ? floor + tube.high : Infinity;
			if ( h < floor - 1 || h > ceiling + 0.3 ) continue;
			if ( ! best || ( tube.kind === 'hall' ? floor < best.floor + 0.3 : floor < best.floor - 0.3 && best.tube.kind !== 'hall' ) ) best = { tube, i, t, off, floor, ceiling };

		}

		return best;

	};

}

// How far in from the daylight every point of every tube is (m along it, through where they join).
function depths( tubes ) {

	const key = p => `${ Math.round( p[ 0 ] ) },${ Math.round( p[ 1 ] ) },${ Math.round( p[ 2 ] / 3 ) }`, spots = new Map();
	for ( const tube of tubes ) tube.out = tube.points.map( ( _, i ) => ( i ? tube.roofed[ i - 1 ] : true ) && ( i < tube.roofed.length ? tube.roofed[ i ] : true ) ? 1e4 : 0 );
	for ( let round = 0, more = true; more && round < 12; round ++ ) {

		more = false;
		for ( const tube of tubes ) {

			const { out, along, points } = tube;
			for ( const i of [ 0, points.length - 1 ] ) out[ i ] = Math.min( out[ i ], spots.get( key( points[ i ] ) ) ?? 1e4 );
			for ( let i = 1; i < out.length; i ++ ) out[ i ] = Math.min( out[ i ], out[ i - 1 ] + along[ i ] - along[ i - 1 ] );
			for ( let i = out.length - 2; i >= 0; i -- ) out[ i ] = Math.min( out[ i ], out[ i + 1 ] + along[ i + 1 ] - along[ i ] );
			points.forEach( ( p, i ) => { const k = key( p ); if ( out[ i ] < ( spots.get( k ) ?? 1e4 ) - 0.5 ) { spots.set( k, out[ i ] ); more = true; } } );

		}

	}

}

// --- drawing them --------------------------------------------------------------------------------

// Points, three numbers of what they're of ( m along, m across or up, m in from the daylight ), the
// part, and a number of the part's own.
class Lining {

	constructor() { this.position = []; this.tun = []; this.part = []; this.index = []; }
	quad( a, b, c, d, ta, tb, tc, td, part, extra = 0 ) {

		const n = this.position.length / 3;
		this.position.push( ...a, ...b, ...c, ...d );
		this.tun.push( ...ta, ...tb, ...tc, ...td );
		for ( let i = 0; i < 4; i ++ ) this.part.push( part, extra );
		this.index.push( n, n + 1, n + 2, n, n + 2, n + 3 );

	}
	mesh( material, name ) {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		g.setAttribute( 'tun', new BufferAttribute( new Float32Array( this.tun ), 3 ) );
		g.setAttribute( 'part', new BufferAttribute( new Float32Array( this.part ), 2 ) );
		g.setIndex( this.index );
		g.computeBoundingBox();
		g.computeBoundingSphere();
		const mesh = new Mesh( g, material );
		mesh.name = name;
		return mesh;

	}

}

// ( day: how much daylight comes in at the mouths, 0 to 1; lamps: how bright its own are. )
// car: where the ride's lamps are, aim: which way they shine, beam: how bright (0: out).
export const tunnelLight = { day: { value: 1 }, lamps: { value: 1 }, car: { value: new Vector3() }, aim: { value: new Vector3( 0, 0, 1 ) }, beam: { value: 0 } };

const linings = new Map();
function liningMaterial( side = DoubleSide ) {

	if ( linings.has( side ) ) return linings.get( side );
	const lining = new MeshBasicMaterial( { color: 0xffffff, side, fog: false } );
	linings.set( side, lining );
	lining.onBeforeCompile = shader => {

		shader.uniforms.tunDay = tunnelLight.day;
		shader.uniforms.tunLamps = tunnelLight.lamps;
		shader.uniforms.tunCar = tunnelLight.car;
		shader.uniforms.tunAim = tunnelLight.aim;
		shader.uniforms.tunBeam = tunnelLight.beam;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec3 tun;\nattribute vec2 part;\nvarying vec3 vTun;\nvarying vec2 vPart;\nvarying float vAway;\nvarying vec3 vSpot;' )
			.replace( '#include <project_vertex>', '#include <project_vertex>\nvTun = tun;\nvPart = part;\nvAway = length( mvPosition.xyz );\nvSpot = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', `#include <common>
varying vec3 vTun;
varying vec2 vPart;
varying float vAway;
uniform float tunDay;
uniform float tunLamps;
varying vec3 vSpot;
uniform vec3 tunCar;
uniform vec3 tunAim;
uniform float tunBeam;
// The lamps as a shiny surface shows them: from a spot, a ray r off it up to the roof, \`rise\` m over
// the spot, comes to it at ( along, across ); two rows of lamps there, \`row\` either side of the middle.
// The further off, the more it's smeared.
float tunShine( float along, float across, float row, float far2 ) {
	float w = 0.3 + 0.05 * far2, l = 1.3 + 0.12 * far2, a = ( fract( along / 12.0 + 0.5 ) - 0.5 ) * 12.0, d = abs( across ) - row;
	return exp( - d * d / ( w * w ) ) * min( 1.0, 0.3 / w + 0.15 ) * mix( exp( - a * a / ( l * l ) ), 0.3, clamp( far2 / 60.0, 0.0, 1.0 ) );
}
float tunHash( vec2 p ) { p = mod( p, 251.0 ); return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float tunNoise( vec2 p ) {
	vec2 i = floor( p ), f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( tunHash( i ), tunHash( i + vec2( 1, 0 ) ), f.x ), mix( tunHash( i + vec2( 0, 1 ) ), tunHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
// A line at every whole v, w wide, that fades where it's finer than a pixel.
float tunLine( float v, float w ) {
	float px = fwidth( v ) + 1e-5, d = abs( fract( v - 0.5 ) - 0.5 );
	return ( 1.0 - smoothstep( w * 0.5, w * 0.5 + px, d ) ) * clamp( w / px, 0.0, 1.0 );
}
// One at v = at.
float tunMark( float v, float at, float w ) { float px = fwidth( v ) + 1e-5; return ( 1.0 - smoothstep( w * 0.5, w * 0.5 + px, abs( v - at ) ) ) * clamp( w / px, 0.0, 1.0 ); }` )
			.replace( '#include <color_fragment>', `
float tunAlong = vTun.x, tunSide = vTun.y, tunOwn = vPart.y;
int tunPart = int( vPart.x + 0.5 );
float grain = mix( tunNoise( vec2( tunAlong, tunSide ) * 23.0 ), 0.5, clamp( vAway / 30.0, 0.0, 1.0 ) ), stain = tunNoise( vec2( tunAlong * 0.35, tunSide * 0.8 ) );
vec3 c = vec3( 0.5 );
float every = 12.0, wash = 1.0, own = 0.0, shine = 0.0, glint = 0.0;
vec3 ray = vSpot - cameraPosition, eyeWay = ray / max( vAway, 0.01 );
vec3 stepX = dFdx( vSpot ), stepY = dFdy( vSpot );
if ( tunPart == ${ PART.road } ) {
	// Asphalt, darker down the wheels' tracks; its lines: the edges, and down the middle.
	float half1 = abs( tunOwn ), a = abs( tunSide );
	c = vec3( 0.105, 0.107, 0.11 ) * ( 0.8 + 0.4 * grain ) * ( 0.85 + 0.3 * stain );
	float line = tunMark( a, half1 - 0.35, 0.14 ), dash = step( fract( tunAlong / 9.0 ), 0.36 );
	vec3 paint = vec3( 0.75, 0.74, 0.7 );
	if ( half1 > 2.8 ) {
		if ( tunOwn > 0.0 ) { float two = tunMark( a, 0.13, 0.11 ); c = mix( c, vec3( 0.72, 0.5, 0.06 ), two * 0.9 ); }
		else if ( half1 > 4.6 && half1 < 8.0 ) line = max( line, tunMark( a, half1 > 5.6 ? 1.75 : 0.0, 0.14 ) * dash );
		if ( half1 >= 8.0 ) line = max( line, tunLine( ( a - 0.0 ) / 3.6 , 0.04 ) * step( 1.0, a ) * step( a, half1 - 1.5 ) * dash );
	}
	c = mix( c, paint, line * ( 0.65 + 0.3 * grain ) );
	// Studs along both edges, that the headlights catch.
	glint = step( abs( a - half1 + 0.62 ), 0.06 + 0.02 * step( 40.0, vAway ) ) * step( abs( fract( tunAlong / 6.0 ) - 0.5 ), 0.012 + vAway * 0.0002 );
	// A polished road: the lamps overhead in it, long streaks toward you.
	float ax = dFdx( tunAlong ), ay = dFdy( tunAlong ), sx = dFdx( tunSide ), sy = dFdy( tunSide ), turn = ax * sy - ay * sx;
	if ( abs( turn ) > 1e-12 && ray.y < - 0.05 && vAway < 160.0 ) {
		vec2 off = ray.xz * ( 5.0 / - ray.y ), wayA = normalize( ( stepX.xz * sy - stepY.xz * sx ) / turn ), wayS = normalize( ( stepY.xz * ax - stepX.xz * ay ) / turn );
		float far2 = length( off );
		shine = tunShine( tunAlong + dot( off, wayA ), tunSide + dot( off, wayS ), half1 > 3.0 ? half1 * 0.5 : 0.0, far2 ) * ( 0.05 + 0.75 * pow( 1.0 - abs( eyeWay.y ), 5.0 ) ) * ( 0.55 + 0.6 * stain ) * smoothstep( 160.0, 90.0, vAway );
	}
} else if ( tunPart == ${ PART.bed } ) {
	// A railway's bed: concrete with its ties, dark with grease between the rails.
	c = vec3( 0.2, 0.19, 0.175 ) * ( 0.75 + 0.5 * grain );
	float tie = tunLine( tunAlong / 0.75, 0.34 ) * step( abs( tunSide ), 1.25 );
	c = mix( c, vec3( 0.3, 0.29, 0.27 ), tie * 0.8 );
	c *= 1.0 - 0.45 * ( 1.0 - smoothstep( 0.2, 0.7, abs( tunSide ) ) );
	every = 18.0;
} else if ( tunPart == ${ PART.wall } ) {
	// Pale panels up to 3 m, their joints, a dark foot thrown up by the wheels; bare concrete over them.
	float panel = step( tunSide, 3.0 );
	c = mix( vec3( 0.34, 0.33, 0.31 ), vec3( 0.74, 0.74, 0.7 ), panel ) * ( 0.88 + 0.16 * stain + 0.08 * grain );
	c *= 1.0 - 0.45 * panel * max( tunLine( tunAlong / 2.4, 0.012 ), tunLine( tunSide / 1.5, 0.018 ) );
	c = mix( c, vec3( 0.05, 0.18, 0.42 ), tunMark( tunSide, 3.06, 0.16 ) );
	c *= 0.5 + 0.5 * smoothstep( 0.0, 1.3, tunSide + stain * 0.5 );
	wash = 0.8 + 0.5 * smoothstep( 5.2, 1.0, tunSide );
	// (Glazed: the lamps, faint, in the panels. tunOwn: the road's width.)
	vec3 out1 = normalize( cross( stepX, stepY ) );
	if ( dot( out1, eyeWay ) > 0.0 ) out1 = - out1;
	vec3 off = reflect( eyeWay, out1 );
	if ( panel > 0.5 && off.y > 0.02 && vAway < 90.0 ) {
		float reach = ( 5.2 - tunSide ) / off.y, near = dot( off, out1 ) * reach, middle = abs( tunOwn ) * 0.5 + ${ KERB };
		vec3 way = normalize( cross( out1, vec3( 0.0, 1.0, 0.0 ) ) );
		float sense = sign( dot( stepX, way ) * dFdx( tunAlong ) + dot( stepY, way ) * dFdy( tunAlong ) );
		shine = tunShine( tunAlong + dot( off, way ) * reach * sense, near - middle, abs( tunOwn ) > 6.0 ? abs( tunOwn ) * 0.25 : 0.0, reach ) * ( 0.06 + 0.6 * pow( 1.0 - abs( dot( eyeWay, out1 ) ), 4.0 ) ) * smoothstep( 90.0, 50.0, vAway );
	}
	// A way through to the next tunnel every 100 m: a green door in a lit frame.
	if ( tunOwn > 0.0 ) {
		float door = ( fract( tunAlong / 100.0 ) - 0.5 ) * 100.0, high2 = tunSide - 0.4;
		float frame = step( abs( door ), 1.05 ) * step( high2, 2.45 ), leaf = step( abs( door ), 0.85 ) * step( high2, 2.2 );
		if ( frame > 0.5 ) { c = mix( vec3( 0.1, 0.95, 0.45 ), vec3( 0.03, 0.24, 0.13 ) * ( 0.8 + 0.3 * stain ), leaf ); own = ( 1.0 - leaf ) * 0.7; c = mix( c, vec3( 0.6 ), leaf * step( abs( door - 0.6 ), 0.06 ) * step( abs( high2 - 1.0 ), 0.12 ) ); shine = 0.0; }
	}
} else if ( tunPart == ${ PART.bore } ) {
	// A subway's bored rings, and the cables along them.
	c = vec3( 0.27, 0.262, 0.245 ) * ( 0.72 + 0.42 * stain + 0.16 * grain );
	c *= 1.0 - 0.5 * tunLine( tunAlong / 1.5, 0.03 );
	c *= 1.0 - 0.75 * ( tunMark( tunSide, 1.9, 0.09 ) + tunMark( tunSide, 2.15, 0.07 ) + tunMark( tunSide, 2.35, 0.07 ) );
	c *= 0.6 + 0.4 * smoothstep( 0.0, 1.0, tunSide );
	every = 18.0; wash = 0.72;
	// (tunOwn: the wall its lamps are on, or the one across from them: a bright patch round each.)
	{ float a = ( fract( tunAlong / 18.0 + 0.5 ) - 0.5 ) * 18.0, u = tunSide - 3.0; wash += tunOwn > 0.5 ? 2.2 * exp( - ( a * a / 5.0 + u * u / 2.2 ) ) : 1.0 * exp( - ( a * a / 14.0 + u * u / 7.0 ) ); }
} else if ( tunPart == ${ PART.tile } ) {
	// Small white tiles, with a band of the line's colour.
	c = vec3( 0.76, 0.765, 0.74 ) * ( 0.94 + 0.08 * tunHash( floor( vec2( tunAlong / 0.3 + floor( tunSide / 0.15 ) * 0.5, tunSide / 0.15 ) ) ) );
	float row = floor( tunSide / 0.15 );
	c *= 1.0 - 0.3 * max( tunLine( tunAlong / 0.3 + row * 0.5, 0.05 ), tunLine( tunSide / 0.15, 0.09 ) );
	vec3 band = tunOwn < 0.5 ? vec3( 0.02, 0.2, 0.5 ) : tunOwn < 1.5 ? vec3( 0.5, 0.06, 0.05 ) : tunOwn < 2.5 ? vec3( 0.03, 0.36, 0.2 ) : vec3( 0.62, 0.36, 0.03 );
	c = mix( c, band, smoothstep( 2.34, 2.36, tunSide ) * ( 1.0 - smoothstep( 2.7, 2.72, tunSide ) ) );
	c *= 0.75 + 0.25 * smoothstep( 0.0, 0.5, tunSide );
	every = 6.0;
} else if ( tunPart == ${ PART.roof } ) {
	c = vec3( 0.25, 0.245, 0.235 ) * ( 0.78 + 0.3 * stain + 0.14 * grain );
	c *= 1.0 - 0.35 * tunLine( tunAlong / 4.8, 0.012 );
	wash = 0.62;
	every = max( tunOwn, 1.0 );
} else if ( tunPart == ${ PART.platform } ) {
	// A platform: slabs, and the yellow strip along its edge (tunSide: m back from it).
	c = vec3( 0.42, 0.41, 0.39 ) * ( 0.86 + 0.2 * grain + 0.1 * stain );
	c *= 1.0 - 0.3 * max( tunLine( tunAlong / 1.2, 0.012 ), tunLine( tunSide / 1.2, 0.012 ) );
	c = mix( c, vec3( 0.8, 0.52, 0.04 ), step( 0.25, tunSide ) * step( tunSide, 0.85 ) * ( 0.75 + 0.25 * step( 0.5, fract( tunAlong * 5.0 ) ) ) );
	every = 6.0;
} else if ( tunPart == ${ PART.lamp } ) {
	c = tunOwn > 2.5 ? vec3( 1.0, 0.12, 0.06 ) : tunOwn > 1.5 ? vec3( 0.1, 1.0, 0.4 ) : tunOwn > 0.5 ? vec3( 1.0, 0.86, 0.62 ) : vec3( 1.0, 0.97, 0.9 );
	own = 1.0;
} else if ( tunPart == ${ PART.metal } ) {
	c = vec3( 0.5, 0.51, 0.52 ) * ( 0.85 + 0.2 * stain ) * ( 0.7 + 0.3 * tunOwn );
} else if ( tunPart == ${ PART.rail } ) {
	c = vec3( 0.52, 0.5, 0.48 );
	every = 18.0;
} else c = vec3( 0.46, 0.45, 0.43 ) * ( 0.8 + 0.3 * stain + 0.12 * grain );
if ( own < 0.5 ) {
	// Its lamps' pools along it; the daylight in from the mouth; and the dark of a long one's far end.
	float far1 = fwidth( tunAlong / every );
	float pool = mix( 0.5 + 0.5 * cos( 6.2831853 * tunAlong / every ), 0.5, clamp( far1 * 2.0, 0.0, 1.0 ) );
	vec3 lampLight = ( every > 14.0 ? vec3( 0.74, 0.66, 0.52 ) * ( 0.32 + 0.6 * pool * pool ) : every > 7.0 ? vec3( 1.0, 0.9, 0.72 ) * ( 0.55 + 0.45 * pool ) : vec3( 0.98, 0.98, 0.94 ) * ( 0.82 + 0.22 * pool ) );
	vec3 dayLight = vec3( 1.05, 1.1, 1.2 ) * tunDay * exp( - vTun.z / 13.0 );
	// The ride's own headlights: a warm patch on what's ahead of it.
	vec3 toSpot = vSpot - tunCar;
	float reach1 = length( toSpot ), beam = tunBeam * smoothstep( 0.72, 0.985, dot( toSpot / max( reach1, 0.01 ), tunAim ) ) * smoothstep( 0.6, 3.0, reach1 ) / ( 1.0 + reach1 * reach1 / 260.0 );
	c = c * ( lampLight * tunLamps * wash * mix( 1.0, own + 1.0, own ) + dayLight + vec3( 1.25, 1.18, 1.0 ) * beam ) + shine * vec3( 1.0, 0.92, 0.76 ) * tunLamps + glint * vec3( 1.0, 0.75, 0.3 ) * ( 0.35 + 2.5 * beam );
}
c = mix( c, vec3( 0.085, 0.075, 0.06 ), 1.0 - exp( - vAway * vAway / 160000.0 ) );
diffuseColor.rgb *= c;` );

	};

	return lining;

}

const cutMaterial = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } );
const GLOW = new Color( 0xe4eefc );
const CONCRETE = new Color( 0xa9a69e ), DARK = new Color( 0x8b8880 ), CAP = new Color( 0xc2bfb6 );

class Plain {

	constructor() { this.position = []; this.colour = []; }
	quad( a, b, c, d, colour, shade = 1 ) { for ( const p of [ a, b, c, a, c, d ] ) { this.position.push( ...p ); this.colour.push( colour.r * shade, colour.g * shade, colour.b * shade ); } }
	mesh( name ) {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		g.setAttribute( 'color', new BufferAttribute( new Float32Array( this.colour ), 3 ) );
		g.computeVertexNormals();
		g.computeBoundingBox();
		g.computeBoundingSphere();
		const mesh = new Mesh( g, cutMaterial );
		mesh.name = name;
		return mesh;

	}

}

// The signs, one picture for all of a city's: a row for each.
class Signs {

	constructor() { this.rows = [ { exit: true } ]; this.position = []; this.uv = []; }
	row( text, back, ink ) {

		const id = `${ text }|${ back }`;
		let n = this.rows.findIndex( r => r.id === id );
		if ( n < 0 ) { if ( this.rows.length > 23 ) return - 1; n = this.rows.push( { id, text, back, ink } ) - 1; }
		return n;

	}
	quad( a, b, c, d, n, u0 = 0, u1 = 1 ) {

		for ( const [ p, u, v ] of [ [ a, u0, 0 ], [ b, u1, 0 ], [ c, u1, 1 ], [ a, u0, 0 ], [ c, u1, 1 ], [ d, u0, 1 ] ] ) { this.position.push( ...p ); this.uv.push( u, n + 1 - v ); }

	}
	mesh() {

		if ( ! this.position.length || typeof document === 'undefined' ) return null;
		const W = 512, H = 48, high = 2 ** Math.ceil( Math.log2( this.rows.length * H ) ), canvas = Object.assign( document.createElement( 'canvas' ), { width: W, height: high } ), pen = canvas.getContext( '2d' );
		pen.textAlign = 'center';
		pen.textBaseline = 'middle';
		this.rows.forEach( ( r, i ) => {

			const y = i * H;
			if ( r.exit ) {

				// (The green exit sign, its arrow and its runner; the rest of the row a red SOS.)
				pen.fillStyle = '#12924a'; pen.fillRect( 0, y, 128, H );
				pen.fillStyle = '#fff'; pen.font = 'bold 30px sans-serif'; pen.fillText( 'EXIT', 44, y + H / 2 + 2 );
				pen.beginPath(); pen.moveTo( 90, y + 12 ); pen.lineTo( 116, y + 24 ); pen.lineTo( 90, y + 36 ); pen.fill();
				pen.fillStyle = '#c62318'; pen.fillRect( 128, y, 128, H );
				pen.fillStyle = '#fff'; pen.fillText( 'SOS', 192, y + H / 2 + 2 );
				// (And a lane's green arrow, down, on black; plain black, its back.)
				pen.fillStyle = '#07090a'; pen.fillRect( 256, y, 256, H );
				pen.fillStyle = '#2cf07a'; pen.fillRect( 276, y + 7, 8, 18 ); pen.beginPath(); pen.moveTo( 264, y + 22 ); pen.lineTo( 296, y + 22 ); pen.lineTo( 280, y + 41 ); pen.fill();
				return;

			}

			pen.fillStyle = r.back; pen.fillRect( 0, y, W, H );
			pen.fillStyle = r.ink;
			let size = 34;
			do pen.font = `bold ${ size }px Helvetica, Arial, sans-serif`; while ( pen.measureText( r.text ).width > W - 24 && -- size > 12 );
			pen.fillText( r.text, W / 2, y + H / 2 + 2 );

		} );
		for ( let i = 1; i < this.uv.length; i += 2 ) this.uv[ i ] = 1 - this.uv[ i ] * H / high;
		const map = new CanvasTexture( canvas );
		map.colorSpace = SRGBColorSpace;
		map.anisotropy = 4;
		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		g.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		g.computeBoundingSphere();
		const mesh = new Mesh( g, new MeshBasicMaterial( { map, side: FrontSide, fog: false } ) );
		mesh.name = 'tunnel-signs';
		return mesh;

	}

}

/**
 * @param city its record; at ( x, y ) => the ground's height, without the shore's edge (a tunnel's under it)
 * @returns { group (solid), cover (only seen), count, tubes, openings (what's cut out of the ground),
 *   zone( x, y, h ) => where in the underground that is, or null }
 */
export const buildTunnels = ( ...args ) => whole( tunnelParts( ...args ) );

// The same, a part at a time (slices.js).
export function* tunnelParts( city, at = () => 0 ) {

	const group = new Group(), cover = new Group();
	group.name = 'tunnels';
	cover.name = 'tunnel-roofs';
	const tubes = tubesOf( city, at );
	const pits = pitsOf( city, at );
	const none = { group, cover, glare: [], count: 0, tubes, openings: pits, zone: () => null };
	if ( ! tubes.length ) return none;
	depths( tubes );
	const find = lookup( tubes ), street = onStreets( city ), openings = [ ...pits ], signs = new Signs();
	// (And where there's a tunnel under a roof, for what of the buildings hangs into it: build.js's openUp.)
	openings.insides = [];
	// (Chunks of the insides, so what's out of view or far off isn't drawn.)
	const chunks = new Map();
	const chunk = p => {

		const k = `${ Math.floor( p[ 0 ] / 220 ) },${ Math.floor( p[ 1 ] / 220 ) }`;
		if ( ! chunks.has( k ) ) chunks.set( k, { solid: new Lining(), seen: new Lining(), roof: new Lining() } );
		return chunks.get( k );

	};
	const cuts = new Plain(), glows = new Plain();
	const names = city.under?.named ?? [];
	const nameAt = ( { points } ) => { for ( const [ x, y, name ] of names ) for ( const p of [ points[ 0 ], points[ points.length - 1 ] ] ) if ( Math.hypot( p[ 0 ] - x / 10, p[ 1 ] - y / 10 ) < 1 ) return name; return null; };

	for ( const tube of tubes ) {

		yield;
		const { kind, high, half, points, sides, along, out, roofed, laid } = tube, lamps = LAMPS[ kind ];
		const n = points.length, style = kind === 'hall' ? [ ...tube.name ?? '' ].reduce( ( s, ch ) => s + ch.charCodeAt( 0 ), 0 ) % 4 : 0;
		// (Two tubes that share a floor for a way: a hair apart, so they don't flicker.)
		const lift = kind === 'hall' ? - 0.02 : 0.004 * ( tube.id % 5 );
		// The scene's spot `off` m left of the middle and `up` over the floor, t of the way from i to i + 1.
		const spot = ( i, t, off, up ) => {

			const a = points[ i ], b = points[ Math.min( n - 1, i + 1 ) ], sa = sides[ i ], sb = sides[ Math.min( n - 1, i + 1 ) ], sx = sa[ 0 ] + ( sb[ 0 ] - sa[ 0 ] ) * t, sy = sa[ 1 ] + ( sb[ 1 ] - sa[ 1 ] ) * t;
			return [ - ( a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t + sx * off ), a[ 2 ] + ( b[ 2 ] - a[ 2 ] ) * t + up, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t + sy * off ];

		};
		const tell = ( i, t, across ) => { const j = Math.min( n - 1, i + 1 ); return [ along[ i ] + ( along[ j ] - along[ i ] ) * t, across, out[ i ] + ( out[ j ] - out[ i ] ) * t ]; };
		// A strip from ( off, up ) to ( off, up ) along part of a stretch ( off: one number, or its two at the
		// stretch's ends ).
		const by = ( o, t ) => typeof o === 'number' ? o : o[ 0 ] + ( o[ 1 ] - o[ 0 ] ) * t;
		const strip = ( into, i, t0, t1, o0, u0, o1, u1, v0, v1, part, extra ) => into.quad( spot( i, t0, by( o0, t0 ), u0 ), spot( i, t1, by( o0, t1 ), u0 ), spot( i, t1, by( o1, t1 ), u1 ), spot( i, t0, by( o1, t0 ), u1 ), tell( i, t0, v0 ), tell( i, t1, v0 ), tell( i, t1, v1 ), tell( i, t0, v1 ), part, extra );
		const wallPart = kind === 'road' ? PART.wall : kind === 'rail' ? PART.bore : PART.tile;
		const groundBy = ( i, t, off ) => { const p = spot( i, t, off, 0 ); return at( - p[ 0 ], p[ 2 ] ); };
		// (The most ground there is over its floor along a stretch.)
		const depthOf = i => Math.max( ...[ 0, 1 ].map( t => Math.max( groundBy( i, t, - half ), groundBy( i, t, 0 ), groundBy( i, t, half ) ) - points[ i + t ][ 2 ] ) );
		tube.oneway = kind === 'road' && oneWay( city, tube );
		const lanes = kind === 'road' ? ( tube.oneway ? - 1 : 1 ) * tube.width / 2 : 0;

		// (Where a station's tracks really run, point by point: a line bends, and its platforms' edges with it.)
		if ( kind === 'hall' ) tube.runs = tracksThrough( tube, find );

		for ( let i = 0; i < n - 1; i ++ ) {

			const { solid, seen, roof } = chunk( points[ i ] ), long = along[ i + 1 ] - along[ i ], over = roofed[ i ];
			// --- the floor
			if ( kind === 'road' ) {

				const w = tube.width / 2;
				if ( ! laid ) strip( solid, i, 0, 1, - w, 0.2 + lift, w, 0.2 + lift, - w, w, PART.road, lanes );
				// (As soon as there's an opening in the ground, below: only a kerb, where it's barely begun to go down.)
				const deep = depthOf( i ), kerb = laid && ! over ? Math.max( 0.2, Math.min( 0.4, deep ) ) : 0.4;
				if ( ! laid || deep > 0.12 ) for ( const s of [ - 1, 1 ] ) {

					// (The walkway: not across the mouth of a slip road.)
					const p = spot( i, 0.5, s * ( w + KERB / 2 ), 0 );
					if ( find( - p[ 0 ], p[ 2 ], p[ 1 ] + 0.5, { not: tube, inset: 0.6 } ) ) { strip( solid, i, 0, 1, s * w, 0.19, s * half, 0.19, 0, 0, PART.road, 0 ); continue; }
					strip( solid, i, 0, 1, s * w, - 0.1, s * w, kerb, 0, 0.3, PART.plain, 0 );
					strip( solid, i, 0, 1, s * w, kerb, s * half, kerb, 0, KERB, PART.plain, 0 );

				}

			} else if ( kind === 'rail' ) {

				strip( solid, i, 0, 1, - half, lift, half, lift, - half, half, PART.bed, 0 );
				for ( const s of [ - 0.72, 0.72 ] ) { strip( seen, i, 0, 1, s - 0.04, 0.14, s + 0.04, 0.14, 0, 1, PART.rail, 0 ); strip( seen, i, 0, 1, s - 0.04, 0, s - 0.04, 0.14, 0, 1, PART.metal, 0 ); strip( seen, i, 0, 1, s + 0.04, 0, s + 0.04, 0.14, 0, 1, PART.metal, 0 ); }

			} else if ( kind === 'hall' ) {

				strip( solid, i, 0, 1, - half, lift, half, lift, - half, half, PART.bed, 0 );
				platforms( tube, i, strip, solid, seen );

			} else strip( solid, i, 0, 1, - half, 0.02 + lift, half, 0.02 + lift, 3, 3 + half * 2, PART.platform, 0 );

			// --- its walls, but for where another tube comes in through them
			for ( const s of [ - 1, 1 ] ) {

				const bits = Math.max( 1, Math.round( long / 0.6 ) );
				let run = null;
				const flush = to => {

					if ( ! run ) return;
					const { t0, floor, ceiling } = run, wall = ( u0, u1 ) => { if ( over ) strip( solid, i, t0, to, s * half, u0, s * half, u1, u0, u1, wallPart, kind === 'road' ? s * tube.width : kind === 'rail' ? ( s > 0 ? 1 : 0 ) : style ); else cutWall( t0, to, u0 ); };
					const cutWall = ( a, b, u0 ) => {

						// (An open cut's: concrete up to the street and a parapet over it, seen from both sides.)
						const ga = groundBy( i, a, s * ( half + 0.6 ) ), gb = groundBy( i, b, s * ( half + 0.6 ) ), pa = spot( i, a, s * half, u0 ), pb = spot( i, b, s * half, u0 );
						const da = ga - pa[ 1 ] + u0, db = gb - pb[ 1 ] + u0;
						if ( Math.max( da, db ) < 0.12 ) return;
						// (Another street comes in level there: nothing across it.)
						if ( Math.max( da, db ) < 0.6 && street( - ( pa[ 0 ] + pb[ 0 ] ) / 2, ( pa[ 2 ] + pb[ 2 ] ) / 2 ) ) return;
						const rail = d => Math.max( 0.02, Math.min( 0.95, d * 0.9 ) ), ta = Math.max( ga + rail( da ), pa[ 1 ] ), tb = Math.max( gb + rail( db ), pb[ 1 ] );
						const oa = spot( i, a, s * ( half + THICK ), 0 ), ob = spot( i, b, s * ( half + THICK ), 0 );
						const up = ( p, h ) => [ p[ 0 ], h, p[ 2 ] ];
						const joint = Math.floor( along[ i ] / 5 ) % 2 ? 1 : 0.965;
						cuts.quad( pa, pb, up( pb, tb ), up( pa, ta ), CONCRETE, joint );
						cuts.quad( up( pa, ta ), up( pb, tb ), up( ob, tb ), up( oa, ta ), CAP );
						cuts.quad( up( oa, ga - 0.6 ), up( ob, gb - 0.6 ), up( ob, tb ), up( oa, ta ), DARK, joint );

					};
					if ( floor === null ) {

						wall( 0, high );
						const turn = over && HAUNCH[ kind ];
						// (From below only, as the roof: left to right as it's looked at.)
						if ( turn ) for ( let k = 1; k < turn.length; k ++ ) {

							const [ a, b ] = s > 0 ? [ turn[ k - 1 ], turn[ k ] ] : [ turn[ k ], turn[ k - 1 ] ];
							strip( roof, i, t0, to, s * ( half - a[ 0 ] ), high - a[ 1 ], s * ( half - b[ 0 ] ), high - b[ 1 ], s * ( half - a[ 0 ] ), s * ( half - b[ 0 ] ), PART.roof, lamps );

						}

					}
					else { if ( ceiling < high - 0.12 ) wall( ceiling, high ); if ( floor > 0.3 ) wall( 0, floor ); }
					run = null;

				};
				for ( let k = 0; k < bits; k ++ ) {

					const t = ( k + 0.5 ) / bits, p = spot( i, t, s * half, 0 ), y = p[ 1 ];
					const other = find( - p[ 0 ], p[ 2 ], y + 1.3, { not: tube, inset: 0.12 } );
					const floor = other ? Math.round( ( other.floor - y ) * 4 ) / 4 : null, ceiling = other ? Math.min( high, other.ceiling - y ) : 0, same = run && ( run.floor === null ) === ( floor === null ) && ( floor === null || Math.abs( run.floor - floor ) < 0.3 );
					if ( ! same ) { flush( k / bits ); run = { t0: k / bits, floor, ceiling: Math.round( ceiling * 8 ) / 8 }; }

				}

				flush( 1 );

			}

			// --- what's over it
			const p = kind === 'rail' ? spot( i, 0.5, 0, 0 ) : null;
			// (A track through a station's under the station's roof.)
			if ( p && find( - p[ 0 ], p[ 2 ], p[ 1 ] + 1, { only: t => t.kind === 'hall' } ) ) continue;
			if ( over ) {

				strip( roof, i, 0, 1, half, high, - half, high, half, - half, PART.roof, lamps );
				if ( kind === 'road' || kind === 'path' ) openings.insides.push( { ring: [ [ 0, - half ], [ 1, - half ], [ 1, half ], [ 0, half ] ].map( ( [ t, off ] ) => { const p = spot( i, t, off, 0 ); return [ - p[ 0 ], p[ 2 ] ]; } ), floor: Math.min( points[ i ][ 2 ], points[ i + 1 ][ 2 ] ), top: Math.max( points[ i ][ 2 ], points[ i + 1 ][ 2 ] ) + high } );
				const rows = kind === 'road' && tube.width > 6 ? [ - tube.width / 4, tube.width / 4 ] : kind === 'hall' ? [ - half + 1.6, half - 1.6 ] : kind === 'rail' ? [ half - 0.12 ] : [ 0 ];
				for ( let k = Math.ceil( along[ i ] / lamps - 1e-6 ); k * lamps < along[ i + 1 ]; k ++ ) {

					const wide = kind === 'rail' ? 0.09 : 0.16, size = kind === 'rail' ? 0.4 : kind === 'road' ? 1.1 : kind === 'hall' ? 1.6 : 0.6;
					const t = ( k * lamps - along[ i ] ) / long, t0 = Math.max( 0, t - size / long ), t1 = Math.min( 1, t + size / long );
					for ( const o of rows ) {

						if ( kind === 'rail' ) { strip( seen, i, t0, t1, o, 2.88, o, 3.1, 0, 1, PART.lamp, 1 ); strip( seen, i, t0, t1, o, 3.1, half, 3.16, 0, 1, PART.metal, 0 ); continue; }
						strip( seen, i, t0, t1, o - wide, high - 0.12, o + wide, high - 0.12, 0, 1, PART.lamp, kind === 'road' ? 1 : 0 );
						for ( const e of [ - wide, wide ] ) strip( seen, i, t0, t1, o + e, high - 0.12, o + e, high, 0, 1, PART.metal, 0 );

					}

				}

			} else {

				// The ground's open over it (not where it's only just begun to go down).
				const deep = depthOf( i );
				if ( deep > 0.12 ) {

					// (In steps, on a steep one: its own road lies on it, and is only left alone near its floor.)
					const wide = half + ( deep > 0.4 ? THICK * 0.5 : 0 ), fall = points[ i + 1 ][ 2 ] - points[ i ][ 2 ], steps = Math.max( 1, Math.ceil( Math.abs( fall ) / 0.5 ) );
					for ( let k = 0; k < steps; k ++ ) {

					const ring = [ [ k, - wide ], [ k + 1, - wide ], [ k + 1, wide ], [ k, wide ] ].map( ( [ at, off ] ) => [ at / steps, off ] ).map( ( [ t, off ] ) => { const p = spot( i, t, off, 0 ); return [ - p[ 0 ], p[ 2 ] ]; } );
					openings.push( { ring, floor: points[ i ][ 2 ] + Math.min( fall * k, fall * ( k + 1 ) ) / steps, top: points[ i ][ 2 ] + deep, deep } );

					}

				}

			}

		}

		// --- the portals: a face of concrete from its roof to over the ground, with its name
		const title = kind === 'road' ? nameAt( tube ) : kind === 'stair' ? city.under?.stairs?.find( s => Math.hypot( s.line[ 0 ] / 10 - points[ 0 ][ 0 ], s.line[ 1 ] / 10 - points[ 0 ][ 1 ] ) < 1 )?.name : null;
		for ( let i = 1; i < n - 1; i ++ ) {

			if ( roofed[ i - 1 ] === roofed[ i ] ) continue;
			const outward = roofed[ i ] ? - 1 : 1, wide = half + THICK, bits = Math.max( 2, Math.ceil( wide / 1.5 ) );
			const [ ex, ey ] = [ points[ i + 1 ][ 0 ] - points[ i - 1 ][ 0 ], points[ i + 1 ][ 1 ] - points[ i - 1 ][ 1 ] ], el = Math.hypot( ex, ey ) || 1, push = ( p, d ) => [ p[ 0 ] - ex / el * d * outward, p[ 1 ], p[ 2 ] + ey / el * d * outward ];
			const topAt = off => { const p = spot( i, 0, off, 0 ), q = push( p, - 0.4 ); return Math.max( at( - q[ 0 ], q[ 2 ] ), points[ i ][ 2 ] + high + SLAB ) + 0.95; };
			for ( let k = 0; k < bits; k ++ ) {

				const o0 = - wide + wide * 2 * k / bits, o1 = - wide + wide * 2 * ( k + 1 ) / bits, a = spot( i, 0, o0, high ), b = spot( i, 0, o1, high ), h0 = topAt( o0 ), h1 = topAt( o1 ), up = ( p, h ) => [ p[ 0 ], h, p[ 2 ] ];
				cuts.quad( push( a, 0.02 ), push( b, 0.02 ), push( up( b, h1 ), 0.02 ), push( up( a, h0 ), 0.02 ), CONCRETE, 1.05 );
				cuts.quad( push( up( a, h0 ), 0.02 ), push( up( b, h1 ), 0.02 ), push( up( b, h1 ), - 0.35 ), push( up( a, h0 ), - 0.35 ), CAP );
				cuts.quad( push( up( a, h0 - 1.6 ), - 0.35 ), push( up( b, h1 - 1.6 ), - 0.35 ), push( up( b, h1 ), - 0.35 ), push( up( a, h0 ), - 0.35 ), DARK );

			}

			// (From well inside, the daylight past it is a glare: below.js brings it up.)
			{ const a = push( spot( i, 0, - half, 0 ), 0.05 ), b = push( spot( i, 0, half, 0 ), 0.05 ), up = p => [ p[ 0 ], p[ 1 ] + high, p[ 2 ] ]; if ( outward < 0 ) glows.quad( a, b, up( b ), up( a ), GLOW ); else glows.quad( b, a, up( a ), up( b ), GLOW ); }
			if ( title ) {

				const row = kind === 'road' ? signs.row( title.toUpperCase(), '#0b5d3b', '#ffffff' ) : signs.row( title, '#0a4c9b', '#ffffff' ), size = kind === 'road' ? Math.min( half * 0.75, 4.2 ) : 2, tall = size * 2 * 48 / 512, y = high + ( kind === 'road' ? 0.2 : 0.12 );
				if ( row >= 0 ) { const l = - outward * size; signs.quad( push( spot( i, 0, - l, y ), 0.08 ), push( spot( i, 0, l, y ), 0.08 ), push( spot( i, 0, l, y + tall ), 0.08 ), push( spot( i, 0, - l, y + tall ), 0.08 ), row ); }

			}

		}

		// --- its ends: closed off, or a station's round its tracks
		for ( const end of [ 0, 1 ] ) {

			const i = end ? n - 2 : 0, t = end, into = chunk( points[ i ] ).solid, k = end ? n - 1 : 0;
			const face = ( o0, o1, u0, u1 ) => into.quad( spot( i, t, o0, u0 ), spot( i, t, o1, u0 ), spot( i, t, o1, u1 ), spot( i, t, o0, u1 ), [ o0, u0, out[ k ] ], [ o1, u0, out[ k ] ], [ o1, u1, out[ k ] ], [ o0, u1, out[ k ] ], kind === 'hall' ? PART.tile : PART.face, style );
			if ( kind === 'hall' || tube.capped[ end ] ) {

				// (Never across another track: it goes on through, over it only.)
				const q = points[ end ? n - 2 : 1 ], l = Math.hypot( points[ k ][ 0 ] - q[ 0 ], points[ k ][ 1 ] - q[ 1 ] ) || 1, ux = ( points[ k ][ 0 ] - q[ 0 ] ) / l * 0.15, uy = ( points[ k ][ 1 ] - q[ 1 ] ) / l * 0.15;
				const bits = Math.ceil( half * 2 / 0.25 ), overAt = o => { const p = spot( k, 0, o, 0 ), to = find( - p[ 0 ] + ux, p[ 2 ] + uy, p[ 1 ] + 1.3, { not: tube, only: t => t.kind === 'rail' || t.kind === kind || kind !== 'hall' } ); return to ? Math.min( high, to.floor + to.tube.high - p[ 1 ] ) : 0; };
				let from = - half, over = overAt( from + 0.1 );
				for ( let b = 1; b <= bits; b ++ ) {

					const o = - half + half * 2 * b / bits, next = b < bits ? overAt( o + half / bits ) : - 1;
					if ( next >= 0 && next > 0 === over > 0 && Math.abs( next - over ) < 0.3 ) continue;
					if ( over < high - 0.05 ) face( from, o, over, high );
					from = o; over = next;

				}

			}
			else if ( kind === 'stair' && ! end ) { /* (into the station) */ } else {

				// Into a wider one: a face from its own wall out to the wider one's, each side.
				const out1 = ( off, d ) => { const p = spot( k, 0, off, 0 ), q = points[ end ? n - 2 : 1 ], l = Math.hypot( points[ k ][ 0 ] - q[ 0 ], points[ k ][ 1 ] - q[ 1 ] ) || 1; return find( - p[ 0 ] + ( points[ k ][ 0 ] - q[ 0 ] ) / l * d, p[ 2 ] + ( points[ k ][ 1 ] - q[ 1 ] ) / l * d, points[ k ][ 2 ] + 1.3, { not: tube } ); };
				// (Where a ramp's cut begins: the ground's edge beside its road, down to its floor.)
				if ( laid && ! find( ...( ( p, q ) => [ p[ 0 ] + ( p[ 0 ] - q[ 0 ] ) * 0.1, p[ 1 ] + ( p[ 1 ] - q[ 1 ] ) * 0.1 ] )( points[ k ], points[ end ? n - 2 : 1 ] ), points[ k ][ 2 ] + 1, { not: tube } ) ) for ( const s of [ - 1, 1 ] ) {

					const a = spot( k, 0, s * tube.width / 2, 0 ), b = spot( k, 0, s * ( half + THICK / 2 ), 0 ), ga = at( - a[ 0 ], a[ 2 ] ), gb = at( - b[ 0 ], b[ 2 ] );
					if ( Math.max( ga - a[ 1 ], gb - b[ 1 ] ) > 0.05 ) cuts.quad( [ a[ 0 ], a[ 1 ] - 2, a[ 2 ] ], [ b[ 0 ], b[ 1 ] - 2, b[ 2 ] ], [ b[ 0 ], Math.max( gb, b[ 1 ] ) + 0.05, b[ 2 ] ], [ a[ 0 ], Math.max( ga, a[ 1 ] ) + 0.05, a[ 2 ] ], DARK );
					// (And a few metres on along the street before it, where the ground stands over its edge.)
					const back = points[ end ? n - 2 : 1 ], here = points[ k ], l = Math.hypot( here[ 0 ] - back[ 0 ], here[ 1 ] - back[ 1 ] ) || 1, ux = ( here[ 0 ] - back[ 0 ] ) / l, uy = ( here[ 1 ] - back[ 1 ] ) / l;
					const edge = d => { const x = here[ 0 ] + ux * d, y = here[ 1 ] + uy * d, ex = - a[ 0 ] + ux * d, ey = a[ 2 ] + uy * d; return [ ex, ey, at( x, y ), at( ex, ey ) ]; };
					for ( let d = 0; d < 12; d += 3 ) { const p = edge( d ), q = edge( d + 3 ); if ( Math.max( p[ 3 ] - p[ 2 ], q[ 3 ] - q[ 2 ] ) > 0.2 ) cuts.quad( [ - p[ 0 ], p[ 2 ] - 2, p[ 1 ] ], [ - q[ 0 ], q[ 2 ] - 2, q[ 1 ] ], [ - q[ 0 ], Math.max( q[ 2 ], q[ 3 ] ) + 0.05, q[ 1 ] ], [ - p[ 0 ], Math.max( p[ 2 ], p[ 3 ] ) + 0.05, p[ 1 ] ], DARK ); }

				}

				for ( const s of [ - 1, 1 ] ) {

					let to = 0, over = high;
					for ( let o = 0.08; o < 4; o += 0.12 ) { const wide = out1( s * ( half + o ), 0.35 ); if ( ! wide || out1( s * ( half + o ), - 0.35 ) ) break; to = o + 0.06; over = wide.ceiling === Infinity ? Infinity : wide.tube.high; }
					if ( ! to ) continue;
					if ( over !== Infinity ) { face( s * half, s * ( half + to ), 0, over ); continue; }
					const a = spot( i, t, s * half, 0 ), b = spot( i, t, s * ( half + to ), 0 ), top = at( - b[ 0 ], b[ 2 ] ), up = top + Math.min( 0.95, Math.max( 0, top - b[ 1 ] ) * 0.9 );
					if ( top - b[ 1 ] > 0.12 ) cuts.quad( a, b, [ b[ 0 ], up, b[ 2 ] ], [ a[ 0 ], up, a[ 2 ] ], CONCRETE );

				}

			}

		}

		fittings( tube, strip, spot, tell, chunk, signs, find );

	}

	const lining = liningMaterial();
	for ( const { solid, seen, roof } of chunks.values() ) {

		yield;
		if ( solid.index.length ) group.add( solid.mesh( lining, 'tunnel-lining' ) );
		if ( seen.index.length ) cover.add( seen.mesh( lining, 'tunnel-fittings' ) );
		// (Solid from under only: a look down for the ground goes through it.)
		if ( roof.index.length ) group.add( roof.mesh( liningMaterial( FrontSide ), 'tunnel-roof' ) );

	}

	if ( cuts.position.length ) group.add( cuts.mesh( 'tunnel-cuts' ) );
	const glare = [];
	if ( glows.position.length ) {

		const mesh = glows.mesh( 'tunnel-glare' );
		mesh.material = new MeshBasicMaterial( { color: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, side: FrontSide, fog: false } );
		mesh.renderOrder = 5;
		glare.push( mesh.material );
		cover.add( mesh );

	}

	const board = signs.mesh();
	if ( board ) cover.add( board );
	return { group, cover, glare, count: tubes.length, tubes, openings, zone: zoneOf( find ) };

}

// Whether a spot's on one of the streets on the ground.
function onStreets( city ) {

	const cells = new Map();
	for ( const [ line, width, kind, heights, , , bored ] of city.roads ) {

		if ( bored || heights || kind === 'path' ) continue;
		for ( let i = 2; i < line.length; i += 2 ) {

			const s = [ line[ i - 2 ] / 10, line[ i - 1 ] / 10, line[ i ] / 10, line[ i + 1 ] / 10, width / 2 ], [ ax, ay, bx, by, w ] = s;
			for ( let x = Math.floor( ( Math.min( ax, bx ) - w ) / C ); x <= Math.floor( ( Math.max( ax, bx ) + w ) / C ); x ++ ) for ( let y = Math.floor( ( Math.min( ay, by ) - w ) / C ); y <= Math.floor( ( Math.max( ay, by ) + w ) / C ); y ++ ) { const k = cellOf( x * C + 1, y * C + 1 ); if ( ! cells.has( k ) ) cells.set( k, [] ); cells.get( k ).push( s ); }

		}

	}

	return ( x, y ) => ( cells.get( cellOf( x, y ) ) ?? [] ).some( ( [ ax, ay, bx, by, w ] ) => { const ex = bx - ax, ey = by - ay, t = Math.max( 0, Math.min( 1, ( ( x - ax ) * ex + ( y - ay ) * ey ) / ( ex * ex + ey * ey || 1 ) ) ); const ox = ax + ex * t - x, oy = ay + ey * t - y; return Math.sqrt( ox * ox + oy * oy ) < w; } );

}

function oneWay( city, { points: [ a, b ] } ) {

	const key = [ a[ 0 ], a[ 1 ], b[ 0 ], b[ 1 ] ].map( v => Math.round( v * 10 ) ).join(), lanes = city.lanes?.[ key ];
	return lanes ? !! ( lanes[ 3 ] & 16 ) : false;

}

// How far off a station's middle each of its tracks is at each of its points: followed out from the
// middle point, where they are as they were counted ( tube.tracks ).
function tracksThrough( tube, find ) {

	const { points, sides, half, tracks } = tube, n = points.length, runs = [], all = [], mid = n >> 1;
	const at = i => {

		const [ x, y, h ] = points[ i ], [ sx, sy ] = sides[ i ], found = [];
		for ( let o = - half; o <= half; o += 0.5 ) {

			const hit = find( x + sx * o, y + sy * o, h + 1, { only: t => t.kind === 'rail' } );
			if ( ! hit ) continue;
			const a = hit.tube.points[ hit.i ], b = hit.tube.points[ hit.i + 1 ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
			const off = o - hit.off * ( - ( b[ 1 ] - a[ 1 ] ) / l * sx + ( b[ 0 ] - a[ 0 ] ) / l * sy );
			if ( ! found.some( v => Math.abs( v - off ) < 0.4 ) ) found.push( off );

		}

		return all[ i ] = found;

	};
	const follow = ( was, i ) => { const found = at( i ); return was.map( v => found.reduce( ( best, o ) => Math.abs( o - v ) < Math.abs( best - v ) ? o : best, v + 1.6 ) ).map( ( o, j ) => Math.abs( o - was[ j ] ) < 1.5 ? o : was[ j ] ); };
	runs[ mid ] = follow( tracks, mid );
	for ( let i = mid + 1; i < n; i ++ ) runs[ i ] = follow( runs[ i - 1 ], i );
	for ( let i = mid - 1; i >= 0; i -- ) runs[ i ] = follow( runs[ i + 1 ], i );
	// (Two with no room for a platform between them are one to it, as wide as both.)
	return runs.map( ( run, i ) => { const near = v => all[ i ].filter( o => Math.abs( o - v ) < TRACK * 2 ); return { lo: run.map( v => Math.min( v, ...near( v ) ) ), hi: run.map( v => Math.max( v, ...near( v ) ) ) }; } );

}

// A station's two platforms along stretch i of it: their tops, faces and, at both ends, a slope down
// to the tracks (a car's way off them).
const SLOPE = 7;
function platforms( tube, i, strip, solid ) {

	const { along, half, runs } = tube, whole = along[ along.length - 1 ], long = along[ i + 1 ] - along[ i ], a0 = runs[ i ], a1 = runs[ i + 1 ], last = a0.lo.length - 1;
	// (A track's edge j, `d` off its middle, at the stretch's two ends.)
	const beside = ( j, d ) => [ a0, a1 ].map( run => ( d < 0 ? run.lo : run.hi )[ j ] + d );
	const rise = d => PLATFORM * Math.max( 0, Math.min( 1, d / SLOPE, ( whole - d ) / SLOPE ) );
	const cutsAt = [ 0, 1 ];
	for ( const d of [ SLOPE, whole - SLOPE ] ) if ( d > along[ i ] + 0.05 && d < along[ i + 1 ] - 0.05 ) cutsAt.push( ( d - along[ i ] ) / long );
	cutsAt.sort( ( a, b ) => a - b );
	for ( let k = 1; k < cutsAt.length; k ++ ) {

		const t0 = cutsAt[ k - 1 ], t1 = cutsAt[ k ], h0 = rise( along[ i ] + long * t0 ), h1 = rise( along[ i ] + long * t1 );
		for ( const s of [ - 1, 1 ] ) {

			const edge = beside( s < 0 ? 0 : last, s * TRACK ), wide = half - Math.max( ...edge.map( Math.abs ) );
			if ( wide < 0.3 ) continue;
			// (strip() lays a level strip: a slope's two ends are lifted here.)
			strip( sloped( solid, h0, h1 ), i, t0, t1, edge, 0, s * half, 0, 0, wide, PART.platform, 0 );
			strip( sloped( solid, h0, h1, true ), i, t0, t1, edge, - 0.02, edge, 0, 0, 0.9, PART.plain, 0 );

		}

		// (And one between two tracks with room for it.)
		for ( let j = 1; j <= last; j ++ ) {

			const a = beside( j - 1, TRACK ), b = beside( j, - TRACK ), middle = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ], room = Math.min( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );
			if ( room < 3 ) continue;
			strip( sloped( solid, h0, h1 ), i, t0, t1, a, 0, middle, 0, 0, room / 2, PART.platform, 0 );
			strip( sloped( solid, h0, h1 ), i, t0, t1, b, 0, middle, 0, 0, room / 2, PART.platform, 0 );
			for ( const edge of [ a, b ] ) strip( sloped( solid, h0, h1, true ), i, t0, t1, edge, - 0.02, edge, 0, 0, 0.9, PART.plain, 0 );

		}

	}

}

// A lining whose strips' two ends stand h0 and h1 higher (only their tops, with `foot`).
const sloped = ( into, h0, h1, foot = false ) => ( { quad( a, b, c, d, ...rest ) {

	const up = ( p, h ) => [ p[ 0 ], p[ 1 ] + h, p[ 2 ] ];
	into.quad( foot ? a : up( a, h0 ), foot ? b : up( b, h1 ), up( c, h1 ), up( d, h0 ), ...rest );

} } );

// What hangs on the walls and under the roof: a road tunnel's fans and its green exit signs, a
// station's name along its walls.
function fittings( tube, strip, spot, tell, chunk, signs, find ) {

	const { kind, high, half, points, along, roofed, out } = tube, whole = along[ along.length - 1 ];
	const place = d => { let i = 0; while ( i < along.length - 2 && along[ i + 1 ] < d ) i ++; return [ i, Math.max( 0, Math.min( 1, ( d - along[ i ] ) / ( along[ i + 1 ] - along[ i ] || 1 ) ) ) ]; };
	const board = ( d, side, up, long, tall, row, u0, u1 ) => {

		const [ i, t ] = place( d );
		if ( ! roofed[ i ] ) return;
		const p = spot( i, t, side * half, up ), step = long / 2 / ( along[ i + 1 ] - along[ i ] || 1 );
		if ( find( - p[ 0 ], p[ 2 ], p[ 1 ], { not: tube, inset: 0.05 } ) ) return;
		// (Read from inside: left to right as it's looked at.)
		const a = t - step * side, b = t + step * side, off = side * ( half - 0.06 );
		signs.quad( spot( i, a, off, up ), spot( i, b, off, up ), spot( i, b, off, up + tall ), spot( i, a, off, up + tall ), row, u0, u1 );

	};

	if ( kind === 'hall' && tube.name ) {

		const row = signs.row( tube.name, '#15243a', '#ffffff' );
		if ( row >= 0 ) for ( let d = 12; d < whole - 8; d += 16 ) for ( const s of [ - 1, 1 ] ) board( d, s, PLATFORM + 1.9, 4.6, 0.43, row, 0, 1 );
		return;

	}

	if ( kind === 'rail' ) {

		// (A signal every so often, green one way and red the other; and the rail that carries the current.)
		for ( let d = 70; d < whole - 20; d += 170 ) {

			const [ i, t ] = place( d );
			if ( ! roofed[ i ] ) continue;
			const p = spot( i, t, - half + 0.2, 2.4 );
			if ( find( - p[ 0 ], p[ 2 ], p[ 1 ], { not: tube } ) ) continue;
			const { seen } = chunk( points[ i ] ), len = 1 / ( along[ i + 1 ] - along[ i ] || 1 ), across = ( at, u0, u1, o0, o1, part, own ) => seen.quad( spot( i, at, o0, u0 ), spot( i, at, o1, u0 ), spot( i, at, o1, u1 ), spot( i, at, o0, u1 ), tell( i, at, 0 ), tell( i, at, 0 ), tell( i, at, 1 ), tell( i, at, 1 ), part, own );
			for ( const w of [ - 0.1, 0.1 ] ) { across( t + w * len, 1.9, 2.8, - half + 0.02, - half + 0.36, PART.metal, - 1.6 ); across( t + w * 1.1 * len, w < 0 ? 2.42 : 2.06, w < 0 ? 2.64 : 2.28, - half + 0.08, - half + 0.3, PART.lamp, w < 0 ? 2 : 3 ); }

		}

		return;

	}

	if ( kind !== 'road' ) return;
	// Over each lane, now and then, whether it's open: a green arrow down.
	const oneway = tube.oneway, rows = tube.width > 6 ? [ - tube.width / 4, tube.width / 4 ] : [ 0 ];
	for ( let d = 45; d < whole - 10; d += 120 ) {

		const [ i, t ] = place( d );
		if ( ! roofed[ i ] ) continue;
		for ( const o of rows ) for ( const way of oneway ? [ 1 ] : rows.length > 1 ? [ o < 0 ? 1 : - 1 ] : [ 1, - 1 ] ) {

			const w = 0.38 * way, y = high - 0.98, face = [ [ o + w, y ], [ o - w, y ], [ o - w, y + 0.76 ], [ o + w, y + 0.76 ] ].map( ( [ a, u ] ) => spot( i, t, a, u ) );
			signs.quad( ...face, 0, 0.5, 0.594 );
			signs.quad( face[ 1 ], face[ 0 ], face[ 3 ], face[ 2 ], 0, 0.62, 0.7 );

		}

	}

	for ( let d = 25, k = 0; d < whole; d += 50, k ++ ) { board( d, k % 2 ? 1 : - 1, 2.1, 1.1, 0.41, 0, 0, 0.25 ); board( d + 3, k % 2 ? 1 : - 1, 1.4, 0.7, 0.26, 0, 0.25, 0.5 ); }
	if ( whole < 220 ) return;
	for ( let d = 60; d < whole - 40; d += 90 ) {

		const [ i, t ] = place( d );
		if ( ! roofed[ i ] || out[ i ] < 25 ) continue;
		const { seen } = chunk( points[ i ] ), len = 3 / ( along[ i + 1 ] - along[ i ] ), r = 0.42, y = high - 0.56, rows = tube.width > 6 ? [ - 0.62, 0.62 ] : [ 0 ];
		for ( const o of rows ) for ( let k = 0; k < 10; k ++ ) {

			const a = k / 10 * Math.PI * 2, b = ( k + 1 ) / 10 * Math.PI * 2;
			strip( seen, i, t - len / 2, t + len / 2, o + Math.cos( a ) * r, y + Math.sin( a ) * r, o + Math.cos( b ) * r, y + Math.sin( b ) * r, 0, 1, PART.metal, 0.5 + 0.5 * Math.sin( a ) );

		}

	}

}

// Where in the underground a spot is: { kind, floor, ceiling, roofed, out: m in from the daylight, cut }
function zoneOf( find ) {

	return ( x, y, h ) => {

		const hit = find( x, y, h );
		if ( ! hit ) return null;
		const { tube, i, t, off, floor, ceiling } = hit, a = tube.points[ i ], b = tube.points[ i + 1 ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1;
		// ( off: m left of its middle; left: which way that is. )
		return { kind: tube.kind, name: tube.name, floor, ceiling, off, left: [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ], roofed: tube.roofed[ i ], out: tube.out[ i ] + ( tube.out[ i + 1 ] - tube.out[ i ] ) * t, half: tube.half };

	};

}

// --- the ground let open -----------------------------------------------------------------------

// Where a landmark goes down into the ground (icon-places.js's `pits`), let open as a ramp's way down is.
function pitsOf( city, at ) {

	return ( city.landmarks ?? [] ).flatMap( ( { pits, at: [ e, n ], heading } ) => ( pits ?? [] ).map( ( [ x0, z0, x1, z1, deep ] ) => {

		const a = heading * Math.PI / 180, sin = Math.sin( a ), cos = Math.cos( a );
		const ring = [ [ x0, z0 ], [ x1, z0 ], [ x1, z1 ], [ x0, z1 ] ].map( ( [ x, z ] ) => [ e + x * sin + z * cos, n + x * cos - z * sin ] );
		const heights = ring.map( ( [ x, y ] ) => at( x, y ) );
		return { ring, floor: Math.min( ...heights ) - deep, top: Math.max( ...heights ), deep };

	} ) );

}

/**
 * What's cut out of the ground for the ramps (buildTunnels' openings), as a test of a spot: whether
 * anything stood there would hang over one, with `margin` m to spare.
 */
export function openingTest( openings ) {

	const cells = binned( openings, 3 );
	return ( x, y, margin = 0 ) => ( cells.get( cellOf( x, y ) ) ?? [] ).some( ( { ring } ) => {

		let least = Infinity;
		const turn = Math.sign( ( ring[ 1 ][ 0 ] - ring[ 0 ][ 0 ] ) * ( ring[ 2 ][ 1 ] - ring[ 1 ][ 1 ] ) - ( ring[ 1 ][ 1 ] - ring[ 0 ][ 1 ] ) * ( ring[ 2 ][ 0 ] - ring[ 1 ][ 0 ] ) ) || 1;
		ring.forEach( ( [ ax, ay ], k ) => { const [ bx, by ] = ring[ ( k + 1 ) % ring.length ], l = Math.hypot( bx - ax, by - ay ); if ( l > 0.01 ) least = Math.min( least, turn * ( ( bx - ax ) * ( y - ay ) - ( by - ay ) * ( x - ax ) ) / l ); } );
		return least > - margin;

	} );

}

function binned( openings, pad = 0 ) {

	const cells = new Map();
	for ( const o of openings ) {

		const xs = o.ring.map( p => p[ 0 ] ), ys = o.ring.map( p => p[ 1 ] );
		o.box = [ Math.min( ...xs ), Math.min( ...ys ), Math.max( ...xs ), Math.max( ...ys ) ];
		for ( let x = Math.floor( ( o.box[ 0 ] - pad ) / C ); x <= Math.floor( ( o.box[ 2 ] + pad ) / C ); x ++ ) for ( let y = Math.floor( ( o.box[ 1 ] - pad ) / C ); y <= Math.floor( ( o.box[ 3 ] + pad ) / C ); y ++ ) {

			const k = cellOf( x * C + 1, y * C + 1 );
			if ( ! cells.has( k ) ) cells.set( k, [] );
			cells.get( k ).push( o );

		}

	}

	return cells;

}

/**
 * Cuts the openings out of a mesh that lies on the ground (the land, the sidewalks, a paved square),
 * exactly along their edges: every triangle over one is cut into the pieces outside it, whatever its
 * points carry worked out for the new corners.
 * @param all only what has none of it higher than that
 * @param over how far over the opening's floor a triangle has to be to go (a ramp's own road stays)
 */
export function cutOpenings( geometry, openings, { over = - 5, above = 1.6, flat = false, all: whole = false } = {} ) {

	const position = geometry.attributes.position;
	if ( ! openings.length || ! position ) return 0;
	const cells = binned( openings ), index = geometry.index, corners = index ? index.count : position.count;
	const names = Object.keys( geometry.attributes ), extra = Object.fromEntries( names.map( n => [ n, [] ] ) );
	// (Nearly every triangle of a city's is nowhere near an opening: those are only looked at, as plain
	// numbers, and what's kept isn't written down till something's cut.)
	const simple = ! position.isInterleavedBufferAttribute && ! position.normalized, step = simple ? position.itemSize : 3;
	const from = simple ? position.array : Float32Array.from( { length: position.count * 3 }, ( _, i ) => position.getComponent( Math.floor( i / 3 ), i % 3 ) ), order = index?.array ?? null, ids = [ 0, 0, 0 ], x = [ 0, 0, 0 ], y = [ 0, 0, 0 ];
	const all = [ Infinity, Infinity, - Infinity, - Infinity ];
	for ( const { box } of openings ) { all[ 0 ] = Math.min( all[ 0 ], box[ 0 ] ); all[ 1 ] = Math.min( all[ 1 ], box[ 1 ] ); all[ 2 ] = Math.max( all[ 2 ], box[ 2 ] ); all[ 3 ] = Math.max( all[ 3 ], box[ 3 ] ); }
	const kept = new Numbers( Uint32Array );
	const start = upTo => { const at = kept.add( upTo ); for ( let i = 0; i < upTo; i ++ ) kept.list[ at + i ] = order ? order[ i ] : i; };
	let added = position.count, touched = 0;
	const near = new Set();
	for ( let t = 0; t < corners; t += 3 ) {

		const i0 = order ? order[ t ] : t, i1 = order ? order[ t + 1 ] : t + 1, i2 = order ? order[ t + 2 ] : t + 2;
		const xa = - from[ i0 * step ], xb = - from[ i1 * step ], xc = - from[ i2 * step ], ya = from[ i0 * step + 2 ], yb = from[ i1 * step + 2 ], yc = from[ i2 * step + 2 ];
		const x0 = Math.min( xa, xb, xc ), x1 = Math.max( xa, xb, xc ), y0 = Math.min( ya, yb, yc ), y1 = Math.max( ya, yb, yc );
		let by = false;
		if ( x1 > all[ 0 ] && x0 < all[ 2 ] && y1 > all[ 1 ] && y0 < all[ 3 ] ) for ( let cx = Math.floor( x0 / C ), cx1 = Math.floor( x1 / C ), cy1 = Math.floor( y1 / C ); cx <= cx1 && ! by; cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= cy1 && ! by; cy ++ ) by = cells.has( ( cx + 32768 ) * 65536 + cy + 32768 );
		if ( ! by ) { if ( touched ) kept.three( i0, i1, i2 ); continue; }
		ids[ 0 ] = i0; ids[ 1 ] = i1; ids[ 2 ] = i2; x[ 0 ] = xa; x[ 1 ] = xb; x[ 2 ] = xc; y[ 0 ] = ya; y[ 1 ] = yb; y[ 2 ] = yc;
		near.clear();
		for ( let cx = Math.floor( x0 / C ); cx <= Math.floor( x1 / C ); cx ++ ) for ( let cy = Math.floor( y0 / C ); cy <= Math.floor( y1 / C ); cy ++ ) for ( const o of cells.get( cellOf( cx * C + 1, cy * C + 1 ) ) ?? [] ) if ( o.box[ 0 ] < x1 && o.box[ 2 ] > x0 && o.box[ 1 ] < y1 && o.box[ 3 ] > y0 ) near.add( o );
		const ha = position.getY( ids[ 0 ] ), hb = position.getY( ids[ 1 ] ), hc = position.getY( ids[ 2 ] ), h = whole ? Math.max( ha, hb, hc ) : ( ha + hb + hc ) / 3;
		if ( near.size && flat ) {

			// (Only what lies on the ground: not a wall.)
			const [ a, b, c ] = ids, ux = position.getX( b ) - position.getX( a ), uy = position.getY( b ) - position.getY( a ), uz = position.getZ( b ) - position.getZ( a ), vx = position.getX( c ) - position.getX( a ), vy = position.getY( c ) - position.getY( a ), vz = position.getZ( c ) - position.getZ( a );
			const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
			if ( Math.abs( ny ) < 0.4 * Math.hypot( nx, ny, nz ) ) near.clear();

		}

		// (Pieces as shares of the triangle's three corners.)
		let pieces = [ [ [ 1, 0, 0 ], [ 0, 1, 0 ], [ 0, 0, 1 ] ] ], hit = false;
		for ( const o of near ) {

			if ( h < o.floor + over || h > o.top + above ) continue;
			const next = [];
			const ring = o.ring, turn = Math.sign( ( ring[ 1 ][ 0 ] - ring[ 0 ][ 0 ] ) * ( ring[ 2 ][ 1 ] - ring[ 1 ][ 1 ] ) - ( ring[ 1 ][ 1 ] - ring[ 0 ][ 1 ] ) * ( ring[ 2 ][ 0 ] - ring[ 1 ][ 0 ] ) ) || 1;
			for ( const piece of pieces ) {

				let rest = piece;
				const outs = [];
				for ( let k = 0; k < ring.length && rest.length; k ++ ) {

					const [ ax, ay ] = ring[ k ], [ bx, by ] = ring[ ( k + 1 ) % ring.length ];
					if ( Math.hypot( bx - ax, by - ay ) < 0.01 ) continue;
					const side = w => turn * ( ( bx - ax ) * ( w[ 0 ] * y[ 0 ] + w[ 1 ] * y[ 1 ] + w[ 2 ] * y[ 2 ] - ay ) - ( by - ay ) * ( w[ 0 ] * x[ 0 ] + w[ 1 ] * x[ 1 ] + w[ 2 ] * x[ 2 ] - ax ) );
					const inn = [], out = [];
					rest.forEach( ( a, m ) => {

						const b = rest[ ( m + 1 ) % rest.length ], sa = side( a ), sb = side( b );
						( sa >= 0 ? inn : out ).push( a );
						if ( sa >= 0 !== sb >= 0 ) { const f = sa / ( sa - sb ), c = a.map( ( v, q ) => v + ( b[ q ] - v ) * f ); inn.push( c ); out.push( c ); }

					} );
					if ( out.length > 2 ) outs.push( out );
					rest = inn.length > 2 ? inn : [];

				}

				if ( ! rest.length ) { next.push( piece ); continue; }
				hit = true;
				next.push( ...outs );

			}

			pieces = next;

		}

		if ( ! hit ) { if ( touched ) kept.three( i0, i1, i2 ); continue; }
		if ( ! touched ++ ) start( t );
		for ( const piece of pieces ) {

			const first = added;
			for ( const w of piece ) {

				for ( const name of names ) { const a = geometry.attributes[ name ]; for ( let k = 0; k < a.itemSize; k ++ ) extra[ name ].push( w[ 0 ] * a.array[ ids[ 0 ] * a.itemSize + k ] + w[ 1 ] * a.array[ ids[ 1 ] * a.itemSize + k ] + w[ 2 ] * a.array[ ids[ 2 ] * a.itemSize + k ] ); }
				added ++;

			}

			for ( let k = 1; k + 1 < piece.length; k ++ ) kept.three( first, first + k, first + k + 1 );

		}

	}

	if ( ! touched ) return 0;
	for ( const name of names ) {

		const a = geometry.attributes[ name ], array = new a.array.constructor( a.array.length + extra[ name ].length ), whole = ! /Float/.test( a.array.constructor.name );
		array.set( a.array );
		extra[ name ].forEach( ( v, i ) => { array[ a.array.length + i ] = whole ? Math.round( v ) : v; } );
		geometry.setAttribute( name, new BufferAttribute( array, a.itemSize, a.normalized ) );

	}

	geometry.setIndex( new BufferAttribute( kept.taken(), 1 ) );
	return touched;

}
