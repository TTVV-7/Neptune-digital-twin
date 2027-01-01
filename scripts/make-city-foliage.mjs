// City Drive's trees and shrubs: real branches with cards of leaves on them, grown here by code, and
// a picture of each from a few heights for far away. Makes, in drive/public/cities/kit/:
//   foliage.glb          each kind close up (about 1,500 to 2,500 triangles) and a little way off (about 300)
//   foliage.webp         the leaves and bark they're all cut from, 2048 by 2560 (scripts/blender/city-leaves.py's)
//   foliage-far.webp     each kind seen from 0, 35 and 70 degrees up, two sides of it, for far away
//   foliage-small.webp, foliage-far-small.webp    the same at half the size, for phones
//
//   ~/bl/bin/python scripts/blender/city-leaves.py <leaves folder>
//   node scripts/make-city-foliage.mjs <leaves folder>
//
// How a crown is made: a few round lobes about the ends of the limbs, and leaf cards laid over them. Each
// card's normals point out from the lobe's and the crown's middles, so the crown takes the light as one
// soft round thing, and each corner is darkened by how much crown there is between it and the sky.

import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const ROOT = resolve( import.meta.dirname, '..' );
const LEAVES = resolve( process.argv[ 2 ] ?? '.' );
const KIT = join( ROOT, 'drive/public/cities/kit' );

// --- the picture of leaves: fifteen squares of 512, five strips of bark, and two palm fronds down the right side --------
const CELLS = [ 'maple', 'linden', 'oak', 'birch', 'cherry', 'jacaranda', 'fir', 'pine', 'cedar', 'shrub', 'palm', 'olive', 'gum', 'glossy', 'bloom' ];
const BARKS = [ 'furrowed', 'birch', 'scaly', 'palm', 'smooth' ];
// (bushes.js reads its shrub by where it is in here: how many rows there are is there too.)
const ATLAS = 2048, HIGH = 2560, CELL = 512, STRIP = 76;
// Down the last 128 across, two feather palms' fronds, a half each.
const FRONDS = [ 'royal', 'coconut' ], FROND = 128, FROND_AT = ATLAS - FROND;

// The clear parts take the colour of the leaves next to them, so no edge or small copy goes dark.
async function bled( file ) {

	const { data, info } = await sharp( file ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
	return bleed( data, info.width, info.height );

}

function bleed( data, w, h ) {

	const solid = new Uint8Array( w * h );
	const mean = [ 0, 0, 0 ]; let n = 0;
	for ( let i = 0; i < w * h; i ++ ) if ( data[ i * 4 + 3 ] > 200 ) { solid[ i ] = 1; n ++; for ( let k = 0; k < 3; k ++ ) mean[ k ] += data[ i * 4 + k ]; }
	let edge = solid;
	for ( let pass = 0; pass < 24; pass ++ ) {

		const next = edge.slice();
		for ( let y = 0; y < h; y ++ ) for ( let x = 0; x < w; x ++ ) {

			const i = y * w + x;
			if ( edge[ i ] ) continue;
			let c = 0; const s = [ 0, 0, 0 ];
			for ( const [ dx, dy ] of [ [ - 1, 0 ], [ 1, 0 ], [ 0, - 1 ], [ 0, 1 ], [ - 1, - 1 ], [ 1, 1 ], [ 1, - 1 ], [ - 1, 1 ] ] ) {

				const X = x + dx, Y = y + dy;
				if ( X < 0 || Y < 0 || X >= w || Y >= h || ! edge[ Y * w + X ] ) continue;
				c ++; for ( let k = 0; k < 3; k ++ ) s[ k ] += data[ ( Y * w + X ) * 4 + k ];

			}
			if ( c ) { next[ i ] = 1; for ( let k = 0; k < 3; k ++ ) data[ i * 4 + k ] = s[ k ] / c; }

		}
		edge = next;

	}
	for ( let i = 0; i < w * h; i ++ ) if ( ! edge[ i ] ) for ( let k = 0; k < 3; k ++ ) data[ i * 4 + k ] = mean[ k ] / Math.max( 1, n );
	return data;

}

// The broadleaved sprays made again from themselves: eight copies, well under half the size, laid over one another, the ones behind
// darker, so a leaf on a tree is the size of a leaf, not of a plate. (From city-leaves.py's own pictures, once: cut
// out of foliage.webp and put through here again they'd be halved again.)
const FINER = new Set( [ 'maple', 'linden', 'oak', 'birch', 'cherry', 'jacaranda', 'shrub', 'olive', 'glossy', 'bloom' ] );
async function finer( name ) {

	const from = await sharp( join( LEAVES, name + '.png' ) ).ensureAlpha().raw().toBuffer(), N = CELL, out = Buffer.alloc( N * N * 4 ), random = seeded( 9 + CELLS.indexOf( name ) );
	const sheet = new Float32Array( N * N * 4 );
	// (Where each goes, from its middle: six round, their tips out, no two as far, and two within; sky shows between them.)
	const laid = [ ...Array.from( { length: 6 }, ( _, i ) => { const a = i / 6 * 6.2832 + 0.35 + ( random() - 0.5 ) * 0.35, r = 0.23 + random() * 0.09; return [ Math.sin( a ) * r, - Math.cos( a ) * r, a + ( random() - 0.5 ) * 0.9, 0.84 ]; } ), [ 0.03, 0.09, 2.4, 0.92 ], [ - 0.03, - 0.07, 0.15, 1.04 ] ];
	for ( const [ x0, y0, turn, light ] of laid ) {

		const size = 0.4 + random() * 0.07, flip = random() < 0.5 ? - 1 : 1, c = Math.cos( turn ), s = Math.sin( turn ), warm = 1 + ( random() - 0.5 ) * 0.1;
		for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

			// Back to where it comes from: two by two of its pixels, so the small copy's smooth. (A spray's middle is a little above its picture's; its stalk, below, is left off.)
			const px = ( x + 0.5 ) / N - 0.5 - x0, py = ( y + 0.5 ) / N - 0.5 - y0;
			const u = ( c * px + s * py ) / size * flip + 0.5, v = ( - s * px + c * py ) / size + 0.42;
			if ( u < 0.01 || u > 0.985 || v < 0.01 || v > 0.86 ) continue;
			let a = 0; const sum = [ 0, 0, 0 ];
			for ( const dx of [ - 0.5, 0.5 ] ) for ( const dy of [ - 0.5, 0.5 ] ) { const j = ( Math.min( N - 1, Math.max( 0, Math.round( v * N + dy - 0.5 ) ) ) * N + Math.min( N - 1, Math.max( 0, Math.round( u * N + dx - 0.5 ) ) ) ) * 4, w = from[ j + 3 ] / 255; a += w / 4; for ( let k = 0; k < 3; k ++ ) sum[ k ] += from[ j + k ] * w / 4; }
			if ( a < 0.02 ) continue;
			const t = ( y * N + x ) * 4, shade = light * ( 0.9 + 0.1 * ( 1 - v ) );
			for ( let k = 0; k < 3; k ++ ) sheet[ t + k ] = sheet[ t + k ] * ( 1 - a ) + sum[ k ] * shade * ( k === 0 ? warm : k === 2 ? 2 - warm : 1 );
			sheet[ t + 3 ] = sheet[ t + 3 ] * ( 1 - a ) + a;

		}

	}
	for ( let i = 0; i < N * N; i ++ ) { const a = sheet[ i * 4 + 3 ]; for ( let k = 0; k < 3; k ++ ) out[ i * 4 + k ] = a ? clamp( sheet[ i * 4 + k ] / a, 0, 255 ) : 0; out[ i * 4 + 3 ] = Math.round( a * 255 ); }
	return bleed( out, N, N );

}

async function paintAtlas() {

	const out = Buffer.alloc( ATLAS * HIGH * 4 );
	const lay = ( data, w, h, x0, y0 ) => { for ( let y = 0; y < h; y ++ ) Buffer.from( data.buffer, data.byteOffset + y * w * 4, w * 4 ).copy( out, ( ( y0 + y ) * ATLAS + x0 ) * 4 ); };
	for ( const [ i, name ] of CELLS.entries() ) lay( FINER.has( name ) ? await finer( name ) : await bled( join( LEAVES, name + '.png' ) ), CELL, CELL, i % 3 * CELL, Math.floor( i / 3 ) * CELL );
	for ( const [ i, name ] of BARKS.entries() ) lay( ( await sharp( join( LEAVES, `bark-${ name }.png` ) ).resize( STRIP, HIGH, { fit: 'fill' } ).ensureAlpha().raw().toBuffer() ), STRIP, HIGH, CELL * 3 + i * STRIP, 0 );
	for ( const [ i, name ] of FRONDS.entries() ) {

		const { data } = await sharp( join( LEAVES, name + '.png' ) ).extract( { left: 384, top: 0, width: 256, height: 1024 } ).resize( FROND, 1024, { fit: 'fill' } ).ensureAlpha().raw().toBuffer( { resolveWithObject: true } );
		lay( bleed( data, FROND, 1024 ), FROND, 1024, FROND_AT, i * 1024 );

	}
	return out;

}

