import { BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector3 } from 'three';
import { roadGrid } from './build.js';
import { buildingTest } from './district.js';
import { onBare } from './icon-places.js';
import { regionOf } from './shop-fronts.js';
import { FRONT_RULES, bigRoads, yorkFronts } from './york-fronts.js';
import { CLOCK, glassMaterial, signMaterial, solidMaterial } from './york-materials.js';
import { drawFar, drawNear, lookOf } from './york-shapes.js';
import { yorkWords } from './york-words.js';
import { whole } from './slices.js';

// New York's shopfronts, one after another down its avenues: york-fronts.js says where they go,
// york-shapes.js what each is made of. A square of Manhattan has thousands, far too many to keep as
// shapes, so only the nearest are: each mesh here has room for so many fronts, and as the ride goes along
// those left behind are let go of and the ones it's coming to are drawn in their places, a few at a time.
// So a square costs the same however many shops it has: four or five meshes in all.
// ( Those on the avenues count as nearer than those on side streets: down them you see further. )

const SMALL = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How many fronts are drawn, how many of those with their small things, and how far off a real shop has its own name.
const KEPT = SMALL ? 210 : 640, CLOSE = SMALL ? 28 : 84, NAMED = SMALL ? 70 : 110;
// The four-sided pieces there's room for in each front.
const SOLID = 30, SIGNS = 14, SMALLS = SMALL ? 96 : 136;
const CHUNK = 320; // fronts to a mesh of the solid parts: about a megabyte goes to the graphics card at once, no more

// Room for `slots` fronts of `quads` pieces each, in meshes of `size` slots.
class Pool {

	constructor( name, material, slots, quads, layout, { flat = true, size = slots } = {} ) {

		this.size = size;
		this.quads = quads;
		this.chunks = [];
		for ( let from = 0; from < slots; from += size ) {

			const many = Math.min( size, slots - from ), corners = many * quads * 4;
			const geometry = new BufferGeometry(), index = new Uint16Array( many * quads * 6 );
			for ( let q = 0; q < many * quads; q ++ ) index.set( [ q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3 ], q * 6 );
			geometry.setIndex( new BufferAttribute( index, 1 ) );
			const chunk = { list: [] };
			for ( const [ key, Type, each, even ] of layout ) { const attribute = new BufferAttribute( new Type( corners * each ), each, even ); geometry.setAttribute( key, attribute ); chunk[ key ] = attribute.array; chunk.list.push( attribute ); }
			geometry.boundingSphere = new Sphere( new Vector3(), 1e5 );
			const mesh = chunk.mesh = new Mesh( geometry, material );
			mesh.name = name;
			// ( Left whole by tiles.js, whose squares are made of what's there at the start. )
			mesh.userData.square = mesh.userData.clear = true;
			// ( Thin things against a wall, or tiny ones: no shadow of their own to draw. )
			mesh.userData.flat = flat;
			this.chunks.push( chunk );

		}

	}

	// Starts on a slot's pieces; done() clears what's left of them and has them sent.
	open( slot ) {

		this.chunk = this.chunks[ Math.floor( slot / this.size ) ];
		this.start = this.v = ( slot % this.size ) * this.quads * 4;
		this.end = this.start + this.quads * 4;

	}

	done() {

		const { chunk, start, end, v } = this;
		chunk.position.fill( 0, v * 3, end * 3 );
		const until = Math.max( v, chunk.used?.[ start ] ?? end );
		( chunk.used ??= {} )[ start ] = v;
		for ( const attribute of chunk.list ) {

			attribute.addUpdateRange( start * attribute.itemSize, ( until - start ) * attribute.itemSize );
			attribute.needsUpdate = true;

		}

	}

	clear( slot ) { this.open( slot ); this.done(); }

}

