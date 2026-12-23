import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	CatmullRomCurve3,
	ConeGeometry,
	CylinderGeometry,
	DoubleSide,
	ExtrudeGeometry,
	Group,
	LatheGeometry,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	Quaternion,
	Shape,
	SphereGeometry,
	TorusGeometry,
	TubeGeometry,
	Vector2,
	Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { parachuteJump, wonderWheel } from './coney-island.js';

// The landmarks of icon-places.js, drawn in code (most have a Blender model too, scripts/blender/icons.py,
// which landmarks.js puts up in their place unless it won't load): simple, solid shapes in the city's low-poly way,
// true to their real size and outline (an Eiffel Tower is a lattice 330 m high on four legs 125 m
// apart). Each is built facing +x (its front), +z to its right, standing on y = 0 at its middle.

const material = ( color, extra = {} ) => new MeshStandardMaterial( { color, roughness: 0.8, metalness: 0.05, side: DoubleSide, ...extra } );
const MATS = {
	iron: material( 0x6f5d48, { roughness: 0.6, metalness: 0.35 } ),
	stone: material( 0xd9ceb4 ),
	granite: material( 0x9d978a ),
	copper: material( 0x6aa592, { roughness: 0.55, metalness: 0.2 } ),
	gold: material( 0xe0b44c, { roughness: 0.35, metalness: 0.6, emissive: 0x6a4a10 } ),
	white: material( 0xe9e8e2 ),
	steel: material( 0xc9d0d6, { roughness: 0.3, metalness: 0.75 } ),
	concrete: material( 0xcac5bb ),
	dark: material( 0x4b4a47 ),
	glass: material( 0x8fb4c6, { roughness: 0.15, metalness: 0.4 } ),
	orange: material( 0xd77a3c ),
	travertine: material( 0xcfb88f ),
	shadow: material( 0x4b3f31 ),
	marble: material( 0xede7d8 ),
	soapstone: material( 0xdcd8cc ),
	red: material( 0xd3122a, { roughness: 0.45, emissive: 0x5c0410 } ),
};

// Pieces by material, merged into one mesh each.
class Kit {

	constructor() { this.parts = {}; }
	add( mat, geometry, matrix = null ) {

		let g = geometry.index ? geometry.toNonIndexed() : geometry;
		if ( g.attributes.uv ) g.deleteAttribute( 'uv' );
		if ( ! g.attributes.normal ) g.computeVertexNormals();
		if ( matrix ) g.applyMatrix4( matrix );
		( this.parts[ mat ] ??= [] ).push( g );

	}
	box( mat, sx, sy, sz, x, y, z, turn = 0 ) {

		this.add( mat, new BoxGeometry( sx, sy, sz ), new Matrix4().makeRotationY( turn ).setPosition( x, y + sy / 2, z ) );

	}
	// A round or many-sided column between two heights, r0 at the bottom, r1 at the top.
	column( mat, r0, r1, y0, y1, sides = 16, x = 0, z = 0 ) {

		this.add( mat, new CylinderGeometry( r1, r0, y1 - y0, sides ), new Matrix4().makeTranslation( x, ( y0 + y1 ) / 2, z ) );

	}
	// Square rods between pairs of points.
	rods( mat, pairs, r ) {

		const position = [];
		const up = new Vector3( 0, 1, 0 ), side = new Vector3(), side2 = new Vector3(), along = new Vector3();
		for ( const [ a, b ] of pairs ) {

			along.subVectors( b, a ).normalize();
			side.crossVectors( along, Math.abs( along.y ) > 0.9 ? new Vector3( 1, 0, 0 ) : up ).normalize().multiplyScalar( r );
			side2.crossVectors( along, side ).normalize().multiplyScalar( r );
			const c = [ side.clone().add( side2 ), side.clone().sub( side2 ), side.clone().negate().sub( side2 ), side.clone().negate().add( side2 ) ];
			for ( let k = 0; k < 4; k ++ ) {

				const p = c[ k ], q = c[ ( k + 1 ) % 4 ];
				const a0 = a.clone().add( p ), a1 = a.clone().add( q ), b0 = b.clone().add( p ), b1 = b.clone().add( q );
				position.push( ...a0.toArray(), ...b0.toArray(), ...b1.toArray(), ...a0.toArray(), ...b1.toArray(), ...a1.toArray() );

			}

		}

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		g.computeVertexNormals();
		this.add( mat, g );

	}
	group( name ) {

		const group = new Group();
		group.name = name;
		for ( const mat in this.parts ) {

			const mesh = new Mesh( mergeGeometries( this.parts[ mat ], false ), MATS[ mat ] );
			mesh.name = `${ name }-${ mat }`;
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			group.add( mesh );

		}

		return group;

	}

}