// --- growing -----------------------------------------------------------------------------------------
const seeded = seed => () => { seed = ( seed + 0x6D2B79F5 ) | 0; let t = Math.imul( seed ^ seed >>> 15, 1 | seed ); t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t; return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296; };
const add = ( a, b, s = 1 ) => [ a[ 0 ] + b[ 0 ] * s, a[ 1 ] + b[ 1 ] * s, a[ 2 ] + b[ 2 ] * s ];
const sub = ( a, b ) => add( a, b, - 1 );
const mul = ( a, s ) => [ a[ 0 ] * s, a[ 1 ] * s, a[ 2 ] * s ];
const dot = ( a, b ) => a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ];
const cross = ( a, b ) => [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ];
const len = a => Math.hypot( ...a );
const unit = a => { const l = len( a ) || 1; return mul( a, 1 / l ); };
const mix = ( a, b, t ) => add( mul( a, 1 - t ), b, t );
const clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) );

class Shape {

	constructor() { this.position = []; this.normal = []; this.uv = []; this.shade = []; this.index = []; }
	get triangles() { return this.index.length / 3; }
	vertex( p, n, uv, shade ) {

		this.position.push( ...p ); this.normal.push( ...unit( n ) ); this.uv.push( ...uv ); this.shade.push( ...shade.map( s => Math.round( clamp( s, 0, 1 ) * 255 ) ) );
		return this.position.length / 3 - 1;

	}
	// A limb along points [ x, y, z, radius ], in its strip of bark (there and back round it, so it has no seam).
	limb( points, sides, bark, dark = () => 1, tint = [ 1, 1, 1 ] ) {

		const u0 = ( CELL * 3 + BARKS.indexOf( bark ) * STRIP + 8 ) / ATLAS, u1 = u0 + ( STRIP - 16 ) / ATLAS;
		let v = this.index.length % 7 * 0.13, last = null;
		for ( const [ i, p ] of points.entries() ) {

			const along = unit( sub( points[ Math.min( i + 1, points.length - 1 ) ], points[ Math.max( 0, i - 1 ) ] ) );
			const a = unit( cross( along, Math.abs( along[ 1 ] ) > 0.9 ? [ 1, 0, 0 ] : [ 0, 1, 0 ] ) ), b = cross( along, a );
			if ( i ) v += len( sub( p, points[ i - 1 ] ) ) / 7;
			const ring = [];
			for ( let k = 0; k <= sides; k ++ ) {

				const t = k / sides * Math.PI * 2, n = add( mul( a, Math.cos( t ) ), b, Math.sin( t ) );
				const at = add( p, n, p[ 3 ] ), d = dark( at );
				ring.push( this.vertex( at, n, [ u0 + ( u1 - u0 ) * ( 1 - Math.abs( k / sides * 2 - 1 ) ), v ], [ ...tint.map( c => c * d ), 0 ] ) );

			}
			if ( last ) for ( let k = 0; k < sides; k ++ ) this.index.push( last[ k ], ring[ k ], last[ k + 1 ], last[ k + 1 ], ring[ k ], ring[ k + 1 ] );
			last = ring;

		}

	}
	// A card of leaves: its middle, the way its tip points, the way it faces, its size; folded along its middle
	// (fold) and drooping to its tip (droop), in 1 or more pieces up it. normalAt and dark by where each corner is.
	card( { at, tip, face, wide, tall, cell, fold = 0, droop = 0, pieces = 1, flat = false, normalAt, dark, tint, crop = null } ) {

		const i = CELLS.indexOf( cell ), cu = i % 3 * CELL, cv = Math.floor( i / 3 ) * CELL;
		const up = unit( tip ), out = unit( add( face, up, - dot( face, up ) ) ), side = cross( up, out );
		const flip = tint.flip ? - 1 : 1;
		const [ x0, x1, y0, y1 ] = crop ?? [ 0.015, 0.985, 0.02, 0.985 ];
		const xs = flat ? [ - 1, 1 ] : [ - 1, 0, 1 ];
		const rows = [];
		for ( let r = 0; r <= pieces; r ++ ) {

			const t = r / pieces, row = [];
			for ( const x of xs ) {

				let p = add( at, up, ( t - 0.5 ) * tall );
				p = add( p, side, x * wide / 2 );
				p = add( p, out, - Math.abs( x ) * fold * wide / 2 );
				p = add( p, [ 0, - 1, 0 ], droop * tall * t * t );
				const u = x0 + ( x1 - x0 ) * ( x * flip * 0.5 + 0.5 ), v = y0 + ( y1 - y0 ) * ( 1 - t ), d = dark( p );
				row.push( this.vertex( p, add( normalAt( p ), out, 0.22 * Math.sign( dot( out, normalAt( p ) ) || 1 ) ), [ ( cu + u * CELL ) / ATLAS, ( cv + v * CELL ) / HIGH ], [ tint[ 0 ] * d, tint[ 1 ] * d, tint[ 2 ] * d, 1 ] ) );

			}
			rows.push( row );

		}
		for ( let r = 0; r < pieces; r ++ ) for ( let k = 0; k + 1 < xs.length; k ++ ) {

			const a = rows[ r ][ k ], b = rows[ r ][ k + 1 ], c = rows[ r + 1 ][ k ], d = rows[ r + 1 ][ k + 1 ];
			this.index.push( a, b, c, b, d, c );

		}

	}

}

// (Shape's too.) A frond: from `at` out along `a` (radians round), rising at `rise` and bent over by `bend` (radians, start to
// tip), `long`, its two halves hanging `fold` off flat.
Shape.prototype.frond = function ( { at, a, rise, bend, long, wide, fold, pieces, which, dark, tint } ) {

	const v0 = FRONDS.indexOf( which ) * 1024, side = [ - Math.sin( a ), 0, Math.cos( a ) ], u = x => ( FROND_AT + FROND * ( 0.5 + 0.48 * x ) ) / ATLAS, rows = [];
	let p = at, pitch = rise;
	for ( let r = 0; r <= pieces; r ++ ) {

		const t = r / pieces;
		pitch = rise - bend * t;
		const along = [ Math.cos( a ) * Math.cos( pitch ), Math.sin( pitch ), Math.sin( a ) * Math.cos( pitch ) ], up = [ - Math.cos( a ) * Math.sin( pitch ), Math.cos( pitch ), - Math.sin( a ) * Math.sin( pitch ) ];
		const v = ( v0 + 1024 * ( 0.997 - 0.99 * t ) ) / HIGH, d = dark( t ), shade = [ tint[ 0 ] * d, tint[ 1 ] * d, tint[ 2 ] * d, 1 ];
		rows.push( [ - 1, 0, 1 ].map( x => this.vertex( add( add( p, side, x * wide / 2 * Math.cos( fold ) ), up, - Math.abs( x ) * wide / 2 * Math.sin( fold ) ), add( add( up, side, x * 0.5 ), [ Math.cos( a ), 0.4, Math.sin( a ) ], 0.35 ), [ u( x ), v ], shade ) ) );
		p = add( p, along, long / pieces );

	}
	for ( let r = 0; r < pieces; r ++ ) for ( let k = 0; k < 2; k ++ ) { const a = rows[ r ][ k ], b = rows[ r ][ k + 1 ], c = rows[ r + 1 ][ k ], d = rows[ r + 1 ][ k + 1 ]; this.index.push( a, b, c, b, d, c ); }

};

// How much sky a spot sees through a crown of round lobes [ x, y, z, r ]: 1 outside it, little deep inside.
const DIRS = Array.from( { length: 26 }, ( _, i ) => { const y = 1 - ( i + 0.5 ) / 26 * 1.55, r = Math.sqrt( 1 - y * y ), a = i * 2.39996; return [ Math.cos( a ) * r, y, Math.sin( a ) * r ]; } );
function skyThrough( lobes, thick, least = 0.36 ) {

	return p => {

		let sum = 0, all = 0;
		for ( const d of DIRS ) {

			let path = 0;
			for ( const [ x, y, z, r ] of lobes ) {

				const m = sub( [ x, y, z ], p ), b = dot( m, d ), c = dot( m, m ) - r * r, q = b * b - c;
				if ( q <= 0 ) continue;
				const s = Math.sqrt( q );
				path += Math.max( 0, b + s ) - Math.max( 0, b - s );

			}
			const w = 0.55 + 0.45 * d[ 1 ];
			sum += w * Math.exp( - path * thick ); all += w;

		}
		return least + ( 1 - least ) * Math.pow( clamp( sum / all * 1.55, 0, 1 ), 0.9 );

	};

}

