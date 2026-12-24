import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, OctahedronGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Copies } from './district.js';
import { NIGHT } from './lighting.js';
import { STREETS, signsIn, spansOf, strungNear } from './strung-plan.js';

// What hangs over the streets that strung-plan.js names: the wires, paper lanterns, bulbs and tinsel on them, and the
// signs. All lit after dark. A street's worth is a few draw calls, and only drawn when near.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 90, TO = TOUCH ? 150 : 300;
const chance = ( a, b ) => { const v = Math.sin( a * 127.1 + b * 311.7 ) * 43758.5453; return v - Math.floor( v ); };

// Its own colour by day, glowing after dark: `day` and `night` how much. (Lanterns let the sun through, too.)
export function glowing( day, night, more = {} ) {

	const material = new MeshStandardMaterial( { vertexColors: true, roughness: 0.75, ...more } );
	material.onBeforeCompile = shader => {

		Object.assign( shader.uniforms, { cityDark: NIGHT, glows: { value: [ day, night ] } } );
		shader.fragmentShader = 'uniform float cityDark;\nuniform vec2 glows;\n' + shader.fragmentShader.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * mix( glows.x, glows.y, cityDark );' );

	};

	material.customProgramCacheKey = () => 'strung-glow';
	return material;

}

export const painted = ( geometry, hex ) => {

	const own = geometry.index ? geometry.toNonIndexed() : geometry, { r, g, b } = new Color( hex ), n = own.attributes.position.count;
	own.deleteAttribute( 'uv' );
	return own.setAttribute( 'color', new Float32BufferAttribute( new Float32Array( n * 3 ).map( ( _, i ) => [ r, g, b ][ i % 3 ] ), 3 ) );

};

// A ball of paper on a wire hoop, 1 m through; and a red lantern: squatter, ribbed, gold at its head and foot, a tassel.
const ball = () => mergeGeometries( [ painted( new SphereGeometry( 0.5, TOUCH ? 8 : 12, TOUCH ? 6 : 9 ).translate( 0, - 0.56, 0 ), 0xffffff ), painted( new SphereGeometry( 0.12, 6, 3 ).scale( 1, 0.5, 1 ).translate( 0, - 0.06, 0 ), 0x3a3836 ) ] );
function lantern() {

	const paper = new SphereGeometry( 0.5, 14, 8 ).scale( 1, 0.8, 1 ), at = paper.attributes.position;
	for ( let i = 0; i < at.count; i ++ ) { const turn = Math.atan2( at.getZ( i ), at.getX( i ) ), rib = Math.round( turn / Math.PI * 7 ) % 2 ? 0.94 : 1; at.setXYZ( i, at.getX( i ) * rib, at.getY( i ), at.getZ( i ) * rib ); }
	paper.computeVertexNormals();
	const drum = ( r, tall, y, hex, sides = 8 ) => { const g = new SphereGeometry( r, sides, 4 ).scale( 1, tall / r / 2, 1 ); return painted( g.translate( 0, y, 0 ), hex ); };
	return mergeGeometries( [ painted( paper.translate( 0, - 0.55, 0 ), 0xc8141c ), drum( 0.2, 0.16, - 0.15, 0xd9a326 ), drum( 0.2, 0.16, - 0.95, 0xd9a326 ), drum( 0.07, 0.5, - 1.25, 0xe2b235, 5 ) ] );

}

// Where a string is along its way: t 0 to 1, sagging `sag` in the middle ( up, for an arch ).
const hang = ( [ ax, ay, az ], [ bx, by, bz ], t, sag ) => [ ax + ( bx - ax ) * t, ay + ( by - ay ) * t - sag * 4 * t * ( 1 - t ), az + ( bz - az ) * t ];

