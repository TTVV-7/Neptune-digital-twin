// A tile's buildings as triangles: walls the height the lidar gives them, each part of a stepped one,
// gable and hip roofs with their eaves, and roofs of any other shape as measured. Windows, floors and
// shopfronts are drawn by the shader (materials.js) from each wall's bays and floors.

import { KINDS, points } from './tile-data.js';
import { MeshBuilder, chance, rgb, shade } from './mesh-builder.js';

// What a surface is, for the shader (materials.js draws each): plain, then the kinds of wall.
export const SURFACE = { plain: 0, punched: 1, glass: 2, shop: 3, balcony: 4, ribbed: 5, parkade: 6, office: 7, deck: 8, roof: 9, shingle: 10 };

// By kind: metres a floor and a bay (window to window), the wall, and colours it may be.
const LOOKS = {
	house: { floor: 2.75, bay: 2.9, wall: SURFACE.punched, colours: [ 0xe9e4d8, 0xdcd6c6, 0xc9cdca, 0xa9b4b8, 0xb9b39c, 0xd8cbb0, 0x8d9a8c, 0xf0eee8, 0x9c8f80, 0x7f8c96, 0xcfc6b8, 0x8a5a48 ] },
	walkup: { floor: 2.9, bay: 3.3, wall: SURFACE.punched, colours: [ 0xe2dccf, 0xcfc7b7, 0xb7a995, 0x9f5d48, 0xc2bdb2, 0xd9d3c4, 0xa8a496, 0x8f7663 ] },
	tower: { floor: 2.85, bay: 3.6, wall: SURFACE.balcony, colours: [ 0xd9dad6, 0xc9ccca, 0xe4e2dc, 0xbfc4c4, 0xd2cabd ] },
	office: { floor: 3.8, bay: 1.7, wall: SURFACE.office, colours: [ 0xb9bcbc, 0x8f979b, 0xcfcac0, 0x77828a, 0xd8d5cd, 0xa39a8d ] },
	retail: { floor: 4.0, bay: 4.2, wall: SURFACE.shop, colours: [ 0xc9bfae, 0xb3a18a, 0x9a5b47, 0xd8d2c6, 0xa7a39a, 0x8b7a69, 0xe0dccf ] },
	industrial: { floor: 5.5, bay: 6, wall: SURFACE.ribbed, colours: [ 0xc4c7c6, 0xd6d5cf, 0xa9b0b3, 0xb8b2a4, 0x8c9aa2, 0xe1ded5 ] },
	civic: { floor: 3.9, bay: 3.2, wall: SURFACE.punched, colours: [ 0xc7bda9, 0xa3624c, 0xd6d0c2, 0xb4ada0, 0x9b8b78 ] },
	shed: { floor: 3, bay: 3, wall: SURFACE.plain, colours: [ 0xd9d4c8, 0xc2c2ba, 0xb0aa9a, 0xe4e1d8, 0x9aa19e ] },
	parkade: { floor: 3, bay: 6, wall: SURFACE.parkade, colours: [ 0xbdbab2, 0xc8c5bd ] },
	glass: { floor: 3, bay: 1.6, wall: SURFACE.glass, colours: [ 0xbfd2cf ] },
	other: { floor: 3.4, bay: 3.4, wall: SURFACE.punched, colours: [ 0xc9c4b8, 0xb5afa2, 0xd5d0c5 ] },
};
const SHINGLES = [ 0x4b4a4a, 0x5b5551, 0x3f4245, 0x6a5f55, 0x55605c, 0x72706c, 0x5e4a40, 0x47505a ];
const FLATS = [ 0x9b9a95, 0x87877f, 0xa8a59c, 0x77776f, 0xb7b4ab, 0x8f8b82 ];
const TRIM = rgb( 0xe8e6e0 );
const PARAPET = 0.45;
const EAVE = 0.4;
const FASCIA = 0.17;