const tinted = ( random, base = [ 1, 1, 1 ], spread = 0.13 ) => { const l = 1 - spread * 1.5 * random(), w = ( random() - 0.5 ) * spread; return Object.assign( [ base[ 0 ] * l * ( 1 + w ) * 0.95, base[ 1 ] * l * 0.95, base[ 2 ] * l * ( 1 - w ) * 0.95 ], { flip: random() < 0.5 } ); };

// A broadleaf: a trunk, limbs to each lobe, and leaves over the lobes.
// tall; crown: [ its middle's height, how far out, how far up and down ]; lobes how many, each `lobe` of the
// crown's radius; shape( direction ) stretches it; hang: how far the sprays point down.
function broadleaf( o, near ) {

	const random = seeded( o.seed ), shape = new Shape();
	const [ cy, R, Ry ] = o.crown, middle = [ 0, cy, 0 ];
	const lobes = [];
	for ( let i = 0; i < o.lobes; i ++ ) {

		const y = 1 - ( i + 0.5 ) / o.lobes * 1.7, r = Math.sqrt( Math.max( 0, 1 - y * y ) ), a = i * 2.39996 + random() * 0.7;
		const out = ( o.shape?.( y ) ?? 1 ) * ( 0.78 + random() * 0.42 );
		const lr = R * o.lobe * ( 0.72 + random() * 0.52 );
		lobes.push( [ Math.cos( a ) * r * ( R - lr * 0.8 ) * out, cy + y * ( Ry - lr * 0.75 ), Math.sin( a ) * r * ( R - lr * 0.8 ) * out, lr ] );

	}
	lobes.push( [ 0, cy, 0, R * o.lobe * 1.05 ] );
	const dark = skyThrough( lobes, ( o.thick ?? 0.55 ) * 3.4 / R );
	const lit = p => 0.35 + 0.65 * dark( p );
	// The trunk, leaning and bending a little, flared at its foot.
	const lean = [ ( random() - 0.5 ) * 0.5, ( random() - 0.5 ) * 0.5 ], top = cy + Ry * 0.35;
	const trunkAt = h => { const t = h / top; return [ lean[ 0 ] * t * t * 1.4 + Math.sin( t * 5 + o.seed ) * 0.05 * t, h, lean[ 1 ] * t * t * 1.4 + Math.cos( t * 4 + o.seed ) * 0.05 * t ]; };
	const trunkR = h => o.trunk * ( Math.pow( Math.max( 0, 1 - h / ( top * 1.12 ) ), 0.8 ) + 0.55 * Math.exp( - h / ( o.trunk * 1.6 ) ) );
	const steps = near ? [ - 0.3, 0.12, 0.5, 0.25 * top, 0.45 * top, 0.62 * top, 0.8 * top, top ] : [ - 0.3, 0.45, 0.5 * top, top ];
	shape.limb( steps.map( h => [ ...trunkAt( Math.max( 0, h ) ).with( 1, h ), trunkR( Math.max( 0, h ) ) ] ), near ? 8 : 4, o.bark, lit, o.barkTint );
	for ( const [ i, l ] of lobes.entries() ) {

		if ( i === lobes.length - 1 || ( ! near && i % 2 ) ) continue;
		const from = clamp( o.fork + ( l[ 1 ] - o.fork ) * ( 0.25 + 0.2 * random() ), o.fork, top * 0.92 ), a = trunkAt( from ), r = Math.max( 0.035, trunkR( from ) * 0.55 );
		const b = [ l[ 0 ] * 1.1, l[ 1 ] + l[ 3 ] * 0.2, l[ 2 ] * 1.1 ], bend = add( mix( a, b, 0.5 ), [ l[ 0 ] * 0.12, - 0.08 * len( sub( b, a ) ), l[ 2 ] * 0.12 ] );
		const curve = t => add( add( mul( a, ( 1 - t ) ** 2 ), bend, 2 * t * ( 1 - t ) ), b, t * t );
		const n = near ? 4 : 2;
		shape.limb( Array.from( { length: n + 1 }, ( _, k ) => [ ...curve( k / n ), r * ( 1 - k / n * 0.8 ) ] ), near ? 5 : 3, o.bark, lit, o.barkTint );
		if ( near ) for ( let k = 0; k < 3; k ++ ) {

			const s = curve( 0.45 + k * 0.2 ), d = unit( add( unit( sub( s, middle ) ), [ random() - 0.5, random() * 0.8, random() - 0.5 ], 1.3 ) );
			shape.limb( [ [ ...s, r * 0.4 ], [ ...add( add( s, d, l[ 3 ] * 0.75 ), [ 0, 0.1, 0 ] ), r * 0.12 ] ], 3, o.bark, lit, o.barkTint );

		}

	}
	// The leaves: each new card the furthest of a few tries from the others, so they cover evenly.
	const count = near ? o.cards : o.far ?? Math.round( o.cards * 0.42 ), size = o.leaf * ( near ? 1 : Math.sqrt( o.cards / count ) * 0.92 ), placed = [];
	const weights = lobes.map( l => l[ 3 ] ** 2 ), total = weights.reduce( ( a, b ) => a + b, 0 );
	const spot = inner => {

		for ( let tries = 0; ; tries ++ ) {

			let w = random() * total, i = 0;
			while ( ( w -= weights[ i ] ) > 0 && i < lobes.length - 1 ) i ++;
			const l = lobes[ i ], y = random() * 2 - 1, a = random() * 6.2832, r = Math.sqrt( 1 - y * y ), d = [ Math.cos( a ) * r, y, Math.sin( a ) * r ];
			const p = add( l, d, l[ 3 ] * ( inner ? 0.35 + random() * 0.3 : 0.8 + random() * 0.22 ) );
			if ( tries < 40 && ( ( ! inner && lobes.some( m => m !== l && len( sub( p, m ) ) < m[ 3 ] * 0.74 ) ) || ( y < - 0.45 && random() < 0.55 ) || p[ 1 ] < o.fork * 0.8 ) ) continue;
			return { p, d, l };

		}

	};
	for ( let i = 0; i < count; i ++ ) {

		const inner = i > count * 0.88;
		let best = null, far = - 1;
		for ( let t = 0; t < 14; t ++ ) { const s = spot( inner ), d = placed.reduce( ( m, q ) => Math.min( m, len( sub( q, s.p ) ) ), 9e9 ); if ( d > far ) { far = d; best = s; } }
		const { p, d, l } = best;
		placed.push( p );
		const crownOut = unit( [ ( p[ 0 ] ) / R, ( p[ 1 ] - cy ) / Ry, p[ 2 ] / R ] ), out = unit( add( d, crownOut, 0.7 ) );
		const jitter = [ random() - 0.5, random() - 0.5, random() - 0.5 ];
		const radial = random() < 0.46;
		const face = radial ? unit( cross( out, jitter ) ) : unit( add( out, jitter, 1.15 ) );
		const tip = radial ? add( out, [ 0, - ( o.hang ?? 0 ), 0 ] ) : add( add( mul( [ random() - 0.5, random() - 0.35 - ( o.hang ?? 0 ) * 1.4, random() - 0.5 ], 1.6 ), out, 0.55 ), [ out[ 0 ], 0, out[ 2 ] ], 0.3 );
		const s = size * ( 0.82 + random() * 0.36 );
		// (In flower: so many of its outer sprays are blossom, the upper ones most.)
		const flower = o.blooms && ! inner && random() < o.blooms * ( 0.75 + 0.5 * clamp( crownOut[ 1 ], - 0.4, 0.6 ) );
		shape.card( {
			at: p, tip, face, wide: s, tall: s, cell: flower ? 'bloom' : o.cell, fold: near ? 0.2 : 0, droop: near ? 0.08 + ( o.hang ?? 0 ) * 0.12 : 0, flat: ! near,
			normalAt: q => add( mul( unit( sub( q, l ) ), 0.62 ), unit( [ q[ 0 ] / R, ( q[ 1 ] - cy ) / Ry, q[ 2 ] / R ] ), 0.55 ),
			dark, tint: tinted( random, flower ? o.bloom : o.tint ),
		} );

	}
	// What hangs from it: a willow's curtains to near the ground, a live oak's grey moss.
	const { hangs } = o;
	if ( hangs ) for ( let i = 0, n = near ? hangs.many : Math.round( hangs.many * 0.45 ); i < n; i ++ ) {

		const a = i * 2.39996, r = R * ( hangs.from + ( 1 - hangs.from ) * Math.sqrt( random() ) ), long = hangs.long * ( 0.5 + random() * 0.8 ), wide = hangs.wide * ( near ? 1 : 1.5 ) * ( 0.8 + random() * 0.4 );
		const y = cy + Ry * ( hangs.up ?? 0.5 ) * Math.sqrt( Math.max( 0, 1 - ( r / R ) ** 2 ) ) - long * 0.42, at = [ Math.cos( a ) * r, Math.max( long * 0.5 + 0.5, y ), Math.sin( a ) * r ], turn = a + ( random() - 0.5 ) * 1.8;
		shape.card( { at, tip: [ 0, 1, 0 ], face: [ Math.cos( turn ), 0, Math.sin( turn ) ], wide, tall: long, cell: 'gum', flat: ! near, fold: 0.25, normalAt: q => [ q[ 0 ] / R, 0.35, q[ 2 ] / R ], dark: q => 0.55 + 0.45 * dark( q ), tint: tinted( random, hangs.tint ), crop: [ 0.05, 0.95, 0.2, 0.95 ] } );

	}
	// (Its fruit: only close up.)
	if ( o.fruit && near ) for ( let i = 0; i < o.fruit.many; i ++ ) {

		const { p } = spot( false ), k = o.fruit.size, c = add( p, unit( sub( p, middle ) ), 0.16 );
		shape.limb( [ [ c[ 0 ], c[ 1 ] - k, c[ 2 ], k * 0.25 ], [ ...c, k ], [ c[ 0 ], c[ 1 ] + k, c[ 2 ], k * 0.25 ] ], 5, 'smooth', () => 1, o.fruit.tint );

	}
	return shape;

}