// Tinsel along a line of points: little strips every which way round it. Into `into` ( positions, colours ), triangles.
function tinsel( points, r, hex, into, seed ) {

	const colour = new Color( hex ), step = TOUCH ? 0.3 : 0.15;
	let k = seed * 97;
	for ( let i = 1; i < points.length; i ++ ) {

		const [ a, b ] = [ points[ i - 1 ], points[ i ] ], long = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ], b[ 2 ] - a[ 2 ] ), u = b.map( ( v, j ) => ( v - a[ j ] ) / long );
		for ( let d = 0; d < long; d += step ) for ( let q = 0; q < 3; q ++ ) {

			k ++;
			const turn = q * 2.09 + chance( k, 1 ) * 2.09, c = Math.cos( turn ), s = Math.sin( turn ), flat = Math.hypot( u[ 0 ], u[ 2 ] ) || 1;
			// (Across it: level, and what's square to that and to its way.)
			const w = [ - u[ 2 ] / flat, 0, u[ 0 ] / flat ], v = [ u[ 1 ] * w[ 2 ], u[ 2 ] * w[ 0 ] - u[ 0 ] * w[ 2 ], - u[ 1 ] * w[ 0 ] ], out = w.map( ( x, j ) => x * c + v[ j ] * s ), side = w.map( ( x, j ) => - x * s + v[ j ] * c );
			const m = a.map( ( x, j ) => x + u[ j ] * d ), reach = r * ( 0.7 + chance( k, 2 ) * 0.6 ), lean = ( chance( k, 3 ) - 0.5 ) * r * 1.4, bright = 0.62 + chance( k, 4 ) * 0.65;
			for ( const p of [ m.map( ( x, j ) => x + side[ j ] * r * 0.5 - u[ j ] * 0.05 ), m.map( ( x, j ) => x - side[ j ] * r * 0.5 + u[ j ] * 0.05 ), m.map( ( x, j ) => x + out[ j ] * reach + u[ j ] * lean ) ] ) { into.at.push( ...p ); into.colour.push( Math.min( 1, colour.r * bright ), Math.min( 1, colour.g * bright ), Math.min( 1, colour.b * bright ) ); }

		}

	}

}

