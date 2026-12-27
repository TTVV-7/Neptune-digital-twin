// The farms round the ride (farm-plan.js): vine rows, orchard trees, glasshouses, paddies and each crop in its rows.
// Only what's near is made, a square of 96 m at a time and one a frame, and let go of again behind: further off a farm
// is its ground's colour (build.js). Each shape is set out many times over (one instanced mesh a shape and square), so it
// costs little to hold, a phone too. Nothing here is solid: a crop's driven through. They're drawn
// by crop-art.js and farm-art.js, once their pictures are here; the shapes below are for till then, or if those can't be had.
import { BoxGeometry, BufferAttribute, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Object3D, OctahedronGeometry, PlaneGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BESIDE, cropArt, cropColour, cropKind, cropSense, cropShape, loadCrops } from './crop-art.js';
import { farmKind, farmShape } from './farm-art.js';
import { FARMS, cellAt, rowsIn, sownAt } from './farm-plan.js';

const SIDE = 96;
// How far off (m) a square of farm is set out, and how much further it's kept.
const RANGE = { small: 170, large: 280 }, KEEP = 60;
// Within this the shapes are the full ones, past it plain ones of a few triangles (a farm in view is thousands of them).
const FINE = { small: 45, large: 85 };

// A part of a shape, one colour, put in its place.
function part( geometry, colour, x = 0, y = 0, z = 0, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0 } = {} ) {

	const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
	g.deleteAttribute( 'uv' );
	g.scale( sx, sy, sz );
	g.rotateX( rx ); g.rotateZ( rz ); g.rotateY( ry );
	g.translate( x, y, z );
	const c = new Color( colour ), list = new Float32Array( g.attributes.position.count * 3 );
	for ( let i = 0; i < list.length; i += 3 ) list.set( [ c.r, c.g, c.b ], i );
	g.setAttribute( 'color', new BufferAttribute( list, 3 ) );
	return g;

}

const box = new BoxGeometry( 1, 1, 1 ), ball = new IcosahedronGeometry( 1, 0 ), gem = new OctahedronGeometry( 1, 0 ), post = new CylinderGeometry( 0.5, 0.5, 1, 5, 1, true ), spike = new ConeGeometry( 1, 1, 4, 1, true ), flat = new PlaneGeometry( 1, 1 );
const TRUNK = 0x6b4f36, WOOD = 0x8a7358, EARTH = 0x857052;
const shade = ( hex, by ) => new Color( hex ).multiplyScalar( by ).getHex();

