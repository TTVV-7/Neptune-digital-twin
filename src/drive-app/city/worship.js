import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, MeshLambertMaterial, Path, Shape, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Copies } from './district.js';
import { part } from './rooftops.js';

// What stands on a church, a mosque or a temple (worship-plan.js says what and where): windows, buttresses, spires, domes, minarets,
// curved tiled roofs. Each is one small model made here once, a metre across and a metre high, stretched and painted for every one.
// Its own z faces out of the wall it's on.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const CELL = 400;
const W = 0xffffff, GLASS = 0x26313a, WOOD = 0x5a4030, SHADE = 0xb9b9b9;
// (The little things only near; the ones on a skyline from all over it.)
const NEAR = 420, MID = 900, FAR = 2800;
const REACH = { arch: NEAR, lancet: NEAR, slit: NEAR, door: NEAR, louvre: MID, buttress: NEAR, clock: MID, rose: MID, pinnacle: MID, niches: MID, gilt: NEAR, shoji: NEAR, rod: MID, flag: NEAR, iwan: MID, torii: MID, finial: MID, corbel: MID, box: MID, bellcote: MID, battlement: MID, drum: 1800, drum8: 1800, belfry8: 1800, cross: MID, cross2: MID, crescent: MID };

const move = ( g, x, y, z ) => g.translate( x, y, z );
const box = ( w, h, d, hex, x, y, z ) => part( new BoxGeometry( w, h, d ), hex, x, y + h / 2, z );
const drum = ( r0, r1, y0, y1, hex, sides, turn = 0, open = false ) => part( new CylinderGeometry( r1, r0, y1 - y0, sides, 1, open ).rotateY( turn ), hex, 0, ( y0 + y1 ) / 2, 0 );
// (Flat faces, as cut stone or folded lead has.)
const flat = g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute( 'normal' ); n.computeVertexNormals(); return n; };
const lathe = ( points, hex, sides, faceted = false, turn = 0 ) => { const g = new LatheGeometry( points.map( ( [ r, y ] ) => new Vector2( r, y ) ), sides ).rotateY( turn ); return part( faceted ? flat( g ) : g, hex, 0, 0, 0 ); };
const EIGHTH = Math.PI / 8;
// An arch's outline, w wide and h high, its foot at y0: round, or pointed.
function arched( shape, w, h, y0, pointed, spring ) {

	const r = w / 2, s = y0 + h - ( spring ?? ( pointed ? w * 0.9 : r ) ), top = y0 + h;
	shape.moveTo( - r, y0 ); shape.lineTo( r, y0 ); shape.lineTo( r, s );
	if ( pointed ) { shape.quadraticCurveTo( r, s + ( top - s ) * 0.62, 0, top ); shape.quadraticCurveTo( - r, s + ( top - s ) * 0.62, - r, s ); }
	else for ( let i = 1; i <= 8; i ++ ) shape.lineTo( Math.cos( i / 8 * Math.PI ) * r, s + Math.sin( i / 8 * Math.PI ) * ( top - s ) );
	shape.lineTo( - r, y0 );
	return shape;

}
// Rows of tiles down a roof's slope, counted across it along its own x or z (told in `leaf`'s last number, which nothing else here uses).
const tiled = ( g, axis ) => { const mark = g.attributes.leaf; for ( let i = 0; i < mark.count; i ++ ) mark.setW( i, axis === 'x' ? 0.5 : 1 ); return g; };
// A frame of stone round an opening, and what's in the opening, set back. (Everything's front is at z 0.5; it goes back into the wall.)
const framed = ( { pointed, spring, rim = 0.13, foot = 0, fill = GLASS, hex = W } ) => {

	const outer = arched( new Shape(), 1, 1, 0, pointed, spring ), hole = arched( new Path(), 1 - rim * 2, 1 - rim * 0.75 - foot, foot, pointed, spring === undefined ? undefined : spring * 0.94 ); outer.holes.push( hole );
	const pane = arched( new Shape(), 1 - rim * 1.6, 1 - rim * 0.6 - foot, foot, pointed, spring );
	return [ part( move( new ExtrudeGeometry( outer, { depth: 0.7, bevelEnabled: false, curveSegments: 4 } ), 0, 0, - 0.2 ), hex, 0, 0, 0 ), part( move( new ExtrudeGeometry( pane, { depth: 0.3, bevelEnabled: false, curveSegments: 4 } ), 0, 0, - 0.2 ), fill, 0, 0, 0 ) ];

};
// A surface over a unit square, from its edge to its ridge: height( x, z ) for each spot, and how far out its rim curls.
function sheet( at, nx, nz, hex, faceted = false ) {

	const position = [], index = [];
	for ( let i = 0; i <= nx; i ++ ) for ( let j = 0; j <= nz; j ++ ) position.push( ...at( i / nx, j / nz ) );
	for ( let i = 0; i < nx; i ++ ) for ( let j = 0; j < nz; j ++ ) { const a = i * ( nz + 1 ) + j, b = a + nz + 1; index.push( a, b, a + 1, b, b + 1, a + 1 ); }
	const g = new BufferGeometry(); g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) ); g.setAttribute( 'uv', new BufferAttribute( new Float32Array( position.length / 3 * 2 ), 2 ) ); g.setIndex( index ); g.computeVertexNormals();
	return part( faceted ? flat( g ) : g, hex, 0, 0, 0 );

}
// A tiled roof's four sides, curving in and up from eaves that lift at the corners, to a ridge or a level rim: `ridge` its half length, `inner` its half width there.
function eastern( { ridge, inner, top, lift, hollow, under = SHADE } ) {

	const out = [], N = 6, M = 8;
	const side = ( long, turn ) => {

		const spot = ( s, t ) => {

			// s along the eaves (-1 to 1), t from the eaves up.
			const half = 0.5 + ( ( long ? ridge : inner ) - 0.5 ) * t, deep = 0.5 + ( ( long ? inner : ridge ) - 0.5 ) * t;
			const curl = lift * Math.abs( s ) ** 4 * ( 1 - t ) ** 2, h = top * ( t * ( 1 - hollow ) + t * t * hollow ) + curl;
			return turn( s * half * ( 1 + curl * 0.12 ), h, deep * ( 1 + curl * 0.12 ) );

		};
		out.push( tiled( sheet( ( a, b ) => spot( a * 2 - 1, b ), M, N, W ), long ? 'z' : 'x' ) );
		out.push( sheet( ( a, b ) => { const [ x, y, z ] = spot( ( 1 - a ) * 2 - 1, b * 0.35 ); return [ x * ( 1 - b * 0.02 ), Math.min( y, lift * Math.abs( 1 - a * 2 ) ** 4 * ( 1 - b ) ) - 0.035, z ]; }, M, 1, under ) );

	};
	// (Long sides face x, the ridge runs along z.)
	side( true, ( s, h, d ) => [ d, h, - s ] ); side( true, ( s, h, d ) => [ - d, h, s ] ); side( false, ( s, h, d ) => [ s, h, d ] ); side( false, ( s, h, d ) => [ - s, h, - d ] );
	return out;

}

