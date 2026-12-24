import { BatchedMesh, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Quaternion, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from 'three';
import { NIGHT } from './lighting.js';
import { BAY, CORNER, DEPTHS, SIGNAL, WELL, KIT, shapeOf } from './new-york-kit.js';
import { kerbPaint } from './new-york-paint.js';
import { hasKerb, hasThings, planKerb, streetNames } from './new-york-plan.js';
import { POST_LAMPS } from './paris-kit.js';
import { BUNDLES, HANGS, LAMPS } from './tokyo-kit.js';
import './miami-kit.js';
import './india-kit.js';
import './american-kit.js';
import './americas-kit.js';
import './asia-kit.js';
import './east-kit.js';
import './southeast-kit.js';
import './usa-kit.js';
import './season-kit.js';
import './flags-kit.js';
import './table-kit.js';
import './tree-kit.js';
import './yuletide-kit.js';
import './court-kit.js';
import './museum-kit.js';
import { cables } from './wires.js';
import './london-kit.js';
import './rome-kit.js';
import { streetField, WALK } from './pavement.js';
import { plazaTest } from './plazas.js';
import { japanese } from './regions.js';
import { lightOf } from './roadnet.js';
import { NOW, kerbside } from './signals.js';
import { whole } from './slices.js';
import { smashing } from './smash.js';

// What stands on New York's sidewalks (new-york-plan.js says where, new-york-kit.js what it looks like): the green
// sheds over them, the subway's stairs, kiosks, newsstands, shelters, carts, baskets, bags, the names on the
// corners and on the traffic lights' arms. Everything's one mesh (three.js's BatchedMesh: many shapes, one draw), of which only
// what's near is shown, the plainer shapes further off. The stairs' holes and the chimneys' steam are two more.
// Nothing moves but what's knocked over (smash.js), and nothing's worked out in a frame but when the camera has gone a few metres.

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// How far (m) the big things show, the small ones, and the finer shapes. Squares of so many metres at a time.
const FAR = TOUCH ? 120 : 300, SMALL = TOUCH ? 62 : 160, FINE = TOUCH ? 26 : 85, SQUARE = 32;
// What people walk round.
const ROUND = /^(taverntable|tavernbrolly|yule[a-z]+|winterhut|winterbooth|winterfir|nationflag|nasone|motorini|edicola|kiosk|stand|stop|iron|steel|halal|hotdogs|sausages|papers|mailbox|basket|bags|rack|citybench|guimard|dervaux|wallace|morris|presse|poubelle|davioud|bacs|chari|chika|hei|hachi|parasol|racks|vespas|valet|thela|chai|paan|bikerow|kerbblocks|barricade|matka|redbox|postbox|tubest|litter|busflag|fingerpost|mapslab|hirebikes|parkbench|binsout|bistro|dockbikes|chalkboard|hkstall|hkbin|sgbin|kopi|sgtrough|dxbtrough|pocha|bunsik|dxbstop|coco|banca|diarios|laranja|puesto|bolero|flores|anilla|sharebikes|escooters|jianbing|hulan|denglong|mendun|noodlecart|fruitcart|spirithouse|breadracks|coffeechairs|canejuice|waterjars|kerbstripes|flowerbed|dockbikes|sunbins|adbench|fruitcart|parkpole|kickscoots|steelposts|cactusbed|palmpot|plastik|mamak|bungarampai|duriancart|kakilima|onthel|potbunga|sorbetes|ihawan|bukocart)/;
const BIG = /^(hoopstand|scoretable|courtseats|ballrack|popcorn|taverntable|tavernbrolly|yule[a-z]+|winterhut|winterbooth|winterfir|nationflag|edicola|shed|kiosk|stand|stop|iron|steel|station|halal|hotdogs|sausages|chimney|arm|guimard|dervaux|morris|presse|denchu|chika|hei|parasol|thela|chai|paan|bikerow|redbox|tubest|belisha|hirebikes|bistro|dockbikes|hkstall|pocha|bunsik|dxbstop|sgtrough|dxbtrough|coco|banca|diarios|puesto|flores|jianbing|noodlecart|fruitcart|spirithouse|saofai|canejuice|sharebikes|escooters|hulan|denglong|breadracks|flowerbed|dockbikes|sunbins|adbench|fruitcart|parkpole|steelposts|cactusbed|palmpot|plastik|mamak|bungarampai|duriancart|kakilima|onthel|sorbetes|ihawan|bukocart)/;

/** props.js's shapes for a New York street, in place of its own: the lights on their long arm (signalleft's reaches the other way, from an avenue's left), the city's hydrant. A city of Europe's has its lights on low posts at the kerb. ({} elsewhere.) */
export const kerbKinds = city => Object.fromEntries( ( hasKerb( city ) ? [ [ 'signal' ], [ 'signalleft' ], [ 'hydrant' ] ] : japanese( city?.region ) ? [ [ 'signal', 'shingo' ], [ 'signalleft', 'shingoleft' ] ] : kerbside( city ) ? [ [ 'signal', 'feu' ], [ 'signalleft', 'feuleft' ] ] : [] )
	.map( ( [ name, shape = name ] ) => [ name, [ { geometry: shapeOf( shape ), material: kerbPaint() } ] ] ) );
/** Where those lights' lamps are, for signals.js ({}: where props.js's own have them). */
export const lampsOf = ( city, left ) => hasKerb( city ) ? { heads: left ? SIGNAL.heads.map( x => - x ) : SIGNAL.heads, front: SIGNAL.front } : japanese( city?.region ) ? { lamps: left ? LAMPS.map( ( [ x, ...rest ] ) => [ { red: - x.red, amber: - x.amber, green: - x.green }, ...rest ] ) : LAMPS }
	: kerbside( city ) ? { lamps: POST_LAMPS.map( ( [ x, ...rest ] ) => [ left ? - x : x, ...rest ] ) } : {};

// How high the ground is where a thing stands: on the sidewalk's raised strip, down its back edge to the ground beyond, on a
// square paved a kerb's height up, or on the road.
function floorOf( city, field, at ) {

	const onPlaza = plazaTest( city ) ?? ( () => false );
	return ( e, n ) => {

		const ground = at( e, n ) + 0.02, q = field.near( e, n );
		let y = ground;
		if ( q && q.edge < 4.2 ) {

			if ( q.edge <= 0 ) return field.surface( q.s, e, n );
			const top = field.height( q.s, e, n ) + 0.122;
			y = q.edge < WALK ? top : top + ( ground - top ) * Math.min( 1, ( q.edge - WALK ) / 1.7 );

		}

		return onPlaza( e, n ) ? Math.max( y, ground + 0.32 ) : y;

	};

}

export const buildKerb = ( ...args ) => whole( kerbParts( ...args ) );

/**
 * A place's, or a square's, a part at a time (slices.js). Null where there are none.
 * @param footprints build.js's; net roadnet.js's; signals props.js's; lamps its lamps; posts elevated.js's columns
 * @param life [ [ e, n, radius ] ] what streetlife.js has put down already; shop( e, n ): whether a spot's right before a shop
 * @param trees props.js's street trees, where they stand
 * @param built district.js's buildingTest; roadsNear build.js's roadGrid; skip( e, n ): kept clear
 */
export function* kerbParts( city, at, { footprints = [], net, built, roadsNear, skip = null, signals = [], lamps = [], posts = [], life = [], trees = [], shop = null } ) {

	if ( ! hasThings( city ) || ! net ) return null;
	// (Streets proper: the kerb of an alley isn't one to stand a kiosk at. Those keep their places in the list, left empty.)
	const field = streetField( city.roads.map( road => ( road[ 1 ] >= 5.9 && road[ 2 ] !== 'path' ? road : [ [], 0, 'path' ] ) ), at );
	yield;
	const stood = [ ...signals.map( ( { matrix } ) => [ - matrix.elements[ 12 ], matrix.elements[ 14 ], 0.5 ] ), ...lamps.map( ( { e, n } ) => [ e, n, 0.4 ] ), ...posts.map( ( { e, n, r } ) => [ e, n, r + 0.3 ] ), ...life ];
	const spots = ( list, step, by, r ) => { for ( let i = 0; i + 1 < ( list?.length ?? 0 ); i += step ) stood.push( [ list[ i ] / by, list[ i + 1 ] / by, r ] ); };
	spots( city.street?.hydrants, 2, 10, 0.7 ); spots( city.trees, 4, 4, 0.45 ); spots( city.props?.stop, 2, 10, 0.5 ); spots( city.props?.bench, 2, 10, 1 );
	const rings = footprints.filter( f => ! f.raised ).map( f => f.p.map( v => [ v.x, v.y ] ) );
	yield;
	const plan = yield* planKerb( city, { net, field, rings, built, road: roadsNear, skip, stood, trees, sizes: { BAY, DEPTHS, CORNER, WELL }, small: TOUCH, shop } );
	const floor = floorOf( city, field, at ), names = streetNames( city );
	yield;

	// --- the lights' own: the crossing street's name on each arm, and the walking man or the hand -----------------
	const things = plan.things, lights = [], m = new Matrix4(), q = new Quaternion(), v = new Vector3(), s = new Vector3(), up = new Vector3( 0, 1, 0 ), side = new Vector3( 0, 0, 1 ), tilt = new Quaternion();
	if ( hasKerb( city ) ) for ( const signal of signals ) {

		const { approach, matrix } = signal, light = { signal, at: things.length, count: 0, now: '' };
		const other = approach?.junction.approaches.find( a => a.group !== approach.group && names( a.edge.road ) ) ?? null, name = other ? names( other.edge.road ) : '';
		const add = ( kind, x, y ) => { things.push( { kind, e: - matrix.elements[ 12 ], n: matrix.elements[ 14 ], matrix: new Matrix4().makeTranslation( x, y, 0 ).premultiply( matrix ), with: true } ); light.count ++; };
		if ( name ) add( `arm:${ name }`, signal.left ? - 1.95 : 1.95, 5.97 );
		if ( approach && ! TOUCH ) { light.walk = things.length; add( 'walk', 0, 0 ); light.hand = things.length; add( 'hand', 0, 0 ); }
		if ( light.count ) lights.push( light );

	}

	const group = new Group();
	group.name = 'kerb';
	if ( ! things.length ) return { group, update() {}, dispose() {}, past: () => 0, count: {}, plan };

	// --- the one mesh ----------------------------------------------------------------------------------------------
	const shapes = new Map(), kinds = new Set( things.map( thing => thing.kind ) );
	let points = 0, turn = 0;
	for ( const kind of kinds ) for ( const name of KIT[ `${ kind }-far` ] ? [ kind, `${ kind }-far` ] : [ kind ] ) {

		const geometry = shapeOf( name );
		shapes.set( name, geometry );
		points += geometry.attributes.position.count;
		if ( ++ turn % 4 === 0 ) yield;

	}

	const batch = new BatchedMesh( things.length, points, 0, kerbPaint() ), ids = new Map();
	batch.name = 'new-york-kerb';
	batch.sortObjects = false;
	batch.castShadow = batch.receiveShadow = true;
	batch.frustumCulled = false;
	for ( const [ name, geometry ] of shapes ) ids.set( name, batch.addGeometry( geometry ) );
	yield;
	const smash = smashing(), cells = new Map(), down = new Uint8Array( things.length ), off = new Uint8Array( things.length ), shown = new Uint8Array( things.length ), colour = new Color();
	const fine = new Int16Array( things.length ), plain = new Int16Array( things.length ), matrices = new Array( things.length ), count = {};
	let sampled = false;
	for ( const [ i, thing ] of things.entries() ) {

		if ( i % 80 === 79 ) yield;
		// (`fixed`: on a wall, not to be knocked off it.)
		const { kind, e, n, heading = 0, wide = 1, deep = 1, tint = 1, up: high = 0 } = thing;
		let { matrix } = thing;
		if ( ! matrix ) {

			q.setFromAxisAngle( up, - heading );
			if ( thing.tilt ) {

				const x = - Math.cos( heading ) * 2, y = Math.sin( heading ) * 2;
				q.multiply( tilt.setFromAxisAngle( side, Math.atan2( floor( e + x, n + y ) - floor( e - x, n - y ), 4 ) ) );

			}

			// (A shed stands by its kerb's height, its legs by the wall going further down.)
			// (`base`: indoors, on a floor so high over the ground there.)
			const [ x, y ] = thing.base ?? ( thing.hit && ! thing.tilt ? thing.hit : [ e, n ] );
			matrix = m.compose( v.set( - e, floor( x, y ) + high, n ), q, s.set( wide, 1, deep ) ).clone();

		}

		matrices[ i ] = matrix;
		fine[ i ] = ids.get( kind );
		plain[ i ] = ids.get( `${ kind }-far` ) ?? fine[ i ];
		batch.addInstance( fine[ i ] );
		batch.setMatrixAt( i, matrix );
		batch.setVisibleAt( i, false );
		if ( tint !== 1 ) batch.setColorAt( i, colour.setRGB( tint, tint, tint ) );
		const sort = kind.replace( /:.*|\d.*$/, '' );
		count[ sort ] = ( count[ sort ] ?? 0 ) + 1;
		const key = `${ Math.floor( e / SQUARE ) },${ Math.floor( n / SQUARE ) }`;
		let cell = cells.get( key );
		if ( ! cell ) cells.set( key, cell = { x: - ( Math.floor( e / SQUARE ) + 0.5 ) * SQUARE, z: ( Math.floor( n / SQUARE ) + 0.5 ) * SQUARE, big: [], small: [], level: 0 } );
		cell[ BIG.test( kind ) ? 'big' : 'small' ].push( i );
		// (What hangs on another thing goes when that does.)
		if ( smash && ! thing.fixed && ! ( thing.with && thing.matrix ) ) {

			const [ x = e, y = n, , half = 0 ] = thing.hit ?? [];
			smash.add( {
				e: x, n: y, y: matrix.elements[ 13 ], name: sort in SPARE ? SPARE[ sort ] : `ny-${ sort }`, long: half, heading: half ? heading + Math.PI / 2 : 0, indoors: !! thing.base,
				hide: gone => { down[ i ] = gone ? 1 : 0; show( i ); },
				make: () => ( { geometry: shapes.get( kind ), material: kerbPaint(), hex: colour.setRGB( tint, tint, tint ).getHex(), matrix } ),
				...! sampled && { sample: { geometry: shapes.get( kind ), material: kerbPaint() } },
			} );
			sampled = true;

		}

	}

	group.add( batch );
	yield;
	// What the people walking go round (strollers.js): each thing's half length along its kerb, and how far out from that they're clear of it.
	const round = new Map(), cellOf = ( e, n ) => Math.floor( e / 8 ) * 65536 + Math.floor( n / 8 );
	for ( const [ i, { kind, e, n, heading, wide = 1, deep = 1, on } ] of things.entries() ) {

		const near = ROUND.test( kind ) && on !== 'road' ? field.near( e, n ) : null;
		if ( ! near ) continue;
		const { edge, s: { ux, uy } } = near, shape = shapes.get( kind );
		if ( ! shape.boundingBox ) shape.computeBoundingBox();
		const { min, max } = shape.boundingBox, c = Math.abs( Math.sin( heading ) * ux + Math.cos( heading ) * uy ), long = Math.max( - min.x, max.x ) * wide, thick = Math.max( - min.z, max.z ) * deep;
		// (Across its street, or turned along it.)
		const square = c < 0.7, half = ( square ? long : thick ) + 1.9, past = edge + ( square ? thick : long ) + 0.4;
		for ( let x = Math.floor( ( e - 5 ) / 8 ); x <= Math.floor( ( e + 5 ) / 8 ); x ++ ) for ( let y = Math.floor( ( n - 5 ) / 8 ); y <= Math.floor( ( n + 5 ) / 8 ); y ++ ) {

			const key = x * 65536 + y;
			if ( ! round.has( key ) ) round.set( key, [] );
			round.get( key ).push( { i, e, n, ux, uy, half, past } );

		}

	}

	const show = i => batch.setVisibleAt( i, !! shown[ i ] && ! down[ i ] && ! off[ i ] );
	yield;

	// --- the holes with the stairs in them, and the steam --------------------------------------------------------------
	const extras = [];
	if ( plan.wells.length ) {

		const wells = new InstancedMesh( new PlaneGeometry( WELL.long, WELL.wide ).rotateX( - Math.PI / 2 ), wellPaint(), plan.wells.length );
		wells.name = 'subway-stairs';
		wells.receiveShadow = false;
		plan.wells.forEach( ( { e, n }, i ) => {

			const k = things.findIndex( thing => thing.tilt && thing.e === e && thing.n === n );
			wells.setMatrixAt( i, m.copy( matrices[ k ] ).multiply( new Matrix4().makeTranslation( 0, 0.03, 0 ) ) );

		} );
		wells.computeBoundingSphere();
		extras.push( { mesh: wells, reach: FAR * 0.7 } );

	}

	if ( plan.chimneys?.length ) extras.push( { mesh: steam( plan.chimneys.map( thing => [ - thing.e, floor( thing.e, thing.n ) + 3, thing.n ] ) ), reach: FAR } );
	if ( plan.spans?.length ) extras.push( ...cables( plan.spans, HANGS, TOUCH ? [] : BUNDLES, floor ).map( mesh => ( { mesh, reach: FAR } ) ) );
	for ( const { mesh } of extras ) group.add( mesh );

	const last = { x: Infinity, z: Infinity, at: 0 }, list = [ ...cells.values() ];
	const setLevel = ( cell, level ) => {

		// (0 nothing, 1 the big things, plainer; 2 the small ones as well; 3 all as they are.)
		for ( const [ some, from ] of [ [ cell.big, 1 ], [ cell.small, 2 ] ] ) for ( const i of some ) {

			shown[ i ] = level >= from ? 1 : 0;
			if ( plain[ i ] !== fine[ i ] ) batch.setGeometryIdAt( i, level > 2 ? fine[ i ] : plain[ i ] );
			show( i );

		}

		cell.level = level;

	};

	return {
		group, count, plan,
		// How far out from the kerb anyone walking by a spot has to keep (m), 0 for nothing in the way.
		past( e, n ) {

			const near = round.get( cellOf( e, n ) );
			let most = 0;
			if ( near ) for ( const { i, e: x, n: y, ux, uy, half, past } of near ) if ( past > most && ! down[ i ] && Math.abs( ( e - x ) * ux + ( n - y ) * uy ) < half && Math.abs( ( e - x ) * uy - ( n - y ) * ux ) < 4 ) most = past;
			return most;

		},
		update( camera ) {

			const { x, z } = camera;
			if ( Math.hypot( x - last.x, z - last.z ) > 6 ) {

				last.x = x; last.z = z;
				for ( const cell of list ) {

					const d = Math.max( Math.abs( cell.x - x ), Math.abs( cell.z - z ), Math.hypot( cell.x - x, cell.z - z ) - SQUARE * 0.2 ) - SQUARE * 0.5;
					const level = d < FINE ? 3 : d < SMALL ? 2 : d < FAR ? 1 : 0;
					if ( level !== cell.level ) setLevel( cell, level );

				}

				for ( const { mesh, reach } of extras ) mesh.visible = mesh.boundingSphere ? mesh.boundingSphere.center.distanceTo( v.set( x, camera.y, z ) ) < mesh.boundingSphere.radius + reach : true;

			}

			// The crossings' lights, a few times a second, and what hung on a light that's been knocked down.
			const now = performance.now();
			if ( now - last.at < 300 ) return;
			last.at = now;
			for ( const light of lights ) {

				const { signal: { matrix, mesh, i, approach }, at: from, count: some } = light;
				if ( Math.abs( matrix.elements[ 12 ] - x ) > SMALL || Math.abs( matrix.elements[ 14 ] - z ) > SMALL ) continue;
				const array = mesh.instanceMatrix.array, fallen = ! array[ i * 16 ] && ! array[ i * 16 + 2 ];
				const state = fallen ? 'down' : approach && lightOf( approach.junction, approach.group, NOW.clock ) === 'green' ? 'walk' : 'hand';
				if ( state === light.now ) continue;
				light.now = state;
				for ( let k = from; k < from + some; k ++ ) { off[ k ] = fallen || k === light.walk && state !== 'walk' || k === light.hand && state !== 'hand' ? 1 : 0; show( k ); }

			}

		},
		dispose() { batch.dispose(); for ( const { mesh } of extras ) mesh.geometry.dispose(), mesh.dispose?.(); },
	};

}

// Things whose name in smash.js is another's already.
const SPARE = { chimney: 'steamstack', muni: 'paypost', mailbox: 'usmail', post: 'nameblades', blade: 'ny-blade' };

let wellMade = null;
// The way down to the subway: a flat board that shows what would be seen through it, worked out from where it's looked
// at from: the steps going down from its -x end, white tiled walls, and dark at the bottom. (No hole's cut in the street.)
function wellPaint() {

	if ( wellMade ) return wellMade;
	const material = new MeshLambertMaterial( { color: 0xffffff, side: DoubleSide } );
	material.name = 'subway-stairs';
	material.onBeforeCompile = shader => {

		shader.uniforms.kerbDark = NIGHT;
		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vWell;\nvarying vec3 vRay;' )
			.replace( '#include <project_vertex>', `#include <project_vertex>
				vWell = position;
				#ifdef USE_INSTANCING
				vRay = transpose( mat3( instanceMatrix ) ) * ( ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition );
				#else
				vRay = position;
				#endif` );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vWell;\nvarying vec3 vRay;\nuniform float kerbDark;' )
			.replace( '#include <color_fragment>', `#include <color_fragment>
				vec3 way = normalize( vRay );
				float x0 = ${ ( - WELL.long / 2 ).toFixed( 3 ) }, x1 = ${ ( WELL.long / 2 ).toFixed( 3 ) }, side = ${ ( WELL.wide / 2 ).toFixed( 3 ) }, steep = 0.58;
				// How far on the sides, the end and the steps are.
				float a = ( ( way.z > 0.0 ? side : - side ) - vWell.z ) / ( abs( way.z ) < 1e-4 ? 1e-4 : way.z );
				float b = way.x > 1e-4 ? ( x1 - vWell.x ) / way.x : 1e4;
				float fall = way.y + steep * way.x, c = fall < - 1e-4 ? - steep * ( vWell.x - x0 ) / fall : 1e4;
				float t = min( a, min( b, c ) );
				vec3 p = vWell + way * t;
				vec3 dye;
				if ( t == c ) {

					// A step every 29 cm: its top, its edge, and its front in the shade.
					float k = fract( ( p.x - x0 ) / 0.29 );
					dye = mix( vec3( 0.30, 0.29, 0.27 ), vec3( 0.07, 0.07, 0.068 ), smoothstep( 0.62, 0.7, k ) );
					dye = mix( dye, vec3( 0.55, 0.47, 0.16 ), step( 0.55, k ) * step( k, 0.64 ) );

				} else {

					vec2 tile = vec2( t == a ? p.x : p.z, p.y ) / vec2( 0.16, 0.08 );
					tile.x += 0.5 * mod( floor( tile.y ), 2.0 );
					vec2 g = abs( fract( tile ) - 0.5 );
					dye = mix( vec3( 0.62, 0.61, 0.56 ), vec3( 0.32, 0.31, 0.28 ), step( 0.46, max( g.x, g.y * 0.94 ) ) );
					if ( p.y > - 0.22 ) dye = vec3( 0.34, 0.33, 0.31 );
					// (The way on, under the street.)
					if ( t == b && p.y < - 1.1 ) dye = vec3( 0.02 );

				}

				float deepness = clamp( - p.y / 2.8, 0.0, 1.0 );
				diffuseColor.rgb = dye * mix( 0.85, 0.12, deepness );
				float glim = mix( 0.25, 1.0, deepness ) * ( 0.10 + 0.5 * kerbDark );` )
			.replace( '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += dye * vec3( 1.0, 0.93, 0.78 ) * glim * 0.4;' );

	};
	material.customProgramCacheKey = () => 'subway-stairs';
	return wellMade = material;

}

// Steam from the tops of the chimneys: soft puffs that rise, spread and thin out on the wind, all of it worked out on the graphics card.
let puff = null;
const clockNow = { value: 0 };
function steam( tops ) {

	puff ??= new ShaderMaterial( {
		uniforms: { ...UniformsUtils.clone( UniformsLib.fog ), now: clockNow, dark: NIGHT }, transparent: true, depthWrite: false, fog: true, side: DoubleSide,
		vertexShader: /* glsl */`
			attribute vec4 from;
			uniform float now;
			varying vec2 vAt;
			varying vec2 vLife;
			#include <fog_pars_vertex>
			void main() {

				float life = fract( now * 0.16 + from.w );
				float size = 0.32 + life * 1.9;
				vec3 at = from.xyz + vec3( 1.7 * life * life + 0.25 * sin( from.w * 40.0 + life * 5.0 ) * life, 3.4 * life - 0.9 * life * life, 0.8 * life * life );
				vAt = position.xy; vLife = vec2( life, from.w );
				vec4 mvPosition = modelViewMatrix * vec4( at, 1.0 );
				mvPosition.xy += position.xy * size;
				gl_Position = projectionMatrix * mvPosition;
				#include <fog_vertex>

			}`,
		fragmentShader: /* glsl */`
			uniform float dark;
			varying vec2 vAt;
			varying vec2 vLife;
			#include <fog_pars_fragment>
			void main() {

				float r = length( vAt ) * 2.0;
				float curl = sin( vAt.x * 9.0 + vLife.y * 31.0 + vLife.x * 6.0 ) * sin( vAt.y * 8.0 - vLife.y * 17.0 - vLife.x * 4.0 );
				float thick = smoothstep( 1.0, 0.15, r + curl * 0.22 ) * smoothstep( 0.0, 0.07, vLife.x ) * pow( 1.0 - vLife.x, 1.3 ) * 0.5;
				if ( thick < 0.004 ) discard;
				gl_FragColor = vec4( vec3( 0.86, 0.88, 0.9 ) * mix( 1.0, 0.2, dark ), thick );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
				#include <fog_fragment>

			}`,
	} );
	const EACH = TOUCH ? 6 : 11, mesh = new InstancedMesh( new PlaneGeometry( 1, 1 ), puff, tops.length * EACH ), from = new Float32Array( tops.length * EACH * 4 );
	const one = new Matrix4();
	tops.forEach( ( top, i ) => { for ( let k = 0; k < EACH; k ++ ) from.set( [ ...top, ( k + ( i % 3 ) / 3 ) / EACH ], ( i * EACH + k ) * 4 ), mesh.setMatrixAt( i * EACH + k, one ); } );
	mesh.geometry.setAttribute( 'from', new InstancedBufferAttribute( from, 4 ) );
	mesh.name = 'steam';
	mesh.frustumCulled = false;
	mesh.castShadow = mesh.receiveShadow = false;
	mesh.renderOrder = 3;
	mesh.onBeforeRender = () => { clockNow.value = performance.now() / 1000 % 5000; };
	return mesh;

}
