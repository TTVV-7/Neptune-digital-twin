import { BufferAttribute, BufferGeometry } from 'three';

// London's own two on the road: the black cab and the red double-decker. Drawn here, not in the
// fleet's file, so they cost nothing to fetch: they wear the same picture as the rest (its paint, its
// lamps, its wheels and a few of its words), so the one material draws them too (fleet.js).
// Each is made the way the rest are: standing on y = 0, its front along +z, its left along +x.

const PICTURE = [ 2048, 3072 ];
const PLAIN = 0, PAINT = 1, DECAL = 2, GLASS = 3, LAMP = 4;
const TAU = Math.PI * 2;

// Flat places in the picture, for a colour: [ part, x, y ].
const SKIN = {
	paint: [ PAINT, 1290, 805 ], black: [ PLAIN, 300, 1400 ], white: [ PLAIN, 1330, 1800 ], orange: [ PLAIN, 1240, 1420 ], silver: [ PLAIN, 600, 1660 ],
	glass: [ GLASS, 300, 1400 ], yellow: [ PLAIN, 12, 1728 ],
};
// Pieces of it, by their left, top, right and bottom as they're to be seen (its words are stored upside down).
const PIECE = {
	round: [ LAMP, 1438, 2148, 1528, 2238 ], beam: [ LAMP, 1032, 2392, 1218, 2446 ], amber: [ LAMP, 1400, 2336, 1530, 2402 ], red: [ LAMP, 1400, 2414, 1530, 2478 ],
	taxi: [ DECAL, 570, 2928, 694, 2842 ], plate: [ DECAL, 918, 2982, 1006, 2948 ], route: [ DECAL, 1490, 2699, 1531, 2670 ], number: [ DECAL, 1300, 2802, 1516, 2750 ],
};
// The wheels in it: [ the middle, as far out as the tyre's black ].
const WHEEL = { cab: [ 1691, 2460, 80 ], bus: [ 1947, 2460, 80 ] };

// (And fleet-indian.js's.)
export class Shape {

	constructor() { this.list = []; this.wheels = []; }

	point( p, n, [ part, u, v ], wheel = 0 ) { return { p, n, part, uv: [ u / PICTURE[ 0 ], v / PICTURE[ 1 ] ], wheel }; }

	// (Turned to face along `n`, whichever way round it's given.)
	face( corners, out ) {

		const [ a, b, c ] = corners.map( q => q.p ), u = b.map( ( v, k ) => v - a[ k ] ), w = c.map( ( v, k ) => v - a[ k ] );
		const n = [ u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ];
		if ( Math.hypot( ...n ) < 1e-7 ) return;
		this.list.push( ...n[ 0 ] * out[ 0 ] + n[ 1 ] * out[ 1 ] + n[ 2 ] * out[ 2 ] < 0 ? [ corners[ 0 ], corners[ 2 ], corners[ 1 ] ] : corners );

	}

	// A flat piece, by its corners in order round it: from the top left as it's seen, for one with a piece of the picture on.
	quad( a, b, c, d, n, skin ) {

		const from = SKIN[ skin ] ?? PIECE[ skin ], at = PIECE[ skin ] ? [ [ from[ 1 ], from[ 2 ] ], [ from[ 3 ], from[ 2 ] ], [ from[ 3 ], from[ 4 ] ], [ from[ 1 ], from[ 4 ] ] ] : Array( 4 ).fill( [ from[ 1 ], from[ 2 ] ] );
		const q = [ a, b, c, d ].map( ( p, i ) => this.point( p, n, [ from[ 0 ], ...at[ i ] ] ) );
		this.face( [ q[ 0 ], q[ 1 ], q[ 2 ] ], n );
		this.face( [ q[ 0 ], q[ 2 ], q[ 3 ] ], n );

	}

	// One facing front (+1) or back (-1), and one on its left (+1) or right (-1): the middle, how wide and tall.
	ahead( x, y, z, w, h, skin, way = 1 ) { const s = - way * w / 2; this.quad( [ x + s * - 1 * - 1, y + h / 2, z ], [ x - s, y + h / 2, z ], [ x - s, y - h / 2, z ], [ x + s, y - h / 2, z ], [ 0, 0, way ], skin ); }
	beside( x, y, z, w, h, skin, way = 1 ) { const s = way * w / 2; this.quad( [ x, y + h / 2, z + s ], [ x, y + h / 2, z - s ], [ x, y - h / 2, z - s ], [ x, y - h / 2, z + s ], [ way, 0, 0 ], skin ); }