// "Little Italy" as a sign writer would: strokes of [ across, up, how broad ], hundredths of the sign's width over 16.
const SCRIPT = [
	[ [ 160, 262, 26 ], [ 128, 268, 28 ], [ 124, 238, 24 ], [ 180, 226, 24 ], [ 240, 258, 30 ], [ 286, 316, 34 ], [ 276, 354, 32 ], [ 225, 358, 30 ], [ 146, 332, 38 ], [ 78, 272, 40 ], [ 52, 220, 38 ], [ 72, 192, 30 ], [ 130, 184, 22 ], [ 196, 196, 20 ], [ 262, 236, 22 ], [ 330, 300, 26 ], [ 384, 352, 26 ], [ 406, 364, 20 ] ],
	[ [ 408, 362, 18 ], [ 356, 326, 32 ], [ 306, 262, 38 ], [ 256, 204, 36 ], [ 196, 168, 28 ], [ 120, 154, 22 ], [ 20, 156, 14 ] ],
	[ [ 20, 156, 12 ], [ 90, 170, 24 ], [ 170, 166, 32 ], [ 240, 150, 28 ], [ 306, 152, 14 ] ],
	[ [ 414, 238, 30 ], [ 372, 196, 32 ], [ 336, 158, 30 ], [ 352, 146, 20 ], [ 402, 160, 14 ], [ 446, 190, 12 ] ],
	[ [ 398, 270, 22 ], [ 404, 270, 40 ], [ 428, 274, 40 ], [ 434, 274, 22 ] ],
	[ [ 508, 272, 34 ], [ 462, 216, 34 ], [ 420, 162, 30 ], [ 436, 146, 20 ], [ 484, 162, 14 ], [ 526, 194, 12 ] ],
	[ [ 584, 272, 34 ], [ 538, 216, 34 ], [ 496, 162, 30 ], [ 512, 146, 20 ], [ 560, 162, 14 ], [ 600, 194, 12 ] ],
	[ [ 440, 240, 16 ], [ 596, 238, 16 ] ],
	[ [ 700, 316, 34 ], [ 636, 238, 36 ], [ 572, 164, 32 ], [ 588, 146, 20 ], [ 640, 160, 14 ], [ 676, 184, 14 ] ],
	[ [ 650, 188, 16 ], [ 712, 204, 18 ], [ 748, 232, 24 ], [ 726, 246, 22 ], [ 680, 218, 32 ], [ 642, 172, 34 ], [ 664, 146, 26 ], [ 720, 158, 16 ], [ 764, 192, 12 ] ],
	[ [ 1212, 394, 18 ], [ 1150, 372, 26 ], [ 1056, 360, 28 ], [ 994, 326, 32 ], [ 984, 284, 28 ], [ 1030, 260, 22 ], [ 1096, 276, 20 ], [ 1134, 316, 16 ] ],
	[ [ 1170, 378, 18 ], [ 1112, 334, 34 ], [ 1052, 256, 38 ], [ 980, 188, 34 ], [ 900, 154, 26 ], [ 830, 162, 26 ], [ 796, 190, 24 ], [ 812, 206, 22 ] ],
	[ [ 1184, 278, 34 ], [ 1138, 220, 34 ], [ 1094, 164, 30 ], [ 1112, 148, 20 ], [ 1160, 168, 14 ], [ 1196, 200, 12 ] ],
	[ [ 1104, 244, 16 ], [ 1200, 244, 16 ] ],
	[ [ 1318, 240, 22 ], [ 1268, 246, 28 ], [ 1212, 208, 34 ], [ 1184, 166, 32 ], [ 1206, 148, 22 ], [ 1258, 168, 18 ], [ 1318, 226, 18 ] ],
	[ [ 1336, 250, 30 ], [ 1298, 200, 32 ], [ 1282, 160, 28 ], [ 1302, 148, 18 ], [ 1346, 172, 12 ] ],
	[ [ 1466, 322, 34 ], [ 1404, 242, 36 ], [ 1342, 166, 32 ], [ 1358, 148, 20 ], [ 1408, 164, 14 ], [ 1452, 200, 14 ] ],
	[ [ 1488, 248, 32 ], [ 1448, 196, 34 ], [ 1444, 160, 28 ], [ 1480, 158, 18 ], [ 1536, 214, 16 ] ],
	[ [ 1572, 252, 32 ], [ 1514, 170, 34 ], [ 1442, 82, 30 ], [ 1376, 42, 26 ], [ 1338, 56, 24 ], [ 1368, 98, 18 ], [ 1450, 136, 14 ], [ 1536, 176, 12 ], [ 1600, 214, 10 ] ],
];
// "Welcome to", plain: each letter's strokes on a grid 10 high.
const PLAIN = {
	W: [ 11, [ [ 0, 10 ], [ 2.8, 0 ], [ 5.5, 9 ], [ 8.2, 0 ], [ 11, 10 ] ] ], e: [ 6.6, [ [ 0.6, 3.6 ], [ 6.4, 3.6 ], [ 5.4, 6.4 ], [ 3.3, 7.2 ], [ 1, 6 ], [ 0.3, 3.6 ], [ 1, 1 ], [ 3.3, 0 ], [ 6, 1.2 ] ] ], l: [ 1.4, [ [ 0.7, 0 ], [ 0.7, 10.4 ] ] ],
	c: [ 6, [ [ 6, 5.9 ], [ 3.4, 7.2 ], [ 1, 6 ], [ 0.3, 3.6 ], [ 1, 1.1 ], [ 3.4, 0 ], [ 6, 1.3 ] ] ], o: [ 6.8, [ [ 3.4, 7.2 ], [ 1, 6 ], [ 0.3, 3.6 ], [ 1, 1.1 ], [ 3.4, 0 ], [ 5.8, 1.1 ], [ 6.5, 3.6 ], [ 5.8, 6 ], [ 3.4, 7.2 ] ] ],
	m: [ 10, [ [ 0.7, 0 ], [ 0.7, 7.2 ] ], [ [ 0.7, 5.6 ], [ 2.8, 7.2 ], [ 5, 5.8 ], [ 5, 0 ] ], [ [ 5, 5.6 ], [ 7.2, 7.2 ], [ 9.3, 5.8 ], [ 9.3, 0 ] ] ], t: [ 4.4, [ [ 2, 9.4 ], [ 2, 1.2 ], [ 4.2, 0.2 ] ], [ [ 0, 7 ], [ 4.4, 7 ] ] ], ' ': [ 4 ],
};