// A value from a [ [ at, value ] ... ] table, straight between its rows.
const table = ( rows, at ) => {

	if ( at <= rows[ 0 ][ 0 ] ) return rows[ 0 ][ 1 ];
	for ( let i = 1; i < rows.length; i ++ ) if ( at <= rows[ i ][ 0 ] ) {

		const [ a0, v0 ] = rows[ i - 1 ], [ a1, v1 ] = rows[ i ];
		return v0 + ( v1 - v0 ) * ( at - a0 ) / ( a1 - a0 );

	}

	return rows[ rows.length - 1 ][ 1 ];

};
const v = ( x, y, z ) => new Vector3( x, y, z );

// A lattice frustum: four corner rods at ±half( y ), each face X-braced every `step` m.
function lattice( kit, mat, half, y0, y1, step, corner, brace, cx = 0, cz = 0, halfZ = half ) {

	const levels = [];
	for ( let y = y0; y < y1 - 0.01; y += step ) levels.push( y );
	levels.push( y1 );
	const at = ( y, sx, sz ) => v( cx + sx * half( y ), y, cz + sz * halfZ( y ) );
	const corners = [ [ 1, 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 1, - 1 ] ];
	const edges = [], braces = [];
	for ( let i = 1; i < levels.length; i ++ ) {

		const a = levels[ i - 1 ], b = levels[ i ];
		for ( let k = 0; k < 4; k ++ ) {

			const [ sx, sz ] = corners[ k ], [ tx, tz ] = corners[ ( k + 1 ) % 4 ];
			edges.push( [ at( a, sx, sz ), at( b, sx, sz ) ] );
			braces.push( [ at( a, sx, sz ), at( b, tx, tz ) ], [ at( a, tx, tz ), at( b, sx, sz ) ], [ at( b, sx, sz ), at( b, tx, tz ) ] );

		}

	}

	kit.rods( mat, edges, corner );
	kit.rods( mat, braces, brace );

}