const MESH = [ [ 'position', Float32Array, 3, false ], [ 'normal', Int8Array, 4, true ] ];
const LAYOUT = {
	solid: [ ...MESH, [ 'tint', Uint8Array, 4, true ], [ 'along', Float32Array, 2, false ] ],
	signs: [ ...MESH, [ 'place', Uint16Array, 4, true ], [ 'board', Uint8Array, 4, true ], [ 'ink', Uint8Array, 4, true ], [ 'at', Float32Array, 2, false ] ],
	glass: [ ...MESH, [ 'tint', Uint8Array, 4, true ], [ 'along', Float32Array, 2, false ], [ 'shop', Float32Array, 4, false ], [ 'more', Float32Array, 4, false ] ],
};

// What york-shapes.js draws with: a front's own metres to the scene's.
class Pen {

	constructor( pool ) { this.pool = pool; this.missed = 0; }
	on( front, slot ) { this.front = front; this.pool.open( slot ); return this; }
	// The corner k ( of 0 to 3 ) of the piece being drawn, at ( a, o, y ).
	corner( k, a, o, y, na, no, nu ) {

		const { chunk, v } = this.pool, { w0, right, out, ground } = this.front, i = v + k;
		chunk.position[ i * 3 ] = - ( w0[ 0 ] + right[ 0 ] * a + out[ 0 ] * o );
		chunk.position[ i * 3 + 1 ] = ground + y;
		chunk.position[ i * 3 + 2 ] = w0[ 1 ] + right[ 1 ] * a + out[ 1 ] * o;
		chunk.normal[ i * 4 ] = - ( right[ 0 ] * na + out[ 0 ] * no ) * 127;
		chunk.normal[ i * 4 + 1 ] = nu * 127;
		chunk.normal[ i * 4 + 2 ] = ( right[ 1 ] * na + out[ 1 ] * no ) * 127;

	}
	get full() { if ( this.pool.v + 4 <= this.pool.end ) return false; this.missed ++; return true; }

}

const rgb = ( array, i, colour, last ) => { array[ i ] = colour >> 16 & 255; array[ i + 1 ] = colour >> 8 & 255; array[ i + 2 ] = colour & 255; array[ i + 3 ] = last; };

class SolidPen extends Pen {

	paint( colour, finish ) { this.colour = colour; this.finish = finish; }
	// Four corners ( along, out, up ), the way it faces, and how many metres its pattern runs, across and up.
	quad( a0, o0, y0, a1, o1, y1, a2, o2, y2, a3, o3, y3, na, no, nu, wide = 1, tall = 1 ) {

		if ( this.full ) return;
		// ( Seen from the side it faces its corners go round to the left: turned about if they were given the other way. )
		const ux = a2 - a0, uy = y2 - y0, uo = o2 - o0, vx = a3 - a1, vy = y3 - y1, vo = o3 - o1;
		const turned = ( uy * vo - uo * vy ) * na + ( uo * vx - ux * vo ) * nu + ( ux * vy - uy * vx ) * no < 0;
		const long = 1 / ( Math.hypot( na, no, nu ) || 1 );
		na *= long; no *= long; nu *= long;
		const one = turned ? 3 : 1, three = turned ? 1 : 3, { chunk, v } = this.pool;
		this.corner( 0, a0, o0, y0, na, no, nu ); this.corner( one, a1, o1, y1, na, no, nu ); this.corner( 2, a2, o2, y2, na, no, nu ); this.corner( three, a3, o3, y3, na, no, nu );
		const { along, tint } = chunk;
		along[ v * 2 ] = 0; along[ v * 2 + 1 ] = 0;
		along[ ( v + one ) * 2 ] = wide; along[ ( v + one ) * 2 + 1 ] = 0;
		along[ ( v + 2 ) * 2 ] = wide; along[ ( v + 2 ) * 2 + 1 ] = tall;
		along[ ( v + three ) * 2 ] = 0; along[ ( v + three ) * 2 + 1 ] = tall;
		for ( let k = 0; k < 4; k ++ ) rgb( tint, ( v + k ) * 4, this.colour, this.finish );
		this.pool.v += 4;

	}
	// A box: the faces asked for ( f front, l left, r right, t top, b bottom ).
	box( a0, a1, o0, o1, y0, y1, faces ) {

		const w = a1 - a0, d = o1 - o0, h = y1 - y0;
		for ( const face of faces ) {

			if ( face === 'f' ) this.quad( a0, o1, y0, a1, o1, y0, a1, o1, y1, a0, o1, y1, 0, 1, 0, w, h );
			else if ( face === 'l' ) this.quad( a0, o0, y0, a0, o1, y0, a0, o1, y1, a0, o0, y1, - 1, 0, 0, d, h );
			else if ( face === 'r' ) this.quad( a1, o1, y0, a1, o0, y0, a1, o0, y1, a1, o1, y1, 1, 0, 0, d, h );
			else if ( face === 't' ) this.quad( a0, o1, y1, a1, o1, y1, a1, o0, y1, a0, o0, y1, 0, 0, 1, w, d );
			else this.quad( a0, o0, y0, a1, o0, y0, a1, o1, y0, a0, o1, y0, 0, 0, - 1, w, d );

		}

	}
	// A lamp's shade: four sides from r0 at y0 to r1 at y1, about ( a, o ).
	cone( a, o, y0, r0, y1, r1 ) {

		for ( const [ x, z ] of [ [ 0, 1 ], [ - 1, 0 ], [ 1, 0 ] ] ) this.quad( a + ( x - z ) * r0, o + ( z + x ) * r0, y0, a + ( x + z ) * r0, o + ( z - x ) * r0, y0, a + ( x + z ) * r1, o + ( z - x ) * r1, y1, a + ( x - z ) * r1, o + ( z + x ) * r1, y1, x, z, 0.5, r0, y1 - y0 );

	}

}

