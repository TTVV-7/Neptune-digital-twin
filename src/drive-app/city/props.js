import { airfieldTest } from './airfields.js';
import { swathOf } from './cableways.js';
import { UNKNOWN, canopyTrees } from './land-cover.js';
import { atStart, inView, inYard } from './icon-places.js';
import { lionYards } from './own-bridges.js';
import { streetImpacts } from './impacts.js';
import { smashing } from './smash.js';
import { besideRoads } from './build.js';
import { Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { packed } from './packed.js';
import { drivesOn } from './driving-side.js';
import { avenueTest, LOOKS, pickKind } from './looks.js';
import { PALM_HEIGHT, palmParts } from './palms.js';
import { loadFoliage, Planting } from './foliage.js';
import { skyTrees, underPark } from './sky-parks.js';
import { within } from './real-trees.js';
import { TREES } from './street-records.js';
import { isLamp, lampFor, lampParts, TOPS, WIDE } from './lamp-posts.js';
import { characterOf } from './street-character.js';
import { swaying } from './wind.js';
import { whole } from './slices.js';
import { kerbKinds, lampsOf } from './new-york-kerb.js';
import { mirrored } from './signals.js';
import { ownStops } from './new-york-plan.js';
import { european } from './regions.js';
import { lotTest, postsIn } from './car-parks.js';
import { mownRings } from './golf-plan.js';
import { NEWEST } from '../fetch-again.js';
import { laidTest } from './pavement.js';

// The city's trees and street things (scripts/blender/city-props.py's models): street trees,
// lamps, traffic signals, benches, hydrants and bus stops where OpenStreetMap has them, and trees
// filling the parks and woods (firs and cedars in Stanley Park's forest, mostly maples elsewhere).
// The trees and shrubs are foliage.js's. The street things are instanced, a few meshes per kind per
// 200 m square of the city, each square's shown only near (see update). The plain trees here (the
// kit's own, and the kinds made from them) are for when foliage.js's can't be had, and ?leaves=0:
// each square's detailed ones near the camera, plainer ones further off. Only street props go into the
// smaller collision grid. A city with lamp posts of its own (street-character.js) has those (lamp-posts.js).

const URL = '/cities/kit/props.glb';
const CELL = 200;
// How far (m) each kind of thing shows: near (the detailed model), and far (its plain one, if any).
// A phone or tablet draws the detailed ones and the street things nearer, and nothing past its fog.
const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
// (The detailed trees are 700 triangles each and a city has tens of thousands: only the nearest few
// squares get them, or they're most of what the graphics card draws.)
const NEAR = TOUCH ? 150 : 240;
const FAR = TOUCH ? 800 : 1300;
const STREET = TOUCH ? 220 : 360;
// Every kind that's a tree (kept off pitches, shown far off, not a street thing).
const WOODS = [ 'maple', 'linden', 'plane', 'cherry', 'fir', 'cedar', 'palm', 'jacaranda', 'birch', 'oak', 'aspen', 'pine', 'spruce', 'olive', 'umbrella', 'cypress', 'ginkgo', 'zelkova', 'bonsai', 'royal', 'coconut', 'banyan', 'ashoka', 'juniper',
	// (Each city's own, city-plants.js.)
	'gum', 'flame', 'raintree', 'willow', 'liveoak', 'date', 'orange', 'camphor', 'ficus', 'fig', 'magnolia', 'neem', 'ipe', 'lapacho', 'shower', 'myrtle', 'cactus' ];
// More kinds of tree for the woods, made from the file's maple and fir: a model's shape stretched
// (wide, tall) and its leaves and bark in their own colours. A birch slim with a white trunk, an oak
// broad and low and darker, an aspen slim and gold-green, a pine an open, flat-topped fir in a
// grey-green, a spruce a narrow dark fir.
const VARIANTS = {
	birch: { from: 'maple', wide: 0.62, tall: 1.12, leaves: [ 0.15, 0.26, 0.06 ], bark: [ 0.62, 0.6, 0.55 ] },
	oak: { from: 'maple', wide: 1.35, tall: 0.88, leaves: [ 0.06, 0.13, 0.035 ], bark: [ 0.08, 0.06, 0.045 ] },
	aspen: { from: 'maple', wide: 0.7, tall: 1.05, leaves: [ 0.26, 0.27, 0.05 ], bark: [ 0.45, 0.44, 0.38 ] },
	pine: { from: 'fir', wide: 1.4, tall: 0.62, leaves: [ 0.06, 0.1, 0.06 ], bark: [ 0.16, 0.08, 0.05 ] },
	spruce: { from: 'fir', wide: 0.72, tall: 0.9, leaves: [ 0.02, 0.055, 0.035 ] },
	// Round the Mediterranean and other dry-summer coasts: olives, stone pines, Italian cypresses.
	olive: { from: 'maple', wide: 0.72, tall: 0.61, leaves: [ 0.13, 0.17, 0.09 ] },
	// (An umbrella pine: a bare trunk most of the way, the crown pressed out flat and wide at its top. `tall` over the maple's 9.8 m.)
	umbrella: { from: 'maple', wide: 1, tall: 1.55, leaves: [ 0.045, 0.095, 0.035 ], bark: [ 0.17, 0.09, 0.055 ], shape: parasol },
	cypress: { from: 'cedar', wide: 0.3, tall: 0.54, leaves: [ 0.03, 0.07, 0.03 ] },
	// Tokyo's: ginkgos, cut slim and tall; zelkovas, high and spreading; the pines of its gardens, low and flat.
	ginkgo: { from: 'maple', wide: 0.5, tall: 1.02, leaves: [ 0.17, 0.25, 0.04 ], bark: [ 0.2, 0.18, 0.15 ] },
	zelkova: { from: 'maple', wide: 0.95, tall: 1.12, leaves: [ 0.09, 0.17, 0.045 ], bark: [ 0.24, 0.21, 0.18 ] },
	bonsai: { from: 'maple', wide: 0.85, tall: 0.6, leaves: [ 0.035, 0.085, 0.035 ], bark: [ 0.13, 0.07, 0.045 ] },
	// Miami's and India's: royal palms and coconut palms, banyans, and the narrow weeping ashoka by the gate.
	royal: { from: 'palm', wide: 1, tall: 1.1 },
	coconut: { from: 'palm', wide: 1, tall: 0.75 },
	banyan: { from: 'maple', wide: 1.9, tall: 1.2, leaves: [ 0.06, 0.14, 0.035 ], bark: [ 0.2, 0.17, 0.14 ] },
	ashoka: { from: 'cedar', wide: 0.3, tall: 0.5, leaves: [ 0.06, 0.13, 0.03 ] },
	// Dry country's (wonders.js).
	juniper: { from: 'maple', wide: 0.5, tall: 0.36, leaves: [ 0.06, 0.09, 0.045 ], bark: [ 0.16, 0.12, 0.09 ] },
	// Each city's own (city-plants.js): as tall here as foliage.js draws them.
	gum: { from: 'maple', wide: 1.1, tall: 1.73, leaves: [ 0.13, 0.18, 0.1 ], bark: [ 0.5, 0.46, 0.4 ] },
	flame: { from: 'maple', wide: 1.5, tall: 0.82, leaves: [ 0.5, 0.08, 0.03 ] },
	raintree: { from: 'maple', wide: 2.2, tall: 1.43, leaves: [ 0.07, 0.15, 0.035 ] },
	willow: { from: 'maple', wide: 1.2, tall: 1.02, leaves: [ 0.17, 0.24, 0.07 ] },
	liveoak: { from: 'maple', wide: 2, tall: 1.07, leaves: [ 0.06, 0.12, 0.04 ], bark: [ 0.12, 0.1, 0.08 ] },
	date: { from: 'palm', wide: 1.1, tall: 0.86 },
	orange: { from: 'maple', wide: 0.45, tall: 0.47, leaves: [ 0.05, 0.13, 0.03 ] },
	camphor: { from: 'maple', wide: 1.3, tall: 1.33, leaves: [ 0.07, 0.14, 0.035 ] },
	ficus: { from: 'maple', wide: 0.85, tall: 0.78, leaves: [ 0.04, 0.11, 0.03 ] },
	fig: { from: 'maple', wide: 1.8, tall: 1.45, leaves: [ 0.04, 0.1, 0.03 ] },
	magnolia: { from: 'maple', wide: 1, tall: 1.01, leaves: [ 0.04, 0.1, 0.035 ] },
	neem: { from: 'maple', wide: 1, tall: 1.2, leaves: [ 0.08, 0.16, 0.04 ] },
	ipe: { from: 'maple', wide: 0.8, tall: 0.86, leaves: [ 0.6, 0.42, 0.03 ] },
	lapacho: { from: 'maple', wide: 0.8, tall: 0.86, leaves: [ 0.5, 0.14, 0.32 ] },
	shower: { from: 'maple', wide: 0.85, tall: 0.9, leaves: [ 0.5, 0.42, 0.09 ] },
	myrtle: { from: 'maple', wide: 0.5, tall: 0.51, leaves: [ 0.5, 0.14, 0.26 ] },
	cactus: { from: 'cedar', wide: 0.1, tall: 0.21, leaves: [ 0.07, 0.12, 0.05 ] },
};
// The maple's shape turned into an umbrella pine's: its trunk drawn out to 10 m and more, its crown pressed into a wide, flat-bottomed dome on top.
function parasol( geometry ) {

	const p = geometry.attributes.position, leaves = p.count > 200;
	for ( let i = 0; i < p.count; i ++ ) {

		const x = p.getX( i ), y = p.getY( i ), z = p.getZ( i );
		if ( leaves ) {

			const t = Math.min( 1, Math.max( 0, ( y - 2.6 ) / 7.2 ) ), was = 3.7 * Math.sqrt( Math.max( 0.16, 1 - ( ( t - 0.45 ) / 0.6 ) ** 2 ) ), k = 5.5 * Math.sqrt( 1 - 0.86 * t * t ) / was;
			p.setXYZ( i, x * k, 11.2 + 4 * t, z * k );

		} else p.setXYZ( i, x * ( y > 2.2 ? 1.5 : 1 ), y > 2.2 ? 10.2 + ( y - 2.2 ) * 1.05 : y * 10.2 / 2.2, z * ( y > 2.2 ? 1.5 : 1 ) );

	}

	return geometry;

}
// The cone-shaped ones (their sizes are a fir's).
// The bushes that stand as plain ones where foliage.js's can't be had.
const FLOWERS = new Set( [ 'bougainvillea', 'oleander', 'hibiscus', 'azalea', 'hydrangea', 'rose', 'lavender', 'agave', 'sage' ] );
const CONES = new Set( [ 'fir', 'pine', 'spruce' ] );

let loading = null;

export function loadProps() {

	loading ??= Promise.all( [ packed( new GLTFLoader() ).loadAsync( URL ), loadFoliage() ] ).then( ( [ gltf, foliage ] ) => {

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

		// A signal's heads look back along its street at the traffic keeping to the other side of it
		// from its post: turned round (mirrored front to back), its unlit lamps dark (signals.js lights
		// the one that's on).
		for ( const { geometry, material } of kinds.signal ?? [] ) {

			geometry.scale( 1, 1, - 1 );
			const index = geometry.index.array;
			for ( let i = 0; i < index.length; i += 3 ) [ index[ i ], index[ i + 1 ] ] = [ index[ i + 1 ], index[ i ] ];
			if ( /^(red|amber|green)$/.test( material.name ) ) material.color.multiplyScalar( 0.22 );

		}

		// And one with its arm the other way, for where they drive on the left.
		if ( kinds.signal ) kinds.signalleft = kinds.signal.map( ( { geometry, material } ) => ( { geometry: mirrored( geometry ), material } ) );

		// The trees other regions have (looks.js): a fan palm made in code, and a jacaranda (the
		// cherry's shape in its own purple).
		kinds.palm = palmParts();
		kinds.palm_far = palmParts( true );
		for ( const name of [ 'cherry', 'cherry_far' ] ) if ( kinds[ name ] ) kinds[ name.replace( 'cherry', 'jacaranda' ) ] = kinds[ name ].map( ( { geometry, material } ) => {

			if ( material.name !== 'blossom' ) return { geometry, material };
			const purple = material.clone();
			purple.color.setRGB( 0.36, 0.3, 0.74 );
			return { geometry, material: purple };

		} );
		for ( const [ name, v ] of Object.entries( VARIANTS ) ) for ( const end of [ '', '_far' ] ) {

			const base = kinds[ v.from + end ];
			if ( ! base ) continue;
			kinds[ name + end ] = base.map( ( { geometry, material } ) => {

				const leafy = /leaves|fir/.test( material.name ), barky = /bark/.test( material.name );
				const colour = leafy ? v.leaves : barky ? v.bark : null;
				const own = colour ? material.clone() : material;
				// (A fir's second, lighter green stays lighter.)
				if ( colour ) own.color.setRGB( ...colour ).multiplyScalar( leafy && /2$/.test( material.name ) ? 1.25 : 1 );
				return { geometry: v.shape ? v.shape( geometry.clone() ) : geometry.clone().scale( v.wide, v.tall, v.wide ), material: own };

			} );

		}
		// A boulder for bare and stony ground: a squat, flat-faced stone, half in the earth.
		const stone = new IcosahedronGeometry( 1, 0 ).scale( 1, 0.62, 0.84 ).rotateY( 0.4 ).translate( 0, 0.18, 0 );
		kinds.rock = [ { geometry: stone, material: new MeshLambertMaterial( { color: 0x8f8b83, flatShading: true } ) } ];
		// Every tree in the wind (wind.js): trunks lean, crowns lean further and their leaves shiver.
		for ( const [ name, parts ] of Object.entries( kinds ) ) {

			if ( ! WOODS.includes( name.replace( /_far$/, '' ) ) ) continue;
			for ( const { material } of parts ) swaying( material, { bend: 1, flutter: /bark/.test( material.name ) ? 0 : 1 } );

		}
		kinds.foliage = foliage;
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

		const res = await fetch( cityFile.replace( /\.json$/, '.trees.bin' ), NEWEST );
		if ( ! res.ok || ! /octet|binary/.test( res.headers.get( 'content-type' ) ?? 'octet' ) ) return null;
		const list = new Int16Array( await res.arrayBuffer() );
		return list.length >= 4 ? list : null;

	} catch {

		return null;

	}

}

// Each kind of tree model's own height (m) at scale 1, to grow it to the tree's real height.
const TREE = [ [ 'maple', 9.8 ], [ 'cherry', 7.7 ], [ 'cedar', 23.9 ], [ 'fir', 32.3 ] ];
const TALL = { ...Object.fromEntries( TREE ), linden: 9.8, plane: 9.8, palm: PALM_HEIGHT, jacaranda: 9, juniper: 3.6 };
for ( const [ name, v ] of Object.entries( VARIANTS ) ) TALL[ name ] = TALL[ v.from ] * v.tall;
// The highest (m) the kinds that never grow tall do, and the broadleaves whose models would be as wide as a house.
const HIGHEST = { cherry: 9, olive: 8, jacaranda: 13, bonsai: 7, umbrella: 20, cypress: 20, palm: 20, coconut: 20, royal: 24, maple: 20, linden: 21, plane: 23, oak: 19, birch: 20, aspen: 20, zelkova: 22, ginkgo: 22, ashoka: 18, banyan: 20, gum: 35, flame: 10, raintree: 25, willow: 16, liveoak: 18, date: 18, orange: 5, camphor: 22, ficus: 9, fig: 24, magnolia: 16, neem: 18, ipe: 14, lapacho: 14, shower: 11, myrtle: 7, cactus: 9, juniper: 7 };
// A tree's scale by its kind where the map gives no height: a palm 9 to 20 m, the rest about their model's.
const sized = ( kind, random ) => kind === 'palm' ? ( 9 + random() * 11 ) / PALM_HEIGHT : 0.75 + random() * 0.5;

export const buildProps = ( ...args ) => whole( propsParts( ...args ) );

// The same, a part at a time (slices.js).
export function* propsParts( city, kinds, { at, roadsNear, nearestRoad, nearestStreet = nearestRoad, onWalk = null, trees = true, streetTrees = null, clear = null, cut = null, spots = null, lone = null, look = LOOKS[ 'pacific-northwest' ], wild = null, yards = null, indoors = null } ) {

	const group = new Group();
	group.name = 'props';
	// (New York's traffic lights and hydrants are its own, and Europe's lights.)
	const own = kerbKinds( city );
	kinds = { ...kinds, ...own };
	const random = seeded( 1234 );
	const beside = besideRoads( roadsNear );
	// How far from a road's edge each keeps its middle (m).
	const STANDS = { maple: 0.5, linden: 0.5, plane: 0.5, cherry: 0.5, fir: 0.7, cedar: 0.7, palm: 0.4, jacaranda: 0.5, birch: 0.5, oak: 0.6, aspen: 0.5, pine: 0.7, spruce: 0.7, olive: 0.5, umbrella: 0.6, cypress: 0.5, ginkgo: 0.5, zelkova: 0.5, bonsai: 0.6, royal: 0.5, coconut: 0.5, banyan: 0.8, ashoka: 0.5, gum: 0.6, flame: 0.6, raintree: 0.8, willow: 0.6, liveoak: 0.8, date: 0.6, orange: 0.4, camphor: 0.6, ficus: 0.5, fig: 0.8, magnolia: 0.5, neem: 0.5, ipe: 0.5, lapacho: 0.5, shower: 0.5, myrtle: 0.4, cactus: 0.5, bench: 0.6, stop: 0.4, shrub: 0.5 };
	// (A city's own lamp posts: street-character.js.)
	const character = characterOf( city );
	// What goes where: kind -> [ [ east, north, heading (rad), scale ], ... ].
	const placed = {}, beneath = underPark( city.skyparks );
	// (No tree or bush on a sports pitch: `clear`; nor in the way of a landmark's best view.)
	// (Nor in the clear strip mown beside a highway, so cars that leave it don't meet a trunk.)
	const views = [ ...city.landmarks ?? [], ...city.views ?? [] ];
	const BUSHES = new Set( [ 'shrub', 'rock', 'sage', look.bush ] ), WOOD = new Set( WOODS ), verge = deckTest( city.roads, road => road[ 7 ] && ! road[ 6 ] ? road[ 7 ] === 1 ? 7 : 4 : null );
	// (Nor on an airport's pavement, nor any tree near its runways.)
	const field = airfieldTest( city.airport );
	// (Nor before the lions at the way onto a bridge that has them, lions-gate.js.)
	const gates = lionYards( city.bridges );
	// (Nor in the strip felled under a ski lift or a zip line.)
	const wires = swathOf( city.cableways, at );
	const put = ( kind, east, north, heading, scale = 1, park = false ) => {

		if ( field && ( WOOD.has( kind ) || BUSHES.has( kind ) ? field.clear( east, north ) : field.on( east, north, 5 ) ) ) return;
		// (Nor anything on a landmark's own ground.)
		if ( inYard( city.landmarks, east, north ) || inYard( gates, east, north ) ) return;
		if ( BUSHES.has( kind ) && clear?.( east, north ) ) return;
		if ( WOOD.has( kind ) && ( clear?.( east, north ) || inView( views, east, north ) || verge( east, north ) || wires( east, north ) ) ) return;
		// (Nor a lamp in the middle of the picture a drive to a landmark begins with.)
		if ( kind.startsWith( 'lamp' ) && atStart( views, east, north ) ) return;
		// (Nothing on a road: a trunk or a post still in one goes to its side, or is left out.)
		const spot = beside( east, north, STANDS[ kind ] ?? 0.3, 4 );
		if ( ! spot ) return;
		[ east, north ] = spot;
		// (Nor anything over a ramp down to a tunnel.)
		if ( cut?.( east, north ) || beneath( east, north ) ) return;
		( placed[ kind ] ??= [] ).push( [ east, north, heading, scale, park ] );

	};
	const props = city.props ?? {};
	// How far the wild's trees, shrubs, grass and rocks were thinned (a square joined on later is
	// planted as thinly: `wild`, { thin, most }).
	let thinned = null;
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
	const stranded = laidTest( onWalk );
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

		if ( ! stranded( east, north ) ) fn( east, north );

	};

	// (Where every tree's a real one: real-trees.js. None's made up there but in the forest past the last houses.)
	const woods = kinds.foliage && trees ? city.woods : null, known = ( e, n ) => !! woods && within( woods.ring, e, n );
	if ( woods ) {

		const { columns, rows, spacing, west, north, kinds: grounds } = city.ground, forest = ( city.ground.kinds_names ?? city.ground.kinds_list ?? [] ).indexOf( 'forest' );
		const names = city.ground.kinds_names ?? city.ground.kinds_list ?? [ 'land', 'sea', 'green', 'sand', 'lake' ], wet = [ names.indexOf( 'sea' ), names.indexOf( 'lake' ) ];
		const ground = ( e, n ) => grounds[ Math.max( 0, Math.min( rows - 1, Math.round( ( north - n ) / spacing ) ) ) * columns + Math.max( 0, Math.min( columns - 1, Math.round( ( e - west ) / spacing ) ) ) ];
		// (Nor on a bridge: to the lidar a deck stands as high over the water as a tree does. Nor on the water: a marina's masts do too. Nor in a building or a tank: things on roofs do.)
		const decks = deckTest( city.roads );
		for ( let i = 0; i + 3 < woods.trees.length; i += 4 ) {

			if ( i % 160 === 156 ) yield;
			const e = woods.trees[ i ] / 4, n = woods.trees[ i + 1 ] / 4, kind = TREES[ woods.trees[ i + 2 ] ];
			const on = ground( e, n );
			if ( forest >= 0 && on === forest || on >= 0 && wet.includes( on ) || decks( e, n ) || indoors?.( e, n ) ) continue;
			put( kind, e, n, random() * 6.28, Math.min( 42, woods.trees[ i + 3 ] / 10 ) * ( 0.92 + random() * 0.16 ) / TALL[ kind ], 1 );

		}

	}

	const onStreet = kind => sized( kind, random ) * ( look.small ?? 1 ), avenue = avenueTest( look, city );
	if ( trees ) {

		if ( city.trees ) {

			// The real street trees of a built place whose city lists them (street-records.js): where each stands, of its own kind, as tall as it is.
			for ( let i = 0; i + 3 < city.trees.length; i += 4 ) {

				if ( i % 160 === 156 ) yield;
				const kind = TREES[ city.trees[ i + 2 ] ], drawn = kinds.foliage || kinds[ kind ] ? kind : 'maple';
				kerb( ( e, n ) => put( drawn, ...boulevard( e, n ), random() * 6.28, city.trees[ i + 3 ] / 10 * ( 0.92 + random() * 0.16 ) / TALL[ drawn ] ) )( city.trees[ i ] / 4, city.trees[ i + 1 ] / 4 );

			}

		} else if ( streetTrees ) {

			// The real street trees: each where it stands, its kind and height.
			for ( let i = 0; i + 3 < streetTrees.length; i += 4 ) {

				if ( i % 160 === 156 ) yield;
				const [ kind, tall ] = TREE[ streetTrees[ i + 2 ] ] ?? TREE[ 0 ];
				// (A conifer on a street is kept under 20 m: the tallest of the real ones, 30 m and more,
				// dwarf the street's buildings as the models' wide crowns draw them.)
				const scale = Math.min( 1.9, streetTrees[ i + 2 ] >= 2 ? 20 / tall : Infinity, Math.max( 0.25, streetTrees[ i + 3 ] / 10 / tall ) );
				kerb( ( e, n ) => put( kind, ...boulevard( e, n ), random() * 6.28, scale ) )( streetTrees[ i ] / 4, streetTrees[ i + 1 ] / 4 );

			}

		}

		if ( city.listed || ! city.trees && ! streetTrees ) each( props.tree, kerb( ( e, n ) => { if ( known( e, n ) ) return; const kind = pickKind( avenue( e, n ) ?? look.street, random() ); put( kind, ...boulevard( e, n ), random() * 6.28, onStreet( kind ) ); } ) );
		// Avenues and other rows (tree-rows-plan.js), each of one kind and much of a height.
		for ( const { kind: said, pick, at: spots } of city.treeRows ?? [] ) {

			yield;
			const kind = said && ( kinds.foliage || kinds[ said ] ) ? said : pickKind( avenue( spots[ 0 ] / 10, spots[ 1 ] / 10 ) ?? look.street, pick ), size = onStreet( kind ), wide = said === 'cypress' || said === 'cedar' || said === 'spruce' ? 0.6 : 1;
			each( spots, kerb( ( e, n ) => { if ( ! known( e, n ) ) put( kind, e, n, random() * 6.28, size * wide * ( 0.92 + random() * 0.16 ) ); } ) );

		}
		// Where the map has few street trees (fewer than one to 60 m of street) and the city
		// no list of its own, they're made up: along each side of most streets, every `look.gap` m, one
		// kind to a street as a city plants them, on the sidewalk by the kerb.
		const streets = ( city.roads ?? [] ).filter( road => road[ 2 ] !== 'path' && ! road[ 7 ] && road[ 1 ] >= 6 && road[ 1 ] <= 26 && ! ( Array.isArray( road[ 3 ] ) && road[ 3 ].length ) );
		const run = line => { let sum = 0; for ( let i = 2; i + 1 < line.length; i += 2 ) sum += Math.hypot( line[ i ] - line[ i - 2 ], line[ i + 1 ] - line[ i - 1 ] ) / 10; return sum; };
		const mapped = ( streetTrees?.length ?? 0 ) / 4 + ( props.tree?.length ?? 0 ) / 2;
		const bareMap = mapped < streets.reduce( ( sum, road ) => sum + run( road[ 0 ] ), 0 ) / 60;
		// Where the map has trees enough but not on every street, a street known for them ( `avenues` ), and in towns that line
		// their wide streets with them ( `lined`, how wide, m ) each of those, still gets its rows wherever none of the map's own stands near.
		const own_ = new Set(), cellOf = ( e, n ) => Math.floor( e / 9 ) * 8192 + Math.floor( n / 9 );
		if ( ! bareMap ) each( props.tree, ( e, n ) => own_.add( cellOf( e, n ) ) );
		for ( const row of city.treeRows ?? [] ) each( row.at, ( e, n ) => own_.add( cellOf( e, n ) ) );
		const stands = ( e, n ) => { for ( let i = - 9; i < 10; i += 9 ) for ( let k = - 9; k < 10; k += 9 ) if ( own_.has( cellOf( e + i, n + k ) ) ) return true; return false; };
		// (`look.fill`: a city whose trees are mapped in some streets only has them made up in the others.)
		const cells = new Map(), blockOf = ( e, n ) => Math.floor( e / 30 ) * 8192 + Math.floor( n / 30 );
		if ( look.fill ) each( props.tree, ( e, n ) => cells.set( blockOf( e, n ), ( cells.get( blockOf( e, n ) ) ?? 0 ) + 1 ) );
		const wooded = line => {

			let seen = 0, asked = 0;
			for ( let i = 0; i + 3 < line.length; i += 2 ) for ( let k = 0, steps = Math.max( 1, Math.round( Math.hypot( line[ i + 2 ] - line[ i ], line[ i + 3 ] - line[ i + 1 ] ) / 300 ) ); k < steps; k ++, asked ++ ) seen += cells.has( blockOf( ( line[ i ] + ( line[ i + 2 ] - line[ i ] ) * k / steps ) / 10, ( line[ i + 1 ] + ( line[ i + 3 ] - line[ i + 1 ] ) * k / steps ) / 10 ) ) ? 1 : 0;
			return seen > asked * 0.4;

		};
		if ( ! streetTrees && ! city.trees && look.gap ) streets.forEach( ( [ line, width ], index ) => {

			const hash = ( ( index + 1 ) * 2654435761 >>> 0 ) / 4294967296;
			const mid = ( line.length >> 2 ) * 2, own = avenue( line[ mid ] / 10, line[ mid + 1 ] / 10 );
			if ( ! own && ( bareMap || look.fill ? hash < ( look.bare ?? 0.22 ) : ! ( width >= look.lined ) ) ) return;	// a street with none
			if ( look.fill && wooded( line ) ) return;
			const kind = pickKind( own ?? look.street, ( hash * 7.31 ) % 1 );
			const gap = look.gap * ( kind === 'palm' ? 0.85 : 1 ), off = width / 2 + 0.95;
			let left = gap * ( 0.3 + random() * 0.6 );
			for ( let i = 2; i + 1 < line.length; i += 2 ) {

				const ax = line[ i - 2 ] / 10, ay = line[ i - 1 ] / 10, bx = line[ i ] / 10, by = line[ i + 1 ] / 10;
				const length = Math.hypot( bx - ax, by - ay );
				if ( length < 0.01 ) continue;
				const ux = ( bx - ax ) / length, uy = ( by - ay ) / length;
				for ( ; left < length; left += gap * ( 0.85 + random() * 0.3 ) ) for ( const side of [ - 1, 1 ] ) {

					const e = ax + ux * left + uy * side * off, n = ay + uy * left - ux * side * off;
					if ( onWalk && ! onWalk( e, n ) || known( e, n ) || own_.size && stands( e, n ) ) continue;
					put( kind, e, n, random() * 6.28, onStreet( kind ) );

				}
				left -= length;

			}

		} );
		yield;
		thinned = parkTrees( city, at, roadsNear, random, ( kind, e, n, heading, scale, forest ) => put( kind, e, n, heading, scale, forest ? 2 : 1 ), look, wild, known );

	}

	yield;
	const lampOf = ( e, n ) => character ? lampFor( character.lampAt( e, n ), e, n ) : 'lamp';
	each( props.lamp, kerb( ( e, n ) => put( lampOf( e, n ), e, n, toward( e, n ) ) ) );
	if ( ! city.calm ) streetLamps( city, props, ( e, n, heading ) => { if ( ! onWalk || onWalk( e, n ) ) put( lampOf( e, n ), e, n, heading ); }, character );
	if ( ! city.calm ) highwayLamps( city, props, ( e, n, heading ) => { if ( ! roadsNear( e, n, 0.3 ) ) put( 'lamp_cobra', e, n, heading, 1.5 ); } );
	// (And a car park's own, among its stalls.)
	for ( const [ e, n, heading ] of postsIn( city.bays ) ) put( 'lamp_lot', e, n, heading );
	const lamps = [];
	// The signals: at each way into a junction that has them (signals.js's `spots`), and the mapped ones
	// anywhere else (`lone`).
	const signals = [];
	const signal = ( e, n, heading, approach = null, left = false ) => {

		const kind = left ? 'signalleft' : 'signal', before = placed[ kind ]?.length ?? 0;
		put( kind, e, n, heading );
		if ( ( placed[ kind ]?.length ?? 0 ) > before ) signals.push( { spot: placed[ kind ][ before ], approach, left, ...lampsOf( city, left ) } );

	};

	for ( const { e, n, heading, approach, left } of spots ?? [] ) signal( e, n, heading, approach, left );
	yield;
	each( spots ? lone : props.signal, kerb( ( e, n ) => signal( e, n, toward( e, n ) ) ) );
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
	// (Europe's hydrants are mostly under a lid in the road, and none is the American kind.)
	if ( ! european( city.region ) ) each( city.street?.hydrants?.length ? city.street.hydrants : props.hydrant, atKerb( 0.75, ( e, n ) => put( 'hydrant', e, n, facing( e, n ) + Math.PI / 2 ) ) );
	if ( ! ownStops( city ) ) each( props.stop, atKerb( 0.9, ( e, n ) => put( 'stop', e, n, facing( e, n ) ) ) );

	yield;
	// Into squares, each with an instanced mesh per kind (and per far kind) and material.
	const smash = smashing();
	const impacts = streetImpacts( group, at, kind => smash?.score( kind ) );
	// The squares never move: one group whose matrices three.js needn't walk every frame.
	const fixed = new Group();
	fixed.updateMatrixWorld = () => {};
	fixed.isStill = true;
	group.add( fixed );
	const cells = new Map();
	// (The houses' own trees, as tall as district.js says.)
	if ( kinds.foliage && trees ) for ( const [ any, e, n, heading, tall ] of yards ?? [] ) if ( ! known( e, n ) ) {

		const kind = look.yard ? pickKind( look.yard, heading / 6 ) : any;
		( placed[ kind ] ??= [] ).push( [ e, n, heading, tall / ( TALL[ kind ] ?? 9 ), 1 ] );

	}
	// (Nor under a park up on a viaduct, whose own are up on it: sky-parks.js.)
	const raised = kinds.foliage && trees && city.skyparks ? skyTrees( city.skyparks, city.size[ 0 ] / 2 ) : [];
	const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), p = new Vector3(), up = new Vector3( 0, 1, 0 ), tint = new Color();
	// The trees and shrubs: foliage.js's, a tree of a kind at each spot. (Every tree can be hit, in a park or a
	// forest too: how hard by how tall it stands.)
	const planting = kinds.foliage && trees ? new Planting( kinds.foliage ) : null;
	if ( planting ) planting.byRoad = ( x, z, r ) => { const road = nearestStreet( - x, z, r + 16, true ); return !! road && Math.abs( ( - x - road[ 0 ] ) * road[ 4 ] - ( z - road[ 1 ] ) * road[ 3 ] ) < road[ 2 ] / 2 + r; };
	if ( planting && city.ground.snow ) { const g = city.ground; planting.snowAt = ( x, z ) => g.snow[ Math.min( g.rows - 1, Math.max( 0, Math.round( ( g.north - z ) / g.spacing ) ) ) * g.columns + Math.min( g.columns - 1, Math.max( 0, Math.round( ( - x - g.west ) / g.spacing ) ) ) ] / 255; }
	for ( const [ kind, e, y, n, tall ] of raised ) if ( Planting.has( kinds.foliage, kind ) ) planting.add( kind, - e, y, n, random() * 6.28, tall / ( TALL[ kind ] ?? 9 ) );
	for ( const [ kind, spots ] of Object.entries( placed ) ) {

		if ( planting && Planting.has( kinds.foliage, kind ) ) {

			let turn = 0;
			for ( const [ e, n, heading, scale, park ] of spots ) {

				if ( ++ turn % 50 === 0 ) yield;
				const i = planting.add( kind, - e, at( e, n ) - 0.05 + ( ! park && onWalk?.( e, n ) ? 0.36 : 0 ), n, Math.PI + heading, scale );
				if ( WOOD.has( kind ) ) impacts.add( e, n, kind, [ planting.handle ], i, planting.partsOf( i ), ( TALL[ kind ] ?? 9 ) * scale );

			}
			continue;

		}
		const parts = kinds[ kind ] ?? ( FLOWERS.has( kind ) ? kinds.shrub : lampParts( kind ) );
		if ( ! parts ) continue;
		const bySquare = new Map();
		for ( const spot of spots ) {

			const key = `${ Math.floor( spot[ 0 ] / CELL ) },${ Math.floor( spot[ 1 ] / CELL ) }`;
			if ( ! bySquare.has( key ) ) bySquare.set( key, [] );
			bySquare.get( key ).push( spot );

		}

		const far = kinds[ `${ kind }_far` ] ?? ( CONES.has( kind ) || kind === 'cedar' || kind === 'rock' ? kinds[ kind ] : null );
		const street = ! WOODS.includes( kind ) && kind !== 'rock';
		const tree = WOODS.includes( kind );
		for ( const [ key, list ] of bySquare ) {

			yield;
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
						// (No two trees quite the same green: each a little lighter or darker, warmer or cooler.)
						if ( tree ) {

							const a = Math.sin( e * 12.9898 + n * 78.233 ) * 43758.5453, b = Math.sin( e * 39.346 + n * 11.135 ) * 24634.6345;
							const light = 0.82 + ( a - Math.floor( a ) ) * 0.36, warm = ( b - Math.floor( b ) - 0.5 ) * 0.16;
							mesh.setColorAt( i, tint.setRGB( light * ( 1 + warm ), light, light * ( 1 - warm ) ) );

						}

					} );
					meshes.push( mesh );
					mesh.castShadow = into !== cell.far;
					mesh.computeBoundingSphere();
					mesh.frustumCulled = true;
					into.add( mesh );

				}

			};

			if ( street ) make( parts, cell.street );
			else {

				make( parts, cell.near );
				if ( far ) make( far, cell.far );

			}

			if ( kind === 'signal' || kind === 'signalleft' ) for ( const signal of signals ) {

				const i = list.indexOf( signal.spot );
				if ( i < 0 ) continue;
				signal.mesh = meshes[ 0 ];
				signal.i = i;
				signal.matrix = new Matrix4();
				meshes[ 0 ].getMatrixAt( i, signal.matrix );

			}

			// All materials and both levels of detail share the same instance index.
			list.forEach( ( [ e, n, , , park ], i ) => {

				// (Every tree can be hit, in a park or a forest too: how hard by how tall it stands.)
				if ( WOOD.has( kind ) ) impacts.add( e, n, kind, meshes, i, parts, ( TALL[ kind ] ?? 9 ) * list[ i ][ 3 ] );
				else if ( ! park && ( street || nearestRoad( e, n, 16 ) ) ) {

					const lamp = isLamp( kind ), thing = impacts.add( e, n, lamp ? 'lamp' : kind === 'signalleft' ? 'signal' : kind, meshes, i, parts );
					if ( lamp ) lamps.push( Object.assign( thing, { heading: list[ i ][ 2 ] }, TOPS[ kind ] ? { top: at( e, n ) + TOPS[ kind ] } : null, WIDE[ kind ] ) );

				}

			} );

		}

	}

	if ( planting ) {

		yield;
		planting.build();
		group.add( planting.group );

	}
	const list = [ ...cells.values() ], reach = { far: planting ? Infinity : FAR };
	// Each square's level of detail by its distance from the camera.
	const update = ( camera, driver, dt, east, north ) => {

		impacts.update( driver, dt, east, north );
		planting?.update( camera, reach.far );

		const ce = - camera.position.x, cn = camera.position.z, cy = camera.position.y;
		for ( const cell of list ) {

			const d = Math.hypot( cell.east - ce, cell.north - cn, ( cell.y - cy ) * 0.5 );
			cell.near.visible = d < NEAR;
			cell.far.visible = d >= NEAR && d < Math.min( FAR, reach.far );
			cell.street.visible = d < STREET;

		}

	};

	// (reach.far: how far (m) the trees show, less when a device can't keep up.)
	// (lamps: each one standing, `down` while it's knocked over: lighting.js lights them.)
	// Every trunk and post within r m of a spot, for what's stood on the sidewalk after them (models.js).
	const cellsOf = new Map(), SIDE = 8, LOW = /grass|shrub|rock|flower/;
	for ( const [ kind, spots ] of Object.entries( placed ) ) if ( ! LOW.test( kind ) ) for ( const [ e, n ] of spots ) {

		const key = `${ Math.floor( e / SIDE ) },${ Math.floor( n / SIDE ) }`;
		if ( cellsOf.has( key ) ) cellsOf.get( key ).push( [ e, n ] ); else cellsOf.set( key, [ [ e, n ] ] );

	}
	const postsBy = ( e, n, r ) => {

		const found = [];
		for ( let i = Math.floor( ( e - r ) / SIDE ); i <= Math.floor( ( e + r ) / SIDE ); i ++ ) for ( let j = Math.floor( ( n - r ) / SIDE ); j <= Math.floor( ( n + r ) / SIDE ); j ++ ) for ( const p of cellsOf.get( `${ i },${ j }` ) ?? [] ) if ( Math.hypot( p[ 0 ] - e, p[ 1 ] - n ) <= r ) found.push( p );
		return found;

	};

	// (kerbTrees: the street trees a city lists, where they came to stand, for the earth round their feet: new-york-plan.js.)
	const kerbTrees = city.trees ? Object.entries( placed ).flatMap( ( [ kind, spots ] ) => ( WOOD.has( kind ) ? spots.filter( ( [ e, n, , , park ] ) => ! park && ( ! onWalk || onWalk( e, n ) ) ).map( ( [ e, n ] ) => [ e, n ] ) : [] ) ) : [];
	return { group, postsBy, update, near: impacts.near, reach, lamps, kerbTrees, signals: signals.filter( signal => signal.matrix ), thin: thinned, dispose: impacts.dispose, count: Object.fromEntries( Object.entries( placed ).map( ( [ k, v ] ) => [ k, v.length ] ) ) };

}