	box( x0, x1, y0, y1, z0, z1, skin ) {

		const P = ( i, j, k ) => [ i ? x1 : x0, j ? y1 : y0, k ? z1 : z0 ];
		for ( const [ n, a, b, c, d ] of [
			[ [ 1, 0, 0 ], P( 1, 0, 0 ), P( 1, 1, 0 ), P( 1, 1, 1 ), P( 1, 0, 1 ) ], [ [ - 1, 0, 0 ], P( 0, 0, 0 ), P( 0, 1, 0 ), P( 0, 1, 1 ), P( 0, 0, 1 ) ],
			[ [ 0, 1, 0 ], P( 0, 1, 0 ), P( 1, 1, 0 ), P( 1, 1, 1 ), P( 0, 1, 1 ) ], [ [ 0, - 1, 0 ], P( 0, 0, 0 ), P( 1, 0, 0 ), P( 1, 0, 1 ), P( 0, 0, 1 ) ],
			[ [ 0, 0, 1 ], P( 0, 0, 1 ), P( 1, 0, 1 ), P( 1, 1, 1 ), P( 0, 1, 1 ) ], [ [ 0, 0, - 1 ], P( 0, 0, 0 ), P( 1, 0, 0 ), P( 1, 1, 0 ), P( 0, 1, 0 ) ],
		] ) this.quad( a, b, c, d, n, skin );

	}

	// A skin over rows of points, smooth all over: `skinOf( row, column )` for each square's, null for a hole; `inside` a spot it faces away from.
	grid( rows, skinOf, middle ) {

		const normals = rows.map( row => row.map( () => [ 0, 0, 0 ] ) ), away = ( n, p ) => { const o = middle( p ); return n[ 0 ] * ( p[ 0 ] - o[ 0 ] ) + n[ 1 ] * ( p[ 1 ] - o[ 1 ] ) + n[ 2 ] * ( p[ 2 ] - o[ 2 ] ) < 0 ? n.map( v => - v ) : n; };
		for ( let i = 0; i + 1 < rows.length; i ++ ) for ( let j = 0; j + 1 < rows[ i ].length; j ++ ) {

			const a = rows[ i ][ j ], b = rows[ i ][ j + 1 ], c = rows[ i + 1 ][ j + 1 ], d = rows[ i + 1 ][ j ], u = c.map( ( v, k ) => v - a[ k ] ), w = d.map( ( v, k ) => v - b[ k ] );
			const n = away( [ u[ 1 ] * w[ 2 ] - u[ 2 ] * w[ 1 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], u[ 0 ] * w[ 1 ] - u[ 1 ] * w[ 0 ] ], [ 0, 1, 2 ].map( k => ( a[ k ] + b[ k ] + c[ k ] + d[ k ] ) / 4 ) );
			for ( const [ r, s ] of [ [ i, j ], [ i, j + 1 ], [ i + 1, j + 1 ], [ i + 1, j ] ] ) for ( let k = 0; k < 3; k ++ ) normals[ r ][ s ][ k ] += n[ k ];

		}

		const unit = n => { const l = Math.hypot( ...n ) || 1; return n.map( v => v / l ); };
		// (Points in the same place, as where a ring closes, share theirs.)
		const same = new Map(), keyOf = p => p.map( v => Math.round( v * 2000 ) ).join();
		rows.forEach( ( row, i ) => row.forEach( ( p, j ) => { const sum = same.get( keyOf( p ) ) ?? same.set( keyOf( p ), [ 0, 0, 0 ] ).get( keyOf( p ) ); for ( let k = 0; k < 3; k ++ ) sum[ k ] += normals[ i ][ j ][ k ]; } ) );
		for ( let i = 0; i + 1 < rows.length; i ++ ) for ( let j = 0; j + 1 < rows[ i ].length; j ++ ) {

			const skin = SKIN[ skinOf( i, j ) ];
			if ( ! skin ) continue;
			const q = [ rows[ i ][ j ], rows[ i ][ j + 1 ], rows[ i + 1 ][ j + 1 ], rows[ i + 1 ][ j ] ].map( p => this.point( p, unit( same.get( keyOf( p ) ) ), skin ) );
			const out = q.reduce( ( sum, one ) => sum.map( ( v, k ) => v + one.n[ k ] ), [ 0, 0, 0 ] );
			this.face( [ q[ 0 ], q[ 1 ], q[ 2 ] ], out );
			this.face( [ q[ 0 ], q[ 2 ], q[ 3 ] ], out );

		}

	}

