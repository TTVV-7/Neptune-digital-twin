import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshStandardMaterial, ShapeUtils, Vector2, Vector3 } from 'three';
import { wonderOf } from './wonders.js';

// What people built in the wonders' country (wonder-sights.js), shaped here from its measurements and the map's outlines:
// Giza's pyramids, course by course, with the Sphinx and the tombs round them; Machu Picchu's houses and terraces.

// Cut stone, all of it one material: each block its own shade, joints between, streaks and wear. stone ( how high a course
// is, m: 0 for living rock; how worn ).
function stone() {

	const material = new MeshStandardMaterial( { vertexColors: true, roughness: 0.94, metalness: 0, side: DoubleSide } );
	material.onBeforeCompile = shader => {

		shader.vertexShader = 'attribute vec2 stone;\nvarying vec2 vStone;\nvarying highp vec3 vAt;\nvarying vec3 vFace;\n' + shader.vertexShader.replace( '#include <begin_vertex>', '#include <begin_vertex>\n\tvStone = stone;\n\tvAt = position;\n\tvFace = normal;' );
		shader.fragmentShader = /* glsl */`varying vec2 vStone;
varying highp vec3 vAt;
varying vec3 vFace;
float sHash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float sNoise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( sHash( i ), sHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( sHash( i + vec2( 0.0, 1.0 ) ), sHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float stoneRelief;
` + shader.fragmentShader.replace( '#include <color_fragment>', /* glsl */`#include <color_fragment>
	{
		vec3 f = abs( vFace );
		highp float along = f.x > f.z ? vAt.z : vAt.x;
		float px = max( fwidth( along ), fwidth( vAt.y ) );
		float big = sNoise( vec2( along, vAt.y ) / 13.0 ), mid = sNoise( vec2( along / 2.7, vAt.y / 1.4 ) ), run = sNoise( vec2( along / 1.7, vAt.y / 16.0 ) );
		float shade = 0.80 + 0.22 * big + 0.12 * run + 0.10 * mid;
		stoneRelief = ( mid * 0.16 + big * 0.5 ) * vStone.y;
		if ( vStone.x > 0.0 ) {
			highp float row = floor( vAt.y / vStone.x + 0.001 );
			float len = vStone.x * ( 1.25 + 0.7 * sHash( vec2( row, 3.0 ) ) );
			highp float block = along / len + sHash( vec2( row, 7.0 ) ) * 9.0;
			float own = sHash( vec2( floor( block ), row ) ), other = sHash( vec2( row, floor( block ) + 0.5 ) );
			vec2 edge = vec2( min( fract( block ), 1.0 - fract( block ) ) * len, min( fract( vAt.y / vStone.x + 0.001 ), 1.0 - fract( vAt.y / vStone.x + 0.001 ) ) * vStone.x );
			float gap = 0.012 + 0.02 * vStone.y, line_ = 1.0 - smoothstep( gap * 0.5, gap * 0.5 + max( px, 0.03 ), min( edge.x, edge.y + step( 0.6, f.y ) ) );
			float seen = 1.0 - smoothstep( vStone.x * 0.25, vStone.x * 0.9, px );
			shade *= mix( 1.0, 0.82 + 0.34 * own, seen ) * ( 1.0 - 0.34 * line_ * seen );
			stoneRelief += ( other * 0.14 * vStone.y - line_ * 0.06 ) * seen;
			diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 1.06, 1.0, 0.9 ), vec3( 0.95, 1.0, 1.08 ), other ), 0.6 * seen );
		}
		diffuseColor.rgb *= shade;
	}` ).replace( '#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
	{
		vec3 at = - vViewPosition, sx = dFdx( at ), sy = dFdy( at ), r1 = cross( sy, normal ), r2 = cross( normal, sx );
		float det = dot( sx, r1 );
		normal = normalize( abs( det ) * normal - sign( det ) * ( dFdx( stoneRelief ) * r1 + dFdy( stoneRelief ) * r2 ) );
	}` );

	};
	material.customProgramCacheKey = () => 'wonder-stone';
	return material;

}

// Points gathered into meshes of no more than so many.
class Heap {

	constructor() { this.position = []; this.normal = []; this.color = []; this.stone = []; }
	// A flat piece with 3 or 4 corners, anticlockwise from outside; toward: the way it's lit as facing, if not its own.
	face( corners, colour, stone, toward = null ) {

		const [ a, b, c ] = corners, own = new Vector3().crossVectors( new Vector3().subVectors( b, a ), new Vector3().subVectors( c, a ) ).normalize(), n = toward ?? own;
		if ( toward && own.dot( toward ) < 0 ) corners = [ ...corners ].reverse();
		for ( const i of corners.length === 4 ? [ 0, 1, 2, 0, 2, 3 ] : [ 0, 1, 2 ] ) { this.position.push( ...corners[ i ] ); this.normal.push( n.x, n.y, n.z ); this.color.push( colour.r, colour.g, colour.b ); this.stone.push( ...stone ); }

	}
	mesh( material, name ) {

		const geometry = new BufferGeometry();
		for ( const [ key, size ] of [ [ 'position', 3 ], [ 'normal', 3 ], [ 'color', 3 ], [ 'stone', 2 ] ] ) geometry.setAttribute( key, new BufferAttribute( new Float32Array( this[ key ] ), size ) );
		const mesh = new Mesh( geometry, material );
		mesh.name = name;
		mesh.castShadow = mesh.receiveShadow = true;
		return mesh;

	}

}

const hash = ( a, b = 0 ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };
const tinted = ( hex, k ) => new Color( hex ).multiplyScalar( k );

// A pyramid: its middle (m east and north), base side, height whole, how much of the top's gone, its courses' height.
// casing: [ from this height up, how far it stands out ] where its smooth outer stones are left; granite: up to this height.
function pyramid( heap, rough, at, ground, { e, n, side, high, off = 0, course = 1.15, colour = 0xc9ad80, casing = null, granite = 0, wear = 1 } ) {

	const slope = side / 2 / high, top = high - off, up = new Vector3();
	const corner = ( half, y, k ) => at( e + ( k === 0 || k === 3 ? half : - half ), n + ( k < 2 ? half : - half ), ground + y );
	let y = - 4, row = 0;
	const rows = [];
	// (The lowest courses are the tallest.)
	while ( y < top - 0.05 ) { const h = Math.min( top - y, course * ( y < 0 ? 4 / course : ( 1.35 - 0.5 * Math.min( 1, y / 40 ) ) * ( 0.85 + 0.3 * hash( ++ row, side ) ) ) ); rows.push( [ y, h ] ); y += h; }
	const turn = [ [ 0, 1 ], [ - 1, 0 ], [ 0, - 1 ], [ 1, 0 ] ];
	for ( const [ y0, h ] of rows ) {

		const cased = casing && y0 > casing[ 0 ], out = cased ? casing[ 1 ] : 0, half = ( high - Math.max( y0, 0 ) ) * slope + out, next = ( high - Math.max( y0, 0 ) - h ) * slope + out;
		const c = tinted( granite && y0 < granite ? 0x9a7466 : cased ? 0xd8c8a6 : colour, 0.93 + 0.12 * hash( y0, 5 ) );
		for ( let k = 0; k < 4; k ++ ) {

			const [ dx, dy ] = turn[ k ], j = ( k + 1 ) % 4;
			// (Lit as one great face from afar, its steps only hinted: a hundred thin lines would shimmer.)
			up.set( - dx, slope, dy ).normalize();
			const riser = new Vector3( - dx, 0.25, dy ).normalize().lerp( up, 0.55 ).normalize(), tread = new Vector3( 0, 1, 0 ).lerp( up, 0.6 ).normalize();
			if ( cased ) { heap.face( [ corner( half, y0, k ), corner( half, y0, j ), corner( next, y0 + h, j ), corner( next, y0 + h, k ) ].reverse(), c, [ h, 0.25 ], up.clone() ); continue; }
			heap.face( [ corner( half, y0, k ), corner( half, y0, j ), corner( half, y0 + h, j ), corner( half, y0 + h, k ) ].reverse(), c, [ h, wear ], riser );
			heap.face( [ corner( half, y0 + h, k ), corner( half, y0 + h, j ), corner( next, y0 + h, j ), corner( next, y0 + h, k ) ].reverse(), c, [ 0, wear ], tread );

		}

	}
	const last = off * slope;
	if ( last > 0.1 ) heap.face( [ 0, 1, 2, 3 ].map( k => corner( last, top, k ) ).reverse(), tinted( colour, 1 ), [ 0, 1 ] );
	// What a ride meets is smooth.
	for ( let k = 0; k < 4; k ++ ) rough.face( [ corner( side / 2, 0, k ), corner( side / 2, 0, ( k + 1 ) % 4 ), corner( 0.05, high, ( k + 1 ) % 4 ), corner( 0.05, high, k ) ].reverse(), tinted( colour, 1 ), [ 0, 0 ] );

}

// Which way round a ring of [ e, n ] goes: made anticlockwise seen from above.
function ringOf( flat ) {

	const ring = [];
	for ( let i = 0; i < flat.length; i += 2 ) ring.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
	const area = ring.reduce( ( sum, a, i ) => { const b = ring[ ( i + 1 ) % ring.length ]; return sum + a[ 0 ] * b[ 1 ] - b[ 0 ] * a[ 1 ]; }, 0 );
	return area < 0 ? ring.reverse() : ring;

}

function giza( { group, solid, at, heightAt, data } ) {

	const heap = new Heap(), rough = new Heap(), low = new Heap();
	const PYRAMIDS = [
		{ e: 164.5, n: 241.5, side: 230.3, high: 146.6, off: 8, course: 1.0 },
		{ e: - 170, n: - 112.5, side: 215.3, high: 143.5, off: 1.2, course: 1.05, casing: [ 108, 1.7 ], colour: 0xc4a87c },
		{ e: - 408, n: - 499.5, side: 103.4, high: 65.5, off: 3.5, course: 1.1, granite: 15, colour: 0xc2a578 },
		{ e: 357, n: 97.5, side: 46.5, high: 29.6, off: 5, colour: 0xc0a47a, wear: 1.6 }, { e: 357, n: 149.5, side: 47.5, high: 30, off: 11, colour: 0xbea278, wear: 1.8 }, { e: 357, n: 208, side: 47.5, high: 30.2, off: 15, colour: 0xbfa379, wear: 1.8 },
		{ e: - 451.5, n: - 597, side: 31, high: 21.2, off: 8, colour: 0xbda177, wear: 1.8 }, { e: - 499, n: - 597, side: 31, high: 21.2, off: 9, colour: 0xbda177, wear: 1.8 }, { e: - 400, n: - 597, side: 44, high: 28.4, off: 4, colour: 0xc0a47a, wear: 1.5 },
		{ e: - 168.5, n: - 258, side: 20, high: 13, off: 10.5, colour: 0xbda177, wear: 1.8 },
	];
	for ( const p of PYRAMIDS ) {

		const s = p.side / 2, ground = Math.min( ...[ [ - s, - s ], [ s, - s ], [ s, s ], [ - s, s ], [ 0, 0 ] ].map( ( [ a, b ] ) => heightAt( p.e + a, p.n + b ) ) );
		pyramid( heap, rough, at, ground, p );

	}
	// The tombs: low blocks, their sides leaning in.
	for ( const flat of data.tombs ?? [] ) {

		const ring = ringOf( flat ), [ me, mn ] = ring.reduce( ( s, p ) => [ s[ 0 ] + p[ 0 ] / ring.length, s[ 1 ] + p[ 1 ] / ring.length ], [ 0, 0 ] );
		const heights = ring.map( p => heightAt( ...p ) ), base = Math.min( ...heights ) - 1.5, own = hash( me, mn ), high = Math.max( ...heights ) + 1.1 + own * 3.4, c = tinted( 0xc4a97f, 0.88 + own * 0.2 );
		const inward = p => { const l = Math.hypot( me - p[ 0 ], mn - p[ 1 ] ) || 1, k = Math.min( 0.75, l * 0.12 ) / l; return [ p[ 0 ] + ( me - p[ 0 ] ) * k, p[ 1 ] + ( mn - p[ 1 ] ) * k ]; };
		ring.forEach( ( p, i ) => {

			const q = ring[ ( i + 1 ) % ring.length ], a = at( ...p, base ), b = at( ...q, base ), c1 = at( ...inward( q ), high ), d = at( ...inward( p ), high );
			low.face( [ a, b, c1, d ], c, [ 0.62, 1.3 ] );
			low.face( [ d, c1, at( me, mn, high - 0.25 ) ], tinted( 0xc9b084, 0.9 + own * 0.15 ), [ 0, 1.4 ] );

		} );

	}
	// The causeway from Khafre's temple down to the Sphinx.
	const road = [ [ 58, - 108 ], [ 452, - 218 ] ], n = 24;
	const l = Math.hypot( road[ 1 ][ 0 ] - road[ 0 ][ 0 ], road[ 1 ][ 1 ] - road[ 0 ][ 1 ] ), sx = - ( road[ 1 ][ 1 ] - road[ 0 ][ 1 ] ) / l * 3, sy = ( road[ 1 ][ 0 ] - road[ 0 ][ 0 ] ) / l * 3;
	const step = i => { const e = road[ 0 ][ 0 ] + ( road[ 1 ][ 0 ] - road[ 0 ][ 0 ] ) * i / n, m = road[ 0 ][ 1 ] + ( road[ 1 ][ 1 ] - road[ 0 ][ 1 ] ) * i / n, y = Math.max( heightAt( e, m ), heightAt( e + sx, m + sy ), heightAt( e - sx, m - sy ) ) + 0.35; return [ at( e + sx, m + sy, y ), at( e - sx, m - sy, y ), at( e + sx * 1.1, m + sy * 1.1, y - 3 ), at( e - sx * 1.1, m - sy * 1.1, y - 3 ) ]; };
	for ( let i = 0; i < n; i ++ ) { const a = step( i ), b = step( i + 1 ), c = tinted( 0xc6ab80, 1 ); low.face( [ a[ 1 ], b[ 1 ], b[ 0 ], a[ 0 ] ], c, [ 0, 0.8 ] ); low.face( [ a[ 0 ], b[ 0 ], b[ 2 ], a[ 2 ] ], c, [ 0.7, 1 ] ); low.face( [ a[ 3 ], b[ 3 ], b[ 1 ], a[ 1 ] ], c, [ 0.7, 1 ] ); }

	const material = stone();
	group.add( Object.assign( heap.mesh( material, 'pyramids' ), {} ) );
	// The temples before the Sphinx: what's left of their thick walls (the map has the walls themselves), open to the sky.
	for ( const flat of data.temples ?? [] ) {

		const ring = ringOf( flat ), floor = Math.min( ...ring.map( p => heightAt( ...p ) ) ), top = p => floor + 3.2 + hash( Math.round( p[ 0 ] / 9 ), Math.round( p[ 1 ] / 9 ) ) * 2.2;
		ring.forEach( ( p, i ) => {

			const q = ring[ ( i + 1 ) % ring.length ];
			low.face( [ at( ...p, floor - 2 ), at( ...q, floor - 2 ), at( ...q, top( q ) ), at( ...p, top( p ) ) ], tinted( 0xc2a679, 0.9 + hash( ...p ) * 0.16 ), [ 1.05, 1.8 ] );

		} );
		for ( const face of ShapeUtils.triangulateShape( ring.map( p => new Vector2( ...p ) ), [] ) ) low.face( face.map( i => at( ...ring[ i ], top( ring[ i ] ) ) ), tinted( 0xc4a97c, 0.95 ), [ 0, 1.4 ], new Vector3( 0, 1, 0 ) );

	}
	solid.add( low.mesh( material, 'tombs' ) );
	const wall = rough.mesh( material, 'pyramid-sides' );
	wall.material = new MeshStandardMaterial( { colorWrite: false, depthWrite: false } );
	wall.castShadow = false;
	solid.add( wall );
	if ( data.sphinx ) {

		const view = new DataView( data.sphinx ), points = view.getUint32( 0, true ), corners = view.getUint32( 4, true ) * 3;
		const from = new Int16Array( data.sphinx.slice( 8, 8 + points * 6 ) ), index = new Uint16Array( data.sphinx.slice( 8 + points * 6, 8 + points * 6 + corners * 2 ) );
		const position = new Float32Array( points * 3 ), color = new Float32Array( points * 3 ), wear = new Float32Array( points * 2 ), e = 488, m = - 190.5, ground = Math.min( heightAt( e - 30, m ), heightAt( e + 30, m ), heightAt( e, m ) ) - 0.4;
		const body = new Color( 0xb99a6c ), head = new Color( 0xc6ab80 ), c = new Color();
		for ( let i = 0; i < points; i ++ ) {

			const x = from[ i * 3 ] / 200, y = from[ i * 3 + 1 ] / 200, z = from[ i * 3 + 2 ] / 200;
			position.set( at( e + x, m + y, ground + z ).toArray(), i * 3 );
			// (Paws and flanks were faced again with small pale blocks.)
			const faced = z < 4.6 && x > - 34 ? 1 : 0;
			c.copy( body ).lerp( head, faced ? 0.8 : Math.min( 1, Math.max( 0, ( z - 12 ) / 3 ) ) ).toArray( color, i * 3 );
			wear.set( [ faced ? 0.4 : 0, faced ? 0.5 : 0.9 ], i * 2 );

		}
		const geometry = new BufferGeometry();
		geometry.setAttribute( 'position', new BufferAttribute( position, 3 ) );
		geometry.setAttribute( 'color', new BufferAttribute( color, 3 ) );
		geometry.setAttribute( 'stone', new BufferAttribute( wear, 2 ) );
		geometry.setIndex( new BufferAttribute( index, 1 ) );
		geometry.computeVertexNormals();
		const mesh = Object.assign( new Mesh( geometry, material ), { name: 'sphinx', castShadow: true, receiveShadow: true } );
		solid.add( mesh );

	}

}

function machuPicchu( { solid, group, at, heightAt, data } ) {

	const walls = new Heap(), steps = new Heap(), GREY = 0x9b978c, THATCH = 0x8a7448;
	// A wall between two spots, from one height to another at either end, `thick` through.
	const wall = ( a, b, thick, base, ya, yb, colour, out ) => {

		const [ ox, oy ] = out, A = ( p, y, k ) => at( p[ 0 ] - ox * thick * k, p[ 1 ] - oy * thick * k, y );
		walls.face( [ A( a, base, 0 ), A( b, base, 0 ), A( b, yb, 0 ), A( a, ya, 0 ) ], colour, [ 0.34, 0.9 ] );
		walls.face( [ A( b, base, 1 ), A( a, base, 1 ), A( a, ya, 1 ), A( b, yb, 1 ) ], colour, [ 0.34, 0.9 ] );
		walls.face( [ A( a, ya, 0 ), A( b, yb, 0 ), A( b, yb, 1 ), A( a, ya, 1 ) ], colour, [ 0, 0.8 ] );
		walls.face( [ A( a, base, 1 ), A( a, base, 0 ), A( a, ya, 0 ), A( a, ya, 1 ) ], colour, [ 0.34, 0.9 ] );
		walls.face( [ A( b, base, 0 ), A( b, base, 1 ), A( b, yb, 1 ), A( b, yb, 0 ) ], colour, [ 0.34, 0.9 ] );

	};
	const along = ( a, b, t ) => [ a[ 0 ] + ( b[ 0 ] - a[ 0 ] ) * t, a[ 1 ] + ( b[ 1 ] - a[ 1 ] ) * t ];
	for ( const flat of data.houses ?? [] ) {

		const ring = ringOf( flat ), heights = ring.map( p => heightAt( ...p ) ), low = Math.min( ...heights ), floor = Math.max( ...heights ) * 0.6 + low * 0.4, own = hash( ring[ 0 ][ 0 ], ring[ 0 ][ 1 ] );
		const sides = ring.map( ( a, i ) => { const b = ring[ ( i + 1 ) % ring.length ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return { a, b, l, out: [ ( b[ 1 ] - a[ 1 ] ) / l, - ( b[ 0 ] - a[ 0 ] ) / l ] }; } );
		const c = tinted( GREY, 0.86 + own * 0.24 ), high = floor + 2.3 + own * 0.9, four = ring.length === 4, longest = Math.max( ...sides.map( s => s.l ) );
		sides.forEach( ( { a, b, l, out }, i ) => {

			if ( l < 0.6 ) return;
			const gable = four && l < longest * 0.92 && l > 2.5 && l < 12, rise = gable ? l * 0.42 : 0, worn = 0.75 + 0.35 * hash( own * 91, i );
			if ( gable ) { const m = along( a, b, 0.5 ); wall( a, m, 0.75, low - 2, high, high + rise * worn, c, out ); wall( m, b, 0.75, low - 2, high + rise * worn, high, c, out ); return; }
			// A long side: doorways, narrower at the top, a lintel over each.
			const doors = l > 5 && i % 2 === ( own > 0.5 ? 1 : 0 ) ? Math.max( 1, Math.round( l / 7 ) ) : 0;
			let from = 0;
			for ( let k = 0; k < doors; k ++ ) {

				const mid = ( k + 0.5 ) / doors, half = 0.55 / l;
				wall( along( a, b, from ), along( a, b, mid - half ), 0.75, low - 2, high * 1, high, c, out );
				wall( along( a, b, mid - half ), along( a, b, mid + half ), 0.75, low - 2, floor + 0.05, floor + 0.05, c, out );
				if ( hash( own * 13, k ) > 0.35 ) wall( along( a, b, mid - half ), along( a, b, mid + half ), 0.75, floor + 2, high, high, c, out );
				from = mid + half;

			}
			wall( along( a, b, from ), b, 0.75, low - 2, high, high * 1 - 0.5 * ( worn > 1 ? 1 : 0 ), c, out );

		} );
		// Grass on the floor; a few have their thatch back.
		const mid = ring.reduce( ( s, p ) => [ s[ 0 ] + p[ 0 ] / ring.length, s[ 1 ] + p[ 1 ] / ring.length ], [ 0, 0 ] );
		sides.forEach( ( { a, b } ) => steps.face( [ at( ...a, floor ), at( ...b, floor ), at( ...mid, floor ) ], tinted( 0x6d7f3f, 0.9 + own * 0.2 ), [ 0, 0.6 ] ) );
		if ( four && own > 0.9 ) {

			const s = sides[ 0 ].l < sides[ 1 ].l ? 1 : 0, A = sides[ s ], B = sides[ ( s + 2 ) % 4 ], w = sides[ ( s + 1 ) % 4 ].l, ridge = high + w * 0.55, e = 0.5;
			const eave = ( p, o ) => at( p[ 0 ] + o[ 0 ] * e, p[ 1 ] + o[ 1 ] * e, high - 0.3 ), r0 = at( ...along( A.a, B.b, 0.5 ), ridge ), r1 = at( ...along( A.b, B.a, 0.5 ), ridge ), t = tinted( THATCH, 1 );
			walls.face( [ eave( A.a, A.out ), eave( A.b, A.out ), r1, r0 ], t, [ 0, 0.5 ] );
			walls.face( [ eave( B.a, B.out ), eave( B.b, B.out ), r0, r1 ], t, [ 0, 0.5 ] );

		}

	}
	// The terraces: along each of the hill's contours a wall, uphill to its left, and level grass behind it.
	const HIGH = 2.3, up = new Vector3( 0, 1, 0 );
	// (None across a spot cut level for a car: it would stand on a wall, the camera behind another.)
	const clear = wonderOf( 'machu-picchu' ).pads, apart = ( e, n, a, b ) => { const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ], t = Math.min( 1, Math.max( 0, ( ( e - a[ 0 ] ) * dx + ( n - a[ 1 ] ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ); return Math.hypot( a[ 0 ] + dx * t - e, a[ 1 ] + dy * t - n ); };
	for ( const [ level, ...flat ] of data.terraces ?? [] ) {

		const line = [];
		for ( let i = 0; i < flat.length; i += 2 ) line.push( [ flat[ i ] / 10, flat[ i + 1 ] / 10 ] );
		const sides = line.map( ( p, i ) => { const a = line[ Math.max( 0, i - 1 ) ], b = line[ Math.min( line.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1; return [ - ( b[ 1 ] - a[ 1 ] ) / l, ( b[ 0 ] - a[ 0 ] ) / l ]; } );
		const y = level - data.level;
		for ( let i = 0; i + 1 < line.length; i ++ ) {

			if ( clear.some( ( [ e, n, reach ] ) => apart( e, n, line[ i ], line[ i + 1 ] ) < reach * 1.8 ) ) continue;
			const own = hash( level, i ), c = tinted( GREY, 0.8 + 0.25 * own ), g = tinted( 0x71863e, 0.88 + 0.2 * hash( level, 3 ) );
			const [ a, b ] = [ line[ i ], line[ i + 1 ] ], behind = ( p, o, d ) => [ p[ 0 ] + o[ 0 ] * d, p[ 1 ] + o[ 1 ] * d ];
			const deep = p => { const [ q, o ] = p; for ( let d = 1.5; d < 9; d += 0.75 ) if ( heightAt( ...behind( q, o, d ) ) > y + HIGH ) return d + 0.6; return 5; };
			const da = deep( [ a, sides[ i ] ] ), db = deep( [ b, sides[ i + 1 ] ] ), y1 = y + HIGH;
			walls.face( [ at( ...b, y - 1.6 ), at( ...a, y - 1.6 ), at( ...behind( a, sides[ i ], 0.25 ), y1 ), at( ...behind( b, sides[ i + 1 ], 0.25 ), y1 ) ], c, [ 0.36, 1 ] );
			const edge = [ at( ...behind( b, sides[ i + 1 ], 0.25 ), y1 ), at( ...behind( a, sides[ i ], 0.25 ), y1 ) ], lip = [ at( ...behind( b, sides[ i + 1 ], 0.7 ), y1 ), at( ...behind( a, sides[ i ], 0.7 ), y1 ) ];
			walls.face( [ edge[ 0 ], edge[ 1 ], lip[ 1 ], lip[ 0 ] ], c, [ 0, 0.8 ], up.clone() );
			steps.face( [ lip[ 0 ], lip[ 1 ], at( ...behind( a, sides[ i ], da ), y1 ), at( ...behind( b, sides[ i + 1 ], db ), y1 ) ], g, [ 0, 0.5 ], up.clone() );

		}

	}
	const material = stone();
	solid.add( walls.mesh( material, 'houses' ), steps.mesh( material, 'terraces' ) );

}

export const SIGHTS = { giza, 'machu-picchu': machuPicchu };