// A conifer: whorls of boughs up a straight trunk, wide( t ) of `wide` out at t (0 its lowest boughs, 1 its top).
function conifer( o, near ) {

	const random = seeded( o.seed ), shape = new Shape(), H = o.tall, from = o.from * H;
	const width = t => o.wide * o.profile( t );
	// (Its crown's darkness: by how far in from its outline, and how low.)
	const dark = p => { const t = clamp( ( p[ 1 ] - from ) / ( H - from ), 0, 1 ), r = Math.hypot( p[ 0 ], p[ 2 ] ) / Math.max( 0.35, width( t ) ); return clamp( 0.36 + 0.66 * Math.pow( clamp( r, 0, 1 ), 0.85 ) * ( 0.8 + 0.2 * t ) + 0.35 * t ** 6, 0, 1 ); };
	const trunkR = h => o.trunk * ( Math.pow( 1 - clamp( h / H, 0, 1 ), 0.85 ) + 0.4 * Math.exp( - Math.max( 0, h ) / ( o.trunk * 1.8 ) ) ) + 0.012;
	const steps = near ? [ - 0.4, 0.2, 0.9, H * 0.12, H * 0.35, H * 0.65, H * 0.985 ] : [ - 0.4, 0.8, H * 0.35, H * 0.97 ];
	shape.limb( steps.map( h => [ 0, h, 0, trunkR( h ) ] ), near ? 8 : 4, o.bark, p => p[ 1 ] < from ? 0.8 : 0.45, o.barkTint );
	const rows = near ? o.rows : Math.round( o.rows * 0.62 );
	for ( let i = 0; i < rows; i ++ ) {

		// (Closer together toward the top, where they're short.)
		const t = 1 - Math.pow( 1 - ( i + 0.4 ) / rows, 1.45 ), y = from + ( H * 0.975 - from ) * t, w = width( t );
		const n = Math.max( 3, Math.round( ( near ? o.each : o.each * 0.72 ) * ( 0.55 + 0.45 * Math.min( 1, w / o.wide * 1.3 ) ) ) );
		for ( let k = 0; k < n; k ++ ) {

			const a = ( k + ( i % 2 ) * 0.5 + ( random() - 0.5 ) * 0.5 ) / n * 6.2832, d = [ Math.cos( a ), 0, Math.sin( a ) ];
			const long = Math.max( o.wide * 0.2, w * ( 0.8 + random() * 0.38 ) * ( o.ragged && random() < o.ragged ? 0.6 : 1 ) ), pitch = o.pitch[ 0 ] + ( o.pitch[ 1 ] - o.pitch[ 0 ] ) * t + ( random() - 0.5 ) * 0.2;
			const tip = [ d[ 0 ] * Math.cos( pitch ), Math.sin( pitch ), d[ 2 ] * Math.cos( pitch ) ], at = add( [ 0, y + ( random() - 0.5 ) * ( H - from ) / rows, 0 ], tip, long * 0.5 );
			const face = unit( add( cross( cross( tip, [ 0, 1, 0 ] ), tip ), [ random() - 0.5, 0, random() - 0.5 ], 0.35 ) );
			shape.card( {
				at, tip, face, wide: Math.min( long * o.broad, o.wide * 0.95 ) * ( near ? 1 : 1.3 ), tall: long * 1.04, cell: o.cell, fold: o.fold, droop: o.droop, pieces: near && w > o.wide * 0.4 ? 2 : 1,
				normalAt: q => [ q[ 0 ], Math.hypot( q[ 0 ], q[ 2 ] ) * 0.55 + 0.25, q[ 2 ] ], dark, tint: tinted( random, o.tint ), crop: o.crop,
			} );
			// (What hangs from it: one bough in so many has a spray standing on edge under it, or from the
			// side a flat bough is only a line.)
			if ( k % 2 === i % 2 || w < 0.8 ) shape.card( {
				at: add( add( [ 0, y, 0 ], tip, long * 0.56 ), [ 0, - long * 0.09, 0 ] ), tip: add( tip, [ 0, - 0.2, 0 ] ), face: add( cross( tip, [ 0, 1, 0 ] ), d, random() - 0.5 ), wide: long * o.broad * 0.62, tall: long * 0.95, cell: o.cell, flat: true,
				normalAt: q => [ q[ 0 ], Math.hypot( q[ 0 ], q[ 2 ] ) * 0.4, q[ 2 ] ], dark: q => dark( q ) * 0.85, tint: tinted( random, o.tint ), crop: o.crop,
			} );

		}

	}
	// Its leader: crossed cards at the very top.
	for ( let k = 0; k < 2; k ++ ) shape.card( { at: [ 0, H * 0.985, 0 ], tip: [ 0, 1, 0 ], face: [ Math.cos( k * 1.57 ), 0, Math.sin( k * 1.57 ) ], wide: o.top ?? 1.3, tall: ( o.top ?? 1.3 ) * 1.5, cell: o.cell, flat: true, normalAt: q => [ q[ 0 ], 0.5, q[ 2 ] ], dark: () => 1, tint: tinted( random, o.tint ), crop: o.crop } );
	return shape;

}

// A column of upward sprays (an Italian cypress).
function column( o, near ) {

	const random = seeded( o.seed ), shape = new Shape(), H = o.tall;
	shape.limb( [ [ 0, - 0.3, 0, 0.2 ], [ 0, H * 0.5, 0, 0.12 ], [ 0, H * 0.93, 0, 0.03 ] ], near ? 6 : 3, 'scaly', () => 0.6 );
	const width = t => o.wide * Math.min( 1, Math.pow( t * 9, 0.6 ) ) * Math.pow( 1 - t, 0.42 );
	const n = near ? o.cards : Math.round( o.cards * 0.36 ), s = o.leaf * ( near ? 1 : 1.5 );
	for ( let i = 0; i < n; i ++ ) {

		const t = ( i + 0.5 ) / n, a = i * 2.39996 + random() * 0.4, w = width( t ), y = 0.35 + ( H * 0.93 - 0.35 ) * t, d = [ Math.cos( a ), 0, Math.sin( a ) ];
		const inner = i % 6 === 0;
		shape.card( { at: [ d[ 0 ] * w * ( inner ? 0.3 : 0.72 ), y, d[ 2 ] * w * ( inner ? 0.3 : 0.72 ) ], tip: [ d[ 0 ] * 0.2, o.down ? - 1 : 1, d[ 2 ] * 0.2 ], face: add( d, [ random() - 0.5, 0, random() - 0.5 ], 0.9 ), wide: s * 0.8 * ( 0.45 + 0.55 * w / o.wide ), tall: s * 1.5, cell: o.cell ?? 'cedar', flat: ! near, fold: 0.3,
			normalAt: q => [ q[ 0 ], 0.25 * o.wide, q[ 2 ] ], dark: q => clamp( 0.3 + 0.7 * Math.hypot( q[ 0 ], q[ 2 ] ) / Math.max( 0.2, w ), 0, 1 ) * ( 0.75 + 0.25 * t ), tint: tinted( random, o.tint, 0.1 ) } );

	}
	return shape;

}

