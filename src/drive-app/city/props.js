import { streetImpacts } from './impacts.js';
import { besideRoads } from './build.js';
import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// The city's trees and street things (scripts/blender/city-props.py's models): street trees,
// lamps, traffic signals, benches, hydrants and bus stops where OpenStreetMap has them, and trees
// filling the parks and woods (firs and cedars in Stanley Park's forest, mostly maples elsewhere).
// They're instanced, a few meshes per kind per 200 m square of the city, and each square shows its
// detailed trees near the camera, plainer ones further off, and its street things only near (see
// update). Only street props go into the smaller collision grid.

const URL = '/cities/kit/props.glb';
const CELL = 200;
// How far (m) each kind of thing shows: near (the detailed model), and far (its plain one, if any).
// A phone or tablet draws the detailed ones and the street things nearer, and nothing past its fog.
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// (The detailed trees are 700 triangles each and a city has tens of thousands: only the nearest few
// squares get them, or they're most of what the graphics card draws.)
const NEAR = TOUCH ? 170 : 240;
const FAR = TOUCH ? 800 : 1300;
const STREET = TOUCH ? 220 : 360;
// Where the parks are forest (lat, lon boxes: south, west, north, east): Stanley Park.
const FORESTS = [ [ 49.2935, -123.1615, 49.3165, -123.1180 ] ];

let loading = null;

export function loadProps() {

	loading ??= new GLTFLoader().loadAsync( URL ).then( gltf => {

		// Each node's meshes (one per material), in the node's own frame.
		const kinds = {};
		gltf.scene.updateMatrixWorld( true );
		for ( const node of gltf.scene.children ) {

			const parts = [];
			node.traverse( o => {

				if ( ! o.isMesh ) return;
				const geometry = o.geometry.clone().applyMatrix4( new Matrix4().copy( node.matrixWorld ).invert().multiply( o.matrixWorld ) );
				const material = o.material;
				if ( geometry.attributes.color ) material.vertexColors = true;
				parts.push( { geometry, material } );

			} );
			kinds[ node.name ] = parts;

		}

		return kinds;

	} );
	return loading;

}

// Random numbers from a seed (the same city looks the same every time).
function seeded( seed ) {

	return () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647;

}

// The city's own street-tree list, where it has one (scripts/make-trees.py): Int16s, four a tree:
// east*4, north*4, kind (0 broadleaf, 1 cherry and other blossom, 2 cedar-like, 3 tall conifer),
// height in decimetres. Null if the city has none (then OpenStreetMap's tree nodes are used).
export async function loadTrees( cityFile ) {

	try {

		const res = await fetch( cityFile.replace( /\.json$/, '.trees.bin' ) );
		if ( ! res.ok || ! /octet|binary/.test( res.headers.get( 'content-type' ) ?? 'octet' ) ) return null;
		const list = new Int16Array( await res.arrayBuffer() );
		return list.length >= 4 ? list : null;

	} catch {

		return null;

	}

}

// Each kind of tree model's own height (m) at scale 1, to grow it to the tree's real height.
const TREE = [ [ 'maple', 9.8 ], [ 'cherry', 7.7 ], [ 'cedar', 23.9 ], [ 'fir', 32.3 ] ];