// Points evenly along a curve through these ( Catmull and Rom's ).
function curve( points, pieces ) {

	const out = [];
	for ( let i = 0; i + 1 < points.length; i ++ ) {

		const [ p, a, b, q ] = [ points[ Math.max( 0, i - 1 ) ], points[ i ], points[ i + 1 ], points[ Math.min( points.length - 1, i + 2 ) ] ];
		for ( let k = 0; k < pieces; k ++ ) { const t = k / pieces; out.push( a.map( ( v, j ) => 0.5 * ( 2 * v + ( b[ j ] - p[ j ] ) * t + ( 2 * p[ j ] - 5 * v + 4 * b[ j ] - q[ j ] ) * t * t + ( 3 * v - p[ j ] - 3 * b[ j ] + q[ j ] ) * t ** 3 ) ) ); }

	}

	return [ ...out, points.at( - 1 ) ];

}

// A stroke cut out `deep` thick: its face, its back, its edges. put( s, y, d ) where that is; triangles into `into`.
function stroke( points, deep, face, edge, put, into ) {

	const sides = points.map( ( [ s, y, w ], i ) => { const a = points[ Math.max( 0, i - 1 ) ], b = points[ Math.min( points.length - 1, i + 1 ) ], l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ) || 1, x = - ( b[ 1 ] - a[ 1 ] ) / l * w / 2, v = ( b[ 0 ] - a[ 0 ] ) / l * w / 2; return [ [ s + x, y + v ], [ s - x, y - v ] ]; } );
	const quad = ( a, b, c, d, { r, g, b: blue } ) => { for ( const p of [ a, b, c, a, c, d ] ) { into.at.push( ...put( ...p ) ); into.colour.push( r, g, blue ); } };
	const z = deep / 2;
	for ( let i = 1; i < sides.length; i ++ ) {

		const [ [ l0, r0 ], [ l1, r1 ] ] = [ sides[ i - 1 ], sides[ i ] ];
		quad( [ ...r0, z ], [ ...r1, z ], [ ...l1, z ], [ ...l0, z ], face );
		quad( [ ...l0, - z ], [ ...l1, - z ], [ ...r1, - z ], [ ...r0, - z ], edge );
		quad( [ ...l0, z ], [ ...l1, z ], [ ...l1, - z ], [ ...l0, - z ], edge );
		quad( [ ...r0, - z ], [ ...r1, - z ], [ ...r1, z ], [ ...r0, z ], edge );

	}

	for ( const [ i, turn ] of [ [ 0, 1 ], [ sides.length - 1, - 1 ] ] ) { const [ l, r ] = sides[ i ]; quad( ...( turn > 0 ? [ [ ...l, z ], [ ...l, - z ], [ ...r, - z ], [ ...r, z ] ] : [ [ ...r, z ], [ ...r, - z ], [ ...l, - z ], [ ...l, z ] ] ), edge ); }

}

const shaped = ( { at, colour }, material ) => {

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( at, 3 ) );
	geometry.setAttribute( 'color', new Float32BufferAttribute( colour, 3 ) );
	geometry.computeVertexNormals();
	return new Mesh( geometry, material );

};