// A fan palm: a bare ringed trunk, a round head of fans, and a skirt of dead ones hanging under it.
function palm( o, near ) {

	const random = seeded( o.seed ), shape = new Shape(), H = o.tall - 1.3;
	const lean = h => [ 0.45 * ( h / H ) ** 2, h, 0.18 * Math.sin( h / H * 2.4 ) ];
	const steps = near ? 9 : 4;
	shape.limb( Array.from( { length: steps + 1 }, ( _, i ) => { const h = i ? H * i / steps : - 0.3; return [ ...lean( h ), 0.19 + 0.14 * Math.exp( - Math.max( 0, h ) / 0.7 ) + ( h > H * 0.95 ? 0.05 : 0 ) ]; } ), near ? 8 : 4, 'palm', p => clamp( 1.1 - 0.55 * ( p[ 1 ] / H ) ** 8, 0, 1 ) );
	const hub = lean( H );
	const leaf = ( a, pitch, stalk, size, tint, dark ) => {

		const tip = [ Math.cos( a ) * Math.cos( pitch ), Math.sin( pitch ), Math.sin( a ) * Math.cos( pitch ) ], up = cross( cross( tip, [ 0, 1, 0 ] ), tip );
		// (Bent over at its end, a stalk's length out from the head.)
		shape.card( { at: add( hub, tip, stalk + size * 0.42 ), tip, face: unit( add( len( up ) < 0.1 ? [ Math.cos( a ), 0, Math.sin( a ) ] : up, [ random() - 0.5, random() - 0.5, random() - 0.5 ], 1.3 ) ), wide: size, tall: size, cell: 'palm', fold: 0.32, droop: 0.22, pieces: near ? 2 : 1,
			normalAt: q => add( unit( sub( q, hub ) ), [ 0, 0.35, 0 ] ), dark: q => dark * clamp( 0.4 + 0.6 * len( sub( q, hub ) ) / 1.6, 0, 1 ), tint } );

	};
	const live = near ? 36 : 20, dead = near ? 16 : 7, size = near ? 1.5 : 1.75;
	for ( let i = 0; i < live; i ++ ) { const y = 1 - ( i + 0.5 ) / live * 1.45; leaf( i * 2.39996, Math.asin( clamp( y, - 1, 1 ) ) * 0.95, 0.5 + random() * 0.75, size * ( 0.8 + random() * 0.4 ), tinted( random, [ 0.95, 1, 0.85 ] ), 0.62 + 0.38 * clamp( y + 0.6, 0, 1 ) ); }
	for ( let i = 0; i < dead; i ++ ) leaf( i * 2.39996, - 1.15 - random() * 0.3, 0.25 + random() * 0.7, size * 0.95, tinted( random, [ 1.0, 0.62, 0.42 ], 0.25 ), 0.62 );
	return shape;

}

// A feather palm: a coconut's leaning ringed trunk and loose drooping fronds with nuts under them, or a royal palm's pale
// straight column, its smooth green shaft, and a full round head.
function feather( o, near ) {

	const random = seeded( o.seed ), shape = new Shape(), H = o.trunkTall;
	const at = h => [ o.lean * Math.max( 0, h / H ) ** 1.7, h, o.lean * 0.3 * Math.sin( h / H * 2.6 ) ], n = near ? 8 : 4;
	const girth = h => o.trunk * ( o.shaft ? 0.86 + 0.34 * Math.sin( clamp( h / H, 0, 1 ) * 2.7 ) : 0.8 + 0.2 * ( 1 - h / H ) ) + o.trunk * 0.9 * Math.exp( - Math.max( 0, h ) / 0.45 );
	const bare = H - ( o.shaft ?? 0 );
	shape.limb( Array.from( { length: n + 1 }, ( _, i ) => { const h = i ? bare * i / n : - 0.3; return [ ...at( h ), girth( h ) ]; } ), near ? 8 : 5, o.bark, p => clamp( 1.05 - 0.4 * ( p[ 1 ] / H ) ** 8, 0, 1 ), o.barkTint );
	if ( o.shaft ) shape.limb( [ [ ...at( bare ), o.trunk * 0.72 ], [ ...at( bare + o.shaft * 0.3 ), o.trunk * 0.78 ], [ ...at( H + 0.25 ), o.trunk * 0.4 ] ], near ? 8 : 5, 'smooth', () => 0.85, [ 0.42, 0.62, 0.24 ] );
	const hub = at( H ), count = near ? o.fronds : Math.round( o.fronds * 0.62 );
	for ( let i = 0; i < count; i ++ ) {

		// (The youngest stand up in the middle, the oldest hang.)
		const t = ( i + 0.5 ) / count, rise = 1.35 - t * o.span + ( random() - 0.5 ) * 0.22, old = t > 0.88 && o.old;
		const c = tinted( random, old ? [ 1, 0.8, 0.5 ] : o.tint, 0.16 );
		shape.frond( { at: add( hub, [ 0, 0.2 * ( 1 - t ), 0 ] ), a: i * 2.39996 + random() * 0.4, rise, bend: o.bend * ( 0.75 + random() * 0.4 ) * ( 0.55 + 0.45 * Math.min( 1, t * 2 ) ), long: o.long * ( 0.82 + random() * 0.25 ) * ( t < 0.12 ? 0.75 : 1 ), wide: o.wide * ( near ? 1 : 1.3 ), fold: o.fold, pieces: near ? 5 : 3, which: o.which, dark: s => ( 0.5 + 0.5 * Math.min( 1, s * 2.4 ) ) * ( 1 - 0.3 * t ), tint: c } );

	}
	if ( o.nuts && near ) for ( let i = 0; i < 7; i ++ ) { const a = i * 0.9, r = 0.24, c = [ hub[ 0 ] + Math.cos( a ) * r, H - 0.28 - ( i % 3 ) * 0.12, hub[ 2 ] + Math.sin( a ) * r ]; shape.limb( [ [ c[ 0 ], c[ 1 ] - 0.15, c[ 2 ], 0.03 ], [ ...c, 0.12 ], [ c[ 0 ], c[ 1 ] + 0.15, c[ 2 ], 0.03 ] ], 5, 'palm', () => 0.75, [ 0.8, 0.9, 0.35 ] ); }
	return shape;

}

// A banyan: a wide low crown on a trunk of many stems, and roots let down from its boughs.
function banyan( o, near ) {

	const shape = broadleaf( o, near ), random = seeded( o.seed + 1 );
	for ( let i = 0; i < ( near ? 16 : 5 ); i ++ ) {

		const close = i < ( near ? 7 : 2 ), a = i * 2.39996, r = close ? 0.45 + random() * 0.4 : 1.8 + random() * 3, h = close ? 3.2 : 4 + random() * 1.2, w = close ? 0.24 : 0.035 + random() * 0.07, x = Math.cos( a ) * r, z = Math.sin( a ) * r;
		shape.limb( [ [ x * ( close ? 1.35 : 1 ), - 0.3, z * ( close ? 1.35 : 1 ), w * 1.3 ], [ x, h * 0.5, z, w ], [ x * 0.9, h, z * 0.9, w * 0.7 ] ], close && near ? 5 : 3, 'furrowed', () => 0.62, o.barkTint );

	}
	return shape;

}

// A shrub: leaves from the ground up over one round low mound, unit size (1 m tall).
function shrub( o, near ) {

	const random = seeded( o.seed ), shape = new Shape();
	const n = near ? 34 : 12, R = 0.62;
	for ( let i = 0; i < n; i ++ ) {

		const y = i ? 1 - ( i + 0.5 ) / n * 1.05 : 0.96, r = Math.sqrt( 1 - y * y ), a = i * 2.39996 + random() * 0.5, d = [ Math.cos( a ) * r, y, Math.sin( a ) * r ];
		const p = [ d[ 0 ] * R * 0.78, 0.2 + d[ 1 ] * 0.52, d[ 2 ] * R * 0.78 ], s = ( near ? 0.62 : 0.9 ) * ( 0.85 + random() * 0.3 );
		shape.card( { at: p, tip: add( add( d, [ 0, 0.5, 0 ] ), [ random() - 0.5, 0, random() - 0.5 ], 0.8 ), face: add( d, [ random() - 0.5, random() - 0.3, random() - 0.5 ], 0.9 ), wide: s, tall: s, cell: o.blooms && i % 10 < o.blooms * 10 ? 'bloom' : 'shrub', flat: true,
			normalAt: q => [ q[ 0 ], q[ 1 ] + 0.05, q[ 2 ] ], dark: q => clamp( 0.32 + 0.75 * q[ 1 ], 0.3, 1 ), tint: tinted( random, o.tint ) } );

	}
	return shape;

}