export function buildProps( city, kinds, { at, roadsNear, nearestRoad, nearestStreet = nearestRoad, onWalk = null, trees = true, streetTrees = null, clear = null } ) {

	const group = new Group();
	group.name = 'props';
	const random = seeded( 1234 );
	const beside = besideRoads( roadsNear );
	// How far from a road's edge each keeps its middle (m).
	const STANDS = { maple: 0.5, cherry: 0.5, fir: 0.7, cedar: 0.7, bench: 0.6, stop: 0.4, shrub: 0.5 };
	// What goes where: kind -> [ [ east, north, heading (rad), scale ], ... ].
	const placed = {};
	// (No tree on a sports pitch: `clear`.)
	const WOOD = new Set( [ 'maple', 'cherry', 'fir', 'cedar' ] );
	const put = ( kind, east, north, heading, scale = 1, park = false ) => {

		if ( clear && WOOD.has( kind ) && clear( east, north ) ) return;
		// (Nothing on a road: a trunk or a post still in one goes to its side, or is left out.)
		const spot = beside( east, north, STANDS[ kind ] ?? 0.3, 4 );
		if ( ! spot ) return;
		[ east, north ] = spot;
		( placed[ kind ] ??= [] ).push( [ east, north, heading, scale, park ] );

	};
	const props = city.props ?? {};
	const each = ( list, fn ) => {

		for ( let i = 0; i < ( list?.length ?? 0 ); i += 2 ) fn( list[ i ] / 10, list[ i + 1 ] / 10 );

	};

	// Facing the nearest road: +x (where a lamp's head and a signal's arm reach) toward it.
	// (Square to the street whose kerb it stands at, not to whichever road's middle is nearest: at a
	// corner or beside a lane that turned its arm along the sidewalk.)
	const toward = ( east, north ) => {

		const road = nearestStreet( east, north, 22, true ) ?? nearestRoad( east, north, 25 );
		if ( ! road ) return random() * Math.PI * 2;
		const [ rx, ry, , ux, uy ] = road;
		const side = ( east - rx ) * uy - ( north - ry ) * ux >= 0 ? 1 : - 1;
		return Math.atan2( ux * side, - uy * side );

	};

	// A street tree stands in the strip at the kerb: one mapped further in on the sidewalk moves out
	// to 0.9 m from its street's edge.
	const boulevard = ( east, north ) => {

		if ( ! onWalk?.( east, north ) ) return [ east, north ];
		const road = nearestStreet( east, north, 20, true );
		if ( ! road ) return [ east, north ];
		const [ rx, ry, width, ux, uy ] = road;
		const across = ( east - rx ) * uy - ( north - ry ) * ux, side = across >= 0 ? 1 : - 1;
		const out = Math.abs( across ) - width / 2;
		if ( out < 0.9 || out > 6 ) return [ east, north ];
		const along = ( east - rx ) * ux + ( north - ry ) * uy;
		const e = rx + ux * along + uy * side * ( width / 2 + 0.9 ), n = ry + uy * along - ux * side * ( width / 2 + 0.9 );
		return roadsNear( e, n ) ? [ east, north ] : [ e, n ];

	};

	// OSM often maps a signal or lamp as a node on the street's centre line (at the junction): such
	// things go to the kerb, at the corner, instead of standing in the road.
	// Trees and street things OSM has inside a street's width (a junction's signal on the centre line,
	// a boulevard tree where the street's drawn wider than it is) go out to its kerb; a few tries, since
	// one street's kerb can be in the next street at a junction, and left out if still in the road.
	const kerb = fn => ( east, north ) => {

		for ( let pass = 0; pass < 4; pass ++ ) {

			const road = nearestRoad( east, north, 25 );
			if ( ! road ) break;
			const [ rx, ry, width, ux, uy ] = road;
			const half = width / 2, off = Math.hypot( east - rx, north - ry );
			if ( off >= half + 0.7 ) break;
			if ( pass === 3 ) return;
			// Which side: the side it's already on, or the right if it's on the line.
			let side = ( east - rx ) * uy - ( north - ry ) * ux;
			side = Math.abs( side ) > 0.3 ? Math.sign( side ) : 1;
			const out = half + 1.2;
			east = rx + uy * side * out;
			north = ry - ux * side * out;
			// On the line itself (a junction's node): back along the street too, past the cross street.
			if ( off < 1.5 ) {

				east -= ux * out;
				north -= uy * out;

			}

		}

		fn( east, north );

	};

	if ( trees ) {

		if ( streetTrees ) {

			// The real street trees: each where it stands, its kind and height.
			for ( let i = 0; i + 3 < streetTrees.length; i += 4 ) {

				const [ kind, tall ] = TREE[ streetTrees[ i + 2 ] ] ?? TREE[ 0 ];
				// (A conifer on a street is kept under 20 m: the tallest of the real ones, 30 m and more,
				// dwarf the street's buildings as the models' wide crowns draw them.)
				const scale = Math.min( 1.9, streetTrees[ i + 2 ] >= 2 ? 20 / tall : Infinity, Math.max( 0.25, streetTrees[ i + 3 ] / 10 / tall ) );
				kerb( ( e, n ) => put( kind, ...boulevard( e, n ), random() * 6.28, scale ) )( streetTrees[ i ] / 4, streetTrees[ i + 1 ] / 4 );

			}

		} else each( props.tree, kerb( ( e, n ) => put( random() < 0.18 ? 'cherry' : 'maple', ...boulevard( e, n ), random() * 6.28, 0.75 + random() * 0.5 ) ) );
		parkTrees( city, at, roadsNear, random, ( kind, e, n, heading, scale, forest ) => put( kind, e, n, heading, scale, forest ? 2 : 1 ) );

	}

	each( props.lamp, kerb( ( e, n ) => put( 'lamp', e, n, toward( e, n ) ) ) );
	each( props.signal, kerb( ( e, n ) => put( 'signal', e, n, toward( e, n ) ) ) );
	// A bench, hydrant or bus stop goes by the street it's on (not a path or a lane behind it): its
	// direction to that street, and for the last two a place at its kerb, since OpenStreetMap has
	// them anywhere from the street's own line to the far side of the sidewalk.
	const street = ( east, north ) => nearestStreet( east, north, 14 ) ?? nearestRoad( east, north, 25 );
	const facing = ( east, north ) => {

		const road = street( east, north );
		return road ? Math.atan2( road[ 1 ] - north, road[ 0 ] - east ) : random() * Math.PI * 2;

	};

	const atKerb = ( out, fn ) => ( east, north ) => {

		const road = street( east, north );
		if ( road ) {

			const [ rx, ry, width, ux, uy ] = road;
			let side = ( east - rx ) * uy - ( north - ry ) * ux;
			side = Math.abs( side ) > 0.3 ? Math.sign( side ) : 1;
			if ( Math.hypot( east - rx, north - ry ) < width / 2 + 7 ) {

				east = rx + uy * side * ( width / 2 + out );
				north = ry - ux * side * ( width / 2 + out );

			}

		}

		if ( ! roadsNear( east, north ) ) fn( east, north );

	};

	// (A bench along its street, its back to the traffic; a stop's sign across it, to be read from
	// along the street.)
	each( props.bench, kerb( ( e, n ) => put( 'bench', e, n, facing( e, n ) + Math.PI / 2 ) ) );
	each( props.hydrant, atKerb( 0.75, ( e, n ) => put( 'hydrant', e, n, facing( e, n ) + Math.PI / 2 ) ) );
	each( props.stop, atKerb( 0.9, ( e, n ) => put( 'stop', e, n, facing( e, n ) ) ) );

	// Into squares, each with an instanced mesh per kind (and per far kind) and material.
	const impacts = streetImpacts( group, at );
	// The squares never move: one group whose matrices three.js needn't walk every frame.
	const fixed = new Group();
	fixed.updateMatrixWorld = () => {};
	group.add( fixed );
	const cells = new Map();
	// The trees' near meshes, for greenery.js to hide where its close-up trees stand instead.
	const treeMeshes = [];
	const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), p = new Vector3(), up = new Vector3( 0, 1, 0 );
	for ( const [ kind, spots ] of Object.entries( placed ) ) {

		if ( ! kinds[ kind ] ) continue;
		const bySquare = new Map();
		for ( const spot of spots ) {

			const key = `${ Math.floor( spot[ 0 ] / CELL ) },${ Math.floor( spot[ 1 ] / CELL ) }`;
			if ( ! bySquare.has( key ) ) bySquare.set( key, [] );
			bySquare.get( key ).push( spot );

		}

		const far = kinds[ `${ kind }_far` ] ?? ( kind === 'fir' || kind === 'cedar' ? kinds[ kind ] : null );
		const street = ! [ 'maple', 'cherry', 'fir', 'cedar' ].includes( kind );
		for ( const [ key, list ] of bySquare ) {

			if ( ! cells.has( key ) ) {

				const [ cx, cy ] = key.split( ',' ).map( Number );
				const cell = { east: ( cx + 0.5 ) * CELL, north: ( cy + 0.5 ) * CELL, near: new Group(), far: new Group(), street: new Group() };
				cell.y = at( cell.east, cell.north );
				fixed.add( cell.near, cell.far, cell.street );
				cells.set( key, cell );

			}

			const cell = cells.get( key );
			const meshes = [];
			const make = ( parts, into ) => {

				for ( const { geometry, material } of parts ) {

					const mesh = new InstancedMesh( geometry, material, list.length );
					list.forEach( ( [ e, n, heading, scale ], i ) => {

						// The scene's x is west; a heading turns the model's +x toward (east, north).
						q.setFromAxisAngle( up, Math.PI + heading );
						p.set( - e, at( e, n ) - 0.05 + ( ! list[ i ][ 4 ] && onWalk?.( e, n ) ? 0.36 : 0 ), n );
						s.setScalar( scale );
						mesh.setMatrixAt( i, m.compose( p, q, s ) );

					} );
					meshes.push( mesh );
					if ( into === cell.near ) treeMeshes.push( mesh );
					mesh.castShadow = into !== cell.far;
					mesh.computeBoundingSphere();
					mesh.frustumCulled = true;
					into.add( mesh );

				}

			};

			if ( street ) make( kinds[ kind ], cell.street );
			else {

				make( kinds[ kind ], cell.near );
				if ( far ) make( far, cell.far );

			}

			// All materials and both levels of detail share the same instance index.
			list.forEach( ( [ e, n, , , park ], i ) => {

				if ( ! park && ( street || nearestRoad( e, n, 16 ) ) ) impacts.add( e, n, kind, meshes, i, kinds[ kind ] );

			} );

		}

	}

	const list = [ ...cells.values() ];
	// Each square's level of detail by its distance from the camera.
	const update = ( camera, driver, dt, east, north ) => {

		impacts.update( driver, dt, east, north );

		const ce = - camera.position.x, cn = camera.position.z, cy = camera.position.y;
		for ( const cell of list ) {

			const d = Math.hypot( cell.east - ce, cell.north - cn, ( cell.y - cy ) * 0.5 );
			cell.near.visible = d < NEAR;
			cell.far.visible = d >= NEAR && d < FAR;
			cell.street.visible = d < STREET;

		}

	};

	// Every tree and shrub where it stands, for greenery.js's close-up models: [ kind, east, ground,
	// north, heading, height (m), 0 street / 1 park / 2 forest ]. (Shrubs and grasses are only those.)
	const standing = [];
	for ( const [ kind, spots ] of Object.entries( placed ) ) {

		const tall = TREE.find( ( [ k ] ) => k === kind )?.[ 1 ] ?? ( kind === 'shrub' || kind === 'grass' ? 1 : null );
		if ( ! tall ) continue;
		for ( const [ e, n, heading, scale, park ] of spots ) standing.push( [ kind, e, at( e, n ) - 0.05 + ( ! park && onWalk?.( e, n ) ? 0.36 : 0 ), n, heading, scale * tall, park ? park : 0 ] );

	}

	return { group, update, trees: standing, treeMeshes, dispose: impacts.dispose, count: Object.fromEntries( Object.entries( placed ).map( ( [ k, v ] ) => [ k, v.length ] ) ) };

}