const ONION = [ [ 0.3, 0 ], [ 0.36, 0.04 ], [ 0.47, 0.14 ], [ 0.5, 0.25 ], [ 0.47, 0.37 ], [ 0.37, 0.49 ], [ 0.24, 0.6 ], [ 0.13, 0.71 ], [ 0.06, 0.83 ], [ 0.025, 0.93 ], [ 0, 1 ] ];
const BULGE = [ [ 0.46, 0 ], [ 0.49, 0.08 ], [ 0.5, 0.2 ], [ 0.485, 0.34 ], [ 0.43, 0.5 ], [ 0.335, 0.66 ], [ 0.2, 0.81 ], [ 0.09, 0.91 ], [ 0.03, 0.97 ], [ 0, 1 ] ];
// (A baroque cap: a full onion, a neck with a lantern, a small one on that.)
const BULB = [ [ 0.53, 0 ], [ 0.5, 0.05 ], [ 0.4, 0.09 ], [ 0.38, 0.12 ], [ 0.46, 0.17 ], [ 0.5, 0.24 ], [ 0.48, 0.32 ], [ 0.38, 0.41 ], [ 0.24, 0.48 ], [ 0.17, 0.52 ] ], BULB2 = [ [ 0.21, 0.66 ], [ 0.2, 0.68 ], [ 0.13, 0.7 ], [ 0.18, 0.74 ], [ 0.185, 0.79 ], [ 0.13, 0.85 ], [ 0.05, 0.9 ], [ 0.02, 0.96 ], [ 0, 1 ] ];
const STUPA = [ [ 0.5, 0 ], [ 0.5, 0.05 ], [ 0.44, 0.06 ], [ 0.44, 0.11 ], [ 0.385, 0.12 ], [ 0.385, 0.16 ], [ 0.35, 0.18 ], [ 0.31, 0.24 ], [ 0.285, 0.32 ], [ 0.25, 0.39 ], [ 0.17, 0.44 ], [ 0.12, 0.47 ], [ 0.125, 0.5 ], [ 0.095, 0.51 ], [ 0.1, 0.55 ], [ 0.075, 0.56 ], [ 0.08, 0.6 ], [ 0.055, 0.62 ], [ 0.055, 0.67 ], [ 0.03, 0.78 ], [ 0.015, 0.9 ], [ 0, 1 ] ];
const round = ( n, fn, turn = 0 ) => Array.from( { length: n }, ( _, i ) => fn( Math.cos( i / n * Math.PI * 2 + turn ), Math.sin( i / n * Math.PI * 2 + turn ), i ) ).flat();
const gableOf = ( depth, z, hex, curve = 0 ) => { const s = new Shape(); s.moveTo( - 0.5, 0 ); s.lineTo( 0.5, 0 ); if ( curve ) { s.quadraticCurveTo( 0.5 - curve, 0.5 - curve * 0.75, 0, 1 ); s.quadraticCurveTo( - 0.5 + curve, 0.5 - curve * 0.75, - 0.5, 0 ); } else s.lineTo( 0, 1 ); return part( move( new ExtrudeGeometry( s, { depth, bevelEnabled: false, curveSegments: 5 } ), 0, 0, z ), hex, 0, 0, 0 ); };