const NAMED = { white: 0xf2f1ec, black: 0x2c2c2e, grey: 0x9a9c9c, gray: 0x9a9c9c, red: 0x9c4336, brown: 0x7a5a45, beige: 0xd6c9ae, blue: 0x6d8aa3, green: 0x6f8a6c, yellow: 0xd9c069, tan: 0xc9b190, silver: 0xb9bdc0, orange: 0xc07a44, maroon: 0x74332f, cream: 0xeee5cd };
// A mapped colour (#abc, #aabbcc or a plain name), or null.
export function colourOf( text ) {

	if ( ! text ) return null;
	const t = String( text ).trim().toLowerCase();
	if ( /^#[0-9a-f]{6}$/.test( t ) ) return rgb( parseInt( t.slice( 1 ), 16 ) );
	if ( /^#[0-9a-f]{3}$/.test( t ) ) return rgb( parseInt( [ ...t.slice( 1 ) ].map( c => c + c ).join( '' ), 16 ) );
	return t in NAMED ? rgb( NAMED[ t ] ) : null;

}

const area = ring => {

	let a = 0;
	for ( let k = 0, n = ring.length; k < n; k += 2 ) a += ring[ k ] * ring[ ( k + 3 ) % n ] - ring[ ( k + 2 ) % n ] * ring[ k + 1 ];
	return a / 2;

};

const turned = ( ring, left ) => {

	if ( area( ring ) > 0 === left ) return ring;
	const out = [];
	for ( let k = ring.length - 2; k >= 0; k -= 2 ) out.push( ring[ k ], ring[ k + 1 ] );
	return out;

};

// A ring moved out by `d`, corners mitred (no further than 2 d).
export function grown( ring, d ) {

	const n = ring.length / 2;
	const out = [];
	for ( let k = 0; k < n; k ++ ) {

		const [ x, y ] = [ ring[ k * 2 ], ring[ k * 2 + 1 ] ];
		const p = ( k + n - 1 ) % n, q = ( k + 1 ) % n;
		let [ ax, ay, bx, by ] = [ x - ring[ p * 2 ], y - ring[ p * 2 + 1 ], ring[ q * 2 ] - x, ring[ q * 2 + 1 ] - y ];
		const la = Math.hypot( ax, ay ) || 1, lb = Math.hypot( bx, by ) || 1;
		ax /= la;
		ay /= la;
		bx /= lb;
		by /= lb;
		// The outward normals of the edges before and after, for an anticlockwise ring.
		let [ mx, my ] = [ ay + by, - ax - bx ];
		const m = Math.hypot( mx, my );
		if ( m < 0.2 ) [ mx, my ] = [ ay, - ax ];
		else {

			const reach = Math.min( 2, 2 / m );
			mx = mx / m * reach;
			my = my / m * reach;

		}

		out.push( x + mx * d, y + my * d );

	}

	return out;

}

// The part of a ring where a x + b y + c >= 0.
export function clipped( ring, a, b, c ) {

	const out = [];
	const n = ring.length;
	for ( let k = 0; k < n; k += 2 ) {

		const [ x0, y0, x1, y1 ] = [ ring[ k ], ring[ k + 1 ], ring[ ( k + 2 ) % n ], ring[ ( k + 3 ) % n ] ];
		const d0 = a * x0 + b * y0 + c, d1 = a * x1 + b * y1 + c;
		if ( d0 >= 0 ) out.push( x0, y0 );
		if ( d0 >= 0 !== d1 >= 0 ) {

			const t = d0 / ( d0 - d1 );
			out.push( x0 + ( x1 - x0 ) * t, y0 + ( y1 - y0 ) * t );

		}

	}

	return out;

}

// A gable or hip roof's planes over its box ( cx, cy, angle, half length, half width, rise ), eaves at
// `top`: each { height( x, y ), normal, sides: the half planes [ a, b, c ] it's kept to }.
export function roofPlanes( kind, [ cx, cy, angle, hu, hv, rise ], top ) {

	const c = Math.cos( angle ), s = Math.sin( angle );
	const u = [ c, s, - cx * c - cy * s ], v = [ - s, c, cx * s - cy * c ];
	const k = rise / hv;
	// A plane falling along `d` (a unit line [ a, b, c ]) from the ridge, `out` of it off the middle.
	const plane = ( d, out, sides ) => {

		const l = Math.hypot( k, 1 );
		return { height: ( x, y ) => top + rise - k * ( d[ 0 ] * x + d[ 1 ] * y + d[ 2 ] - out ), normal: [ d[ 0 ] * k / l, d[ 1 ] * k / l, 1 / l ], sides };

	};
	const minus = a => a.map( n => - n );
	const plus = ( a, b, e = 0 ) => [ a[ 0 ] + b[ 0 ], a[ 1 ] + b[ 1 ], a[ 2 ] + b[ 2 ] + e ];
	if ( kind === 'gable' ) return [ plane( v, 0, [ v ] ), plane( minus( v ), 0, [ minus( v ) ] ) ];
	const e = Math.max( 0, hu - hv );
	// Beyond the ridge's ends, whichever is further out: across, or past the end.
	return [
		plane( v, 0, [ v, plus( v, minus( u ), e ), plus( v, u, e ) ] ),
		plane( minus( v ), 0, [ minus( v ), plus( minus( v ), minus( u ), e ), plus( minus( v ), u, e ) ] ),
		plane( u, e, [ plus( u, minus( v ), - e ), plus( u, v, - e ), [ u[ 0 ], u[ 1 ], u[ 2 ] - e ] ] ),
		plane( minus( u ), e, [ plus( minus( u ), minus( v ), - e ), plus( minus( u ), v, - e ), [ - u[ 0 ], - u[ 1 ], - u[ 2 ] - e ] ] ),
	];

}

// The lines a roof's planes meet along that a wall's top may cross.
function creases( kind, [ cx, cy, angle, hu, hv ] ) {

	const c = Math.cos( angle ), s = Math.sin( angle );
	const u = [ c, s, - cx * c - cy * s ], v = [ - s, c, cx * s - cy * c ];
	if ( kind === 'gable' ) return [ v ];
	const e = Math.max( 0, hu - hv );
	const mix = ( i, j ) => [ u[ 0 ] * i + v[ 0 ] * j, u[ 1 ] * i + v[ 1 ] * j, u[ 2 ] * i + v[ 2 ] * j - e ];
	return [ mix( 1, 1 ), mix( 1, - 1 ), mix( - 1, 1 ), mix( - 1, - 1 ) ];

}

const withCrossings = ( ring, lines ) => {

	const out = [];
	const n = ring.length;
	for ( let k = 0; k < n; k += 2 ) {

		const [ x0, y0, x1, y1 ] = [ ring[ k ], ring[ k + 1 ], ring[ ( k + 2 ) % n ], ring[ ( k + 3 ) % n ] ];
		out.push( x0, y0 );
		const at = [];
		for ( const [ a, b, c ] of lines ) {

			const d0 = a * x0 + b * y0 + c, d1 = a * x1 + b * y1 + c;
			if ( d0 * d1 < 0 ) at.push( d0 / ( d0 - d1 ) );

		}

		for ( const t of at.sort( ( p, q ) => p - q ) ) if ( t > 0.01 && t < 0.99 ) out.push( x0 + ( x1 - x0 ) * t, y0 + ( y1 - y0 ) * t );

	}

	return out;

};

// The walls round a ring, from `bottom` to top( x, y, corner ): bays along each side, floors up from
// `ground`. Parts of one side split by a roof's crease share its bays.
function walls( out, ring, bottom, top, { ground, look, colour, seed, tag, height, edges = null } ) {

	const n = ring.length;
	const floors = Math.max( 1, Math.round( height / look.floor ) );
	const storey = Math.max( height / floors, 2.2 );
	const sides = edges ?? ring;
	const m = sides.length;
	for ( let e = 0, k = 0; e < m; e += 2 ) {

		const [ ax, ay, bx, by ] = [ sides[ e ], sides[ e + 1 ], sides[ ( e + 2 ) % m ], sides[ ( e + 3 ) % m ] ];
		const long = Math.hypot( bx - ax, by - ay );
		const bays = Math.round( long / look.bay );
		const what = long < 1.5 ? SURFACE.plain : look.wall;
		const per = ( bays || 1 ) / ( long || 1 );
		// Each side starts at its own whole number of bays, so its windows are its own.
		const start = Math.floor( chance( ax + seed, ay ) * 200 ) * 2;
		for ( let more = true; more && k < n; k += 2 ) {

			const [ x0, y0, x1, y1 ] = [ ring[ k ], ring[ k + 1 ], ring[ ( k + 2 ) % n ], ring[ ( k + 3 ) % n ] ];
			more = Math.abs( x1 - bx ) + Math.abs( y1 - by ) > 1e-6;
			const z0 = top( x0, y0, k / 2 ), z1 = top( x1, y1, ( k / 2 + 1 ) % ( n / 2 ) );
			if ( Math.max( z0, z1 ) <= bottom + 0.02 ) continue;
			const u0 = start + Math.hypot( x0 - ax, y0 - ay ) * per, u1 = start + Math.hypot( x1 - ax, y1 - ay ) * per;
			const f = z => ( z - ground ) / storey;
			out.quad( [ x0, y0, bottom ], [ x1, y1, bottom ], [ x1, y1, z1 ], [ x0, y0, z0 ], colour, [ u0, f( bottom ), u1, f( bottom ), u1, f( z1 ), u0, f( z0 ) ], floors, what + tag );

		}

	}

}

// One building ([ kind, ground, parts, info ], see docs/vancouver.md) into `out`.
export function addBuilding( out, [ kind, ground10, parts, info = {} ] ) {

	const name = KINDS[ kind ];
	const ground = ground10 / 10;
	// A big public building is glass and long lines, not rows of house windows.
	const box = parts[ 0 ][ 0 ].length ? parts[ 0 ][ 0 ][ 0 ] : null;
	const big = ( name === 'civic' || name === 'other' ) && box && Math.abs( area( points( box ) ) ) > 3500;
	const look = big ? { ...LOOKS.office, bay: 2.6, floor: 4.6 } : LOOKS[ name ];
	const first = parts[ 0 ];
	const place = first[ 0 ].length ? first[ 0 ][ 0 ] : first[ 4 ];
	const seed = chance( place[ 0 ], place[ 1 ] );
	// As the shader reads it back: one of 250.
	const tag = Math.floor( seed * 250 ) / 256;
	const colour = colourOf( info.c ) ?? shade( rgb( look.colours[ Math.floor( seed * 997 ) % look.colours.length ] ), 0.94 + 0.1 * chance( place[ 1 ], place[ 0 ] ) );
	const pitchedRoof = colourOf( info.r ) ?? rgb( SHINGLES[ Math.floor( seed * 613 ) % SHINGLES.length ] );
	const flatRoof = colourOf( info.r ) ?? rgb( FLATS[ Math.floor( seed * 389 ) % FLATS.length ] );
	const tallest = Math.max( ...parts.map( p => p[ 2 ] ) ) / 10;

	parts.forEach( ( part, n ) => {

		const [ rings10, bottom10, top10, form = 0 ] = part;
		const bottom = bottom10 / 10, top = top10 / 10;
		// What's on a tall building's roof (its plant) has no windows.
		const plant = n > 0 && top === tallest && top - bottom < 7 && parts.length > 1 && tallest - ground > 14;
		const at = { ground, look: plant ? { ...look, wall: SURFACE.ribbed } : look, colour, seed, tag, height: top - ground };

		if ( form === 3 ) {

			const [ , , , , net, triangles, edge ] = part;
			const x = k => net[ k * 3 ] / 10, y = k => net[ k * 3 + 1 ] / 10, z = k => net[ k * 3 + 2 ] / 10;
			const ring = [];
			for ( let k = 0; k < edge; k ++ ) ring.push( x( k ), y( k ) );
			const left = area( ring ) > 0;
			const walked = left ? ring : turned( ring, true );
			walls( out, walked, bottom, ( px, py, k ) => z( left ? k : edge - 1 - k ), at );
			addNet( out, triangles, x, y, z, net.length / 3, flatRoof );
			return;

		}

		const rings = rings10.map( ( r, k ) => turned( points( r ), k === 0 ) );
		if ( form === 0 ) {

			const large = Math.abs( area( rings[ 0 ] ) ) > 90;
			const lip = large ? PARAPET : 0;
			for ( const ring of rings ) {

				walls( out, ring, bottom, () => top + lip, at );
				if ( ! lip ) continue;
				// The parapet's inside.
				for ( let k = 0, m = ring.length; k < m; k += 2 ) {

					const [ x0, y0, x1, y1 ] = [ ring[ k ], ring[ k + 1 ], ring[ ( k + 2 ) % m ], ring[ ( k + 3 ) % m ] ];
					out.quad( [ x1, y1, top ], [ x0, y0, top ], [ x0, y0, top + lip ], [ x1, y1, top + lip ], shade( colour, 0.9 ) );

				}

			}

			out.polygon( rings, () => top, [ 0, 0, 1 ], flatRoof, { what: SURFACE.roof + tag } );
			return;

		}

		const shape = form === 1 ? 'gable' : 'hip';
		const box = part[ 4 ].map( ( v, k ) => k === 2 ? v / 10 * Math.PI / 180 : v / 10 );
		const planes = roofPlanes( shape, box, top );
		const roof = ( x, y ) => Math.min( ...planes.map( p => p.height( x, y ) ) );
		const ring = rings[ 0 ];
		walls( out, withCrossings( ring, creases( shape, box ) ), bottom, roof, { ...at, edges: ring } );
		const eave = grown( ring, EAVE );
		for ( const { height, normal, sides } of planes ) {

			const piece = sides.reduce( ( r, side ) => clipped( r, ...side ), eave );
			if ( piece.length < 6 || Math.abs( area( piece ) ) < 0.05 ) continue;
			const l = Math.hypot( normal[ 0 ], normal[ 1 ] ) || 1;
			// Along the eaves and down the slope, for the shingles' courses.
			const uv = ( x, y ) => [ ( - normal[ 1 ] * x + normal[ 0 ] * y ) / l, ( normal[ 0 ] * x + normal[ 1 ] * y ) / l / normal[ 2 ] ];
			out.polygon( [ piece ], ( x, y ) => height( x, y ) + 0.05, normal, pitchedRoof, { uv, what: SURFACE.shingle + tag } );
			out.polygon( [ piece ], ( x, y ) => height( x, y ) + 0.05 - FASCIA, normal, TRIM, { down: true } );

		}

		const rim = withCrossings( eave, creases( shape, box ) );
		for ( let k = 0, m = rim.length; k < m; k += 2 ) {

			const [ x0, y0, x1, y1 ] = [ rim[ k ], rim[ k + 1 ], rim[ ( k + 2 ) % m ], rim[ ( k + 3 ) % m ] ];
			const z0 = roof( x0, y0 ) + 0.05, z1 = roof( x1, y1 ) + 0.05;
			out.quad( [ x0, y0, z0 - FASCIA ], [ x1, y1, z1 - FASCIA ], [ x1, y1, z1 ], [ x0, y0, z0 ], TRIM );

		}

	} );

}

// A roof as measured: a net of points with their own smoothed normals.
function addNet( out, triangles, x, y, z, count, colour ) {

	const normals = new Float32Array( count * 3 );
	for ( let t = 0; t < triangles.length; t += 3 ) {

		const [ a, b, c ] = [ triangles[ t ], triangles[ t + 1 ], triangles[ t + 2 ] ];
		const [ ux, uy, uz, vx, vy, vz ] = [ x( b ) - x( a ), y( b ) - y( a ), z( b ) - z( a ), x( c ) - x( a ), y( c ) - y( a ), z( c ) - z( a ) ];
		const n = [ uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ];
		for ( const p of [ a, b, c ] ) for ( let k = 0; k < 3; k ++ ) normals[ p * 3 + k ] += n[ k ];

	}

	const first = out.count;
	for ( let k = 0; k < count; k ++ ) {

		const l = Math.hypot( normals[ k * 3 ], normals[ k * 3 + 1 ], normals[ k * 3 + 2 ] ) || 1;
		out.corner( x( k ), y( k ), z( k ), normals[ k * 3 ] / l, normals[ k * 3 + 1 ] / l, normals[ k * 3 + 2 ] / l, colour );

	}

	for ( const k of triangles ) out.index.push( first + k );

}

// A tile's buildings, in four meshes (its quarters), so what's out of view isn't drawn and a flatten
// area only looks at those near it.
export function buildingsOf( data ) {

	const quarters = [ 0, 1, 2, 3 ].map( () => new MeshBuilder() );
	for ( const building of data.buildings ) {

		const part = building[ 2 ][ 0 ];
		if ( ! part ) continue;
		const place = part[ 0 ].length ? part[ 0 ][ 0 ] : part[ 4 ];
		addBuilding( quarters[ ( place[ 0 ] > 2500 ? 1 : 0 ) + ( place[ 1 ] > 2500 ? 2 : 0 ) ], building );

	}

	return quarters.map( q => q.done() );

}