// Each shape, built along +x (a row's way) with its foot on the ground, `long` metres of it.
const SHAPES = {
	// A vine row: two posts, the trunks, and its leaves clipped to a wall.
	vine( { tint, step } ) {

		const parts = [ part( box, WOOD, - step / 2 + 0.1, 0.62, 0, { sx: 0.1, sy: 1.25, sz: 0.1 } ) ];
		for ( let i = 0; i < 3; i ++ ) {

			const x = - step / 2 + ( i + 0.5 ) * step / 3;
			parts.push( part( box, TRUNK, x, 0.3, 0, { sx: 0.08, sy: 0.6, sz: 0.08 } ) );
			parts.push( part( gem, shade( tint, [ 1, 0.86, 1.12 ][ i ] ), x, 0.92, 0, { sx: step / 4.4, sy: 0.48, sz: 0.38, ry: i * 0.4 } ) );

		}

		return parts;

	},
	// A fruit tree, its fruit showing.
	tree( { tint, flower } ) {

		const parts = [ part( post, TRUNK, 0, 0.6, 0, { sx: 0.24, sy: 1.2, sz: 0.24 } ),
			part( ball, shade( tint, 0.9 ), - 0.4, 1.85, 0.25, { sx: 1.15, sy: 0.9, sz: 1.1, ry: 0.5 } ), part( ball, tint, 0.45, 2.05, - 0.3, { sx: 1.1, sy: 0.95, sz: 1.15, ry: 2 } ), part( ball, shade( tint, 1.18 ), 0, 2.55, 0.1, { sx: 0.95, sy: 0.75, sz: 0.95, rx: 0.4 } ) ];
		if ( flower ) for ( let i = 0; i < 11; i ++ ) {

			const a = i * 2.4, up = 1.45 + ( i % 4 ) * 0.34, out = up > 2.2 ? 1.05 : 1.34;
			parts.push( part( gem, flower, Math.cos( a ) * out, up, Math.sin( a ) * out, { sx: 0.17, sy: 0.17, sz: 0.17 } ) );

		}

		return parts;

	},
	palm( { tint } ) {

		const parts = [ part( post, 0x7d6a4e, 0, 2.3, 0, { sx: 0.42, sy: 4.6, sz: 0.42 } ) ];
		for ( let i = 0; i < 7; i ++ ) { const a = i * Math.PI * 2 / 7; parts.push( part( ball, shade( tint, i % 2 ? 1.1 : 0.9 ), Math.cos( a ) * 1.3, 4.65, Math.sin( a ) * 1.3, { sx: 1.55, sy: 0.14, sz: 0.34, rz: - 0.32, ry: - a } ) ); }
		return parts;

	},
	banana( { tint } ) {

		const parts = [ part( post, 0x7f8a4a, 0, 0.9, 0, { sx: 0.22, sy: 1.8, sz: 0.22 } ) ];
		for ( let i = 0; i < 5; i ++ ) { const a = i * Math.PI * 2 / 5 + 0.3; parts.push( part( ball, shade( tint, i % 2 ? 1.12 : 0.92 ), Math.cos( a ) * 0.75, 2.1, Math.sin( a ) * 0.75, { sx: 0.95, sy: 0.07, sz: 0.34, rz: 0.42, ry: - a } ) ); }
		return parts;

	},
	// A glasshouse: walls, a rounded roof and its ribs.
	house( { step } ) {

		const long = step, wide = 7.4;
		const roof = new CylinderGeometry( 1, 1, 1, 10, 1, true, 0, Math.PI );
		const parts = [
			part( roof, 0xdfe9e8, 0, 2.2, 0, { sx: 1.5, sy: long, sz: wide / 2, rz: Math.PI / 2 } ),
			...[ - 1, 1 ].map( s => part( box, 0xc9d8d8, 0, 1.1, s * wide / 2, { sx: long, sy: 2.2, sz: 0.08 } ) ),
			...[ - 1, 0 ].map( s => part( new CylinderGeometry( 1, 1, 1, 10, 1, true, 0, Math.PI ), 0x8fa0a2, s * long / 2 + 0.06, 2.22, 0, { sx: 1.54, sy: 0.14, sz: wide / 2 + 0.05, rz: Math.PI / 2 } ) ),
			...[ - 1, 1 ].map( s => part( box, 0x8fa0a2, - long / 2 + 0.06, 1.1, s * wide / 2, { sx: 0.14, sy: 2.2, sz: 0.14 } ) ),
		];
		return parts;

	},
	// Rice in its water.
	tuft( { tint, step } ) {

		const parts = [];
		for ( let i = 0; i < 5; i ++ ) parts.push( part( spike, shade( tint, i % 2 ? 0.88 : 1.08 ), - step / 2 + ( i + 0.5 ) * step / 5, 0.24, i % 2 ? 0.1 : - 0.1, { sx: 0.2, sy: 0.48, sz: 0.2, ry: i } ) );
		return parts;

	},
	// A grain's standing row, or a flower crop's with its heads.
	crop( { tint, flower, step } ) {

		const parts = [ part( box, flower ? tint : shade( tint, 0.82 ), 0, 0.28, 0, { sx: step, sy: 0.56, sz: 1.15 } ) ];
		for ( let i = 0; i < 9; i ++ ) parts.push( part( spike, flower ?? shade( tint, i % 2 ? 1.08 : 0.95 ), - step / 2 + ( i + 0.5 ) * step / 9, 0.74, ( i % 3 - 1 ) * 0.38, { sx: 0.34, sy: 0.42, sz: 0.34, ry: i } ) );
		return parts;

	},
	furrow( { tint, step } ) {

		return [ part( box, EARTH, 0, 0.03, 0, { sx: step, sy: 0.08, sz: 0.6 } ), ...Array.from( { length: 11 }, ( _, i ) => part( spike, shade( tint, i % 3 ? 1 : 1.15 ), - step / 2 + ( i + 0.5 ) * step / 11, 0.18, ( i % 2 - 0.5 ) * 0.2, { sx: 0.2, sy: 0.26, sz: 0.2, ry: i } ) ) ];

	},
	corn( { tint, flower, step } ) {

		const parts = [];
		for ( let i = 0; i < 6; i ++ ) {

			const x = - step / 2 + ( i + 0.5 ) * step / 6, tall = 1.9 + ( i * 7 % 5 ) * 0.09;
			parts.push( part( spike, shade( tint, i % 2 ? 1.1 : 0.9 ), x, tall / 2, 0, { sx: 0.34, sy: tall, sz: 0.34, ry: i } ), part( spike, flower, x, tall + 0.1, 0, { sx: 0.12, sy: 0.32, sz: 0.12 } ) );
			parts.push( part( flat, tint, x, 0.9, 0, { sx: 0.75, sy: 0.16, rz: 0.4, ry: i * 2.1 } ) );

		}

		return parts;

	},
	sunflower( { tint, flower, step } ) {

		const parts = [];
		for ( let i = 0; i < 4; i ++ ) {

			const x = - step / 2 + ( i + 0.5 ) * step / 4, tall = 1.3 + ( i % 3 ) * 0.12;
			parts.push( part( box, tint, x, tall / 2, 0, { sx: 0.07, sy: tall, sz: 0.07 } ), part( ball, tint, x, tall * 0.55, 0, { sx: 0.34, sy: 0.12, sz: 0.34, ry: i } ) );
			parts.push( part( ball, flower, x, tall + 0.08, 0, { sx: 0.1, sy: 0.27, sz: 0.27, rz: 0.3 } ), part( ball, 0x4b3118, x + 0.09, tall + 0.11, 0, { sx: 0.05, sy: 0.12, sz: 0.12, rz: 0.3 } ) );

		}

		return parts;

	},
	// Round plants.
	bush( { tint, step } ) {

		const n = Math.round( step / 1.8 ), r = 0.7;
		return Array.from( { length: n }, ( _, i ) => [ part( ball, tint, ( ( i + 0.5 ) / n - 0.5 ) * step, r * 0.62, 0, { sx: r, sy: r * 0.82, sz: r } ), part( ball, shade( tint, 1.18 ), ( ( i + 0.5 ) / n - 0.5 ) * step + r * 0.25, r * 1.05, 0, { sx: r * 0.55, sy: r * 0.45, sz: r * 0.55, ry: 1 } ) ] ).flat();

	},
	hedge( { tint, step } ) {

		return [ part( box, shade( tint, 0.85 ), 0, 0.3, 0, { sx: step, sy: 0.6, sz: 0.85 } ), part( box, tint, 0, 0.68, 0, { sx: step, sy: 0.18, sz: 0.6 } ) ];

	},
	// Hops up their strings.
	hop( { tint } ) {

		return [ part( box, WOOD, 0, 2.6, 0, { sx: 0.12, sy: 5.2, sz: 0.12 } ), part( spike, tint, 0.7, 2.2, 0, { sx: 0.55, sy: 4.4, sz: 0.55 } ), part( spike, shade( tint, 1.15 ), - 0.8, 2, 0, { sx: 0.5, sy: 4, sz: 0.5, ry: 1 } ), part( box, 0x59493a, 0, 5.15, 0, { sx: 3.4, sy: 0.04, sz: 0.04 } ) ];

	},
	// A round bale in a pasture.
	bale( { tint } ) {

		return [ part( new CylinderGeometry( 0.75, 0.75, 1.3, 10 ), tint, 0, 0.72, 0, { rx: Math.PI / 2 } ), part( new CylinderGeometry( 0.42, 0.42, 1.34, 8 ), shade( tint, 0.82 ), 0, 0.72, 0, { rx: Math.PI / 2 } ) ];

	},
	stack: ( { tint } ) => [ part( box, tint, - 0.6, 1.2, 0, { sx: 3.2, sy: 2.4, sz: 2.4 } ), part( box, shade( tint, 0.9 ), 1.8, 0.8, 0, { sx: 1.6, sy: 1.6, sz: 2.3 } ) ],
	silo() {

		return [ part( new CylinderGeometry( 2.3, 2.3, 9, 12, 1, true ), 0xc7cbcb, 0, 4.5 ), part( new SphereGeometry( 2.3, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2 ), 0x9aa3a8, 0, 9 ), ...[ 2.2, 4.6, 7 ].map( y => part( new CylinderGeometry( 2.34, 2.34, 0.14, 12, 1, true ), 0x8d9497, 0, y ) ) ];

	},
	// The water a paddy stands in, and the low bank along it.
	water( { step, gap } ) {

		return [ part( flat, 0x6d8f94, 0, 0.07, 0, { sx: step + 0.3, sy: gap, rx: - Math.PI / 2 } ) ];

	},
};