	// A lamp or a badge that's round: a piece of the picture on a disc facing along z.
	disc( x, y, z, r, skin, way = 1, sides = 12 ) {

		const [ part, u0, v0, u1, v1 ] = PIECE[ skin ], n = [ 0, 0, way ], at = a => this.point( [ x + Math.cos( a ) * r, y + Math.sin( a ) * r, z ], n, [ part, ( u0 + u1 ) / 2 + Math.cos( a ) * ( u1 - u0 ) / 2, ( v0 + v1 ) / 2 + Math.sin( a ) * ( v1 - v0 ) / 2 ] );
		for ( let i = 1; i + 1 < sides; i ++ ) this.face( [ at( 0 ), at( i / sides * TAU ), at( ( i + 1 ) / sides * TAU ) ], n );

	}

	// A wheel each side at `z`: a tyre `wide` across with its face at `out` from the middle.
	pair( kind, z, r, out, wide, front, sides ) {

		const [ u, v, reach ] = WHEEL[ kind ];
		for ( const side of [ 1, - 1 ] ) {

			this.wheels.push( [ side * ( out - wide / 2 ), r, z, front ? 2 : 1 ] );
			const id = this.wheels.length, spot = ( a, x, k ) => [ side * x, r + Math.sin( a ) * r * k, z + Math.cos( a ) * r * k ];
			for ( let i = 0; i < sides; i ++ ) {

				const a = i / sides * TAU, b = ( i + 1 ) / sides * TAU, na = [ 0, Math.sin( a ), Math.cos( a ) ], nb = [ 0, Math.sin( b ), Math.cos( b ) ], dark = SKIN.black, m = [ side, 0, 0 ];
				const tread = [ [ a, out - wide, na ], [ b, out - wide, nb ], [ b, out - 0.03, nb ], [ a, out - 0.03, na ] ].map( ( [ t, x, n ] ) => this.point( spot( t, x, 1 ), n, dark, id ) );
				this.face( [ tread[ 0 ], tread[ 1 ], tread[ 2 ] ], na );
				this.face( [ tread[ 0 ], tread[ 2 ], tread[ 3 ] ], na );
				const face = ( t, x, k ) => this.point( spot( t, x, k ), m, [ PLAIN, u + Math.cos( t ) * reach * k, v + Math.sin( t ) * reach * k ], id );
				const wall = [ face( a, out - 0.03, 1 ), face( b, out - 0.03, 1 ), face( b, out, 0.86 ), face( a, out, 0.86 ) ];
				this.face( [ wall[ 0 ], wall[ 1 ], wall[ 2 ] ], m );
				this.face( [ wall[ 0 ], wall[ 2 ], wall[ 3 ] ], m );
				this.face( [ face( 0, out - 0.02, 0 ), face( a, out, 0.86 ), face( b, out, 0.86 ) ], m );

			}

		}

	}

	geometry() {

		const seen = new Map(), index = [], points = [];
		for ( const q of this.list ) {

			const key = [ ...q.p.map( v => Math.round( v * 1000 ) ), ...q.n.map( v => Math.round( v * 100 ) ), q.part, ...q.uv.map( v => Math.round( v * 4096 ) ), q.wheel ].join();
			if ( ! seen.has( key ) ) seen.set( key, points.push( q ) - 1 );
			index.push( seen.get( key ) );

		}

		const made = new BufferGeometry(), fill = ( name, size, of ) => made.setAttribute( name, new BufferAttribute( new Float32Array( points.flatMap( of ) ), size ) );
		fill( 'position', 3, q => q.p );
		fill( 'normal', 3, q => q.n );
		fill( 'uv', 2, q => q.uv );
		fill( 'part', 1, q => [ q.part ] );
		fill( 'wheel', 4, q => this.wheels[ q.wheel - 1 ] ?? [ 0, 0, 0, 0 ] );
		made.setIndex( index );
		return made;

	}

}