/** The sign's own shapes, 11 m wide and standing on 0: { face, frame } to draw. put as `stroke`'s. For looking at, too. */
export function signShapes( put, left = 7, right = 7 ) {

	const face = { at: [], colour: [] }, frame = { at: [], colour: [] }, wide = 11, u = wide / 1600, white = new Color( 0xfdfcf6 ), grey = new Color( 0x8f8d86 ), black = new Color( 0x24262a );
	for ( const points of SCRIPT ) stroke( curve( points.map( ( [ s, y, w ] ) => [ ( s - 800 ) * u, ( y - 146 ) * u, w * u * 0.8 ] ), 7 ), 0.16, white, grey, put, face );
	// (The words over it.)
	const h = 0.036;
	let s = - [ ...'Welcome to' ].reduce( ( sum, c ) => sum + PLAIN[ c ][ 0 ] + 2.2, - 2.2 ) / 2;
	for ( const c of 'Welcome to' ) {

		const [ width, ...lines ] = PLAIN[ c ];
		// (A stroke at a time, each run on half its breadth, so the corners are full.)
		for ( const line of lines ) for ( let i = 1; i < line.length; i ++ ) {

			const [ a, b ] = [ line[ i - 1 ], line[ i ] ].map( ( [ x, y ] ) => [ ( s + x ) * h - 0.25, y * h + 1.62 ] ), l = Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] ), x = ( b[ 0 ] - a[ 0 ] ) / l * 0.024, y = ( b[ 1 ] - a[ 1 ] ) / l * 0.024;
			stroke( [ [ a[ 0 ] - x, a[ 1 ] - y, 0.066 ], [ b[ 0 ] + x, b[ 1 ] + y, 0.066 ] ], 0.1, white, grey, put, face );

		}

		s += width + 2.2;

	}

	// The frame it's on, out to the walls: two rails, posts between them.
	const bar = ( a, b, w = 0.05 ) => stroke( [ [ ...a, w ], [ ...b, w ] ], 0.05, black, black, ( x, y, d ) => put( x, y, d - 0.14 ), frame );
	for ( const y of [ 0.08, 1.5 ] ) bar( [ - left, y ], [ right, y ] );
	for ( let x = - 5.4; x < 5.5; x += 1.8 ) bar( [ x, 0.08 ], [ x, 1.5 ], 0.04 );
	for ( const [ x, y ] of [ [ - 1.7, 1.86 ], [ 1.25, 1.86 ] ] ) bar( [ x, 1.5 ], [ x, y ], 0.04 );
	return { face, frame };

}

/**
 * @param city the place's ( its origin ); at the ground's height; built( e, n ) whether a spot's in a building
 * @param group what they go in; squares streetlife.js's list of meshes to show when near
 * @returns { strung ( strings ), signs }
 */
