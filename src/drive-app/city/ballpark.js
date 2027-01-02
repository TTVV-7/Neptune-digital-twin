import { BufferAttribute, BufferGeometry, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import { plankSeats } from './pitch-gear.js';

// What stands round a baseball diamond (sports.js has its grass and dirt): the mesh backstop behind home, the players' benches or
// dugouts, a fence and two yellow poles at the far edge, small bleachers and a scoreboard; and, where there's a grandstand, a padded
// wall, a big board, a dark screen behind centre field for batters to look at, and high netting behind home.
// Spots are [ u, v ], metres along the pitch and to the right of that; turns go from u towards v.

const STEEL = 0x8d9497, DARK = 0x2c3a33, GREEN = 0x22402f, YELLOW = 0xe6c62f, BENCH = 0xb5babb, BLOCK = 0xa9a69c, BOARD = 0x1f3a2a, LAMP = 0xffb648, PALE = 0xe9e9e2;

/**
 * @param park { halfL, halfW, home: [ u, v ], side (between bases), edge: the outfield's far edge [ [ u, v ] ] from the one foul line to
 *   the other, grand: whether it has a grandstand, seated: whether it has any stand, seed }
 * @param tools { block( u, v, turn, y0, y1, half long, half wide, colour, solid ), wire( [ u, v ], [ u, v ], y0, y1 ), slab( corners [ u, v, y ], [ u, v, y ] it faces, colour, solid ), free( u, v, room ) whether nothing's there }
 */
export function drawBallpark( { home: [ hu, hv ], side, edge, grand = false, seated = false, seed = 0 }, { block, wire, slab, free } ) {

	const made = { fence: 0, dugouts: 0, bleachers: 0, board: 0 };
	const full = side > 22, reach = Math.min( full ? 7 : 5, side * 0.3 );

	// The backstop: three panels round behind home, and a hood leaning in over it.
	const back = grand ? 9 : full ? 5.5 : 4.2, off = grand ? 7 : 3.4, cut = reach * 0.62;
	const line = [ [ hu + reach + off * 0.3, hv - off ], [ hu - off + cut, hv - off ], [ hu - off, hv - off + cut ], [ hu - off, hv + reach + off * 0.3 ] ];
	line.forEach( ( p, i ) => {

		block( ...p, 0, - 0.1, back, grand ? 0.09 : 0.05, grand ? 0.09 : 0.05, grand ? DARK : STEEL );
		const q = line[ i + 1 ];
		if ( ! q ) return;
		const long = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] ), turn = Math.atan2( q[ 1 ] - p[ 1 ], q[ 0 ] - p[ 0 ] ), mid = [ ( p[ 0 ] + q[ 0 ] ) / 2, ( p[ 1 ] + q[ 1 ] ) / 2 ];
		const n = Math.max( 1, Math.round( long / 3 ) );
		if ( ! grand ) for ( let k = 1; k < n; k ++ ) block( p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * k / n, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * k / n, 0, - 0.1, back, 0.04, 0.04, STEEL );
		for ( const y of grand ? [ back ] : [ 1.05, back * 0.6, back ] ) block( ...mid, turn, y - 0.05, y, long / 2, 0.025, STEEL );
		// (Boards along its foot, or a grand one's low wall.)
		block( ...mid, turn, 0, grand ? 1.1 : 0.9, long / 2, grand ? 0.15 : 0.03, grand ? GREEN : 0x6f7f74, grand );
		wire( p, q, grand ? 1.1 : 0.9, back );
		if ( ! grand && full ) {

			// (The hood, leaning in towards home.)
			const to = ( [ u, v ] ) => { const a = hu + 1.5 - u, b = hv + 1.5 - v, l = Math.hypot( a, b ); return [ u + a / l * 1.9, v + b / l * 1.9 ]; }, a = to( p ), b = to( q );
			wire( p, q, back, back + 1.1, a, b );
			block( ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2, Math.atan2( b[ 1 ] - a[ 1 ], b[ 0 ] - a[ 0 ] ), back + 1.06, back + 1.1, Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) / 2, 0.025, STEEL );

		}

	} );

	// The teams' sides: a bench behind low mesh, or a dugout; `way` 0 along u, 1 along v. ([ along the foul line from home, out from it ])
	for ( const way of [ 0, 1 ] ) {

		const at = ( along, out ) => way ? [ hu - out, hv + along ] : [ hu + along, hv - out ], turn = way ? Math.PI / 2 : 0;
		const from = reach + off * 0.3 + 1.2, long = grand ? 15 : full ? 8 : 5.5, mid = from + long / 2, out = grand ? 7 : full ? 5.2 : 3.6;
		if ( [ from, mid, from + long ].every( a => [ 0, 2.6 ].every( d => free( ...at( a, out + d ), 0.4 ) ) ) ) {

			made.dugouts ++;
			block( ...at( mid, out + 1.2 ), turn, 0.42, 0.47, long / 2 - 0.5, 0.17, BENCH );
			for ( const s of [ - 1, 0, 1 ] ) block( ...at( mid + s * ( long / 2 - 0.9 ), out + 1.2 ), turn, 0, 0.42, 0.05, 0.14, STEEL );
			if ( full ) {

				// (Walls behind and at its ends, a roof a little down towards the back, a rail in front.)
				const high = grand ? 2.5 : 2.35, wall = grand ? GREEN : BLOCK;
				block( ...at( mid, out + 2.3 ), turn, - 0.1, high - 0.12, long / 2, 0.1, wall, true );
				for ( const s of [ - 1, 1 ] ) block( ...at( mid + s * ( long / 2 - 0.1 ), out + 1.3 ), turn, - 0.1, high - 0.08, 0.1, 1, wall, true );
				const roof = [ at( from - 0.3, out - 0.1 ), at( from + long + 0.3, out - 0.1 ), at( from + long + 0.3, out + 2.7 ), at( from - 0.3, out + 2.7 ) ].map( ( p, i ) => [ ...p, high + ( i < 2 ? 0.15 : - 0.05 ) ] );
				slab( roof, [ 0, 0, 1 ], grand ? 0x3a4a42 : 0x5c6f63, true );
				slab( roof.map( ( [ u, v, y ] ) => [ u, v, y - 0.14 ] ), [ 0, 0, - 1 ], 0x6b6f6c, true );
				for ( const [ i, j ] of [ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ], [ 3, 0 ] ] ) { const a = roof[ i ], b = roof[ j ], c = roof[ ( i + 2 ) % 4 ]; slab( [ a, b, [ b[ 0 ], b[ 1 ], b[ 2 ] - 0.14 ], [ a[ 0 ], a[ 1 ], a[ 2 ] - 0.14 ] ], [ ( a[ 0 ] + b[ 0 ] ) / 2 - ( c[ 0 ] + roof[ ( j + 2 ) % 4 ][ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 - ( c[ 1 ] + roof[ ( j + 2 ) % 4 ][ 1 ] ) / 2, 0 ], PALE ); }
				for ( let k = 0; k <= 3; k ++ ) block( ...at( from + 0.1 + ( long - 0.2 ) * k / 3, out ), turn, 0, high, 0.05, 0.05, grand ? DARK : STEEL );
				block( ...at( mid, out ), turn, 0.95, 1, long / 2, 0.03, grand ? YELLOW : STEEL );
				if ( ! grand ) wire( at( from, out ), at( from + long, out ), 0, 1 );

			} else {

				for ( let k = 0; k <= 3; k ++ ) block( ...at( from + long * k / 3, out ), turn, 0, 1.8, 0.035, 0.035, STEEL );
				block( ...at( mid, out ), turn, 1.76, 1.8, long / 2, 0.025, STEEL );
				wire( at( from, out ), at( from + long, out ), 0, 1.78 );

			}

		}

		// (A small stand of plank seats, where there's no bigger one.)
		if ( seated ) continue;
		const rows = full ? 5 : 3, width = full ? 4.6 : 3.2, near = out + ( full ? 4.4 : 3.2 ), place = from + long * 0.35;
		if ( ! [ - width, 0, width ].every( a => [ 0, rows * 0.75 ].every( d => free( ...at( place + a, near + d ), 1 ) ) ) ) continue;
		made.bleachers ++;
		plankSeats( ( x, d ) => at( place + x, near + d ), turn, rows, width, block );

	}

	// The far edge: chain link with a yellow top, or a grand one's padded wall, left open for the mowers by the far pole. Not across anything.
	if ( grand || full ) {

		const high = grand ? 2.7 : 1.8, clear = edge.map( p => free( ...p, 0.3 ) );
		for ( let i = 0; i + 1 < edge.length; i ++ ) {

			const p = edge[ i ], q = edge[ i + 1 ], long = Math.hypot( q[ 0 ] - p[ 0 ], q[ 1 ] - p[ 1 ] );
			if ( long < 0.5 || ! clear[ i ] || ! clear[ i + 1 ] || i === edge.length - 2 ) continue;
			made.fence ++;
			const turn = Math.atan2( q[ 1 ] - p[ 1 ], q[ 0 ] - p[ 0 ] ), n = Math.max( 1, Math.round( long / ( grand ? 3 : 4 ) ) );
			for ( let k = 0; k < n; k ++ ) {

				const a = [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * k / n, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * k / n ], b = [ p[ 0 ] + ( q[ 0 ] - p[ 0 ] ) * ( k + 1 ) / n, p[ 1 ] + ( q[ 1 ] - p[ 1 ] ) * ( k + 1 ) / n ], m = [ ( a[ 0 ] + b[ 0 ] ) / 2, ( a[ 1 ] + b[ 1 ] ) / 2 ];
				if ( grand ) block( ...m, turn, - 0.3, high, long / n / 2, 0.12, ( i * 7 + k ) % 9 === 4 ? 0x2c5140 : GREEN, true );
				else { block( ...a, turn, - 0.1, high, 0.035, 0.035, STEEL ); wire( a, b, 0, high ); }
				block( ...m, turn, high, high + 0.09, long / n / 2, grand ? 0.14 : 0.05, YELLOW );

			}

		}

		for ( const p of [ edge[ 0 ], edge.at( - 1 ) ] ) {

			if ( ! free( ...p, 0.3 ) ) continue;
			const tall = grand ? 13 : 6;
			block( ...p, 0, - 0.2, tall, 0.09, 0.09, YELLOW );
			const inward = p === edge[ 0 ] ? Math.PI / 2 : 0;
			block( p[ 0 ] + Math.cos( inward ) * 0.35, p[ 1 ] + Math.sin( inward ) * 0.35, inward, high + 0.5, tall - 0.2, 0.28, 0.015, YELLOW );

		}

	}

	// The board, past the far edge and facing home; and a grand one's dark screen at centre field.
	if ( ! full && ! grand ) return made;
	const stand = ( share, past ) => { const i = share * ( edge.length - 1 ), k = Math.min( edge.length - 2, Math.floor( i ) ), t = i - k, p = [ edge[ k ][ 0 ] * ( 1 - t ) + edge[ k + 1 ][ 0 ] * t, edge[ k ][ 1 ] * ( 1 - t ) + edge[ k + 1 ][ 1 ] * t ], turn = Math.atan2( p[ 1 ] - hv, p[ 0 ] - hu ); return { u: p[ 0 ] + Math.cos( turn ) * past, v: p[ 1 ] + Math.sin( turn ) * past, turn }; };
	const wide = grand ? 8 : 2.7, tall = grand ? 7.2 : 1.9, foot = grand ? 4.2 : 2.3;
	for ( const share of grand ? [ 0.72, 0.28 ] : [ 0.66, 0.34 ] ) {

		const { u, v, turn } = stand( share, 2.2 ), c = Math.cos( turn ), s = Math.sin( turn ), at = ( x, out = 0 ) => [ u - c * out - s * x, v - s * out + c * x ], across = turn + Math.PI / 2;
		if ( ! [ - 1, 0, 1 ].every( k => free( ...at( k * wide ), 1 ) ) ) continue;
		made.board ++;
		for ( const k of grand ? [ - 0.7, 0, 0.7 ] : [ - 0.7, 0.7 ] ) block( ...at( k * wide ), across, - 0.3, foot + tall, grand ? 0.25 : 0.08, grand ? 0.25 : 0.08, STEEL, grand );
		block( ...at( 0, 0.3 ), across, foot, foot + tall, wide, grand ? 0.3 : 0.12, grand ? 0x171c20 : BOARD );
		const on = grand ? 0.62 : 0.43, cell = ( x, y, w, h, hex ) => block( ...at( x * wide, on ), across, foot + y * tall, foot + ( y + h ) * tall, w * wide, 0.012, hex );
		// (A pale band along its top, the innings in two rows, balls, strikes and outs.)
		cell( 0, 0.86, 0.97, 0.1, grand ? 0x9b2f33 : PALE );
		for ( const row of [ 0.62, 0.4 ] ) {

			cell( - 0.78, row, 0.16, 0.14, PALE );
			for ( let k = 0; k < 9; k ++ ) { const lit = ( seed * 7 + k * 5 + row * 50 ) % 4 > 1; cell( - 0.5 + k * 0.14, row + ( lit ? 0 : 0.05 ), lit ? 0.018 : 0.035, lit ? 0.14 : 0.04, LAMP ); }
			cell( 0.86, row, 0.055, 0.16, LAMP );

		}

		for ( let k = 0; k < 8; k ++ ) cell( - 0.7 + k * 0.2, 0.14, 0.025, 0.07, k % 3 === 2 ? 0x4a4f4c : LAMP );
		break;

	}

	if ( grand ) {

		const { u, v, turn } = stand( 0.5, 1.6 ), c = Math.cos( turn ), s = Math.sin( turn );
		if ( [ - 9, 0, 9 ].every( x => free( u - s * x, v + c * x, 0.6 ) ) ) block( u, v, turn + Math.PI / 2, - 0.3, 8.5, 9, 0.2, 0x1b2f25, true );

	}

	return made;

}