const MAKE = {
	box: () => [ box( 1, 1, 1, W, 0, 0, 0 ) ],
	arch: () => [ ...framed( { spring: 0.2, foot: 0.05 } ), box( 1.16, 0.045, 0.8, W, 0, - 0.02, 0.2 ), box( 0.05, 0.82, 0.12, SHADE, 0, 0.05, 0.12 ), box( 0.76, 0.02, 0.12, SHADE, 0, 0.38, 0.12 ), box( 0.76, 0.02, 0.12, SHADE, 0, 0.62, 0.12 ) ],
	lancet: () => [ ...framed( { pointed: true, spring: 0.27, foot: 0.04 } ), box( 1.12, 0.03, 0.8, W, 0, - 0.015, 0.2 ), box( 0.07, 0.86, 0.14, W, 0, 0.04, 0.12 ), box( 0.76, 0.018, 0.12, W, 0, 0.34, 0.12 ), box( 0.76, 0.018, 0.12, W, 0, 0.62, 0.12 ) ],
	slit: () => framed( { spring: 0.1, rim: 0.2, foot: 0.05 } ),
	door: () => [ ...framed( { spring: 0.28, rim: 0.12, fill: WOOD } ), box( 0.03, 0.88, 0.08, 0x33241a, 0, 0, 0.14 ), box( 0.76, 0.035, 0.1, W, 0, 0.62, 0.14 ), box( 0.04, 0.06, 0.1, 0xb89a4a, 0.07, 0.32, 0.16 ), box( 0.04, 0.06, 0.1, 0xb89a4a, - 0.07, 0.32, 0.16 ) ],
	louvre: () => [ ...framed( { spring: 0.24, rim: 0.12, foot: 0.03, fill: 0x2b2a28 } ), ...[ 0.1, 0.22, 0.34, 0.46, 0.58, 0.7 ].map( y => box( 0.76, 0.045, 0.3, 0x6f6a60, 0, y, 0.12 ) ) ],
	iwan: () => framed( { pointed: true, spring: 0.36, rim: 0.09, fill: 0x8f8a80 } ),
	gilt: () => [ ...framed( { pointed: true, spring: 0.22, rim: 0.16, foot: 0.05, fill: 0x5a2f24 } ), box( 1.2, 0.05, 0.8, W, 0, - 0.02, 0.2 ), box( 0.12, 0.2, 0.5, W, 0, 0.95, 0.2 ) ],
	// (A sliding screen of paper or lattice, between posts.)
	shoji: () => [ box( 1, 1, 0.5, W, 0, 0, 0 ), box( 0.09, 1.06, 0.7, 0x4d382a, - 0.5, 0, 0.1 ), box( 0.09, 1.06, 0.7, 0x4d382a, 0.5, 0, 0.1 ), box( 0.05, 1, 0.62, 0x4d382a, 0, 0, 0.05 ), ...[ 0, 0.3, 0.62, 0.94 ].map( y => box( 1, 0.05, 0.6, 0x4d382a, 0, y, 0.05 ) ) ],
	niches: () => [ - 0.36, - 0.12, 0.12, 0.36 ].flatMap( x => [ box( 0.13, 0.9, 1, W, x, 0, 0 ), box( 1, 0.9, 0.13, W, 0, 0, x ), box( 0.08, 0.6, 1.02, 0x4a3f3a, x, 0.05, 0 ), box( 1.02, 0.6, 0.08, 0x4a3f3a, 0, 0.05, x ) ] ),
	rose: () => [ part( new CylinderGeometry( 0.5, 0.5, 0.7, 20 ).rotateX( Math.PI / 2 ), W, 0, 0.5, 0.15 ), part( new CylinderGeometry( 0.4, 0.4, 0.1, 20 ).rotateX( Math.PI / 2 ), GLASS, 0, 0.5, 0.48 ), ...[ 0, 1, 2, 3 ].map( k => part( new BoxGeometry( 0.8, 0.05, 0.1 ).rotateZ( k * Math.PI / 4 ), W, 0, 0.5, 0.52 ) ), part( new CylinderGeometry( 0.1, 0.1, 0.1, 10 ).rotateX( Math.PI / 2 ), W, 0, 0.5, 0.53 ) ],
	clock: () => [ part( new CylinderGeometry( 0.5, 0.5, 0.7, 20 ).rotateX( Math.PI / 2 ), W, 0, 0.5, 0.1 ), part( new CylinderGeometry( 0.43, 0.43, 0.1, 20 ).rotateX( Math.PI / 2 ), 0x20262b, 0, 0.5, 0.45 ), part( new CylinderGeometry( 0.37, 0.37, 0.1, 20 ).rotateX( Math.PI / 2 ), 0xf1ede0, 0, 0.5, 0.48 ), box( 0.04, 0.28, 0.08, 0x20262b, 0, 0.5, 0.53 ), part( new BoxGeometry( 0.22, 0.05, 0.08 ), 0x20262b, 0.09, 0.47, 0.53 ) ],
	// (Two set-offs, each with its slope.)
	buttress: () => [ box( 1, 0.55, 1.2, W, 0, 0, 0.4 ), box( 0.92, 0.94, 0.8, W, 0, 0, 0.2 ), part( move( new BoxGeometry( 1, 0.03, 0.62 ), 0, 0, 0 ), SHADE, 0, 0.565, 0.78, 0 ), part( new BoxGeometry( 1, 0.03, 0.9 ).rotateX( 0.09 ), SHADE, 0, 0.96, 0.22 ) ],
	bellcote: () => [ box( 1, 0.42, 1, W, 0, 0, 0 ), box( 0.24, 0.8, 1, W, - 0.38, 0, 0 ), box( 0.24, 0.8, 1, W, 0.38, 0, 0 ), box( 1.12, 0.05, 1.2, SHADE, 0, 0.76, 0 ), part( gableOf( 1, - 0.5, W ).scale( 1.1, 0.24, 1 ), W, 0, 0.8, 0 ), part( new CylinderGeometry( 0.06, 0.2, 0.2, 8 ), 0x8a6a35, 0, 0.6, 0 ) ],
	battlement: () => [ box( 1, 0.45, 0.035, W, 0, 0, 0.4825 ), box( 1, 0.45, 0.035, W, 0, 0, - 0.4825 ), box( 0.035, 0.45, 0.93, W, 0.4825, 0, 0 ), box( 0.035, 0.45, 0.93, W, - 0.4825, 0, 0 ), ...[ - 0.445, - 0.222, 0, 0.222, 0.445 ].flatMap( ( t, i ) => [ box( 0.11, 1, 0.045, W, t, 0, 0.4775 ), box( 0.11, 1, 0.045, W, t, 0, - 0.4775 ), ...i % 4 ? [ box( 0.045, 1, 0.11, W, 0.4775, 0, t ), box( 0.045, 1, 0.11, W, - 0.4775, 0, t ) ] : [] ] ) ],
	pinnacle: () => [ box( 1, 0.45, 1, W, 0, 0, 0 ), box( 1.2, 0.06, 1.2, W, 0, 0.42, 0 ), drum( 0.68, 0, 0.47, 1, W, 4, Math.PI / 4 ) ],
	rod: () => [ drum( 0.5, 0.35, 0, 1, W, 6 ) ],
	flag: () => { const s = new Shape(); s.moveTo( 0, 0 ); s.lineTo( 0, 1 ); s.lineTo( 1, 0.5 ); return [ part( new ExtrudeGeometry( s, { depth: 0.03, bevelEnabled: false } ), W, 0, 0, 0 ) ]; },
	cross: () => [ box( 0.12, 1, 0.12, W, 0, 0, 0 ), box( 0.62, 0.08, 0.12, W, 0, 0.62, 0 ), drum( 0.16, 0.1, 0, 0.1, W, 8 ) ],
	cross2: () => [ box( 0.11, 1, 0.11, W, 0, 0, 0 ), box( 0.62, 0.07, 0.11, W, 0, 0.6, 0 ), box( 0.34, 0.06, 0.11, W, 0, 0.78, 0 ), part( new BoxGeometry( 0.42, 0.06, 0.11 ).rotateZ( - 0.4 ), W, 0, 0.34, 0 ), part( new SphereGeometry( 0.15, 8, 6 ).scale( 1, 0.65, 1 ), W, 0, 0.06, 0 ) ],
	crescent: () => { const s = new Shape(); for ( let i = 0; i <= 12; i ++ ) { const a = Math.PI * ( 0.62 + i / 12 * 1.76 ); s[ i ? 'lineTo' : 'moveTo' ]( Math.cos( a ) * 0.4, Math.sin( a ) * 0.25 ); } for ( let i = 12; i >= 0; i -- ) { const a = Math.PI * ( 0.62 + i / 12 * 1.76 ); s.lineTo( Math.cos( a ) * 0.3, 0.05 + Math.sin( a ) * 0.2 ); } return [ part( new ExtrudeGeometry( s, { depth: 0.12, bevelEnabled: false } ), W, 0, 0.74, - 0.06 ), drum( 0.08, 0.05, 0, 0.5, W, 6 ), part( new SphereGeometry( 0.2, 8, 6 ).scale( 1, 0.62, 1 ), W, 0, 0.12, 0 ), part( new SphereGeometry( 0.13, 8, 6 ).scale( 1, 0.62, 1 ), W, 0, 0.34, 0 ) ]; },
	pyramid: () => [ part( flat( new CylinderGeometry( 0.02, Math.SQRT1_2, 1, 4 ).rotateY( Math.PI / 4 ) ), W, 0, 0.5, 0 ) ],
	spire: () => [ part( flat( new CylinderGeometry( 0.012, 0.5 / Math.cos( EIGHTH ), 1, 8 ).rotateY( EIGHTH ) ), W, 0, 0.5, 0 ) ],
	cone: () => [ drum( 0.5, 0.012, 0, 1, W, 16 ) ],
	drum: () => [ drum( 0.5, 0.5, 0, 1, W, 24 ) ],
	drum8: () => [ part( flat( new CylinderGeometry( 0.5 / Math.cos( EIGHTH ), 0.5 / Math.cos( EIGHTH ), 1, 8 ).rotateY( EIGHTH ) ), W, 0, 0.5, 0 ) ],
	corbel: () => [ drum( 0.31, 0.5, 0, 1, W, 8, EIGHTH ) ],
	// An open bell stage: eight posts, a dark middle, a rim at its foot and its head.
	belfry8: () => [ drum( 0.4, 0.4, 0, 1, 0x34322f, 8, EIGHTH ), ...round( 8, ( x, z ) => [ part( new BoxGeometry( 0.13, 1, 0.13 ).rotateY( - Math.atan2( z, x ) ), W, x * 0.44, 0.5, z * 0.44 ) ] ), drum( 0.53, 0.53, 0, 0.1, W, 8, EIGHTH ), drum( 0.5, 0.5, 0.74, 0.86, W, 8, EIGHTH ), drum( 0.5, 0.56, 0.86, 1, W, 8, EIGHTH ), drum( 0.47, 0.47, 0.1, 0.3, W, 8, EIGHTH ) ],
	dome: () => [ part( new SphereGeometry( 0.5, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2 ).scale( 1, 2, 1 ), W, 0, 0, 0 ) ],
	onion: () => [ lathe( ONION, W, 16 ) ],
	bulge: () => [ lathe( BULGE, W, 24 ) ],
	bulb: () => [ lathe( BULB, W, 8, true, EIGHTH ), lathe( BULB2, W, 8, true, EIGHTH ), drum( 0.13, 0.13, 0.5, 0.68, 0x34322f, 8, EIGHTH ), ...round( 8, ( x, z ) => [ box( 0.04, 0.16, 0.04, 0xe9e4d6, x * 0.16, 0.51, z * 0.16 ) ], EIGHTH ) ],
	stupa: () => [ lathe( STUPA, W, 20 ) ],
	// (A mission's front: shoulders that curl up to a round head.)
	curved: () => { const s = new Shape(); s.moveTo( - 0.5, 0 ); s.lineTo( 0.5, 0 ); s.lineTo( 0.5, 0.16 ); s.quadraticCurveTo( 0.34, 0.18, 0.31, 0.46 ); s.lineTo( 0.25, 0.5 ); s.quadraticCurveTo( 0.2, 0.98, 0, 1 ); s.quadraticCurveTo( - 0.2, 0.98, - 0.25, 0.5 ); s.lineTo( - 0.31, 0.46 ); s.quadraticCurveTo( - 0.34, 0.18, - 0.5, 0.16 ); return [ part( new ExtrudeGeometry( s, { depth: 1, bevelEnabled: false, curveSegments: 6 } ), W, 0, 0, - 0.5 ) ]; },
	// India's northern spire: ribs that lean in together to a neck.
	shikhara: () => [ sheet( ( a, b ) => { const t = - a * Math.PI * 2, r = 0.5 * ( 1 - b ** 2.1 * 0.68 ) * ( 1 + 0.07 * Math.cos( t * 12 ) ), c = Math.cos( t ), s = Math.sin( t ), k = 1 / Math.max( Math.abs( c ), Math.abs( s ) ) * 0.55 + 0.45; return [ c * r * k, b, s * r * k ]; }, 48, 8, W ), ...[ 0.2, 0.4, 0.6, 0.78 ].map( y => { const w = ( 1 - y ** 2.1 * 0.68 ) * 1.0; return box( w * 0.94, 0.018, w * 0.94, SHADE, 0, y, 0 ); } ), box( 0.24, 0.3, 1.0, W, 0, 0, 0 ), box( 1.0, 0.3, 0.24, W, 0, 0, 0 ) ],
	vault: () => [ part( new CylinderGeometry( 0.5, 0.5, 1, 14, 1, false, 0, Math.PI ).rotateZ( Math.PI / 2 ).scale( 1, 2, 1 ), W, 0, 0, 0 ) ],
	// Tiled roofs of the east: hipped with curling corners, China's higher; and hipped below with a gable above, Japan's and Korea's.
	upturned: () => [ ...eastern( { ridge: 0.3, inner: 0.012, top: 0.92, lift: 0.3, hollow: 0.62 } ), box( 0.045, 0.1, 0.64, W, 0, 0.88, 0 ), ...[ - 1, 1 ].map( s => box( 0.05, 0.2, 0.05, W, 0, 0.88, s * 0.31 ) ) ],
	eaves: () => eastern( { ridge: 0.34, inner: 0.34, top: 1, lift: 0.5, hollow: 0.4 } ),
	irimoya: () => [ ...eastern( { ridge: 0.36, inner: 0.27, top: 0.42, lift: 0.14, hollow: 0.35 } ), tiled( part( gableOf( 0.8, - 0.4, W, 0.13 ).scale( 0.62, 0.56, 1 ), W, 0, 0.38, 0 ), 'z' ), part( gableOf( 0.72, - 0.36, 0x9c8f7c, 0.13 ).scale( 0.5, 0.45, 1.125 ), 0xd9cfba, 0, 0.4, 0 ), box( 0.05, 0.09, 0.84, W, 0, 0.91, 0 ), ...[ - 1, 1 ].map( s => box( 0.07, 0.15, 0.04, W, 0, 0.89, s * 0.42 ) ) ],
	// Thailand's: a steep roof that sweeps out at its foot; its gilded gable; the crooked finial on its peak.
	sweep: () => [ tiled( gableOf( 1, - 0.5, W, 0.1 ), 'z' ) ],
	gilded: () => [ gableOf( 1, - 0.5, W, 0.1 ), part( gableOf( 0.2, 0.42, 0x8a3428, 0.1 ).scale( 0.62, 0.62, 1 ), 0x8a3428, 0, 0.1, 0.05 ) ],
	finial: () => [ part( new CylinderGeometry( 0.05, 0.16, 0.7, 5 ).rotateX( 0.35 ), W, 0, 0.32, 0.1 ), part( new CylinderGeometry( 0.01, 0.06, 0.45, 5 ).rotateX( - 0.3 ), W, 0, 0.8, 0.16 ) ],
	torii: () => [ part( new CylinderGeometry( 0.045, 0.055, 0.92, 10 ), W, - 0.36, 0.46, 0 ), part( new CylinderGeometry( 0.045, 0.055, 0.92, 10 ), W, 0.36, 0.46, 0 ), box( 0.92, 0.07, 0.12, W, 0, 0.68, 0 ), box( 1.1, 0.075, 0.2, W, 0, 0.9, 0 ), box( 1.2, 0.045, 0.28, 0x33302c, 0, 0.97, 0 ), box( 0.09, 0.16, 0.1, W, 0, 0.74, 0 ) ],
};