const BUILDERS = {

	// 330 m: four lattice legs 125 m apart meeting at the first floor (57 m), the second floor at
	// 115 m, one tapering shaft to the top floor (276 m) and the mast; arches between the legs.
	'eiffel-tower'( kit ) {

		const outer = [ [ 0, 62.5 ], [ 57, 37 ], [ 115, 20.5 ], [ 180, 11.5 ], [ 276, 5 ], [ 290, 3.5 ] ];
		const inner = [ [ 0, 40 ], [ 57, 23 ] ];
		for ( const [ sx, sz ] of [ [ 1, 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 1, - 1 ] ] ) {

			// A leg: its own lattice box from the ground to the first floor, leaning in.
			const mid = y => ( table( outer, y ) + table( inner, y ) ) / 2, size = y => ( table( outer, y ) - table( inner, y ) ) / 2;
			const leg = [];
			for ( let y = 0; y <= 57.01; y += 9.5 ) leg.push( y );
			const at = ( y, a, b ) => v( sx * ( mid( y ) + a * size( y ) ), y, sz * ( mid( y ) + b * size( y ) ) );
			const corners = [ [ 1, 1 ], [ - 1, 1 ], [ - 1, - 1 ], [ 1, - 1 ] ];
			const edges = [], braces = [];
			for ( let i = 1; i < leg.length; i ++ ) for ( let k = 0; k < 4; k ++ ) {

				const [ a, b ] = corners[ k ], [ c, d ] = corners[ ( k + 1 ) % 4 ];
				edges.push( [ at( leg[ i - 1 ], a, b ), at( leg[ i ], a, b ) ] );
				braces.push( [ at( leg[ i - 1 ], a, b ), at( leg[ i ], c, d ) ], [ at( leg[ i - 1 ], c, d ), at( leg[ i ], a, b ) ] );

			}

			kit.rods( 'iron', edges, 1.1 );
			kit.rods( 'iron', braces, 0.35 );
			kit.box( 'stone', 26, 4, 26, sx * mid( 0 ), - 2, sz * mid( 0 ) );

		}

		// The arches under the first floor, one to a side.
		for ( let side = 0; side < 4; side ++ ) {

			const turn = side * Math.PI / 2, points = [];
			for ( let t = - 1; t <= 1.001; t += 0.1 ) points.push( v( t * 36, 39 - t * t * 27, 39 ).applyAxisAngle( v( 0, 1, 0 ), turn ) );
			kit.add( 'iron', new TubeGeometry( new CatmullRomCurve3( points ), 24, 1.1, 5 ) );

		}

		const half = y => table( outer, y );
		lattice( kit, 'iron', half, 57, 276, 11, 1.2, 0.3 );
		// The floors: the first and second a square deck with a rim, the top a small glazed room.
		kit.box( 'iron', 78, 5, 78, 0, 55, 0 );
		kit.box( 'iron', 44, 3.5, 44, 0, 114, 0 );
		kit.box( 'iron', 14, 8, 14, 0, 274, 0 );
		kit.column( 'iron', 3.2, 0.5, 282, 312, 8 );
		kit.column( 'white', 0.9, 0.3, 312, 330, 6 );

	},

	// 50 m high, 45 wide, 22 deep: the great vault (14.6 m wide) through its front, a small one
	// through each side, and the attic on top. The great vault can be driven through.
	'arc-de-triomphe'( kit ) {

		const W = 45, D = 22, pier = ( W - 14.6 ) / 2, side = ( D - 8.4 ) / 2;
		for ( const s of [ 1, - 1 ] ) {

			// A pier: split by its side arch (8.4 m wide, 18.7 m high) below, whole above.
			const z = s * ( 14.6 / 2 + pier / 2 );
			for ( const t of [ 1, - 1 ] ) kit.box( 'stone', side, 18.7, pier, t * ( 4.2 + side / 2 ), 0, z );
			kit.box( 'stone', D, 29 - 18.7, pier, 0, 18.7, z );

		}

		// Over the great vault: its round top, then the attic and the cornice.
		for ( let k = 0; k < 8; k ++ ) {

			const a0 = Math.PI * k / 8, a1 = Math.PI * ( k + 1 ) / 8, r = 7.3;
			const y = 21.7 + Math.sin( ( a0 + a1 ) / 2 ) * r, z = Math.cos( ( a0 + a1 ) / 2 ) * r;
			kit.box( 'stone', D, 29 - y, Math.abs( Math.cos( a0 ) - Math.cos( a1 ) ) * r + 0.2, 0, y, z );

		}

		kit.box( 'stone', D + 1.2, 3, W + 1.2, 0, 29, 0 );
		kit.box( 'stone', D, 15, W, 0, 32, 0 );
		kit.box( 'stone', D + 1.6, 1.6, W + 1.6, 0, 47, 0 );
		kit.box( 'stone', D, 1.4, W, 0, 48.6, 0 );

	},

	// 93 m to the torch: an eleven-pointed star fort, a granite pedestal and the copper figure
	// holding up her torch in her right hand, the tablet in her left.
	'statue-of-liberty'( kit ) {

		const star = new Shape();
		for ( let k = 0; k < 22; k ++ ) {

			const a = Math.PI * 2 * k / 22, r = k % 2 ? 31 : 46;
			k ? star.lineTo( Math.cos( a ) * r, Math.sin( a ) * r ) : star.moveTo( Math.cos( a ) * r, Math.sin( a ) * r );

		}

		kit.add( 'granite', new ExtrudeGeometry( star, { depth: 9, bevelEnabled: false } ), new Matrix4().makeRotationX( - Math.PI / 2 ) );
		kit.add( 'granite', new CylinderGeometry( 13, 16, 27, 4 ), new Matrix4().makeRotationY( Math.PI / 4 ).setPosition( 0, 22.5, 0 ) );
		kit.add( 'granite', new CylinderGeometry( 11.5, 13, 11, 4 ), new Matrix4().makeRotationY( Math.PI / 4 ).setPosition( 0, 41.5, 0 ) );
		kit.add( 'granite', new CylinderGeometry( 12.5, 11.5, 2, 4 ), new Matrix4().makeRotationY( Math.PI / 4 ).setPosition( 0, 48, 0 ) );
		const base = 49;
		// The robe, wider at the hem, to the shoulders.
		const robe = [ [ 7.2, 0 ], [ 6.4, 6 ], [ 5.4, 14 ], [ 5.1, 20 ], [ 5.6, 25 ], [ 4.8, 27.5 ], [ 1.8, 29 ], [ 0.1, 29.2 ] ].map( ( [ r, y ] ) => new Vector2( r, y ) );
		kit.add( 'copper', new LatheGeometry( robe, 14 ), new Matrix4().makeTranslation( 0, base, 0 ) );
		kit.add( 'copper', new CylinderGeometry( 1.4, 1.6, 2.4, 8 ), new Matrix4().makeTranslation( 0, base + 30, 0 ) );
		kit.add( 'copper', new SphereGeometry( 2.4, 10, 8 ), new Matrix4().makeTranslation( 0.3, base + 32.6, 0 ) );
		// The crown's seven rays.
		for ( let k = 0; k < 7; k ++ ) {

			const a = - Math.PI / 2 + Math.PI * ( k + 0.5 ) / 7, dir = v( Math.cos( a ), 0.35, Math.sin( a ) ).normalize();
			const m = new Matrix4().makeRotationFromQuaternion( new Quaternion().setFromUnitVectors( v( 0, 1, 0 ), dir ) );
			m.setPosition( 0.3 + dir.x * 3.4, base + 33.6 + dir.y * 3.4, dir.z * 3.4 );
			kit.add( 'copper', new ConeGeometry( 0.45, 3.4, 5 ), m );

		}

		// The raised right arm (her right: +z), the torch and its flame.
		const shoulder = v( 0, base + 26.5, 3.8 ), hand = v( 0.6, base + 38.5, 5.4 );
		kit.rods( 'copper', [ [ shoulder, hand ] ], 1.1 );
		kit.add( 'copper', new CylinderGeometry( 1.3, 0.7, 3.2, 8 ), new Matrix4().makeTranslation( hand.x, hand.y + 1.6, hand.z ) );
		kit.add( 'gold', new ConeGeometry( 1.2, 3, 8 ), new Matrix4().makeTranslation( hand.x, hand.y + 4.6, hand.z ) );
		// The tablet against her left side.
		kit.add( 'copper', new BoxGeometry( 1.6, 7, 4.2 ), new Matrix4().makeRotationX( - 0.25 ).setPosition( 2.2, base + 20, - 5 ) );
		kit.rods( 'copper', [ [ v( 0, base + 26, - 3.9 ), v( 2.4, base + 19, - 5.2 ) ] ], 0.9 );

	},

	// A wheel 120 m across on a hub 70 m up, 32 capsules round its rim, held from one side by an
	// A-frame leaning back over the bank.
	'london-eye'( kit ) {

		const hub = 70, R = 60;
		kit.add( 'white', new TorusGeometry( R, 1.3, 6, 96 ) , new Matrix4().makeTranslation( 0, hub, 0 ) );
		kit.add( 'white', new TorusGeometry( R - 5, 0.7, 5, 96 ), new Matrix4().makeTranslation( 0, hub, 0 ) );
		const spokes = [];
		for ( let k = 0; k < 64; k ++ ) {

			const a = Math.PI * 2 * k / 64;
			spokes.push( [ v( 0, hub, k % 2 ? 2.5 : - 2.5 ), v( Math.cos( a ) * R, hub + Math.sin( a ) * R, 0 ) ] );

		}

		kit.rods( 'white', spokes, 0.18 );
		for ( let k = 0; k < 32; k ++ ) {

			const a = Math.PI * 2 * k / 32, x = Math.cos( a ) * ( R + 1 ), y = hub + Math.sin( a ) * ( R + 1 );
			kit.add( 'glass', new SphereGeometry( 2.6, 10, 6 ), new Matrix4().makeScale( 1.4, 1, 1 ).setPosition( x, y, 0 ) );

		}

		kit.add( 'white', new CylinderGeometry( 3, 3, 10, 12 ), new Matrix4().makeRotationX( Math.PI / 2 ).setPosition( 0, hub, 3 ) );
		kit.rods( 'white', [ [ v( - 25, 0, 45 ), v( 0, hub, 6 ) ], [ v( 25, 0, 45 ), v( 0, hub, 6 ) ], [ v( - 16, 25, 29 ), v( 16, 25, 29 ) ] ], 1.6 );
		kit.box( 'concrete', 60, 1.5, 8, 0, 0, 45 );

	},

	// 184 m: three pairs of legs pinched at the waist, the core, the saucer of a top house with
	// its gold roof, and the spire.
	'space-needle'( kit ) {

		const legs = [];
		for ( let k = 0; k < 3; k ++ ) for ( const off of [ - 0.16, 0.16 ] ) {

			const a = Math.PI * 2 * k / 3 + off, b = Math.PI * 2 * k / 3 - off * 0.3;
			const p = ( r, y, ang ) => v( Math.cos( ang ) * r, y, Math.sin( ang ) * r );
			legs.push( [ p( 19, 0, a ), p( 6.5, 60, b ) ], [ p( 6.5, 60, b ), p( 12, 148, a ) ] );

		}

		kit.rods( 'white', legs, 0.9 );
		kit.column( 'concrete', 4, 4, 0, 158, 10 );
		kit.column( 'white', 7, 7, 0, 4, 16 );
		kit.column( 'white', 6, 11, 100, 103, 16 );
		kit.add( 'white', new LatheGeometry( [ [ 0, 0 ], [ 14, 0 ], [ 21, 6 ], [ 21.5, 9 ], [ 20, 12 ], [ 0.1, 12 ] ].map( ( [ r, y ] ) => new Vector2( r, y ) ), 24 ), new Matrix4().makeTranslation( 0, 146, 0 ) );
		kit.add( 'glass', new CylinderGeometry( 20.2, 21.2, 3, 24, 1, true ), new Matrix4().makeTranslation( 0, 153.5, 0 ) );
		kit.add( 'orange', new ConeGeometry( 18, 8, 24 ), new Matrix4().makeTranslation( 0, 162, 0 ) );
		kit.column( 'white', 1.2, 0.2, 166, 184, 6 );

	},

	// 553 m: a three-winged concrete shaft, the main pod at 340 m, the small SkyPod at 447 m and
	// the mast.
	'cn-tower'( kit ) {

		kit.column( 'concrete', 9, 4.5, 0, 450, 6 );
		for ( let k = 0; k < 3; k ++ ) {

			const turn = Math.PI * 2 * k / 3 + Math.PI / 6;
			const fin = new Shape();
			fin.moveTo( 0, 0 ); fin.lineTo( 24, 0 ); fin.lineTo( 10, 120 ); fin.lineTo( 6, 335 ); fin.lineTo( 0, 335 ); fin.lineTo( 0, 0 );
			kit.add( 'concrete', new ExtrudeGeometry( fin, { depth: 5, bevelEnabled: false } ), new Matrix4().makeRotationY( turn ).multiply( new Matrix4().makeTranslation( 0, 0, - 2.5 ) ) );

		}

		kit.add( 'dark', new LatheGeometry( [ [ 0, 0 ], [ 12, 0 ], [ 22, 5 ], [ 22, 18 ], [ 17, 24 ], [ 0.1, 24 ] ].map( ( [ r, y ] ) => new Vector2( r, y ) ), 24 ), new Matrix4().makeTranslation( 0, 330, 0 ) );
		kit.add( 'glass', new CylinderGeometry( 22.4, 22.4, 8, 24, 1, true ), new Matrix4().makeTranslation( 0, 345, 0 ) );
		kit.column( 'dark', 7, 7, 444, 452, 16 );
		kit.column( 'dark', 4, 2.5, 452, 458, 8 );
		kit.column( 'white', 2.5, 0.4, 458, 553, 6 );

	},

	// The amphitheatre, 189 by 156 m: its outer wall four tiers high (48 m) on the north side and
	// broken down to the second tier on the south, the seating stepping down to the arena.
	'colosseum'( kit ) {

		const A = 94.5, B = 78, ARENA = [ 43.5, 27.5 ];
		const ellipse = ( a, b, hole ) => {

			const s = new Shape();
			for ( let k = 0; k <= 64; k ++ ) { const t = Math.PI * 2 * k / 64; k ? s.lineTo( Math.cos( t ) * a, Math.sin( t ) * b ) : s.moveTo( a, 0 ); }
			if ( hole ) { const h = new Shape(); for ( let k = 0; k <= 64; k ++ ) { const t = - Math.PI * 2 * k / 64; k ? h.lineTo( Math.cos( t ) * hole[ 0 ], Math.sin( t ) * hole[ 1 ] ) : h.moveTo( hole[ 0 ], 0 ); } s.holes.push( h ); }
			return s;

		};
		const ring = ( a, b, w, high, mat = 'travertine' ) => kit.add( mat, new ExtrudeGeometry( ellipse( a, b, [ a - w, b - w ] ), { depth: high, bevelEnabled: false, curveSegments: 4 } ), new Matrix4().makeRotationX( - Math.PI / 2 ) );
		ring( A - 10, B - 10, 12, 33 );
		ring( A - 22, B - 22, 14, 24 );
		ring( A - 36, B - 36, 14.5 - 0.1, 13 );
		// The outer wall: whole (48 m) on its northern half, the second tier's top (33 m) on the south.
		for ( let k = 0; k < 80; k ++ ) {

			const t0 = Math.PI * 2 * k / 80, t1 = Math.PI * 2 * ( k + 1 ) / 80, tm = ( t0 + t1 ) / 2;
			const p0 = v( Math.cos( t0 ) * A, 0, Math.sin( t0 ) * B ), p1 = v( Math.cos( t1 ) * A, 0, Math.sin( t1 ) * B );
			const length = p0.distanceTo( p1 ), turn = - Math.atan2( p1.z - p0.z, p1.x - p0.x );
			const high = Math.sin( tm ) < - 0.15 ? 48 : 33;
			const mid = p0.clone().add( p1 ).multiplyScalar( 0.5 );
			kit.add( 'travertine', new BoxGeometry( length + 0.4, high, 2.6 ), new Matrix4().makeRotationY( turn ).setPosition( mid.x, high / 2, mid.z ) );
			// Its arches, one to a bay on each of the first three tiers: dark openings just proud of the wall.
			const out = v( Math.cos( tm ) / A, 0, Math.sin( tm ) / B ).normalize().multiplyScalar( 1.35 );
			for ( const [ y, h ] of [ [ 1.5, 7.2 ], [ 12.5, 6.4 ], [ 23.5, 6.4 ] ] ) kit.add( 'shadow', new BoxGeometry( length * 0.55, h, 0.2 ), new Matrix4().makeRotationY( turn ).setPosition( mid.x + out.x, y + h / 2, mid.z + out.z ) );

		}

		kit.add( 'granite', new ExtrudeGeometry( ellipse( ARENA[ 0 ], ARENA[ 1 ] ), { depth: 0.3, bevelEnabled: false } ), new Matrix4().makeRotationX( - Math.PI / 2 ) );

	},

	// 56 m of white marble, eight round tiers of arcades, leaning about 4 degrees to the south.
	'leaning-tower'( kit ) {

		kit.column( 'marble', 7.8, 7.5, 0, 50, 24 );
		for ( let k = 0; k < 8; k ++ ) kit.column( 'marble', 8.4, 8.4, 6 + k * 5.8, 6.8 + k * 5.8, 24 );
		kit.column( 'marble', 5.4, 5.2, 50, 56, 18 );

	},

	// 192 m high and 192 m across its feet: a stainless steel catenary of triangular section, 16.5 m
	// a side at the ground, 5.2 m at the top.
	'gateway-arch'( kit ) {

		const points = [];
		const a = 39.2, b = 39;
		for ( let k = 0; k <= 60; k ++ ) { const x = - 96 + 192 * k / 60; points.push( [ x, 192 - a * ( Math.cosh( x / b ) - 1 ) ] ); }
		const position = [];
		for ( let k = 0; k < points.length - 1; k ++ ) {

			const frame = i => {

				const [ x, y ] = points[ i ], [ x0, y0 ] = points[ Math.max( 0, i - 1 ) ], [ x1, y1 ] = points[ Math.min( points.length - 1, i + 1 ) ];
				const tx = x1 - x0, ty = y1 - y0, l = Math.hypot( tx, ty ), nx = - ty / l, ny = tx / l;
				const s = 16.5 - 11.3 * ( y / 192 ), r = s / Math.sqrt( 3 );
				// A triangle in the plane across the arch: one corner out (+x), two in toward its face.
				return [ 0, 1, 2 ].map( c => { const ang = Math.PI * 2 * c / 3; return [ ( x + nx * Math.cos( ang ) * r ), y + ny * Math.cos( ang ) * r, Math.sin( ang ) * r ]; } );

			};
			const p = frame( k ), q = frame( k + 1 );
			for ( let c = 0; c < 3; c ++ ) {

				const d = ( c + 1 ) % 3;
				position.push( ...p[ c ], ...q[ c ], ...q[ d ], ...p[ c ], ...q[ d ], ...p[ d ] );

			}

		}

		const g = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		g.computeVertexNormals();
		// Built in the x-y plane; turned so the arch spans across its front (along z).
		kit.add( 'steel', g, new Matrix4().makeRotationY( Math.PI / 2 ) );

	},

	// 30 m of statue with its arms out 28 m, on an 8 m pedestal on the mountain's top.
	'christ-the-redeemer'( kit ) {

		kit.box( 'soapstone', 9, 8, 9, 0, 0, 0 );
		kit.box( 'soapstone', 11, 1, 11, 0, 8, 0 );
		kit.add( 'soapstone', new LatheGeometry( [ [ 3.6, 0 ], [ 3.2, 8 ], [ 2.8, 15 ], [ 3, 19 ], [ 3.2, 21 ], [ 1.6, 22.5 ], [ 0.1, 22.6 ] ].map( ( [ r, y ] ) => new Vector2( r, y ) ), 12 ), new Matrix4().makeTranslation( 0, 9, 0 ) );
		kit.box( 'soapstone', 2.4, 2.2, 28, 0, 9 + 18.5, 0 );
		kit.add( 'soapstone', new SphereGeometry( 1.7, 10, 8 ), new Matrix4().makeTranslation( 0.2, 9 + 24.4, 0 ) );

	},

	// Times Square's glowing red steps over the ticket booth, facing down Broadway (+x).
	'red-steps'( kit ) {

		const steps = 27, high = 4.9, long = 13, wide = 11;
		for ( let i = 0; i < steps; i ++ ) {

			const top = ( i + 1 ) * high / steps;
			kit.box( 'red', long / steps, top, wide, long / 2 - ( i + 0.5 ) * long / steps, 0, 0 );

		}

		kit.box( 'red', 3, high, wide, - long / 2 - 1.5, 0, 0 );
		for ( const side of [ - 1, 1 ] ) for ( let i = 0; i <= 6; i ++ ) kit.box( 'glass', 0.08, i * high / 6 + 1.1, 0.08, long / 2 - i * long / 6, 0, side * ( wide / 2 + 0.1 ) );

	},

};

// The ones with a file of their own.
const APART = { 'wonder-wheel': wonderWheel, 'parachute-jump': parachuteJump };

// The landmark's group, or null for one this file doesn't know.
export function buildIcon( id ) {

	if ( APART[ id ] ) return APART[ id ]();
	const build = BUILDERS[ id ];
	if ( ! build ) return null;
	const kit = new Kit();
	build( kit );
	return kit.group( id );

}

export const ICON_IDS = [ ...Object.keys( BUILDERS ), ...Object.keys( APART ) ];