export const mix = ( a, b, t ) => a + ( b - a ) * t;
// Between a table's rows (its first number falling), all their other numbers.
export const between = ( table, z ) => {

	let i = 0;
	while ( i + 2 < table.length && z < table[ i + 1 ][ 0 ] ) i ++;
	const a = table[ i ], b = table[ i + 1 ], t = Math.min( 1, Math.max( 0, ( a[ 0 ] - z ) / ( a[ 0 ] - b[ 0 ] ) ) );
	return a.map( ( v, k ) => mix( v, b[ k ], t ) );

};

// A ring level with the ground: an oblong with its corners rounded, from the middle of its front round
// by its left. Its squares' names: 'front', 'corner', 'side', 'tail' and 'back', for what's what.
export const ringNames = ( bend, along ) => [ 'front', ...Array( bend ).fill( 'corner' ), ...Array( along.length + 1 ).fill( 'side' ), ...Array( bend ).fill( 'tail' ), 'back' ];
export const ring = ( y, w, front, back, rf, rb, bend, along ) => {

	const half = [ [ 0, front ] ];
	for ( let i = 0; i <= bend; i ++ ) { const a = i / bend * Math.PI / 2; half.push( [ w - rf + Math.sin( a ) * rf, front - rf + Math.cos( a ) * rf ] ); }
	for ( const z of along ) half.push( [ w, z ] );
	for ( let i = 0; i <= bend; i ++ ) { const a = i / bend * Math.PI / 2; half.push( [ w - rb + Math.cos( a ) * rb, back + rb - Math.sin( a ) * rb ] ); }
	half.push( [ 0, back ] );
	return [ ...half, ...half.slice( 0, - 1 ).reverse().map( ( [ x, z ] ) => [ - x, z ] ) ].map( ( [ x, z ] ) => [ x, y, z ] );

};

export const both = names => [ ...names, ...[ ...names ].reverse() ];

