import { BufferAttribute, BufferGeometry, Color, Matrix4, MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadArt } from './rides/art.js';

// The boats' and ships' Blender art (scripts/blender/boats.py, packed by scripts/pack-ride-art.mjs into
// drive/public/rides/boats.glb, the small craft, and ships.glb), for the real and made-up ships (ships.js) and City Drive's harbours
// (city/harbour.js): a model of each kind ships-rules.js's shipKind sorts ships into, and a few only
// the harbours use, at that kind's usual size, the bow along +z, port +x, up +y, the waterline at y 0;
// and a light one of each, '<kind>-far', to draw it with far off. Each node's extras give its length
// and beam and its lights' places; its materials' names say what paints them: 'hull', 'band' and 'top'
// take the paint, the rest keep their own colour. A model is stretched to its ship's length and beam,
// its colours, roughness and metalness baked into its vertices, so every ship stays one draw, as the
// shapes ships.js drew in code are (and still are, until this has loaded, or if it can't be had).

// The kinds without a model of their own, and the one they borrow.
const BORROW = { rescue: 'pilot', other: 'work' };

const kinds = new Map();
const loading = new Map();

// Loads the art (once): `file` 'boats' or 'ships', or both. Resolves with true once shipArt() can
// answer for its kinds, false if it can't be had.
export function loadShipArt( file = null ) {

	if ( ! file ) return Promise.all( [ loadShipArt( 'boats' ), loadShipArt( 'ships' ) ] ).then( got => got.some( Boolean ) );
	if ( ! loading.has( file ) ) loading.set( file, loadArt( file ).then( scene => {

		if ( ! scene ) return false;
		scene.updateMatrixWorld( true );
		for ( const node of scene.children ) {

			const extras = node.userData ?? {};
			const back = new Matrix4().copy( node.matrixWorld ).invert();
			const parts = [];
			node.traverse( mesh => {

				if ( ! mesh.isMesh ) return;
				const slot = mesh.material.name.replace( /\.\d+$/, '' );
				parts.push( { geometry: plain( mesh.geometry, new Matrix4().multiplyMatrices( back, mesh.matrixWorld ) ), slot, colour: mesh.material.color.clone(), finish: [ mesh.material.roughness, mesh.material.metalness ] } );

			} );
			let lights = null;
			try {

				lights = JSON.parse( extras.lights );

			} catch {

				continue;

			}

			kinds.set( node.name, { parts, length: extras.length, beam: extras.beam, lights } );

		}

		return true;

	} ) );
	return loading.get( file );

}

// A model of `spec` (shipKind's: kind, length, beam) in `paint` (ships.js's PAINT for its kind), as
// ships.js's shipModel gives one but its dot: { geometry, lights, windows }; null if the art isn't
// loaded or has no such kind. `far`: the light one, for when it's too far off to tell.
export function shipArt( spec, paint, far = false ) {

	const kind = BORROW[ spec.kind ] ?? spec.kind;
	const art = far && kinds.get( `${ kind }-far` ) || kinds.get( kind );
	if ( ! art ) return null;
	const across = spec.beam / art.beam;
	const along = spec.length / art.length;
	// Taller as it's bigger, but not stretched as much as its length or beam is.
	const up = Math.sqrt( across * along );
	const slots = { hull: paint.hull, band: paint.band, top: paint.top };
	const colour = new Color();
	const parts = art.parts.map( ( { geometry, slot, colour: own, finish } ) => {

		const g = geometry.clone();
		g.scale( across, up, along );
		if ( slots[ slot ] !== undefined ) colour.set( slots[ slot ] );
		else colour.copy( own );
		// The baked shade (its vertices' grey) times its paint.
		const shade = g.attributes.shade;
		const colours = new Float32Array( g.attributes.position.count * 3 );
		const finishes = new Uint8Array( g.attributes.position.count * 2 );
		for ( let i = 0; i < g.attributes.position.count; i ++ ) {

			const s = shade ? shade.getX( i ) : 1;
			colours[ i * 3 ] = colour.r * s;
			colours[ i * 3 + 1 ] = colour.g * s;
			colours[ i * 3 + 2 ] = colour.b * s;
			finishes[ i * 2 ] = finish[ 0 ] * 255;
			finishes[ i * 2 + 1 ] = finish[ 1 ] * 255;

		}

		g.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
		g.setAttribute( 'finish', new BufferAttribute( finishes, 2, true ) );
		g.deleteAttribute( 'shade' );
		return g;

	} );
	const at = ( [ x, y, z ] ) => [ x * across, y * up, z * along ];
	const { mast, port, stern, windows = [] } = art.lights;
	return {
		geometry: mergeGeometries( parts ),
		lights: { mast: at( mast ), port: at( port ), starboard: at( [ - port[ 0 ], port[ 1 ], port[ 2 ] ] ), stern: at( stern ) },
		windows: windows.map( at ),
	};

}

// The material the models are drawn with: a standard one, each vertex's own roughness and metalness from
// its 'finish', so gel coat and glass shine and decks and rope don't.
export function shipMaterial( options = {} ) {

	const material = new MeshStandardMaterial( { vertexColors: true, roughness: 1, metalness: 1, ...options } );
	material.onBeforeCompile = shader => {

		shader.vertexShader = shader.vertexShader
			.replace( '#include <common>', '#include <common>\nattribute vec2 finish;\nvarying vec2 vFinish;\n' )
			.replace( '#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;\n' );
		shader.fragmentShader = shader.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec2 vFinish;\n' )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vFinish.x;\n' )
			.replace( '#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vFinish.y;\n' );

	};
	material.customProgramCacheKey = () => 'ship-finish';
	return material;

}

// A mesh's geometry as plain floats (the packed file's are quantized), moved by `matrix` into its
// model's frame: its position, its normals, its index and its baked shade (the grey of its vertex colours).
function plain( geometry, matrix ) {

	const source = geometry.attributes.position;
	const count = source.count;
	const position = new Float32Array( count * 3 );
	const normal = new Float32Array( count * 3 );
	const facing = geometry.attributes.normal;
	const shade = new Float32Array( count );
	const colours = geometry.attributes.color;
	for ( let i = 0; i < count; i ++ ) {

		position[ i * 3 ] = source.getX( i );
		position[ i * 3 + 1 ] = source.getY( i );
		position[ i * 3 + 2 ] = source.getZ( i );
		normal[ i * 3 ] = facing.getX( i );
		normal[ i * 3 + 1 ] = facing.getY( i );
		normal[ i * 3 + 2 ] = facing.getZ( i );
		shade[ i ] = colours ? colours.getX( i ) : 1;

	}

	const out = new BufferGeometry();
	out.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	out.setAttribute( 'normal', new BufferAttribute( normal, 3 ) );
	out.setAttribute( 'shade', new BufferAttribute( shade, 1 ) );
	if ( geometry.index ) out.setIndex( Array.from( geometry.index.array ) );
	out.applyMatrix4( matrix );
	return out;

}