// An agave: a rosette of thick pointed blades, unit size.
function agave( o, near ) {

	const random = seeded( o.seed ), shape = new Shape(), n = near ? 24 : 12;
	for ( let i = 0; i < n; i ++ ) {

		const t = ( i + 0.5 ) / n, a = i * 2.39996, rise = 1.35 - t * 1.15, long = 0.95 * ( 0.8 + 0.25 * random() ), w = near ? 0.085 : 0.11, d = [ Math.cos( a ), 0, Math.sin( a ) ];
		const at = s => add( [ 0, 0.06, 0 ], [ d[ 0 ] * Math.cos( rise ), Math.sin( rise ) + 0.12 * s, d[ 2 ] * Math.cos( rise ) ], s * long ), light = 0.75 + random() * 0.3;
		shape.limb( ( near ? [ 0, 0.4, 0.8, 1 ] : [ 0, 0.5, 1 ] ).map( s => [ ...at( s ), s === 1 ? 0.006 : w * ( 0.7 + 0.6 * s * ( 1.2 - s ) ) ] ), 3, 'smooth', p => clamp( ( 0.4 + 1.1 * Math.hypot( p[ 0 ], p[ 2 ] ) ) * light, 0, 1 ), o.tint );

	}
	return shape;

}

// A column cactus: a ribbed trunk and a few arms bent up from it.
function cactus( o, near ) {

	const random = seeded( o.seed ), shape = new Shape(), H = o.tall, sides = near ? 9 : 5;
	const column = points => shape.limb( points, sides, 'smooth', p => 0.7 + 0.3 * clamp( p[ 1 ] / H, 0, 1 ), o.tint );
	column( [ [ 0, - 0.2, 0, 0.2 ], [ 0, 0.5, 0, 0.24 ], [ 0, H * 0.6, 0, 0.27 ], [ 0, H * 0.93, 0, 0.23 ], [ 0, H * 0.985, 0, 0.13 ], [ 0, H, 0, 0.01 ] ] );
	for ( let i = 0; i < 4; i ++ ) {

		const a = i * 1.75 + random() * 0.5, y = H * ( 0.3 + 0.09 * i ), out = 0.62 + random() * 0.2, top = y + H * ( 0.2 + random() * 0.2 ), at = ( r, h, w ) => [ Math.cos( a ) * r, h, Math.sin( a ) * r, w ];
		column( [ at( 0.1, y, 0.13 ), at( out * 0.75, y + 0.08, 0.16 ), at( out, y + 0.4, 0.17 ), at( out, top - 0.2, 0.16 ), at( out, top, 0.02 ) ] );

	}
	return shape;

}