// The same things from further off: only their size and colour.
const PLAIN = {
	vine: ( { tint, step } ) => [ part( box, tint, 0, 0.82, 0, { sx: step * 0.94, sy: 0.82, sz: 0.55 } ) ],
	tree: ( { tint, flower } ) => [ part( ball, flower ? new Color( tint ).lerp( new Color( flower ), 0.14 ).getHex() : tint, 0, 1.9, 0, { sx: 1.5, sy: 1.3, sz: 1.5 } ) ],
	palm: ( { tint } ) => [ part( spike, 0x7d6a4e, 0, 2.3, 0, { sx: 0.3, sy: 4.6, sz: 0.3 } ), part( gem, tint, 0, 4.6, 0, { sx: 2.3, sy: 0.5, sz: 2.3 } ) ],
	banana: ( { tint } ) => [ part( gem, tint, 0, 1.7, 0, { sx: 1.4, sy: 1, sz: 1.4 } ) ],
	tuft: ( { tint, step } ) => [ part( box, tint, 0, 0.2, 0, { sx: step * 0.9, sy: 0.26, sz: 0.25 } ) ],
	crop: ( { tint, flower, step } ) => [ part( box, flower ?? tint, 0, 0.42, 0, { sx: step, sy: 0.82, sz: 1.2 } ) ],
	furrow: ( { tint, step } ) => [ part( box, tint, 0, 0.14, 0, { sx: step, sy: 0.24, sz: 0.7 } ) ],
	corn: ( { tint, step } ) => [ part( box, tint, 0, 0.95, 0, { sx: step, sy: 1.9, sz: 0.6 } ) ],
	sunflower: ( { tint, flower, step } ) => [ part( box, tint, 0, 0.6, 0, { sx: step, sy: 1.2, sz: 0.35 } ), part( box, flower, 0, 1.36, 0, { sx: step * 0.9, sy: 0.3, sz: 0.3 } ) ],
	bush: ( { tint, step } ) => [ part( gem, tint, 0, 0.5, 0, { sx: step / 2, sy: 0.72, sz: 0.8 } ) ],
	hop: ( { tint } ) => [ part( spike, tint, 0.7, 2.2, 0, { sx: 0.6, sy: 4.4, sz: 0.6 } ), part( spike, tint, - 0.8, 2, 0, { sx: 0.55, sy: 4, sz: 0.55 } ) ],
};