const NOTHING = { x: 0, y: 0, w: 0, h: 0, wide: 1, channel: 1 };
class SignPen extends Pen {

	// One face: its four corners, and where on the word each is.
	face( corners, uvs, na, no, nu, { word, bg, ink, glow = 0, cut = false, neon = false, picture = false } ) {

		if ( this.full ) return;
		const { chunk, v } = this.pool, { place, board, ink: inks, at } = chunk, { x, y, w, h, channel } = word ?? NOTHING;
		for ( let k = 0; k < 4; k ++ ) {

			const i = ( v + k ) * 4;
			this.corner( k, ...corners[ k ], na, no, nu );
			at[ ( v + k ) * 2 ] = uvs[ k ][ 0 ]; at[ ( v + k ) * 2 + 1 ] = uvs[ k ][ 1 ];
			place[ i ] = x * 32; place[ i + 1 ] = y * 32; place[ i + 2 ] = w * 32; place[ i + 3 ] = h * 32;
			rgb( board, i, bg, glow * 255 );
			rgb( inks, i, word ? ink : bg, channel + ( cut ? 4 : 0 ) + ( neon ? 8 : 0 ) + ( picture ? 16 : 0 ) );

		}
		this.pool.v += 4;

	}
	// How a word sits on a board `wide` by `high` metres, reading along it: the reach each way from its middle,
	// in the word's own ( its slot's width and height are 1 ). Not stretched much: a narrow face stands it.
	fit( word, wide, high, most, picture ) {

		if ( ! word || picture ) return [ 0.5, 0.5 ];
		const shape = word.w / word.h * word.wide;
		let tall = most * high * 1.25, long = wide * 0.95 / shape;
		if ( long < tall ) tall = Math.min( tall, long * 1.4 ); else long = Math.min( long, tall * 1.18 );
		return [ wide / 2 / ( word.w / word.h * long ), high / 2 / tall ];

	}
	// Flat on the front, a0 to a1 along it and y0 to y1 up, `o` out.
	board( { a0, a1, o, y0, y1, most = 0.9, ...sign } ) {

		if ( a1 - a0 < 0.05 || y1 - y0 < 0.03 ) return;
		const [ s, t ] = this.fit( sign.word, a1 - a0, y1 - y0, most, sign.picture );
		this.face( [ [ a0, o, y0 ], [ a1, o, y0 ], [ a1, o, y1 ], [ a0, o, y1 ] ], [ [ 0.5 - s, 0.5 - t ], [ 0.5 + s, 0.5 - t ], [ 0.5 + s, 0.5 + t ], [ 0.5 - s, 0.5 + t ] ], 0, 1, 0, sign );

	}
	// Across an awning's face, which goes up through `points` ( out, up ): the word between the shares `from` and `to` of the way.
	curve( { a0, a1, points, most, from = 0, to = 1, ...sign } ) {

		const lengths = points.map( ( [ o, y ], k ) => k ? Math.hypot( o - points[ k - 1 ][ 0 ], y - points[ k - 1 ][ 1 ] ) : 0 ), all = lengths.reduce( ( p, q ) => p + q, 0 );
		const [ s, t ] = this.fit( sign.word, a1 - a0, all * ( to - from ), most );
		const v = share => 0.5 - t + ( share - from ) / ( to - from ) * 2 * t;
		let at = 0;
		for ( let k = 1; k < points.length; k ++ ) {

			const [ [ o0, y0 ], [ o1, y1 ] ] = [ points[ k - 1 ], points[ k ] ], v0 = v( at / all ), v1 = v( ( at += lengths[ k ] ) / all ), l = lengths[ k ];
			this.face( [ [ a0, o0, y0 ], [ a1, o0, y0 ], [ a1, o1, y1 ], [ a0, o1, y1 ] ], [ [ 0.5 - s, v0 ], [ 0.5 + s, v0 ], [ 0.5 + s, v1 ], [ 0.5 - s, v1 ] ], 0, ( y1 - y0 ) / l, ( o0 - o1 ) / l, sign );

		}

	}
	// One side of something standing out from the wall: `way` - 1 seen from the left, 1 from the right.
	end( { at, way, o0, o1, y0, y1, most = 0.85, ...sign } ) {

		const wide = o1 - o0, high = y1 - y0, { word } = sign;
		const [ p, q ] = way < 0 ? [ o0, o1 ] : [ o1, o0 ], corners = [ [ at, p, y0 ], [ at, q, y0 ], [ at, q, y1 ], [ at, p, y1 ] ];
		if ( word?.down ) {

			// ( Letters one under another: the slot stood on end, its left at the top. )
			const [ s, t ] = this.fit( word, high, wide, most );
			this.face( corners, [ [ 0.5 + s, 0.5 - t ], [ 0.5 + s, 0.5 + t ], [ 0.5 - s, 0.5 + t ], [ 0.5 - s, 0.5 - t ] ], way, 0, 0, sign );
			return;

		}
		const [ s, t ] = this.fit( word, wide, high, most, sign.picture );
		this.face( corners, [ [ 0.5 - s, 0.5 - t ], [ 0.5 + s, 0.5 - t ], [ 0.5 + s, 0.5 + t ], [ 0.5 - s, 0.5 + t ] ], way, 0, 0, sign );

	}
	// Both sides of one hung out over the sidewalk.
	fin( { at, thick, ...sign } ) { this.end( { at: at - thick, way: - 1, ...sign } ); this.end( { at: at + thick, way: 1, ...sign } ); }

}