export const SHAPES = Object.keys( MAKE );
const kit = new Map();
export const modelOf = shape => { if ( ! kit.has( shape ) ) kit.set( shape, mergeGeometries( MAKE[ shape ]() ) ); return kit.get( shape ); };
let material = null;
function stoneAndTile() {

	const own = new MeshLambertMaterial( { vertexColors: true, side: 2 } );
	own.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader.replace( '#include <common>', '#include <common>\nattribute vec4 leaf;\nvarying vec2 vTile;' )
			.replace( '#include <begin_vertex>', `#include <begin_vertex>
vTile = vec2( 0.0 );
#ifdef USE_INSTANCING
if ( leaf.w > 0.25 ) vTile = vec2( leaf.w > 0.75 ? position.z * length( instanceMatrix[ 2 ].xyz ) : position.x * length( instanceMatrix[ 0 ].xyz ), 1.0 );
#endif` );
		shader.fragmentShader = shader.fragmentShader.replace( '#include <common>', '#include <common>\nvarying vec2 vTile;' )
			.replace( '#include <map_fragment>', `#include <map_fragment>
// (Each tile's round back light, the gutter by it dark; far off, one even tone.)
float tileAt = vTile.x / 0.36, tileFar = smoothstep( 0.2, 0.7, fwidth( tileAt ) );
if ( vTile.y > 0.5 ) diffuseColor.rgb *= mix( 0.62 + 0.62 * abs( sin( tileAt * 3.14159 ) ), 1.02, tileFar );` )
			// (A sheet's normals are its own, whichever side of it you see.)
			.replace( '#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;' );

	};
	own.customProgramCacheKey = () => 'worship-tiles';
	return own;

}