// Trees over the parks and woods (the ground's green points): a forest of firs and cedars in
// Stanley Park, about one per 90 m², and elsewhere maples and the odd fir, one per 220 m², none on a
// road.
function parkTrees( city, at, roadsNear, random, put ) {

	const { columns, rows, spacing, west, north, kinds } = city.ground;
	const green = ( city.ground.kinds_names ?? [ 'land', 'sea', 'green' ] ).indexOf( 'green' );
	const [ lat0, lon0 ] = city.origin ?? [ 0, 0 ];
	const R = 6371008.8;
	const latOf = n => lat0 + n / R * 180 / Math.PI;
	const lonOf = e => lon0 + e / ( R * Math.cos( lat0 * Math.PI / 180 ) ) * 180 / Math.PI;
	const inForest = ( e, n ) => FORESTS.some( ( [ s, w, nn, ee ] ) => {

		const lat = latOf( n ), lon = lonOf( e );
		return lat > s && lat < nn && lon > w && lon < ee;

	} );
	let count = 0;
	for ( let r = 0; r < rows && count < 90000; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		if ( kinds[ r * columns + c ] !== green ) continue;
		const e0 = west + c * spacing, n0 = north - r * spacing;
		const forest = inForest( e0, n0 );
		let each = spacing * spacing / ( forest ? 90 : 220 );
		for ( ; each > 0; each -- ) {

			if ( each < 1 && random() > each ) break;
			const e = e0 + ( random() - 0.5 ) * spacing, n = n0 + ( random() - 0.5 ) * spacing;
			if ( roadsNear( e, n, 1.5 ) ) continue;
			const pick = random();
			const kind = forest ? ( pick < 0.62 ? 'fir' : pick < 0.95 ? 'cedar' : 'maple' ) : ( pick < 0.7 ? 'maple' : pick < 0.85 ? 'fir' : 'cherry' );
			// (Firs to 35 m in the forest; 14 to 22 m in a city park, where they stand by houses.)
			const scale = kind === 'fir' ? ( forest ? 0.6 + random() * 0.5 : 0.42 + random() * 0.25 ) : kind === 'cedar' ? 0.7 + random() * 0.5 : 0.8 + random() * 0.5;
			put( kind, e, n, random() * 6.28, scale, forest );
			count ++;
			// Under some, a shrub or two (ferns' place in the forest), or a clump of grass in the open.
			const under = forest ? 0.25 : 0.4;
			for ( let k = 0; k < 3 && random() < under; k ++ ) {

				const a = random() * 6.28, r = 1.6 + random() * 2.6;
				const se = e + Math.cos( a ) * r, sn = n + Math.sin( a ) * r;
				if ( roadsNear( se, sn, 0.8 ) ) continue;
				put( ! forest && random() < 0.35 ? 'grass' : 'shrub', se, sn, random() * 6.28, 0.7 + random() * 0.7, forest );

			}

		}

	}

}