// The kinds. (Each as tall at scale 1 as props.js sizes it by.)
const KINDS = {
	maple: { make: broadleaf, tall: 9.8, seed: 3, cell: 'maple', bark: 'furrowed', trunk: 0.23, fork: 2.7, crown: [ 6.3, 3.7, 3.55 ], lobes: 14, lobe: 0.38, cards: 250, far: 105, leaf: 1.75, tint: [ 0.93, 1.0, 0.9 ] },
	linden: { make: broadleaf, tall: 9.8, seed: 11, cell: 'linden', bark: 'furrowed', trunk: 0.21, fork: 2.6, crown: [ 6.2, 2.95, 3.65 ], lobes: 13, lobe: 0.41, shape: y => 1.12 - 0.42 * Math.max( 0, y ), cards: 240, far: 100, leaf: 1.6, tint: [ 0.87, 0.96, 0.84 ] },
	plane: { make: broadleaf, tall: 9.8, seed: 23, cell: 'maple', bark: 'furrowed', barkTint: [ 1, 0.97, 0.86 ], trunk: 0.27, fork: 3.1, crown: [ 6.6, 4.1, 3.25 ], lobes: 14, lobe: 0.36, cards: 250, far: 105, leaf: 1.75, thick: 0.45, tint: [ 1.0, 1.0, 0.84 ] },
	oak: { make: broadleaf, tall: 8.6, seed: 31, cell: 'oak', bark: 'furrowed', barkTint: [ 0.8, 0.78, 0.75 ], trunk: 0.34, fork: 2.1, crown: [ 5.4, 4.9, 3.2 ], lobes: 16, lobe: 0.35, cards: 290, far: 120, leaf: 1.85, tint: [ 0.9, 0.96, 0.9 ] },
	birch: { make: broadleaf, tall: 11, seed: 41, cell: 'birch', bark: 'birch', trunk: 0.15, fork: 2.7, crown: [ 6.7, 2.35, 4.3 ], lobes: 11, lobe: 0.48, shape: y => 1.1 - 0.5 * Math.max( 0, y ), cards: 210, far: 90, leaf: 1.6, hang: 0.75, thick: 0.4, tint: [ 1.0, 1.0, 0.93 ] },
	aspen: { make: broadleaf, tall: 10.3, seed: 47, cell: 'birch', bark: 'birch', barkTint: [ 0.85, 0.88, 0.78 ], trunk: 0.15, fork: 3.0, crown: [ 6.6, 2.1, 3.8 ], lobes: 9, lobe: 0.52, shape: y => 1.1 - 0.5 * Math.max( 0, y ), cards: 190, far: 80, leaf: 1.5, tint: [ 1.0, 0.8, 0.45 ] },
	cherry: { make: broadleaf, tall: 7.7, seed: 53, cell: 'cherry', bark: 'scaly', barkTint: [ 0.8, 0.75, 0.75 ], trunk: 0.21, fork: 1.7, crown: [ 4.9, 3.75, 2.75 ], lobes: 11, lobe: 0.42, shape: y => 0.95 + 0.2 * y, cards: 235, far: 100, leaf: 1.55, thick: 0.4, tint: [ 0.95, 0.88, 0.92 ] },
	jacaranda: { make: broadleaf, tall: 9, seed: 61, cell: 'jacaranda', bark: 'furrowed', trunk: 0.24, fork: 2.7, crown: [ 6.3, 4.4, 2.6 ], lobes: 12, lobe: 0.36, cards: 230, far: 100, leaf: 1.65, thick: 0.4, tint: [ 0.85, 0.85, 0.9 ] },
	olive: { make: broadleaf, tall: 6, seed: 67, cell: 'olive', bark: 'furrowed', trunk: 0.26, fork: 1.3, crown: [ 3.8, 2.7, 2.1 ], lobes: 9, lobe: 0.46, cards: 180, far: 80, leaf: 1.35, thick: 0.45, tint: [ 0.82, 0.85, 0.82 ] },
	pine: { make: broadleaf, tall: 20, seed: 71, cell: 'pine', bark: 'scaly', barkTint: [ 1, 0.8, 0.66 ], trunk: 0.36, fork: 9.5, crown: [ 14.4, 4.2, 5.2 ], lobes: 12, lobe: 0.42, shape: y => 1.05 - 0.45 * Math.max( 0, y ), cards: 330, far: 130, leaf: 1.8, thick: 0.45, tint: [ 1.0, 1.0, 1.0 ] },
	umbrella: { make: broadleaf, tall: 13, seed: 73, cell: 'pine', bark: 'scaly', barkTint: [ 1, 0.82, 0.7 ], trunk: 0.33, fork: 7.4, crown: [ 10.9, 5.2, 1.9 ], lobes: 13, lobe: 0.33, cards: 320, far: 130, leaf: 1.75, thick: 0.5, tint: [ 1.0, 1.0, 0.99 ] },
	fir: { make: conifer, tall: 32.3, seed: 83, cell: 'fir', bark: 'scaly', trunk: 0.5, from: 0.1, wide: 5.2, profile: t => Math.pow( 1 - t, 0.72 ) * 0.97 + 0.03, rows: 30, each: 9, pitch: [ - 0.12, 0.6 ], broad: 0.78, fold: 0.75, droop: 0.12, ragged: 0.15, tint: [ 1.0, 1.0, 1.0 ], top: 1.0, crop: [ 0.12, 0.88, 0.02, 0.97 ] },
	spruce: { make: conifer, tall: 29, seed: 89, cell: 'fir', bark: 'scaly', trunk: 0.42, from: 0.05, wide: 3.9, profile: t => Math.pow( 1 - t, 0.78 ) * 0.97 + 0.03, rows: 32, each: 8, pitch: [ - 0.42, 0.6 ], broad: 0.85, fold: 0.8, droop: 0.05, ragged: 0.1, tint: [ 0.99, 1.0, 1.0 ], top: 0.9, crop: [ 0.12, 0.88, 0.02, 0.97 ] },
	cedar: { make: conifer, tall: 23.9, seed: 97, cell: 'cedar', bark: 'scaly', barkTint: [ 1, 0.86, 0.74 ], trunk: 0.55, from: 0.06, wide: 4.9, profile: t => Math.pow( 1 - t, 0.66 ) * 0.97 + 0.03, rows: 25, each: 9, pitch: [ - 0.3, 0.55 ], broad: 0.8, fold: 0.65, droop: 0.3, ragged: 0.2, tint: [ 1.0, 1.0, 0.93 ], top: 1.0 },
	cypress: { make: column, tall: 13, seed: 101, wide: 1.05, cards: 170, leaf: 1.35, tint: [ 0.83, 0.93, 0.83 ] },
	palm: { make: palm, tall: 14, seed: 103 },
	shrub: { make: shrub, tall: 1, seed: 107, tint: [ 1.0, 1.0, 1.0 ] },
	// Tokyo's, Miami's and India's street trees.
	ginkgo: { make: broadleaf, tall: 10, seed: 113, cell: 'linden', bark: 'furrowed', barkTint: [ 0.92, 0.9, 0.86 ], trunk: 0.2, fork: 2.2, crown: [ 6.05, 1.95, 4.0 ], lobes: 13, lobe: 0.52, shape: y => 1.12 - 0.62 * Math.max( 0, y ), cards: 230, far: 95, leaf: 1.35, tint: [ 1.0, 1.0, 0.72 ] },
	royal: { make: feather, tall: 15.4, seed: 127, trunkTall: 12.6, trunk: 0.27, shaft: 1.9, lean: 0.12, bark: 'smooth', fronds: 17, span: 2.05, bend: 1.25, long: 3.9, wide: 1.35, fold: 0.35, which: 'royal', tint: [ 0.96, 1, 0.9 ] },
	coconut: { make: feather, tall: 10.5, seed: 131, trunkTall: 8.2, trunk: 0.16, lean: 1.3, bark: 'palm', fronds: 22, span: 2.35, bend: 1.5, long: 3.7, wide: 1.3, fold: 0.6, which: 'coconut', old: true, nuts: true, tint: [ 1, 1, 0.9 ] },
	banyan: { make: banyan, tall: 11.76, seed: 137, cell: 'shrub', bark: 'furrowed', barkTint: [ 0.88, 0.84, 0.8 ], trunk: 0.62, fork: 2.6, crown: [ 7.0, 6.9, 4.4 ], lobes: 15, lobe: 0.38, shape: y => 1.12 - 0.3 * Math.max( 0, y ), cards: 330, far: 135, leaf: 2.3, thick: 0.6, tint: [ 0.9, 0.98, 0.86 ] },
	ashoka: { make: column, tall: 11.95, seed: 139, wide: 1.15, cards: 170, leaf: 1.5, cell: 'olive', down: true, tint: [ 0.72, 0.95, 0.62 ] },
	// More cities' own. A gum: pale bare trunk, open crown, its leaves all hanging.
	gum: { make: broadleaf, tall: 17, seed: 149, cell: 'gum', bark: 'smooth', barkTint: [ 1, 0.95, 0.86 ], trunk: 0.36, fork: 5.2, crown: [ 11.8, 5.0, 5.4 ], lobes: 12, lobe: 0.36, shape: y => 0.95 + 0.25 * y, cards: 300, far: 120, leaf: 2.1, hang: 0.5, thick: 0.38, tint: [ 1.0, 1.0, 0.96 ] },
	// A flame tree (flamboyant): low, wide and flat, red all over its top.
	flame: { make: broadleaf, tall: 8, seed: 151, cell: 'jacaranda', bark: 'smooth', barkTint: [ 0.8, 0.76, 0.7 ], trunk: 0.3, fork: 2.4, crown: [ 5.9, 5.4, 2.0 ], lobes: 13, lobe: 0.34, cards: 270, far: 115, leaf: 1.75, thick: 0.45, tint: [ 0.7, 1.0, 0.6 ], blooms: 1, bloom: [ 1.0, 0.22, 0.1 ] },
	// A rain tree: a great shallow dome on boughs that start low.
	raintree: { make: broadleaf, tall: 14, seed: 157, cell: 'linden', bark: 'furrowed', barkTint: [ 0.72, 0.68, 0.62 ], trunk: 0.55, fork: 3.3, crown: [ 9.9, 9.2, 3.9 ], lobes: 17, lobe: 0.3, cards: 380, far: 150, leaf: 2.6, thick: 0.5, tint: [ 0.86, 0.95, 0.8 ] },
	// A tree in flower with hardly a leaf, nearly white: foliage.js colours it (trumpet trees, crepe myrtles, golden showers).
	trumpet: { make: broadleaf, tall: 8, seed: 163, cell: 'linden', bark: 'furrowed', barkTint: [ 0.95, 0.92, 0.88 ], trunk: 0.2, fork: 2.3, crown: [ 5.4, 3.0, 2.7 ], lobes: 11, lobe: 0.42, cards: 230, far: 100, leaf: 1.5, thick: 0.35, tint: [ 0.8, 1.0, 0.7 ], blooms: 0.97, bloom: [ 1, 1, 1 ] },
	// A dense dark glossy one (camphors, figs, magnolias).
	laurel: { make: broadleaf, tall: 9, seed: 167, cell: 'glossy', bark: 'smooth', barkTint: [ 0.72, 0.68, 0.62 ], trunk: 0.27, fork: 2.3, crown: [ 5.7, 3.7, 3.4 ], lobes: 13, lobe: 0.41, cards: 260, far: 105, leaf: 1.75, thick: 0.62, tint: [ 0.86, 0.95, 0.84 ] },
	// A street orange: small, round and clipped, with its fruit.
	orange: { make: broadleaf, tall: 4.6, seed: 173, cell: 'glossy', bark: 'smooth', barkTint: [ 0.6, 0.54, 0.46 ], trunk: 0.11, fork: 1.6, crown: [ 3.1, 1.55, 1.5 ], lobes: 8, lobe: 0.56, cards: 150, far: 65, leaf: 0.95, thick: 0.6, tint: [ 0.9, 1.0, 0.84 ], fruit: { many: 34, size: 0.075, tint: [ 1, 0.42, 0.04 ] } },
	willow: { make: broadleaf, tall: 10, seed: 179, cell: 'olive', bark: 'furrowed', trunk: 0.36, fork: 2.4, crown: [ 7.0, 4.3, 2.9 ], lobes: 11, lobe: 0.42, cards: 140, far: 60, leaf: 1.7, hang: 0.9, thick: 0.4, tint: [ 0.95, 1.0, 0.7 ], hangs: { many: 130, from: 0.42, long: 4.6, wide: 1.5, tint: [ 1.0, 1.0, 0.72 ] } },
	// The South's live oak: wider than it's high, grey moss hanging from it.
	liveoak: { make: broadleaf, tall: 10.5, seed: 181, cell: 'oak', bark: 'furrowed', barkTint: [ 0.74, 0.7, 0.66 ], trunk: 0.55, fork: 2.2, crown: [ 6.7, 7.6, 3.5 ], lobes: 16, lobe: 0.31, cards: 330, far: 130, leaf: 2.1, thick: 0.5, tint: [ 0.8, 0.9, 0.8 ], hangs: { many: 60, from: 0.3, up: 0.15, long: 2.0, wide: 0.6, tint: [ 1.0, 0.95, 1.0 ] } },
	// A date palm: a thick rough trunk under a round head of stiff grey-green fronds.
	date: { make: feather, tall: 12, seed: 191, trunkTall: 9.2, trunk: 0.34, lean: 0.15, bark: 'palm', barkTint: [ 0.82, 0.72, 0.6 ], fronds: 34, span: 2.2, bend: 1.0, long: 3.7, wide: 0.95, fold: 0.7, which: 'royal', old: true, tint: [ 0.82, 0.92, 0.86 ] },
	// A bush in flower, nearly white too (bougainvillea, oleander, azalea, hydrangea, lavender), an agave and a cactus.
	flowers: { make: shrub, tall: 1, seed: 193, blooms: 0.7, tint: [ 1, 1, 1 ] },
	agave: { make: agave, tall: 1, seed: 197, tint: [ 0.42, 0.58, 0.5 ] },
	cactus: { make: cactus, tall: 5, seed: 199, tint: [ 0.42, 0.6, 0.34 ] },
};

