import { BufferAttribute, BufferGeometry, Color, Matrix4 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadArt } from './rides/art.js';

// The real ships' Blender art (scripts/blender/ships.py, packed by scripts/pack-ride-art.mjs into
// drive/public/rides/ships.glb): a model of each kind ships-rules.js's shipKind sorts ships into, at
// that kind's usual size, the bow along +z, port +x, up +y, the waterline at y 0, as ships.js draws
// them. Each node's extras give its length and beam and its lights' places; its materials' names say
// what paints them: 'hull', 'band' and 'top' take the kind's paint (ships.js's PAINT), the rest keep
// their own colour. ships.js stretches a model to each ship's length and beam and bakes the colours
// into its vertices, so every ship stays one draw, as the shapes it drew in code are (and still are,
// until this has loaded, or if it can't be had).

// The kinds without a model of their own, and the one they borrow.
const BORROW = { rescue: 'pilot', other: 'work' };

let kinds = null;
let loading = null;

// Loads the art (once): resolves with true once shipArt() can answer, false if it can't be had.
export function loadShipArt() {

	loading ??= loadArt( 'ships' ).then( scene => {

		if ( ! scene ) return false;
		kinds = new Map();
		scene.updateMatrixWorld( true );
		for ( const node of scene.children ) {

			const extras = node.userData ?? {};
			const back = new Matrix4().copy( node.matrixWorld ).invert();
			const parts = [];
			node.traverse( mesh => {

				if ( ! mesh.isMesh ) return;
				const slot = mesh.material.name.replace( /\.\d+$/, '' );
				parts.push( { geometry: plain( mesh.geometry, new Matrix4().multiplyMatrices( back, mesh.matrixWorld ) ), slot, colour: mesh.material.color.clone() } );

			} );
			let lights = null;
			try {

				lights = JSON.parse( extras.lights );

			} catch {

				continue;

			}

			kinds.set( node.name, { parts, length: extras.length, beam: extras.beam, lights } );

		}

		return kinds.size > 0;

	} );
	return loading;

}

// A model of `spec` (shipKind's: kind, length, beam) in `paint` (ships.js's PAINT for its kind), as
// ships.js's shipModel gives one but its dot: { geometry, lights, windows }; null if the art isn't
// loaded or has no such kind.
export function shipArt( spec, paint ) {

	const art = kinds?.get( spec.kind ) ?? kinds?.get( BORROW[ spec.kind ] );
	if ( ! art ) return null;
	const across = spec.beam / art.beam;
	const along = spec.length / art.length;
	// Taller as it's bigger, but not stretched as much as its length or beam is.
	const up = Math.sqrt( across * along );
	const slots = { hull: paint.hull, band: paint.band, top: paint.top };
	const colour = new Color();
	const parts = art.parts.map( ( { geometry, slot, colour: own } ) => {

		const g = geometry.clone();
		g.scale( across, up, along );
		g.computeVertexNormals();
		if ( slots[ slot ] !== undefined ) colour.set( slots[ slot ] );
		else colour.copy( own );
		// The baked shade (its vertices' grey) times its paint.
		const shade = g.attributes.shade;
		const colours = new Float32Array( g.attributes.position.count * 3 );
		for ( let i = 0; i < g.attributes.position.count; i ++ ) {

			const s = shade ? shade.getX( i ) : 1;
			colours[ i * 3 ] = colour.r * s;
			colours[ i * 3 + 1 ] = colour.g * s;
			colours[ i * 3 + 2 ] = colour.b * s;

		}

		g.setAttribute( 'color', new BufferAttribute( colours, 3 ) );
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

// A mesh's geometry as plain floats (the packed file's are quantized), moved by `matrix` into its
// model's frame: its position, its index and its baked shade (the grey of its vertex colours).
function plain( geometry, matrix ) {

	const source = geometry.attributes.position;
	const count = source.count;
	const position = new Float32Array( count * 3 );
	const shade = new Float32Array( count );
	const colours = geometry.attributes.color;
	for ( let i = 0; i < count; i ++ ) {

		position[ i * 3 ] = source.getX( i );
		position[ i * 3 + 1 ] = source.getY( i );
		position[ i * 3 + 2 ] = source.getZ( i );
		shade[ i ] = colours ? colours.getX( i ) : 1;

	}

	const out = new BufferGeometry();
	out.setAttribute( 'position', new BufferAttribute( position, 3 ) );
	out.setAttribute( 'shade', new BufferAttribute( shade, 1 ) );
	if ( geometry.index ) out.setIndex( Array.from( geometry.index.array ) );
	out.applyMatrix4( matrix );
	return out;

}