/**
 * @param worship a place's own: { shapes: [ names ], list: [ [ ring (dm, flat), [ shape, x, y (dm), up (cm), heading, sx, sy, sz (cm), hex, ... ] ] ] }
 * @param at the ground's height at (east, north)
 * @return { group, count, update( camera ) }
 */
export function buildWorship( worship, at ) {

	const group = new Group(), cells = [], copies = {};
	group.name = 'worship';
	for ( const [ ring, things ] of worship?.list ?? [] ) {

		// (Its own ground, as its walls' is: build.js's buildingGrades.)
		let lo = Infinity, hi = - Infinity;
		for ( let i = 0; i < ring.length; i += 2 ) { const h = at( ring[ i ] / 10, ring[ i + 1 ] / 10 ); lo = Math.min( lo, h ); hi = Math.max( hi, h ); }
		const ground = ( lo + hi ) / 2;
		for ( let i = 0; i < things.length; i += 9 ) {

			const shape = worship.shapes[ things[ i ] ], wall = REACH[ shape ] === NEAR;
			if ( ! MAKE[ shape ] || wall && TOUCH && shape === 'buttress' ) continue;
			copies[ shape ] ??= new Copies( modelOf( shape ), material ??= stoneAndTile(), wall ? 200 : CELL );
			copies[ shape ].add( things[ i + 1 ] / 10, ground + things[ i + 3 ] / 100, things[ i + 2 ] / 10, things[ i + 4 ] / 1000, 0, things[ i + 5 ] / 100, things[ i + 6 ] / 100, things[ i + 7 ] / 100, things[ i + 8 ] );

		}

	}

	for ( const shape in copies ) copies[ shape ].build( group, cells, ! TOUCH && REACH[ shape ] !== NEAR, ( REACH[ shape ] ?? FAR ) * ( TOUCH ? 0.6 : 1 ) );
	return { group, count: worship?.list?.length ?? 0, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}