// --- into one file -----------------------------------------------------------------------------------
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene( 'foliage' );
const names = Object.keys( KINDS ), sizes = {};
for ( const name of names ) for ( const near of [ true, false ] ) {

	const shape = KINDS[ name ].make( KINDS[ name ], near );
	// (The bark's picture repeats up the trunk: how far up it, over 8, so every number is within 0 to 1.)
	const accessor = ( type, array ) => doc.createAccessor().setType( type ).setArray( array ).setBuffer( buffer );
	const prim = doc.createPrimitive().setIndices( accessor( 'SCALAR', new Uint16Array( shape.index ) ) )
		.setAttribute( 'POSITION', accessor( 'VEC3', new Float32Array( shape.position ) ) )
		.setAttribute( 'NORMAL', accessor( 'VEC3', new Float32Array( shape.normal ) ) )
		.setAttribute( 'TEXCOORD_0', accessor( 'VEC2', new Float32Array( shape.uv.map( ( x, i ) => i % 2 ? x / 8 : x ) ) ) )
		.setAttribute( '_SHADE', accessor( 'VEC4', new Uint8Array( shape.shade ) ).setNormalized( true ) );
	scene.addChild( doc.createNode( name + ( near ? '' : '_mid' ) ).setMesh( doc.createMesh( name ).addPrimitive( prim ) ) );
	if ( near ) {

		// How far out it reaches from its trunk, and its top: the box its far pictures are framed by.
		let wide = 0, top = 0;
		for ( let i = 0; i < shape.position.length; i += 3 ) { wide = Math.max( wide, Math.hypot( shape.position[ i ], shape.position[ i + 2 ] ) ); top = Math.max( top, shape.position[ i + 1 ] ); }
		sizes[ name ] = { tall: KINDS[ name ].tall, wide: Math.round( wide * 100 ) / 100, top: Math.round( top * 100 ) / 100 };

	}
	console.log( name, near ? 'near' : 'mid', shape.triangles, 'triangles', near ? JSON.stringify( sizes[ name ] ) : '' );

}
scene.setExtras( { order: names, sizes, columns: 12, rows: Math.ceil( names.length / 2 ) } );
await MeshoptEncoder.ready;
const atlas = await paintAtlas();
const raw = { raw: { width: ATLAS, height: HIGH, channels: 4 } };
await sharp( atlas, raw ).webp( { quality: 82, alphaQuality: 90, exact: true } ).toFile( join( KIT, 'foliage.webp' ) );
await sharp( atlas, raw ).resize( ATLAS / 2, HIGH / 2 ).webp( { quality: 78, alphaQuality: 85, exact: true } ).toFile( join( KIT, 'foliage-small.webp' ) );
await doc.transform( meshopt( { encoder: MeshoptEncoder, level: 'medium', quantizeTexcoord: 16, quantizePosition: 13, quantizeNormal: 8 } ) );
const io = new NodeIO().registerExtensions( ALL_EXTENSIONS ).registerDependencies( { 'meshopt.encoder': MeshoptEncoder } );
writeFileSync( join( KIT, 'foliage.glb' ), await io.writeBinary( doc ) );

// --- the far pictures: each kind drawn by three.js in a browser, 4 times the size and brought down -----------
const SIDE = 160, OVER = 4, COLUMNS = 12, ROWS = Math.ceil( names.length / 2 );
const page = /* html */`<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const renderer = new T.WebGLRenderer( { alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false } );
renderer.setSize( ${ SIDE * OVER }, ${ SIDE * OVER } ); renderer.setClearColor( 0, 0 );
const gltf = await new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( '/drive/public/cities/kit/foliage.glb' );
const map = await new T.TextureLoader().loadAsync( '/drive/public/cities/kit/foliage.webp' );
map.flipY = false; map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
const material = new T.ShaderMaterial( { side: T.DoubleSide, uniforms: { map: { value: map } },
	vertexShader: 'attribute vec4 _shade; varying vec2 vU; varying vec4 vS; void main() { vU = uv * vec2( 1.0, 8.0 ); vS = _shade; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
	fragmentShader: 'uniform sampler2D map; varying vec2 vU; varying vec4 vS; void main() { vec4 t = texture2D( map, vU ); if ( vS.a > 0.5 && t.a < 0.42 ) discard; gl_FragColor = vec4( t.rgb * vS.rgb, 1.0 ); gl_FragColor = linearToOutputTexel( gl_FragColor ); }' } );
const { order, sizes } = gltf.scene.userData;
gltf.scene.updateMatrixWorld( true );
window.shoot = ( i, side, up ) => {
	const scene = new T.Scene(), o = gltf.scene.getObjectByName( order[ i ] ); o.traverse( m => { if ( m.isMesh ) m.material = material; } );
	const s = sizes[ order[ i ] ], e = [ 0, 35, 70 ][ up ] * Math.PI / 180, W = s.wide, V = Math.cos( e ) * s.top / 2 + Math.sin( e ) * s.wide;
	const camera = new T.OrthographicCamera( - W, W, V, - V, 1, 400 ), a = side * 1.9 + 0.3, mid = new T.Vector3( 0, s.top / 2, 0 );
	camera.position.set( Math.sin( a ) * Math.cos( e ) * 200, mid.y + Math.sin( e ) * 200, Math.cos( a ) * Math.cos( e ) * 200 ); camera.lookAt( mid ); camera.updateMatrixWorld();
	const holder = new T.Group(); holder.matrixAutoUpdate = false; holder.matrix.copy( o.parent.matrixWorld ); const c = o.clone(); holder.add( c ); scene.add( holder );
	renderer.render( scene, camera );
	return renderer.domElement.toDataURL( 'image/png' );
};
window.ready = true;
</script>`;
const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const server = createServer( ( req, res ) => {

	if ( req.url === '/' ) { res.setHeader( 'content-type', 'text/html' ); res.end( page ); return; }
	try { const body = readFileSync( join( ROOT, decodeURIComponent( req.url.split( '?' )[ 0 ] ) ) ); res.setHeader( 'content-type', TYPES[ extname( req.url ) ] ?? 'application/octet-stream' ); res.end( body ); } catch { res.statusCode = 404; res.end(); }

} ).listen( 0 );
await new Promise( done => server.on( 'listening', done ) );
const { chromium } = createRequire( import.meta.url )( 'playwright' );
const browser = await chromium.launch( { args: [ '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } );
const tab = await browser.newPage();
tab.on( 'pageerror', e => console.log( 'page error', String( e ) ) ); tab.on( 'console', m => { if ( m.type() === 'error' ) console.log( m.text() ); } );
await tab.goto( `http://localhost:${ server.address().port }/` );
await tab.waitForFunction( () => window.ready, null, { timeout: 120000 } );
const W = COLUMNS * SIDE, H = ROWS * SIDE, sheet = Buffer.alloc( W * H * 4 );
for ( let i = 0; i < names.length; i ++ ) for ( let side = 0; side < 2; side ++ ) for ( let up = 0; up < 3; up ++ ) {

	const png = Buffer.from( ( await tab.evaluate( a => window.shoot( ...a ), [ i, side, up ] ) ).split( ',' )[ 1 ], 'base64' );
	const big = await sharp( png ).ensureAlpha().raw().toBuffer(), small = Buffer.alloc( SIDE * SIDE * 4 );
	// Brought down in light, not in sRGB, the clear parts not counted.
	const lin = v => Math.pow( v / 255, 2.2 );
	for ( let y = 0; y < SIDE; y ++ ) for ( let x = 0; x < SIDE; x ++ ) {

		let r = 0, g = 0, b = 0, n = 0;
		for ( let dy = 0; dy < OVER; dy ++ ) for ( let dx = 0; dx < OVER; dx ++ ) { const j = ( ( y * OVER + dy ) * SIDE * OVER + x * OVER + dx ) * 4; if ( big[ j + 3 ] > 127 ) { r += lin( big[ j ] ); g += lin( big[ j + 1 ] ); b += lin( big[ j + 2 ] ); n ++; } }
		const j = ( y * SIDE + x ) * 4, out = v => Math.round( 255 * Math.pow( v / Math.max( 1, n ), 1 / 2.2 ) );
		small[ j ] = out( r ); small[ j + 1 ] = out( g ); small[ j + 2 ] = out( b ); small[ j + 3 ] = Math.round( n / OVER / OVER * 255 );

	}
	// (Its colours carried out past its edge.)
	const keep = Buffer.from( small );
	for ( let k = 0; k < SIDE * SIDE; k ++ ) keep[ k * 4 + 3 ] = small[ k * 4 + 3 ] > 60 ? 255 : 0;
	bleed( keep, SIDE, SIDE );
	const place = i * 6 + side * 3 + up, x0 = place % COLUMNS * SIDE, y0 = Math.floor( place / COLUMNS ) * SIDE;
	for ( let y = 0; y < SIDE; y ++ ) for ( let x = 0; x < SIDE; x ++ ) { const j = ( y * SIDE + x ) * 4, t = ( ( y0 + y ) * W + x0 + x ) * 4; for ( let k = 0; k < 3; k ++ ) sheet[ t + k ] = keep[ j + k ]; sheet[ t + 3 ] = small[ j + 3 ]; }

}
await browser.close(); server.close();
const far = { raw: { width: W, height: H, channels: 4 } };
await sharp( sheet, far ).webp( { quality: 82, alphaQuality: 90, exact: true } ).toFile( join( KIT, 'foliage-far.webp' ) );
await sharp( sheet, far ).resize( W / 2, H / 2 ).webp( { quality: 78, alphaQuality: 85, exact: true } ).toFile( join( KIT, 'foliage-far-small.webp' ) );