// ready( mesh ): its shaders and picture made before it's drawn (a promise); crops(): crop-art.js's picture and plants.
export function createFarms( { scene, small = false, squares, heightIn, clear, ready = async () => {}, crops = loadCrops } ) {

	const group = new Group();
	group.name = 'farms';
	scene.add( group );
	const material = new MeshLambertMaterial( { vertexColors: true, side: DoubleSide } );
	const shapes = new Map(), made = new Map(), dummy = new Object3D(), white = new Color( 0xffffff );
	const range = small ? RANGE.small : RANGE.large, fine = small ? FINE.small : FINE.large, loose = small ? 1.3 : 1;
	// (What draws them, a sheet of pictures at a time, once a farm on it is near; and the plants right by the camera, a mesh a kind.)
	const arts = new Map(), sense = cropSense(), beside = new Map(), known = new Map();
	let gone = false, town = null;
	// How a named shape of a kind of farm is drawn, or null: the plain shapes'.
	const kindOf = ( name, id ) => {

		const key = `${ name }:${ id }`;
		if ( ! known.has( key ) ) known.set( key, ( FARMS[ id ]?.shape === name && cropKind( FARMS[ id ] ) ) || farmKind( FARMS[ id ], name ) );
		return known.get( key );

	};
	const grown = id => !! FARMS[ id ] && !! kindOf( FARMS[ id ].shape, id );
	const artOf = kind => kind && arts.get( kind.sheet ?? 'crops' )?.art;
	const drawnShape = ( name, id, level ) => {

		const key = `art:${ name }:${ id }:${ level }`, kind = kindOf( name, id ), size = { step: FARMS[ id ].step, gap: FARMS[ id ].gap * loose };
		if ( ! shapes.has( key ) ) shapes.set( key, kind.sheet ? farmShape( kind, size, level, small ) : cropShape( kind, size, level, artOf( kind ).plants, small ) );
		return shapes.get( key );

	};
	const nearOf = kind => kind ? kind.beside ?? BESIDE : 0;

	const besideOf = ( name, id ) => {

		const key = `${ name }:${ id }`;
		if ( beside.has( key ) ) return beside.get( key );
		const { step, gap } = FARMS[ id ], kind = kindOf( name, id ), most = Math.ceil( Math.PI * ( nearOf( kind ) + 2 ) ** 2 / ( step * gap * loose ) ) + 12;
		const mesh = new InstancedMesh( drawnShape( name, id, 'beside' ), artOf( kind ).material, most );
		mesh.setColorAt( 0, white );
		mesh.count = 0;
		mesh.frustumCulled = false;
		mesh.matrixAutoUpdate = false;
		// (A tree by you throws its shade; the crops lie too close for theirs to tell.)
		mesh.castShadow = !! kind.tree && ! small;
		mesh.name = `farm ${ FARMS[ id ].id } beside`;
		group.add( mesh );
		beside.set( key, mesh );
		return mesh;

	};

	function wantArt( kind ) {

		const sheet = kind.sheet ?? 'crops';
		if ( arts.has( sheet ) ) return;
		const own = { art: null };
		arts.set( sheet, own );
		crops( sheet ).then( async got => {

			if ( ! got || gone ) return;
			const art = cropArt( got, sense ), sample = new InstancedMesh( kind.sheet ? farmShape( kind, { step: 1, gap: 1 }, 'far' ) : cropShape( kind, { step: 1, gap: 1 }, 'far' ), art.material, 1 );
			sample.setColorAt( 0, white );
			sample.castShadow = sheet === 'farm-trees' && ! small;
			try { await ready( sample ); } catch { /* drawn all the same */ }
			sample.geometry.dispose();
			sample.dispose();
			if ( gone ) return art.material.dispose();
			own.art = art;
			// (What stands in the plain shapes is set out again, a square a frame.)
			for ( const [ key, chunk ] of [ ...made ] ) if ( chunk.group?.children.some( ( { userData: { name, id } } ) => { const its = kindOf( name, id ); return its && ( its.sheet ?? 'crops' ) === sheet; } ) ) drop( key );

		} );

	}

	const shapeOf = ( name, id, near ) => {

		if ( artOf( kindOf( name, id ) ) ) return drawnShape( name, id, near ? 'near' : 'far' );

		const plain = ! near && PLAIN[ name ], key = `${ name }:${ id }${ plain ? ':far' : '' }`;
		if ( ! shapes.has( key ) ) shapes.set( key, mergeGeometries( ( plain || SHAPES[ name ] )( { ...FARMS[ id ], gap: FARMS[ id ].gap * loose } ) ) );
		return shapes.get( key );

	};

	function make( square, i, j ) {

		const { ground, dx = 0, dy = 0 } = square;
		const lists = new Map();
		const add = ( name, id, item ) => { const key = `${ name }:${ id }`; if ( ! lists.has( key ) ) lists.set( key, { name, id, items: [] } ); lists.get( key ).items.push( item ); };
		for ( const item of rowsIn( ground, [ i * SIDE, j * SIDE, ( i + 1 ) * SIDE, ( j + 1 ) * SIDE ], { loose } ) ) {

			const type = FARMS[ item.farm ];
			const reach = type.shape === 'house' ? 5 : type.shape === 'yard' ? 4 : /^(tree|palm|banana|bale)$/.test( type.shape ) ? Math.min( 2.5, type.step / 2 ) : kindOf( type.shape, item.farm ) ? Math.hypot( type.step, type.gap * loose ) / 2 : Math.min( 2.5, type.step / 2 );
			if ( ! clear( item.e + dx, item.n + dy, reach ) ) continue;
			if ( type.shape === 'yard' ) { const what = item.roll < 0.35 ? 'silo' : item.roll < 0.6 ? 'stack' : 'bale'; add( what, what === 'silo' ? item.farm : 2, item ); }
			else add( type.shape, item.farm, item );
			if ( type.shape === 'tuft' ) add( 'water', item.farm, item );

		}

		if ( ! lists.size ) return null;
		const chunk = new Group();
		for ( const { name, id, items } of lists.values() ) {

			const type = FARMS[ id ], kind = kindOf( name, id ), drawn = artOf( kind ), mesh = new InstancedMesh( shapeOf( name, id, false ), drawn ? drawn.material : material, items.length );
			if ( kind ) wantArt( kind );
			mesh.userData = { name, id, near: false };
			// (Plants differ a little; a row of the same thing doesn't.)
			const grows = /^(tree|palm|banana|bale)$/.test( name );
			for ( let k = 0; k < items.length; k ++ ) {

				const { e, n, angle, across, roll } = items[ k ];
				const y = heightIn( ground, e, n );
				dummy.position.set( - ( e + dx ), y, n + dy );
				// (The world's x runs west: a row's way is mirrored, and tips with the slope it runs up.)
				const half = items[ k ].along / 2, c = Math.cos( angle ), s = Math.sin( angle );
				const rise = grows || name === 'silo' || name === 'stack' ? 0 : Math.atan2( heightIn( ground, e + c * half, n + s * half ) - heightIn( ground, e - c * half, n - s * half ), half * 2 );
				dummy.rotation.set( 0, Math.atan2( - s, - c ), rise, 'YZX' );
				if ( grows ) dummy.rotation.y += roll * 6.28;
				dummy.scale.setScalar( grows ? 0.82 + roll * 0.34 : 1 );
				dummy.updateMatrix();
				mesh.setMatrixAt( k, dummy.matrix );
				if ( drawn ) {

					// (A flower farm's rows are each one colour, a band of several rows at a time.)
					mesh.setColorAt( k, cropColour( type.bands ? type.bands[ ( ( Math.floor( across / 4 ) % type.bands.length ) + type.bands.length ) % type.bands.length ] : kind.tint, kind.still ? 0.5 + ( roll - 0.5 ) * 0.4 : roll ) );
					continue;

				}

				const bright = 0.9 + roll * 0.2;
				mesh.setColorAt( k, type.bands && name === 'crop' ? white : new Color( bright, bright, bright ) );
				if ( type.bands && name === 'crop' ) mesh.setColorAt( k, new Color( type.bands[ ( ( Math.floor( across / 4 ) % type.bands.length ) + type.bands.length ) % type.bands.length ] ) );

			}

			mesh.matrixAutoUpdate = false;
			mesh.computeBoundingSphere();
			mesh.name = `farm ${ name }`;
			chunk.add( mesh );

		}

		group.add( chunk );
		return chunk;

	}

	// The crop round the camera and the car: laid down where that goes, and stood plant by plant right by the camera.
	const at4 = new Matrix4(), tone = new Color();
	function tend( e, n, high, way, ride ) {

		const { trodden } = sense, eye = sense.eye.value, by = sense.ride.value, low = high < 20;
		eye.set( - e, n, low ? 1 : 0, high );
		by.z = 0;
		if ( ride ) {

			const h = ride.heading * Math.PI / 180;
			// (Only a camera low behind it; and only a crop is laid down.)
			if ( Math.hypot( ride.east - e, ride.north - n ) < 14 ) by.set( - ride.east, ride.north, 1, 0 );
			if ( grown( api.at( ride.east, ride.north ) ) ) trodden.press( - ride.east, ride.north, - Math.sin( h ), Math.cos( h ), ride.wide, ride.long );

		}

		eye.w += heightNow( e, n );
		trodden.update( - e, n );
		for ( const mesh of beside.values() ) mesh.count = 0;
		if ( low ) for ( const chunk of made.values() ) {

			if ( ! chunk.group ) continue;
			const off = Math.max( Math.abs( e - chunk.x ), Math.abs( n - chunk.y ) ) - SIDE / 2 - 3;
			for ( const from of chunk.group.children ) {

				const { name, id } = from.userData, kind = kindOf( name, id ), radius = nearOf( kind );
				if ( ! radius || off > radius || ! artOf( kind ) ) continue;
				const to = besideOf( name, id ), behind = kind.tree ? - 9 : - 3.5, close = ( kind.close ?? 0 ) ** 2, list = from.instanceMatrix.array, room = to.instanceMatrix.count;
				for ( let k = 0; k < from.count && to.count < room; k ++ ) {

					const x = list[ k * 16 + 12 ] + e, z = list[ k * 16 + 14 ] - n;
					if ( x * x + z * z >= radius * radius || x * x + z * z < close || way && x * way[ 0 ] + z * way[ 1 ] < behind ) continue;
					from.getMatrixAt( k, at4 );
					from.getColorAt( k, tone );
					to.setMatrixAt( to.count, at4 );
					to.setColorAt( to.count ++, tone );

				}

			}

		}

		for ( const mesh of beside.values() ) {

			mesh.visible = mesh.count > 0;
			if ( ! mesh.count ) continue;
			for ( const [ list, wide ] of [ [ mesh.instanceMatrix, 16 ], [ mesh.instanceColor, 3 ] ] ) { list.clearUpdateRanges(); list.addUpdateRange( 0, mesh.count * wide ); list.needsUpdate = true; }

		}

	}

	// The ground's height at a spot, whichever square it's on.
	function heightNow( e, n ) {

		for ( const { ground, dx = 0, dy = 0 } of squares() ) if ( cellAt( ground, e - dx, n - dy ) >= 0 ) return heightIn( ground, e - dx, n - dy );
		return 0;

	}

	const drop = key => {

		const chunk = made.get( key )?.group;
		if ( chunk ) { chunk.removeFromParent(); for ( const mesh of chunk.children ) mesh.dispose(); }
		made.delete( key );

	};

	const api = {
		group,
		// e, n: where the camera is, on the ride's own ground. One square made a call at most.
		// high: how far (m) over the ground; way: which way it looks ([ x, z ] in the scene); ride: the car's spot on the
		// ground, { east, north, heading }, if it's on any.
		update( e, n, { high = 0, way = null, ride = null } = {} ) {

			const list = squares(), wanted = new Map();
			// (Another place: nothing's been driven over in it.)
			if ( town !== ( list[ 0 ]?.ground ?? null ) ) { town = list[ 0 ]?.ground ?? null; sense.trodden.clear(); }
			for ( const square of list ) {

				const { ground, dx = 0, dy = 0, key } = square;
				if ( ! ground.farm ) continue;
				const half = - ground.west, x = e - dx, y = n - dy;
				for ( let i = Math.floor( Math.max( - half, x - range ) / SIDE ); i * SIDE < Math.min( half, x + range ); i ++ ) for ( let j = Math.floor( Math.max( - half, y - range ) / SIDE ); j * SIDE < Math.min( half, y + range ); j ++ ) {

					const away = Math.hypot( x - Math.max( i * SIDE, Math.min( ( i + 1 ) * SIDE, x ) ), y - Math.max( j * SIDE, Math.min( ( j + 1 ) * SIDE, y ) ) );
					if ( away < range ) wanted.set( `${ key }:${ i },${ j }`, { square, i, j, away } );

				}

			}

			// (The full shapes for the ones by the camera.)
			for ( const chunk of made.values() ) {

				if ( ! chunk.group ) continue;
				const across = Math.hypot( e - chunk.x, n - chunk.y ) - SIDE * 0.5;
				// (Flying over, they'd be a plainly finer square round what's below: the higher, the less of them.)
				const aloft = Math.hypot( across, high * 1.5 );
				for ( const mesh of chunk.group.children ) {

					const near = aloft < fine + ( mesh.userData.near ? 12 : 0 );
					if ( near === mesh.userData.near ) continue;
					mesh.userData.near = near;
					mesh.geometry = shapeOf( mesh.userData.name, mesh.userData.id, near );

				}

			}

			const grounds = new Set( list.map( s => s.ground ) );
			for ( const [ key, chunk ] of made ) {

				const { ground, x, y } = chunk;
				if ( ! grounds.has( ground ) || Math.hypot( e - x, n - y ) > range + KEEP + SIDE * 0.71 ) drop( key );

			}

			if ( [ ...arts.values() ].some( one => one.art ) ) tend( e, n, high, way, ride );
			let next = null, key = null;
			for ( const [ name, one ] of wanted ) if ( ! made.has( name ) && ( ! next || one.away < next.away ) ) { next = one; key = name; }
			if ( ! next ) return;
			const { square, i, j } = next;
			made.set( key, { group: make( square, i, j ), ground: square.ground, x: ( i + 0.5 ) * SIDE + ( square.dx ?? 0 ), y: ( j + 0.5 ) * SIDE + ( square.dy ?? 0 ) } );
		},
		// The kind of farm at a spot (an index into FARMS), 0 none.
		at( e, n ) {

			for ( const { ground, dx = 0, dy = 0 } of squares() ) {

				if ( ! ground.farm ) continue;
				const i = sownAt( ground, e - dx, n - dy );
				if ( i >= 0 && ground.farm[ i ] ) return ground.farm[ i ];

			}

			return 0;

		},
		get count() { let n = 0; for ( const { group: chunk } of made.values() ) for ( const mesh of chunk?.children ?? [] ) n += mesh.count; return n; },
		dispose() {

			for ( const key of [ ...made.keys() ] ) drop( key );
			gone = true;
			for ( const mesh of beside.values() ) { mesh.removeFromParent(); mesh.dispose(); }
			beside.clear();
			for ( const { art } of arts.values() ) art?.material.dispose();
			sense.trodden.dispose();
			for ( const geometry of shapes.values() ) geometry.dispose();
			material.dispose();
			group.removeFromParent();

		},
	};

	return api;

}
