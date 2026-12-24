// The Promenade of Brooklyn Heights (terrace.js), drawn from photos of it: a walk of bluestone flags along the edge of a concrete
// shelf that hangs out over the expressway's two decks, a black iron railing between heavy posts with a ball on each, rows of
// timber benches with hoops of iron for arms, old lamps along the gardens' fence, and hedges and trees behind it. In its own
// measures: d along it, s to its right (the gardens' side), y over its walk. What grows there: sky-parks.js's skyTrees and skyPlants.
import { BufferAttribute, BufferGeometry, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { Parts, barred, railing, steelPaint } from './bridge-parts.js';
import { Beds, Planks, turf } from './sky-park-ground.js';
import { LAMP, LOWER, UPPER, benchesOf, gardenAt, gateAt, lampsOf } from './terrace.js';
import { chance } from './sky-parks.js';

const IRON = 0x1d2221, CONCRETE = 0xaba598, STAIN = 0x8f897c, COPING = 0xbdb8ab, SHADE = 0x6f6b62, SLATS = [ 0x8a6f4e, 0x7d6446, 0x94785a ], GLASS = 0xf6ecd0, BIN = 0x2b3a30;
const DEEP = 0.95, BACK = - 0.4, FRONT = - 6.4;	// how thick its shelf is, and where the walls behind the two decks stand (m to its right)
const SOIL = 0x6b7a42, LAWN = [ 0x64783f, 0x6f8247, 0x5b6e3a ];

// Bars between two rails, and the same lower down, for the gardens.
const bars = ( x, y ) => y > 28 || y > 22 && y < 24 || y > 1 && y < 4 || x % 4 === 1 && y > 1;
const fence = ( x, y ) => y > 25 && y < 28 || y > 2 && y < 5 || x % 5 === 1;
// A bench's end: a hoop of iron with a scroll in it, on two feet.
const hoop = ( x, y ) => { const u = ( x + 0.5 ) / 32 - 1, v = ( y + 0.5 ) / 16 - 1.12, r = Math.hypot( u, v * 1.02 ); return r > 0.8 && r < 0.99 || Math.abs( Math.hypot( u + 0.34, v - 0.3 ) - 0.3 ) < 0.07 || Math.abs( v + 0.16 ) < 0.05 && r < 0.9 || y < 6 && Math.abs( Math.abs( u ) - 0.62 ) < 0.1; };

export function buildTerrace( { it, known, place, mine, here }, ground ) {

	const { line, count, from, id } = it, { until } = line.terrace, group = new Group(), parts = new Parts( place ), flags = new Flags( place ), beds = new Beds( place ), rails = { bars: [], fence: [] }, ends = [];
	const under = ( d, s ) => { const [ e, n ] = it.spot( d, s ); return ground( e, n ) - it.at( d ).h; };
	const run = { left: null, right: null, fence: null };
	const go = ( key, list, on, a, b ) => { if ( ! on ) { run[ key ] = null; return; } if ( ! run[ key ] ) rails[ list ].push( run[ key ] = [ a ] ); run[ key ].push( b ); };

	for ( let i = 0; i < count - 1; i ++ ) {

		if ( ! mine[ i ] ) { run.left = run.right = run.fence = null; continue; }
		const a = known[ i ], b = known[ i + 1 ], d0 = a.d, d1 = b.d, mid = ( d0 + d1 ) / 2, ha = a.half, hb = b.half, walled = mid < until, seed = Math.round( d0 / 3 );
		const g0 = gardenAt( line, d0 ), g1 = gardenAt( line, d1 ), garden = g0 > 0.4, gate = gateAt( line, mid );

		// --- the walk: flags from the coping under the railing to the gardens' fence, and in at the gates.
		flags.strip( d0, d1, [ 0.4 - ha, 0.4 - hb ], [ ha, hb ], [ 0, 0 ] );
		parts.quad( [ d0, 0.14, - ha - 0.08 ], [ d1, 0.14, - hb - 0.08 ], [ d1, 0.14, 0.4 - hb ], [ d0, 0.14, 0.4 - ha ], [ 0, 1, 0 ], COPING );
		parts.quad( [ d0, 0, 0.4 - ha ], [ d1, 0, 0.4 - hb ], [ d1, 0.14, 0.4 - hb ], [ d0, 0.14, 0.4 - ha ], [ 0, 0, 1 ], COPING );

		// --- the shelf's edge, and its underside as far as the wall it stands out of.
		const edges = walled || garden ? [ [ - 1, - ha - 0.08, - hb - 0.08 ] ] : [ [ - 1, - ha - 0.08, - hb - 0.08 ], [ 1, ha + 0.02, hb + 0.02 ] ];
		for ( const [ side, s0, s1 ] of edges ) {

			parts.quad( [ d0, - 0.22, s0 ], [ d1, - 0.22, s1 ], [ d1, 0.14, s1 ], [ d0, 0.14, s0 ], [ 0, 0, side ], COPING );
			parts.quad( [ d0, - 0.22, s0 ], [ d1, - 0.22, s1 ], [ d1, - 0.22, s1 - side * 0.14 ], [ d0, - 0.22, s0 - side * 0.14 ], [ 0, - 1, 0 ], SHADE );
			parts.quad( [ d0, - DEEP, s0 - side * 0.14 ], [ d1, - DEEP, s1 - side * 0.14 ], [ d1, - 0.22, s1 - side * 0.14 ], [ d0, - 0.22, s0 - side * 0.14 ], [ 0, 0, side ], seed % 4 ? CONCRETE : STAIN );

		}
		parts.quad( [ d0, - DEEP, 0.06 - ha ], [ d1, - DEEP, 0.06 - hb ], [ d1, - DEEP, walled ? BACK : hb ], [ d0, - DEEP, walled ? BACK : ha ], [ 0, - 1, 0 ], SHADE );

		// --- the walls behind the highway's two decks, and the ledge between.
		if ( walled ) {

			const e1 = Math.min( d1, until ), hex = chance( seed, 9 ) < 0.3 ? STAIN : CONCRETE, foot = Math.min( under( d0, FRONT ), under( e1, FRONT ), - LOWER ) - 0.8;
			parts.quad( [ d0, - UPPER - 0.9, BACK ], [ e1, - UPPER - 0.9, BACK ], [ e1, - DEEP, BACK ], [ d0, - DEEP, BACK ], [ 0, 0, - 1 ], hex );
			parts.quad( [ d0, foot, FRONT ], [ e1, foot, FRONT ], [ e1, - UPPER - 0.9, FRONT ], [ d0, - UPPER - 0.9, FRONT ], [ 0, 0, - 1 ], hex );
			parts.quad( [ d0, - UPPER - 0.9, FRONT ], [ e1, - UPPER - 0.9, FRONT ], [ e1, - UPPER - 0.9, BACK ], [ d0, - UPPER - 0.9, BACK ], [ 0, 1, 0 ], SHADE );
			// (Its brackets, every other stretch, thick at the wall and thin at the edge.)
			if ( i % 2 === 0 ) for ( const way of [ - 1, 1 ] ) {

				const d = d0 + way * 0.3;
				parts.quad( [ d, - DEEP, BACK ], [ d, - DEEP, 0.3 - ha ], [ d, - DEEP - 0.3, 0.3 - ha ], [ d, - DEEP - 1.5, BACK ], [ way, 0, 0 ], CONCRETE );
				if ( way > 0 ) parts.quad( [ d0 - 0.3, - DEEP - 0.3, 0.3 - ha ], [ d, - DEEP - 0.3, 0.3 - ha ], [ d, - DEEP - 1.5, BACK ], [ d0 - 0.3, - DEEP - 1.5, BACK ], [ 0, - 1, - 0.3 ], SHADE );

			}

		}

		// --- the gardens, and the ways in through them.
		if ( garden ) {

			const inner = gate ? 'gate' : 'bed', out0 = ha + g0, out1 = hb + g1;
			if ( inner === 'gate' ) flags.strip( d0, d1, [ ha, hb ], [ out0, out1 ], [ 0, 0 ], 0.09 );
			else {

				const green = k => LAWN[ Math.floor( chance( seed + k, 12 ) * 3 ) ];
				parts.quad( [ d0, 0.12, ha ], [ d1, 0.12, hb ], [ d1, 0.12, hb + 0.25 ], [ d0, 0.12, ha + 0.25 ], [ 0, 1, 0 ], COPING );
				parts.quad( [ d0, 0, ha ], [ d1, 0, hb ], [ d1, 0.12, hb ], [ d0, 0.12, ha ], [ 0, 0, - 1 ], COPING );
				beds.slab( [ d0, 0.06, ha + 0.25, SOIL ], [ d1, 0.06, hb + 0.25, SOIL ], [ d1, 0.1, hb + Math.min( 2.6, g1 ), green( 1 ) ], [ d0, 0.1, ha + Math.min( 2.6, g0 ), green( 0 ) ] );
				beds.slab( [ d0, 0.1, ha + Math.min( 2.6, g0 ), green( 0 ) ], [ d1, 0.1, hb + Math.min( 2.6, g1 ), green( 1 ) ], [ d1, - 0.06, out1, green( 3 ) ], [ d0, - 0.06, out0, green( 2 ) ] );

			}
			// (The fence turns in beside each way in.)
			if ( i && gate !== gateAt( line, mid - ( d1 - d0 ) ) && here( d0 - 1 ) ) rails.fence.push( [ [ d0, ha + 0.12, 0.06 ], [ d0, out0 - 0.5, 0 ] ] );

		}
		go( 'fence', 'fence', garden && ! gate, [ d0, ha + 0.12, 0.1 ], [ d1, hb + 0.12, 0.1 ] );
		go( 'left', 'bars', true, [ d0, 0.15 - ha, 0.14 ], [ d1, 0.15 - hb, 0.14 ] );
		go( 'right', 'bars', ! garden, [ d0, ha - 0.15, 0.02 ], [ d1, hb - 0.15, 0.02 ] );
		post( parts, d0, 0.15 - ha, 0.14 );
		if ( ! garden ) post( parts, d0, ha - 0.15, 0 );

	}

	// --- its ends: a wall and the railing across at the first; where the highway's wall stops; and the wall it comes to land on.
	const cap = ( d, s0, s1, y0, y1, way ) => parts.quad( [ d, y0, s0 ], [ d, y0, s1 ], [ d, y1, s1 ], [ d, y1, s0 ], [ way, 0, 0 ], CONCRETE );
	if ( it.ends[ 0 ] && here( from + 1 ) ) {

		const p = known[ 0 ], low = under( from, 0 ) - 1;
		cap( from, - p.half, p.half + gardenAt( line, from ), Math.min( low, - 6 ), 0.1, - 1 );
		cap( from, FRONT, - p.half, - LOWER - 4, - UPPER - 0.9, - 1 );
		rails.bars.push( [ [ from + 0.15, 0.15 - p.half, 0.02 ], [ from + 0.15, p.half, 0.02 ] ] );
		for ( let k = 1; k < 4; k ++ ) post( parts, from + 0.15, - p.half + k * p.half / 2, 0 );

	}
	if ( here( until ) ) {

		cap( until, FRONT, BACK, - LOWER - 4, - UPPER - 0.9, 1 );
		cap( until, BACK, it.at( until ).half, - 9, - DEEP, 1 );

	}
	for ( let d = until + 24; d < it.to; d += 1.5 ) if ( here( d ) && under( d, 0 ) > - 6.5 && under( d, - 3 ) > - 9 ) { const { half } = it.at( d ); cap( d, 0.1 - half, half - 0.1, - 9, - DEEP, - 1 ); break; }

	for ( const [ d, s ] of benchesOf( line ) ) if ( here( d - 1 ) && here( d + 1 ) ) bench( parts, ends, d, s );
	for ( const [ d, s ] of lampsOf( line ) ) if ( here( d ) ) lamp( parts, d, s );
	for ( let d = 31; d < until; d += 54 ) if ( here( d ) && ! gateAt( line, d, 1 ) ) bin( parts, d, 4.9 );

	const meshes = parts.meshes( steelPaint(), `${ id }-stone` ), flat = () => 0;
	meshes.push( ...flags.mesh( `${ id }-walk`, flagged ), ...beds.mesh( `${ id }-beds`, turf ) );
	if ( rails.bars.length ) meshes.push( railing( place, flat, rails.bars, 1.1, barred( bars, IRON ), `${ id }-railing` ) );
	if ( rails.fence.length ) meshes.push( railing( place, flat, rails.fence, 1.05, barred( fence, IRON ), `${ id }-fence-railing` ) );
	if ( ends.length ) meshes.push( hoops( place, ends, `${ id }-hoops-railing` ) );
	for ( const mesh of meshes ) { mesh.castShadow = ! /railing/.test( mesh.name ) || /hoops/.test( mesh.name ); mesh.receiveShadow = true; group.add( mesh ); }
	return group;

}

// A post of the railing, a ball on its cap.
function post( parts, d, s, y ) {

	parts.box( d - 0.07, d + 0.07, y, y + 1.16, s - 0.07, s + 0.07, IRON, { under: false } );
	parts.box( d - 0.1, d + 0.1, y + 1.16, y + 1.2, s - 0.1, s + 0.1, IRON, { under: false } );
	parts.box( d - 0.065, d + 0.065, y + 1.2, y + 1.32, s - 0.065, s + 0.065, IRON, { under: false } );

}

// Two metres of bench, looking to the walk's left: slats for its seat and its back, and a hoop at each end and in the middle.
function bench( parts, ends, d, s ) {

	const d0 = d - 1, d1 = d + 1;
	for ( let k = 0; k < 4; k ++ ) parts.quad( [ d0, 0.45 - k * 0.012, s - 0.2 + k * 0.12 ], [ d1, 0.45 - k * 0.012, s - 0.2 + k * 0.12 ], [ d1, 0.445 - k * 0.012, s - 0.11 + k * 0.12 ], [ d0, 0.445 - k * 0.012, s - 0.11 + k * 0.12 ], [ 0, 1, 0 ], SLATS[ k % 3 ] );
	parts.quad( [ d0, 0.4, s - 0.2 ], [ d1, 0.4, s - 0.2 ], [ d1, 0.45, s - 0.2 ], [ d0, 0.45, s - 0.2 ], [ 0, 0, - 1 ], SLATS[ 1 ] );
	for ( let k = 0; k < 4; k ++ ) {

		const y0 = 0.5 + k * 0.11, y1 = y0 + 0.08, s0 = s + 0.24 + k * 0.035, s1 = s0 + 0.025;
		for ( const side of [ - 1, 1 ] ) parts.quad( [ d0, y0, s0 ], [ d1, y0, s0 ], [ d1, y1, s1 ], [ d0, y1, s1 ], [ 0, 0, side ], SLATS[ ( k + 1 ) % 3 ] );

	}
	for ( const at of [ d0 + 0.03, d, d1 - 0.03 ] ) ends.push( [ at, s ] );

}

function hoops( place, ends, name ) {

	const position = [], uv = [], index = [];
	for ( const [ d, s ] of ends ) {

		const k = position.length / 3;
		for ( const [ v, u ] of [ [ 0, 0 ], [ 0, 1 ], [ 1, 1 ], [ 1, 0 ] ] ) { const p = place( [ d, v * 0.9, s - 0.42 + u * 0.84 ] ); position.push( p.x, p.y, p.z ); uv.push( u, v ); }
		index.push( k, k + 1, k + 2, k, k + 2, k + 3 );

	}
	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
	geometry.setAttribute( 'uv', new BufferAttribute( new Float32Array( uv ), 2 ) );
	geometry.setIndex( index );
	geometry.computeVertexNormals();
	return Object.assign( new Mesh( geometry, barred( hoop, IRON ) ), { name } );

}

const round = ( d, s, r, n = 6 ) => Array.from( { length: n }, ( _, k ) => [ d + Math.cos( k / n * Math.PI * 2 ) * r, s + Math.sin( k / n * Math.PI * 2 ) * r ] );
// An old lamp post of cast iron, a lantern on it like an acorn.
function lamp( parts, d, s ) {

	parts.upright( round( d, s, 0.2 ), 0, 0.35, IRON );
	parts.upright( round( d, s, 0.13 ), 0.35, 0.95, IRON );
	parts.upright( round( d, s, 0.06 ), 0.95, LAMP - 0.4, IRON, false );
	parts.upright( round( d, s, 0.16 ), LAMP - 0.4, LAMP - 0.3, IRON );
	parts.upright( round( d, s, 0.19 ), LAMP - 0.3, LAMP + 0.12, GLASS );
	parts.upright( round( d, s, 0.23 ), LAMP + 0.12, LAMP + 0.2, IRON );
	parts.upright( round( d, s, 0.1 ), LAMP + 0.2, LAMP + 0.38, IRON );

}

function bin( parts, d, s ) {

	parts.upright( round( d, s, 0.3, 8 ), 0, 0.92, BIN, false );
	parts.upright( round( d, s, 0.33, 8 ), 0.92, 0.98, IRON );

}

// The walk's ground: four metres of flags to a turn of the picture.
class Flags extends Planks {

	corner( d, y, s ) { return super.corner( d, y, s, 4.2, 4.2 ); }

	strip( d0, d1, lo, hi, up, fall = 0 ) {

		const a = this.corner( d0, up[ 0 ], lo[ 0 ] ), b = this.corner( d1, up[ 1 ], lo[ 1 ] ), c = this.corner( d1, up[ 1 ] - fall, hi[ 1 ] ), d = this.corner( d0, up[ 0 ] - fall, hi[ 0 ] );
		this.face( a, b, c );
		this.face( a, c, d );

	}

}

// Bluestone in pieces of every shape, fitted together: each a grey of its own, the joints between pale with sand.
let made = null;
function flagged() {

	if ( made ) return made;
	const N = 256, K = 6, data = new Uint8Array( N * N * 4 ), stones = [];
	for ( let i = 0; i < K; i ++ ) for ( let j = 0; j < K; j ++ ) stones.push( [ ( i + 0.12 + 0.76 * chance( i, j + 20 ) ) / K, ( j + 0.12 + 0.76 * chance( i + 40, j ) ) / K, chance( i + 7, j + 60 ) ] );
	const near = ( a, b ) => { const d = Math.abs( a - b ); return Math.min( d, 1 - d ); };
	for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

		let one = 9, two = 9, tone = 0;
		for ( const [ u, v, shade ] of stones ) { const d = Math.hypot( near( ( x + 0.5 ) / N, u ), near( ( y + 0.5 ) / N, v ) ); if ( d < one ) { two = one; one = d; tone = shade; } else if ( d < two ) two = d; }
		const joint = two - one < 0.011, grain = chance( x * 3.3, y * 1.9 ), shade = joint ? 118 + grain * 20 : 138 + tone * 38 + ( grain - 0.5 ) * 16;
		data.set( [ shade * ( joint ? 0.98 : 0.97 + tone * 0.02 ), shade * 0.985, shade * ( joint ? 0.9 : 1.01 - tone * 0.05 ), 255 ].map( v => Math.min( 255, v ) ), ( y * N + x ) * 4 );

	}
	const map = new DataTexture( data, N, N );
	Object.assign( map, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, colorSpace: SRGBColorSpace, needsUpdate: true } );
	return made = new MeshStandardMaterial( { map, roughness: 0.88, metalness: 0 } );

}