// Whether a spot's on a bridge's deck, or within 2 m of its edge.
function deckTest( roads = [], past = ( [ , , , deck ] ) => Array.isArray( deck ) && deck.length ? 2 : null ) {

	const CELL = 50, cells = new Map();
	for ( const road of roads ) {

		const [ line, width ] = road, room = past( road );
		if ( room === null ) continue;
		const reach = width / 2 + room;
		for ( let i = 2; i + 1 < line.length; i += 2 ) {

			const piece = [ line[ i - 2 ] / 10, line[ i - 1 ] / 10, line[ i ] / 10, line[ i + 1 ] / 10, reach ], [ ax, ay, bx, by ] = piece;
			for ( let x = Math.floor( ( Math.min( ax, bx ) - reach ) / CELL ); x <= Math.floor( ( Math.max( ax, bx ) + reach ) / CELL ); x ++ ) for ( let y = Math.floor( ( Math.min( ay, by ) - reach ) / CELL ); y <= Math.floor( ( Math.max( ay, by ) + reach ) / CELL ); y ++ ) {

				const key = x * 100003 + y;
				if ( cells.has( key ) ) cells.get( key ).push( piece ); else cells.set( key, [ piece ] );

			}

		}

	}
	return ( e, n ) => cells.get( Math.floor( e / CELL ) * 100003 + Math.floor( n / CELL ) )?.some( ( [ ax, ay, bx, by, reach ] ) => {

		const dx = bx - ax, dy = by - ay, t = Math.max( 0, Math.min( 1, ( ( e - ax ) * dx + ( n - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) );
		return Math.hypot( ax + dx * t - e, ay + dy * t - n ) < reach;

	} ) ?? false;

}

// Street lamps where the map has none (it has one street in ten's, if that): down both sides of a big
// street by turns, down one side of a small one, every 34 to 40 m, their arms over the road.
function streetLamps( city, props, put, own = null ) {

	const CELL = 40, near = new Set();
	const key = ( e, n ) => `${ Math.floor( e / CELL ) },${ Math.floor( n / CELL ) }`;
	for ( let i = 0; i < ( props.lamp?.length ?? 0 ); i += 2 ) near.add( key( props.lamp[ i ] / 10, props.lamp[ i + 1 ] / 10 ) );
	for ( const [ index, road ] of ( city.roads ?? [] ).entries() ) {

		const [ line, width, kind, deck ] = road;
		// (Not along lanes and paths, nor on a bridge, whose lamps are bridges.js's own.)
		if ( kind === 'path' || width < 7 || ( Array.isArray( deck ) && deck.length ) ) continue;
		if ( road[ 7 ] ) continue;
		// (Closer in a quarter with low posts of its own, and down both sides.)
		const middle = Math.floor( line.length / 4 ) * 2, dense = own && ! /^lamp(_cobra|_gold|_pride|_tricolore)?$/.test( own.lampAt( line[ middle ] / 10, line[ middle + 1 ] / 10 ) );
		const gap = dense ? 14 : width > 11 ? 24 : 38, both = dense || width > 11;
		let side = index % 2 ? 1 : - 1, left = gap * 0.45;
		for ( let i = 2; i + 1 < line.length; i += 2 ) {

			const ax = line[ i - 2 ] / 10, ay = line[ i - 1 ] / 10, bx = line[ i ] / 10, by = line[ i + 1 ] / 10;
			const length = Math.hypot( bx - ax, by - ay );
			if ( length < 0.01 ) continue;
			const ux = ( bx - ax ) / length, uy = ( by - ay ) / length;
			for ( ; left < length; left += gap ) {

				const off = width / 2 + 0.6, e = ax + ux * left + uy * side * off, n = ay + uy * left - ux * side * off;
				// (The arm back over the road: from the kerb toward the line.)
				if ( ! near.has( key( e, n ) ) ) put( e, n, Math.atan2( ux * side, - uy * side ) );
				if ( both ) side = - side;

			}

			left -= length;

		}

	}

}

// Along a highway: tall ones, their arms out over the lanes from the outside of each carriageway, and fewer down a slip road.
function highwayLamps( city, props, put ) {

	const hand = drivesOn( city.origin ), near = new Set(), key = ( e, n ) => `${ Math.floor( e / 40 ) },${ Math.floor( n / 40 ) }`;
	for ( let i = 0; i < ( props.lamp?.length ?? 0 ); i += 2 ) near.add( key( props.lamp[ i ] / 10, props.lamp[ i + 1 ] / 10 ) );
	for ( const [ line, width, , deck, , , bored, highway ] of city.roads ?? [] ) {

		if ( ! highway || bored || deck?.length ) continue;
		// (By where it is, not how far along the piece: the map cuts a highway into many.)
		const gap = 46;
		let left = highway === 1 ? ( ( line[ 0 ] + line[ 1 ] ) / 10 % gap + gap ) % gap * 0.5 + 6 : gap * 0.6;
		for ( let i = 2; i + 1 < line.length; i += 2 ) {

			const ax = line[ i - 2 ] / 10, ay = line[ i - 1 ] / 10, bx = line[ i ] / 10, by = line[ i + 1 ] / 10, length = Math.hypot( bx - ax, by - ay );
			if ( length < 0.01 ) continue;
			const ux = ( bx - ax ) / length, uy = ( by - ay ) / length, off = ( width / 2 + 1.5 ) * hand;
			for ( ; left < length; left += gap ) {

				const e = ax + ux * left + uy * off, n = ay + uy * left - ux * off;
				if ( near.has( key( e, n ) ) ) continue;
				near.add( key( e, n ) );
				put( e, n, Math.atan2( ux * hand, - uy * hand ) );

			}

			left -= length;

		}

	}

}

// Trees over the parks and woods (the ground's green points): a forest of firs and cedars in
// Stanley Park, about one per 90 m², and elsewhere maples and the odd fir, one per 220 m², none on a
// road.
function parkTrees( city, at, roadsNear, random, put, look, given = null, known = () => false ) {

	const { columns, rows, spacing, west, north, kinds } = city.ground;
	const names = city.ground.kinds_names ?? city.ground.kinds_list ?? [ 'land', 'sea', 'green', 'sand', 'lake' ];
	const green = names.indexOf( 'green' ), sand = names.indexOf( 'sand' );
	const [ lat0, lon0 ] = city.origin ?? [ 0, 0 ];
	const R = 6371008.8;
	const latOf = n => lat0 + n / R * 180 / Math.PI;
	const lonOf = e => lon0 + e / ( R * Math.cos( lat0 * Math.PI / 180 ) ) * 180 / Math.PI;
	const inForest = ( e, n ) => look.forests.some( ( [ s, w, nn, ee ] ) => {

		const lat = latOf( n ), lon = lonOf( e );
		return lat > s && lat < nn && lon > w && lon < ee;

	} );
	// Outside the town (place.js's kinds, from the open map's land cover): m² to a tree, a shrub, a
	// clump of grass and a boulder on each kind of ground, and whether its trees are a forest's.
	// How far from a street's edge each thing is planted (m).
	const CLEAR = { tree: 3.6, shrub: 1.3, grass: 0.6, rock: 1.6 };
	// (And none of them in a car park or on a fairway; the trees somebody has mapped on its islands stay.)
	const onLot = lotTest( [ ...city.lots ?? [], ...mownRings( city.golf ) ] ), near = onLot ? ( e, n, by ) => roadsNear( e, n, by ) || onLot( e, n ) : roadsNear;
	const WILD = {
		forest: { tree: look.each.forest, mix: look.forest, forest: true, shrub: look.each.shrub ?? 260 },
		frost: { tree: look.each.forest * 1.4, mix: [ [ 'fir', 0.6 ], [ 'spruce', 0.4 ] ], forest: true },
		scrub: { tree: 1600, mix: look.brush ?? look.park, shrub: 75, grass: 300, rock: 5000 },
		meadow: { tree: 4500, mix: look.park, grass: 90, shrub: 1500 },
		marsh: { tree: 5000, mix: look.park, grass: 50 },
		tundra: { shrub: 260, grass: 220, rock: 700 },
		rock: { rock: 240 },
		bare: { rock: 1300, shrub: 900 },
		snow: { rock: 2200 },
		crop: {},
	};
	// (A wonder's own country, wonders.js: how thickly each grows there, nothing on its cliffs, and its stones' colour.)
	for ( const [ kind, own ] of Object.entries( look.wild ?? {} ) ) WILD[ kind ] = { ...WILD[ kind ], ...own };
	const heights = look.cliffs ? city.ground.heights : null;
	// (What grows under the trees and over the scrub: a place's own flowers, city-plants.js.)
	const brush = look.bush ? [ [ look.bush, 1 ] ] : look.brush ?? [ [ 'shrub', 1 ] ], bushes = look.bushes ?? [ [ 'shrub', 1 ] ];
	const cliff = ( r, c ) => heights && Math.hypot( heights[ r * columns + Math.min( columns - 1, c + 1 ) ] - heights[ r * columns + Math.max( 0, c - 1 ) ], heights[ Math.min( rows - 1, r + 1 ) * columns + c ] - heights[ Math.max( 0, r - 1 ) * columns + c ] ) > look.cliffs * 2 * spacing;
	const wild = names.map( name => WILD[ name ] ?? null );
	// Where it's known how tall what grows there is (land-cover.js): trees where there are some and that tall, on any of these grounds and
	// in the parks, and nowhere else. (A spot nobody's measured is planted as its kind is.)
	const { canopy } = city.ground, stands = canopy && canopyTrees( city.ground, { forest: look.each.forest } );
	// (Woods and scrub too low and thin to measure, an olive grove's or a young plantation's, have small ones.)
	const LOW = { forest: { tall: 3.6, each: 220 }, scrub: { tall: 3.2, each: 520 } };
	const treesAt = stands && ( i => stands( i ) ?? LOW[ names[ kinds[ i ] ] ] ?? null );
	// (`sparse`: a desert's cactuses, too thin to be seen from space.)
	const sparse = names.map( name => !! look.wild?.[ name ]?.sparse ), measured = i => !! treesAt && ! sparse[ kinds[ i ] ] && canopy[ i ] !== UNKNOWN;
	// (The country's trees are its look's own woods', not its parks'; the wide grass of the tropics has thorn trees, flat on top.)
	const share = name => { let of = 0; for ( let i = 0; i < kinds.length; i += 5 ) if ( names[ kinds[ i ] ] === name ) of ++; return of * 5 / kinds.length; };
	const savanna = !! treesAt && Math.abs( lat0 ) < 23.5 && share( 'meadow' ) + share( 'scrub' ) > 0.55;
	const COUNTRY = savanna ? [ [ 'umbrella', 0.62 ], [ 'olive', 0.38 ] ] : look.forest, FROST = names.indexOf( 'frost' );
	// No more of each than the computer draws well: thinned evenly over the whole place, so a big
	// forest is a sparser one, not one that stops half way down.
	const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
	const want = { tree: 0, shrub: 0, grass: 0, rock: 0 };
	for ( let i = 0; i < kinds.length; i ++ ) { const w = wild[ kinds[ i ] ]; if ( w ) for ( const k in want ) if ( w[ k ] && ! ( k === 'tree' && measured( i ) ) ) want[ k ] += spacing * spacing / w[ k ]; if ( w && measured( i ) ) want.tree += spacing * spacing / ( treesAt( i )?.each ?? Infinity ); }
	const most = given?.most ?? { tree: TOUCH ? 45000 : 110000, shrub: 50000, grass: 50000, rock: 14000 };
	const thin = Object.fromEntries( Object.keys( want ).map( k => [ k, Math.min( given?.thin?.[ k ] ?? 1, most[ k ] / Math.max( 1, want[ k ] ) ) ] ) );
	let count = 0;
	for ( let r = 0; r < rows && count < 90000 + most.tree; r ++ ) for ( let c = 0; c < columns; c ++ ) {

		const e0 = west + c * spacing, n0 = north - r * spacing;
		const i = r * columns + c, w = wild[ kinds[ i ] ];
		if ( measured( i ) && ( w || kinds[ i ] === green && ! known( e0, n0 ) ) ) {

			const stand = treesAt( i );
			if ( stand ) for ( let each = spacing * spacing / stand.each * ( w ? thin.tree : 1 ); each > 0; each -- ) {

				if ( each < 1 && random() > each ) break;
				const e = e0 + ( random() - 0.5 ) * spacing, n = n0 + ( random() - 0.5 ) * spacing, tall = Math.min( 45, stand.tall * ( 0.75 + random() * 0.35 ) );
				if ( near( e, n, Math.min( CLEAR.tree, 1 + tall * 0.2 ) ) ) continue;
				const mix = w ? kinds[ i ] === FROST ? w.mix : COUNTRY : inForest( e0, n0 ) ? look.forest : look.park;
				// (No cherry or olive grows as high as an old plane: another kind there, or no higher than its own do.)
				let kind = pickKind( mix, random() );
				for ( let k = 0; k < 3 && tall > ( HIGHEST[ kind ] ?? 45 ); k ++ ) kind = pickKind( mix, random() );
				put( kind, e, n, random() * 6.28, Math.min( tall, HIGHEST[ kind ] ?? 45 ) / ( TALL[ kind ] ?? 9 ), w ? !! w.forest : false );
				count ++;
				// (Bushes at a hedge's foot, or under a park's trees.)
				if ( ! w?.shrub && random() < look.under ) { const a = random() * 6.28, d = 1.4 + random() * 2; if ( ! near( e + Math.cos( a ) * d, n + Math.sin( a ) * d, CLEAR.shrub ) ) put( pickKind( bushes, random() ), e + Math.cos( a ) * d, n + Math.sin( a ) * d, random() * 6.28, 0.7 + random() * 0.7, false ); }

			}
			if ( ! w ) continue;

		}
		if ( w ) {

			if ( cliff( r, c ) ) continue;
			const some = ( what, fn ) => {

				if ( ! w[ what ] ) return;
				for ( let each = spacing * spacing / w[ what ] * thin[ what ]; each > 0; each -- ) {

					if ( each < 1 && random() > each ) break;
					const e = e0 + ( random() - 0.5 ) * spacing, n = n0 + ( random() - 0.5 ) * spacing;
					// (A tree's crown kept clear of the street, not just its trunk: nothing hangs over a road.)
					if ( ! near( e, n, CLEAR[ what ] ) ) fn( e, n );

				}

			};
			if ( ! measured( i ) ) some( 'tree', ( e, n ) => {

				const kind = pickKind( w.mix, random() );
				const scale = CONES.has( kind ) ? ( w.forest ? 0.55 + random() * 0.55 : 0.42 + random() * 0.25 ) : kind === 'cedar' ? 0.7 + random() * 0.5 : kind === 'palm' ? sized( kind, random ) : 0.8 + random() * 0.6;
				// (A region's woods can be low ones: a dry coast's oaks and scrub, not tall timber.)
				put( kind, e, n, random() * 6.28, kind === 'palm' ? scale : scale * ( look.short ?? 1 ), w.forest );
				count ++;

			} );
			some( 'shrub', ( e, n ) => put( pickKind( brush, random() ), e, n, random() * 6.28, 0.7 + random() * 0.8, true ) );
			some( 'grass', ( e, n ) => put( 'grass', e, n, random() * 6.28, 0.7 + random() * 0.7, false ) );
			some( 'rock', ( e, n ) => put( 'rock', e, n, random() * 6.28, 0.35 + random() ** 2.2 * 2.6, true ) );
			continue;

		}

		if ( kinds[ r * columns + c ] === sand && look.sand ) {

			// A beach's own trees, where the region has them (a palm here and there on the sand).
			if ( random() < spacing * spacing / look.sand.each ) {

				const e = e0 + ( random() - 0.5 ) * spacing, n = n0 + ( random() - 0.5 ) * spacing;
				if ( ! near( e, n, 1.5 ) ) { put( look.sand.kind, e, n, random() * 6.28, sized( look.sand.kind, random ), false ); count ++; }

			}
			continue;

		}
		if ( kinds[ i ] !== green || known( e0, n0 ) ) continue;
		const forest = inForest( e0, n0 );
		let each = spacing * spacing / ( forest ? look.each.forest : look.each.park );
		for ( ; each > 0; each -- ) {

			if ( each < 1 && random() > each ) break;
			const e = e0 + ( random() - 0.5 ) * spacing, n = n0 + ( random() - 0.5 ) * spacing;
			if ( near( e, n, CLEAR.tree ) ) continue;
			const pick = random();
			const kind = pickKind( forest ? look.forest : look.park, pick );
			// (Firs to 35 m in the forest; 14 to 22 m in a city park, where they stand by houses.)
			const scale = CONES.has( kind ) ? ( forest ? 0.6 + random() * 0.5 : 0.42 + random() * 0.25 ) : kind === 'cedar' ? 0.7 + random() * 0.5 : kind === 'palm' ? sized( kind, random ) : 0.8 + random() * 0.5;
			put( kind, e, n, random() * 6.28, scale, forest );
			count ++;
			// Under some, a shrub or two (ferns' place in the forest), or a clump of grass in the open.
			const under = forest ? 0.25 : look.under;
			for ( let k = 0; k < 3 && random() < under; k ++ ) {

				const a = random() * 6.28, r = 1.6 + random() * 2.6;
				const se = e + Math.cos( a ) * r, sn = n + Math.sin( a ) * r;
				if ( near( se, sn, 0.8 ) ) continue;
				put( ! forest && random() < 0.35 ? 'grass' : forest ? 'shrub' : pickKind( bushes, random() ), se, sn, random() * 6.28, 0.7 + random() * 0.7, forest );

			}

		}

	}

	return thin;

}