// Chain link: a picture of wire that fades to a grey veil far off, where wires of their own would only glitter. One mesh for a place.
export class Wires {

	position = [];
	uv = [];
	normal = [];
	/** From a to b along its foot and c to d along its top, each [ x, y, z ] in the scene. */
	panel( a, b, c, d ) {

		const ux = b[ 0 ] - a[ 0 ], uy = b[ 1 ] - a[ 1 ], uz = b[ 2 ] - a[ 2 ], vx = d[ 0 ] - a[ 0 ], vy = d[ 1 ] - a[ 1 ], vz = d[ 2 ] - a[ 2 ], wide = Math.hypot( ux, uz ) / 0.14, tall = Math.hypot( vx, vy, vz ) / 0.14;
		let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
		const l = Math.hypot( x, y, z ) || 1;
		x /= l; y /= l; z /= l;
		for ( const [ p, s, t ] of [ [ a, 0, 0 ], [ b, wide, 0 ], [ c, wide, tall ], [ a, 0, 0 ], [ c, wide, tall ], [ d, 0, tall ] ] ) { this.position.push( ...p ); this.uv.push( s, t ); this.normal.push( x, y, z ); }

	}

	mesh( name ) {

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( this.position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( new Float32Array( this.normal ), 3 ) );
		g.setAttribute( 'uv', new BufferAttribute( new Float32Array( this.uv ), 2 ) );
		const mesh = new Mesh( g, new MeshLambertMaterial( { map: wirePicture(), transparent: true, depthWrite: false, side: DoubleSide } ) );
		mesh.name = name;
		return mesh;

	}

}

let picture = null;
/** The wire's picture, repeating: two diamonds a side. */
export function wirePicture() {

	if ( picture ) return picture;
	const N = 64, data = new Uint8Array( N * N * 4 );
	for ( let y = 0; y < N; y ++ ) for ( let x = 0; x < N; x ++ ) {

		const u = ( ( x + y ) / 32 ) % 1, v = ( ( x - y + N ) / 32 ) % 1, near = Math.min( u, 1 - u, v, 1 - v ) * 32 / Math.SQRT2;
		data.set( [ 176, 184, 186, Math.round( 235 * Math.max( 0, Math.min( 1, 1.7 - near ) ) ) ], ( y * N + x ) * 4 );

	}

	picture = new DataTexture( data, N, N );
	picture.wrapS = picture.wrapT = RepeatWrapping;
	picture.colorSpace = SRGBColorSpace;
	picture.magFilter = LinearFilter; picture.minFilter = LinearMipmapLinearFilter;
	picture.generateMipmaps = true; picture.anisotropy = 4;
	picture.needsUpdate = true;
	return picture;

}