export function buildStrung( city, at, group, squares, built, now = new Date() ) {

	const count = { strung: 0, signs: 0 }, half = ( city.size?.[ 0 ] ?? 2200 ) / 2;
	if ( ! strungNear( city.origin, half ) ) return count;
	const paper = glowing( 0.16, 0.95 ), bright = glowing( 0.35, 3.2 );
	const balls = new Copies( ball(), paper, CELL ), reds = new Copies( lantern(), paper, CELL ), bulbs = new Copies( painted( new OctahedronGeometry( 1, 0 ), 0xffffff ), bright, CELL );
	const wires = new Map(), strips = new Map();
	const cell = ( map, e, n, make ) => { const key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`; if ( ! map.has( key ) ) map.set( key, make() ); return map.get( key ); };
	const wire = ( points, e, n ) => { const into = cell( wires, e, n, () => [] ); for ( let i = 1; i < points.length; i ++ ) into.push( ...points[ i - 1 ], ...points[ i ] ); };
	for ( const street of STREETS ) for ( const { a: [ ae, an ], b: [ be, bn ], k } of spansOf( street, city.origin, half, built, now ) ) {

		const e = ( ae + be ) / 2, n = ( an + bn ) / 2, wide = Math.hypot( be - ae, bn - an ), high = street.high, ground = at( e, n ), a = [ - ae, ground + high + chance( k, 5 ) * 0.5, an ], b = [ - be, ground + high + chance( k, 6 ) * 0.5, bn ];
		count.strung ++;
		if ( street.tinsel ) {

			// Three arches one in another, green over white over red, and gold between their feet.
			[ [ 0x1c9a3c, 2.5 ], [ 0xe9ecea, 2.0 ], [ 0xd4141f, 1.45 ] ].forEach( ( [ hex, rise ], i ) => {

				const from = hang( a, b, 0.02 + i * 0.045, 0 ), to = hang( a, b, 0.98 - i * 0.045, 0 ), points = Array.from( { length: 15 }, ( _, j ) => { const t = j / 14, p = hang( from, to, t, 0 ); p[ 1 ] = ground + high - 0.35 + rise * Math.sin( Math.PI * t ) ** 0.62; return p; } );
				tinsel( points, 0.17, hex, cell( strips, e, n, () => ( { at: [], colour: [] } ) ), k * 3 + i );

			} );
			for ( const t of [ 0.17, 0.83 ] ) { const m = hang( a, b, t, 0 ), u = [ ( b[ 0 ] - a[ 0 ] ) / wide, ( b[ 2 ] - a[ 2 ] ) / wide ]; tinsel( Array.from( { length: 9 }, ( _, j ) => { const c = j / 8 * Math.PI * 2, r = 0.42; return [ m[ 0 ] + u[ 0 ] * Math.cos( c ) * r, ground + high + 0.35 + Math.sin( c ) * r, m[ 2 ] + u[ 1 ] * Math.cos( c ) * r ]; } ), 0.11, 0xe0b23a, cell( strips, e, n, () => ( { at: [], colour: [] } ) ), k + 40 ); }
			wire( [ a, b ], e, n );
			continue;

		}

		const sag = 0.35 + wide * 0.035, points = Array.from( { length: 9 }, ( _, i ) => hang( a, b, i / 8, sag ) );
		wire( points, e, n );
		if ( street.balls ) { const many = Math.max( 2, Math.round( wide / 3.4 ) ); for ( let i = 0; i < many; i ++ ) { const [ x, y, z ] = hang( a, b, ( i + 0.5 + ( chance( k, i ) - 0.5 ) * 0.5 ) / many, sag ), size = 0.42 + chance( k * 5 + i, 7 ) * 0.2; balls.add( - x, y, z, chance( k, i + 20 ) * 6, 0, size, size, size, street.balls[ Math.floor( chance( k * 7 + i, 8 ) * street.balls.length ) ] ); } }
		if ( street.red ) for ( const t of wide > 9 ? [ 0.24, 0.5, 0.76 ] : [ 0.32, 0.68 ] ) { const [ x, y, z ] = hang( a, b, t, sag ); reds.add( - x, y, z, 0, 0, 0.72, 0.72, 0.72, 0xffffff ); }
		if ( street.bulbs ) for ( let d = 0.5; d < wide; d += TOUCH ? 1.6 : 0.8 ) { const [ x, y, z ] = hang( a, b, d / wide, sag ); bulbs.add( - x, y - 0.06, z, 0, 0, 0.045, 0.06, 0.045, 0xffdf9e ); }

	}

	const show = ( mesh, key, name ) => { const [ cx, cy ] = key.split( ',' ).map( Number ); mesh.name = name; mesh.visible = false; group.add( mesh ); squares.push( { mesh, range: TO, half: CELL * 0.7, x: - ( cx + 0.5 ) * CELL, z: ( cy + 0.5 ) * CELL } ); };
	const line = new LineBasicMaterial( { color: 0x1b1c1e, transparent: true, opacity: 0.75 } ), foil = glowing( 0.08, 0.5, { roughness: 0.38, metalness: 0.25, side: DoubleSide } );
	for ( const [ key, list ] of wires ) { const geometry = new BufferGeometry(); geometry.setAttribute( 'position', new Float32BufferAttribute( list, 3 ) ); show( new LineSegments( geometry, line ), key, 'strung wires' ); }
	for ( const [ key, strip ] of strips ) show( shaped( strip, foil ), key, 'tinsel' );
	for ( const list of [ balls, reds, bulbs ] ) list.build( group, squares, false, TO );
	for ( const { sign, e, n, left, right } of signsIn( city.origin, half, built ) ) {

		// ( s: to the right of who reads it; d: toward them. )
		const h = sign.heading * Math.PI / 180, ground = at( e, n ) + sign.high, sin = Math.sin( h ), cos = Math.cos( h ), aside = ( right - left ) / 2;
		const put = ( s, y, d ) => [ - ( e + cos * ( s + aside ) - sin * d ), ground + y, n - sin * ( s + aside ) - cos * d ], { face, frame } = signShapes( put, ( left + right ) / 2, ( left + right ) / 2 );
		const key = `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
		show( shaped( face, glowing( 0.12, 1.25 ) ), key, 'street sign' );
		show( shaped( frame, new MeshStandardMaterial( { vertexColors: true, roughness: 0.6 } ) ), key, 'street sign frame' );
		count.signs ++;

	}

	return count;

}