// --- the black cab ---------------------------------------------------------------------------------
// Upright and rounded: a tall roof, wings below its bonnet, round lamps, the lit sign over the windscreen.
function cab( fine ) {

	const s = new Shape(), axles = [ 1.5, - 1.42 ], R = 0.345;
	// [ along, half its width, the sill, the wing's top, the bonnet's (or the boot's) ]
	const BODY = [
		[ 2.42, 0.66, 0.4, 0.68, 0.76 ], [ 2.39, 0.76, 0.34, 0.76, 0.88 ], [ 2.3, 0.84, 0.3, 0.86, 0.985 ], [ 2.1, 0.895, 0.27, 0.93, 1.05 ], [ 1.5, 0.93, 0.26, 0.985, 1.12 ],
		[ 1.0, 0.94, 0.26, 1.02, 1.17 ], [ - 1.9, 0.94, 0.26, 1.04, 1.12 ], [ - 2.15, 0.905, 0.28, 1.02, 1.1 ], [ - 2.33, 0.85, 0.32, 0.97, 1.03 ], [ - 2.4, 0.76, 0.36, 0.86, 0.92 ],
	];
	const along = BODY.map( row => row[ 0 ] );
	for ( const z of axles ) for ( let i = - 5; i <= 5; i ++ ) if ( fine || i % 2 ) along.push( z + Math.sin( i / 5 * Math.PI / 2 ) * 0.43 );
	along.sort( ( a, b ) => b - a );
	const arch = ( z, low ) => { for ( const a of axles ) { const d = Math.abs( z - a ); if ( d < 0.43 ) return Math.max( low, R + Math.sqrt( 0.43 ** 2 - d * d ) ); } return low; };
	const rows = along.map( z => {

		const [ , w, low, wing, top ] = between( BODY, z ), sill = arch( z, low ), up = t => mix( sill, wing, t );
		const half = [ [ w * 0.95, sill ], [ w * 0.99, up( 0.3 ) ], [ w, up( 0.62 ) ], [ w * 0.985, up( 0.88 ) ], [ w * 0.93, wing ], [ w * 0.7, mix( wing, top, 0.35 ) ], [ w * 0.62, mix( wing, top, 0.85 ) ], [ w * 0.35, top - 0.005 ], [ 0, top ] ];
		return [ ...half, ...half.slice( 0, - 1 ).reverse().map( ( [ x, y ] ) => [ - x, y ] ) ].map( ( [ x, y ] ) => [ x, y, z ] );

	} );
	const middle = p => [ 0, 0.6, Math.max( - 2, Math.min( 2, p[ 2 ] ) ) ];
	s.grid( [ rows[ 0 ].map( ( [ , , z ] ) => [ 0, 0.6, z + 0.01 ] ), ...rows, rows.at( - 1 ).map( ( [ , , z ] ) => [ 0, 0.6, z - 0.01 ] ) ], () => 'paint', middle );
	s.box( - 0.68, 0.68, 0.2, 0.86, - 2.1, 2.05, 'black' );

	// The glass, with the roof over it.
	const bend = fine ? 4 : 2, doors = fine ? [ 0.3, - 0.55 ] : [ - 0.2 ], names = both( ringNames( bend, doors ) );
	const TOP = [ [ 1.02, 0.905, 1.26, - 2.12, 0.3, 0.3 ], [ 1.12, 0.885, 1.14, - 2.08, 0.3, 0.3 ], [ 1.63, 0.79, 0.66, - 1.92, 0.26, 0.3 ], [ 1.73, 0.745, 0.54, - 1.85, 0.26, 0.3 ], [ 1.815, 0.63, 0.34, - 1.68, 0.24, 0.28 ], [ 1.86, 0.4, 0.06, - 1.35, 0.2, 0.22 ], [ 1.875, 0.03, - 0.45, - 0.6, 0.01, 0.01 ] ];
	const rings = TOP.map( ( [ y, w, f, b, rf, rb ] ) => ring( y, w, f, b, rf, rb, bend, doors.map( z => mix( z, z * 0.92 - 0.1, ( y - 1.1 ) / 0.6 ) ) ) );
	const skins = names.map( ( name, j ) => name === 'tail' ? 'paint' : name === 'corner' && ( j % ( names.length / 2 ) ) >= 0 && ( names[ j - 1 ] === 'side' || names[ j + 1 ] === 'side' ) ? 'paint' : 'glass' );
	s.grid( rings, ( i, j ) => i === 1 ? skins[ j ] : 'paint', () => [ 0, 1.2, - 0.45 ] );
	// Its door posts, on the glass.
	for ( const side of [ 1, - 1 ] ) for ( const [ z, wide ] of fine ? [ [ 0.3, 0.07 ], [ - 0.78, 0.09 ], [ - 1.45, 0.05 ] ] : [ [ 0.3, 0.08 ], [ - 0.78, 0.1 ] ] ) {

		const [ x0, y0, x1, y1 ] = [ 0.893, 1.12, 0.798, 1.63 ], lean = z * 0.92 - 0.1;
		s.quad( [ side * x0, y0, z - wide ], [ side * x0, y0, z + wide ], [ side * x1, y1, lean + wide ], [ side * x1, y1, lean - wide ], [ side, 0.18, 0 ], 'paint' );

	}

	// The sign, lit, its word on the front.
	s.box( - 0.3, 0.3, 1.78, 1.97, 0.12, 0.3, 'orange' );
	s.ahead( 0, 1.875, 0.304, 0.42, 0.15, 'taxi' );
	// The front: grille in a bright frame, lamps, plate; and the back's.
	s.ahead( 0, 0.7, 2.432, 0.8, 0.32, 'silver' );
	s.ahead( 0, 0.7, 2.436, 0.73, 0.26, 'black' );
	if ( fine ) for ( let i = - 3; i <= 3; i ++ ) s.ahead( i * 0.09, 0.7, 2.44, 0.014, 0.26, 'silver' );
	for ( const side of [ 1, - 1 ] ) {

		s.disc( side * 0.6, 0.73, 2.436, 0.125, 'round', 1, fine ? 14 : 8 );
		s.ahead( side * 0.7, 0.5, 2.465, 0.16, 0.06, 'amber' );
		s.ahead( side * 0.62, 0.85, - 2.425, 0.13, 0.24, 'red', - 1 );
		s.ahead( side * 0.62, 0.68, - 2.425, 0.13, 0.08, 'amber', - 1 );
		s.box( Math.min( side * 0.97, side * 1.11 ), Math.max( side * 0.97, side * 1.11 ), 1.08, 1.25, 0.88, 0.98, 'black' );
		if ( fine ) {

			// The doors' edges and handles.
			for ( const z of [ 1.0, - 0.12, - 0.9 ] ) s.beside( side * 0.945, 0.72, z, 0.014, 0.5, 'black', side );
			for ( const z of [ 0.06, - 0.3 ] ) s.beside( side * 0.952, 0.9, z, 0.16, 0.03, 'silver', side );

		}

	}

	for ( const way of [ 1, - 1 ] ) {

		const z = way > 0 ? 2.34 : - 2.32;
		s.box( - 0.84, 0.84, 0.32, 0.47, Math.min( z, z + way * 0.12 ), Math.max( z, z + way * 0.12 ), 'black' );
		s.ahead( 0, way > 0 ? 0.4 : 0.72, way > 0 ? 2.464 : - 2.43, 0.52, 0.11, way > 0 ? 'white' : 'orange', way );
		s.ahead( 0, way > 0 ? 0.4 : 0.72, way > 0 ? 2.467 : - 2.434, 0.3, 0.09, 'plate', way );

	}

	for ( const [ i, z ] of axles.entries() ) s.pair( 'cab', z, R, 0.925, 0.22, i === 0, fine ? 18 : 10 );
	return s.geometry();

}