class GlassPen extends Pen {

	pane( a0, a1, o, y0, y1, { row, mode, door, sill, frame, seed, pane = 0 } ) {

		if ( this.full ) return;
		const { chunk, v } = this.pool, { tint, along, shop, more } = chunk, wide = a1 - a0;
		for ( let k = 0; k < 4; k ++ ) {

			const a = k === 1 || k === 2 ? a1 : a0, y = k > 1 ? y1 : y0, i = v + k;
			this.corner( k, a, o, y, 0, 1, 0 );
			rgb( tint, i * 4, frame, 255 );
			along[ i * 2 ] = a - a0; along[ i * 2 + 1 ] = y - y0;
			shop[ i * 4 ] = wide; shop[ i * 4 + 1 ] = seed; shop[ i * 4 + 2 ] = row + 16 * mode; shop[ i * 4 + 3 ] = door;
			more[ i * 4 ] = y1 - y0; more[ i * 4 + 1 ] = sill; more[ i * 4 + 2 ] = pane;

		}
		this.pool.v += 4;

	}

}

/** As shops.js's buildShops, all at once; yorkShops is the same a part at a time (slices.js). */
export const buildYorkShops = ( ...of ) => whole( yorkShops( ...of ) );

// ( `bits`: the first of them too are drawn a few at a time, the ride being under way. )
export function* yorkShops( shops, footprints, at, { place, small = SMALL, bits = false } = {} ) {

	const { region } = place, rules = FRONT_RULES[ region ];
	const group = new Group();
	group.name = 'shops';
	const off = new URLSearchParams( location.search ).get( 'shops' ) === '0';
	const roads = place.roads.filter( road => road[ 2 ] !== 'path' && road[ 1 ] >= 5.5 );
	// ( What's before a wall down at the street: not the floors that jut out over it. )
	// ( And where a landmark's own front stands, there's no shop. )
	const walls = buildingTest( footprints.filter( f => ! f.raised || f.low - f.foot < 3 ) ), bare = place.landmarks?.some( l => l.bare );
	const built = bare ? ( e, n ) => walls( e, n ) || onBare( place.landmarks, e, n ) : walls;
	yield;
	const street = roadGrid( { roads } ), main = roadGrid( { roads: bigRoads( roads ) } );
	yield;
	const cos = place.cos ?? Math.cos( place.origin[ 0 ] * Math.PI / 180 );
	let fronts = off ? [] : yield* yorkFronts( shops, footprints, { region, street, main, built, origin: place.origin, cos, near: place.starts?.[ 0 ]?.at ?? [ 0, 0 ], most: small ? rules.most / 3 : rules.most } );
	// ( Nor one from the map: its own middle and both its ends. )
	if ( bare ) fronts = fronts.filter( ( { a, dx, dy, ox, oy, t0, t1 } ) => ! [ t0 + 0.4, ( t0 + t1 ) / 2, t1 - 0.4 ].some( t => onBare( place.landmarks, a.x + dx * t + ox * 1.2, a.y + dy * t + oy * 1.2 ) ) );

	// --- each one's place in the scene, and what it's like ---------------------------------------------
	for ( const [ i, front ] of fronts.entries() ) {

		if ( i % 60 === 59 ) yield;
		const { f, a, dx, dy, ox, oy, t0, t1 } = front;
		// Seen from outside, left to right runs along `right`.
		const right = [ - oy, ox ], flip = right[ 0 ] * dx + right[ 1 ] * dy < 0, s = flip ? t1 : t0, e = flip ? t0 : t1;
		const w0 = [ a.x + dx * s, a.y + dy * s ], w1 = [ a.x + dx * e, a.y + dy * e ], mid = [ ( w0[ 0 ] + w1[ 0 ] ) / 2, ( w0[ 1 ] + w1[ 1 ] ) / 2 ];
		Object.assign( front, { w0, right, out: [ ox, oy ], width: t1 - t0, at: mid, ground: Math.max( at( ...w0 ), at( ...w1 ), at( ...mid ), f.foot ), word: null, far: - 1, near: - 1 } );
		// ( The side wall its old advert's on: `way` - 1 at its left, 1 at its right. )
		if ( front.painted ) { const left = ( front.painted.end === 0 ) !== flip, gap = front.painted.end ? front.long - t1 : t0; Object.assign( front.painted, { way: left ? - 1 : 1, side: left ? - gap : front.width + gap } ); }

	}
	for ( const [ i, front ] of fronts.entries() ) {

		if ( i % 90 === 89 ) yield;
		// ( The corner shop's first, then its front round the corner. )
		if ( front.round && ! front.round.look ) front.round.look = lookOf( front.round );
		front.look ??= lookOf( front );
		front.shut = /doorway|lobby|theatre|shutter|vacant/.test( front.type ) || front.look.glass === 1;
		front.door = front.look.door;
		// ( The map's own name, on the front it's carried on round the corner too. )
		front.named = front.real || !! front.round?.real;

	}

	const words = yorkWords();
	yield;
	const kept = Math.min( fronts.length, KEPT ), close = Math.min( fronts.length, CLOSE );
	let pools = null, pens = null;
	if ( fronts.length ) {

		const solid = solidMaterial();
		pools = { glass: new Pool( 'shop windows', glassMaterial(), kept, 1, LAYOUT.glass ), solid: new Pool( 'shop joinery', solid, kept, SOLID, LAYOUT.solid, { flat: false, size: CHUNK } ) };
		yield;
		pools.signs = new Pool( 'shop signs', signMaterial(), kept, SIGNS, LAYOUT.signs );
		yield;
		pools.near = new Pool( 'shop details', solid, close, SMALLS, LAYOUT.solid );
		yield;
		pens = { glass: new GlassPen( pools.glass ), solid: new SolidPen( pools.solid ), signs: new SignPen( pools.signs ), near: new SolidPen( pools.near ) };
		for ( const pool of Object.values( pools ) ) for ( const { mesh } of pool.chunks ) group.add( mesh );

	}

	const keys = pools ? [ 'glass', 'solid', 'signs' ] : [];
	function draw( front ) {

		for ( const key of keys ) pens[ key ].on( front, front.far );
		drawFar( front, front.look, pens, words );
		for ( const key of keys ) pools[ key ].done();

	}
	function detail( front ) { pens.near.on( front, front.near ); drawNear( front, front.look, { solid: pens.near } ); pools.near.done(); }

	yield;
	// The slots nobody's in.
	const spare = Array.from( { length: kept }, ( _, i ) => kept - 1 - i ), spareNear = Array.from( { length: close }, ( _, i ) => close - 1 - i );
	let last = - Infinity, first = ! bits, seen = false;
	const coming = [], closer = [];
	const near = [], sphere = new Sphere(), seenFrom = new Vector3();
	// The fronts nearest `position` (a Vector3 in the scene): looked for twice a second, and drawn a few at a
	// time (all of them the first time, before the ride's begun; as many as a longer frame has room for when
	// the camera's jumped, at the start of a ride or one put back on the road, so no street's seen blank).
	function update( position, now = performance.now() ) {

		CLOCK.value = now / 1000 % 1000;
		if ( ! pools ) return;
		const jumped = first || ( seen && seenFrom.distanceToSquared( position ) > 60 * 60 );
		seenFrom.copy( position );
		seen = true;
		if ( now - last >= 500 || jumped ) {

			last = now;
			near.length = 0;
			for ( const front of fronts ) {

				const x = - front.at[ 0 ] - position.x, z = front.at[ 1 ] - position.z, d = Math.sqrt( x * x + z * z );
				front.d = d;
				front.rank = front.big ? d * 0.62 : d;
				if ( front.rank < 520 ) near.push( front );

			}
			near.sort( ( p, q ) => p.rank - q.rank );
			let reach = 0;
			for ( let i = 0; i < near.length; i ++ ) { near[ i ].keep = i < kept; if ( i < kept ) reach = Math.max( reach, near[ i ].d ); }
			for ( const front of fronts ) {

				if ( front.far >= 0 && ( front.rank >= 520 || ! front.keep ) ) { for ( const key of keys ) pools[ key ].clear( front.far ); spare.push( front.far ); front.far = - 1; }
				if ( front.word && ( front.far < 0 || front.d > NAMED * 1.25 ) ) { words.give( front.word ); front.word = null; if ( front.far >= 0 ) draw( front ); }

			}
			coming.length = 0;
			for ( let i = 0; i < Math.min( kept, near.length ); i ++ ) { const front = near[ i ]; if ( front.far < 0 || ( front.named && ! front.word && front.d < NAMED ) ) coming.push( front ); }
			coming.reverse();
			// Those with their small things: the nearest as the crow flies.
			near.length = Math.min( near.length, kept );
			near.sort( ( p, q ) => p.d - q.d );
			for ( let i = 0; i < near.length; i ++ ) near[ i ].fine = i < close && near[ i ].d < 90;
			for ( const front of fronts ) if ( front.near >= 0 && ! ( front.fine && front.rank < 520 ) ) { pools.near.clear( front.near ); spareNear.push( front.near ); front.near = - 1; }
			closer.length = 0;
			for ( let i = Math.min( close, near.length ) - 1; i >= 0; i -- ) if ( near[ i ].fine && near[ i ].near < 0 ) closer.push( near[ i ] );
			// ( Out of sight all together when the ride's looking the other way: another square's do. )
			sphere.center.set( position.x, position.y, position.z ); sphere.radius = reach + 30;
			for ( const pool of Object.values( pools ) ) for ( const { mesh } of pool.chunks ) mesh.geometry.boundingSphere.copy( sphere );

		}

		const began = performance.now(), most = jumped ? 30 : coming.length > 80 ? 3 : 1.2;
		while ( coming.length && ( first || performance.now() - began < most ) ) {

			const front = coming.pop();
			if ( front.far < 0 ) front.far = spare.pop() ?? - 1;
			if ( front.far < 0 ) continue;
			if ( front.named && ! front.word && front.d < NAMED ) front.word = words.take( front.look.capitals ? front.name.toUpperCase() : front.name, front.look.letter );
			draw( front );

		}
		while ( closer.length && ( first || performance.now() - began < most + 0.4 ) ) { const front = closer.pop(); front.near = spareNear.pop() ?? - 1; if ( front.near >= 0 ) detail( front ); }
		words.send();
		first = false;

	}

	// Whether a spot's right before a shop (no flower bed goes there).
	const cells = new Set(), key = ( e, n ) => Math.round( e / 5 ) * 65536 + Math.round( n / 5 );
	for ( const { at: [ e, n ], out: [ x, y ] } of fronts ) for ( const o of [ 0, 3 ] ) cells.add( key( e + x * o, n + y * o ) );
	const before = ( e, n ) => { for ( let x = - 5; x <= 5; x += 5 ) for ( let y = - 5; y <= 5; y += 5 ) if ( cells.has( key( e + x, n + y ) ) ) return true; return false; };
	yield;
	const list = fronts.map( ( { at: spot, out, right, width, room, kind, door, real, shut, type, deep, look, off: bulge, f, ground } ) => ( { at: spot, out, right, width, room, kind, door, real, shut, type, deep, off: bulge, reach: look.reach ?? 0, top: ground - f.foot + look.top, f } ) );
	console.info( 'City Drive: shops', JSON.stringify( { region, asked: shops?.length ?? null, fronts: fronts.length, real: fronts.filter( front => front.real ).length } ) );
	return {
		// ( The lettering's one picture, for every square's. )
		bytes: shops ? words.bytes : 0,
		dispose() { for ( const front of fronts ) if ( front.word ) words.give( front.word ); group.traverse( o => o.geometry?.dispose() ); },
		group, update, count: fronts.length, fronts: list, region: regionOf( place.origin ), before,
		// ( For the pictures' and the tests' numbers. )
		get drawn() { return { far: kept - spare.length, near: close - spareNear.length, missed: pens ? Object.fromEntries( Object.entries( pens ).map( ( [ k, pen ] ) => [ k, pen.missed ] ) ) : null }; },
		lights: list.filter( ( { type, shut } ) => ! shut || type === 'theatre' ).map( ( { at: [ e, n ], out: [ x, y ], width } ) => [ e + x * 1.5, n + y * 1.5, width ] ),
	};

}