// --- the double-decker -----------------------------------------------------------------------------
// Two rows of windows round it, its way in at the front on the left and another halfway, its number over
// the windscreen, a white roof as they're painted against the sun.
function bus( fine ) {

	const s = new Shape(), axles = [ 2.85, - 2.95 ], R = 0.49, W = 1.27;
	const stops = [];
	for ( const z of axles ) for ( let i = - 4; i <= 4; i ++ ) if ( fine || i % 2 === 0 ) stops.push( z + Math.sin( i / 4 * Math.PI / 2 ) * 0.62 );
	stops.sort( ( a, b ) => b - a );
	const arch = ( z, y ) => { for ( const a of axles ) { const d = Math.abs( z - a ); if ( d < 0.62 ) return Math.max( y, R + Math.sqrt( 0.62 ** 2 - d * d ) ); } return y; };
	const bend = fine ? 5 : 2, names = both( ringNames( bend, stops ) );
	// [ up, half its width, its front, its back, their corners ]
	const LEVELS = [
		[ 0.3, W - 0.03, 5.5, - 5.56, 0.42, 0.25 ], [ 0.42, W, 5.58, - 5.6, 0.45, 0.25 ], [ 1.12, W, 5.6, - 5.6, 0.45, 0.25 ], [ 2.18, W, 5.52, - 5.59, 0.45, 0.25 ], [ 2.36, W, 5.5, - 5.58, 0.45, 0.25 ],
		[ 2.84, W, 5.42, - 5.56, 0.45, 0.25 ], [ 3.68, W - 0.015, 5.22, - 5.52, 0.45, 0.25 ], [ 4.0, W - 0.04, 5.1, - 5.46, 0.45, 0.25 ], [ 4.2, W - 0.13, 4.96, - 5.36, 0.42, 0.25 ], [ 4.32, W - 0.36, 4.7, - 5.1, 0.3, 0.2 ], [ 4.36, 0.05, 0.5, - 0.5, 0.02, 0.02 ],
	];
	const rings = LEVELS.map( ( [ y, w, f, b, rf, rb ] ) => ring( y, w, f, b, rf, rb, bend, stops ).map( ( [ x, h, z ] ) => [ x, Math.abs( x ) > w - 0.001 ? arch( z, h ) : h, z ] ) );
	s.grid( rings, ( i, j ) => {

		const on = names[ j ], front = on === 'front' || on === 'corner';
		if ( i === 2 ) return front || on === 'side' ? 'glass' : 'paint';
		if ( i === 5 ) return 'glass';
		return i >= 8 ? 'white' : 'paint';

	}, p => [ 0, Math.min( 3.6, Math.max( 1, p[ 1 ] ) ), Math.max( - 5, Math.min( 5, p[ 2 ] ) ) ] );
	s.box( - 1.0, 1.0, 0.24, 1.1, - 5.3, 5.2, 'black' );

	// The posts between its windows, and the panes' own edges at the front.
	for ( const side of [ 1, - 1 ] ) {

		for ( const z of fine ? [ 3.9, 2.5, 1.1, - 0.3, - 1.7, - 3.1, - 4.5 ] : [ 2.5, - 0.3, - 3.1 ] ) {

			s.beside( side * ( W + 0.004 ), 1.65, z, fine ? 0.09 : 0.14, 1.06, 'black', side );
			s.beside( side * ( W + 0.002 ), 3.26, z, fine ? 0.09 : 0.14, 0.84, 'black', side );

		}

		s.beside( side * ( W + 0.006 ), 1.65, - 5.02, 0.66, 1.08, 'paint', side );
		s.ahead( side * 1.03, 0.72, 5.625, 0.3, 0.17, 'beam' );
		s.ahead( side * 0.8, 0.72, 5.625, 0.12, 0.12, 'amber' );
		s.ahead( side * 1.05, 1.42, - 5.625, 0.17, 0.36, 'red', - 1 );
		s.ahead( side * 1.05, 1.14, - 5.625, 0.17, 0.16, 'amber', - 1 );
		if ( fine ) {

			// The mirrors, on their arms.
			s.box( Math.min( side * 1.24, side * 1.5 ), Math.max( side * 1.24, side * 1.5 ), 2.3, 2.34, 5.36, 5.4, 'black' );
			s.box( Math.min( side * 1.38, side * 1.54 ), Math.max( side * 1.38, side * 1.54 ), 1.95, 2.3, 5.34, 5.42, 'black' );
			// (A grey line along it under the windows, as the edge of its skirt.)
			s.beside( side * ( W + 0.003 ), 0.47, 0, 4.4, 0.05, 'black', side );

		}

	}

	// Its doors: two leaves each, glass in black frames.
	for ( const z of [ 4.45, - 0.3 ] ) {

		s.beside( W + 0.008, 1.27, z, 1.24, 1.9, 'black' );
		for ( const k of [ - 0.3, 0.3 ] ) s.beside( W + 0.012, 1.27, z + k, 0.5, 1.72, 'glass' );

	}

	// Its number and where it's going, over the windscreen, by the door and at the back.
	s.ahead( 0, 2.6, 5.5, 1.9, 0.4, 'black' );
	s.ahead( - 0.55, 2.6, 5.504, 0.46, 0.3, 'route' );
	s.beside( W + 0.014, 2.6, 3.35, 0.9, 0.3, 'black' );
	s.beside( W + 0.018, 2.6, 3.35, 0.36, 0.22, 'route' );
	s.ahead( 0, 2.6, - 5.6, 0.7, 0.36, 'black', - 1 );
	s.ahead( 0, 2.6, - 5.604, 0.4, 0.27, 'route', - 1 );
	if ( fine ) {

		s.ahead( 0, 1.62, 5.6, 0.05, 1.05, 'black' );
		s.ahead( 0, 3.25, 5.36, 0.05, 0.8, 'black' );
		s.beside( W + 0.006, 0.8, 1.5, 0.62, 0.13, 'number' );
		s.beside( - W - 0.006, 0.8, 1.5, 0.62, 0.13, 'number', - 1 );

	}

	// The engine's grille at the back, and its plates.
	s.ahead( 0, 0.95, - 5.61, 1.5, 0.62, 'black', - 1 );
	for ( const way of [ 1, - 1 ] ) {

		s.ahead( 0, way > 0 ? 0.55 : 0.5, way > 0 ? 5.612 : - 5.615, 0.52, 0.12, way > 0 ? 'white' : 'orange', way );
		s.ahead( 0, way > 0 ? 0.55 : 0.5, way > 0 ? 5.616 : - 5.62, 0.3, 0.09, 'plate', way );

	}

	for ( const [ i, z ] of axles.entries() ) s.pair( 'bus', z, R, W - 0.02, 0.3, i === 0, fine ? 20 : 10 );
	return s.geometry();

}

/** { blackcab, doubledecker }: each as fleet.js's own kinds are, with `hex` the one colour it's painted. */
export const britishKinds = () => ( {
	blackcab: { geometry: cab( false ), close: cab( true ), width: 1.88, height: 1.97, length: 4.86, radius: 0.345, painted: true, hex: 0x0c0d10 },
	doubledecker: { geometry: bus( false ), close: bus( true ), width: 2.54, height: 4.36, length: 11.2, radius: 0.49, painted: true, hex: 0xc2141c },
} );
