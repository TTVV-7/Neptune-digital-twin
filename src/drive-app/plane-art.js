import { BufferAttribute, BufferGeometry, Color, Matrix4 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadArt } from './rides/art.js';

// The live planes' Blender art (scripts/blender/planes.py, packed by scripts/pack-ride-art.mjs
// into drive/public/rides/planes.glb): a model of each kind feeds-rules.js's planeKind sorts
// aircraft into, at that kind's usual size, nose along +z, up +y, the left wing +x, as planes.js
// draws them. Each node's extras give its size and its lights' places; its materials' names say
// which part of an airline's livery paints it. planes.js stretches a model to each aircraft's
// length and span and bakes the livery into its vertices, so every plane stays one draw, as the
// shapes it drew in code are (and still are, until this has loaded, or if it can't be had).

const GREY = 0xc3c7cd;
const DARK = 0x2a2d31;
const GLASS = 0x18222e;

let kinds = null;
let loading = null;

// Loads the art (once): resolves with true once planeArt() can answer, false if it can't be had.
export function loadPlaneArt() {

	loading ??= loadArt( 'planes' ).then( scene => {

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
				parts.push( { geometry: plain( mesh.geometry, new Matrix4().multiplyMatrices( back, mesh.matrixWorld ) ), slot } );

			} );
			let lights = null;
			try {

				lights = JSON.parse( extras.lights );

			} catch {

				continue;

			}

			kinds.set( node.name, { parts, length: extras.length, span: extras.span, lights } );

		}

		return kinds.size > 0;

	} );
	return loading;

}

// A model of `spec` (planeKind's: kind, length, span, deck) in `livery` (liveryOf's), as planes.js's
// own model() gives one: { geometry, lights }; null if the art isn't loaded or has no such kind.
export function planeArt( spec, livery ) {

	const name = spec.kind === 'jumbo' && spec.deck ? `jumbo-${ spec.deck }` : spec.kind;
	const art = kinds?.get( name ) ?? kinds?.get( spec.kind );
	if ( ! art ) return null;
	const across = spec.span / art.span;
	const along = spec.length / art.length;
	const paint = {
		hull: livery.body,
		belly: livery.belly ?? livery.body,
		fin: livery.tail,
		stripe: livery.stripe ?? livery.body,
		engines: livery.engines ?? GREY,
		grey: GREY,
		dark: DARK,
		glass: GLASS,
	};
	const colour = new Color();
	const parts = art.parts.map( ( { geometry, slot } ) => {

		const g = geometry.clone();
		g.scale( across, along, along );
		g.computeVertexNormals();
		colour.set( paint[ slot ] ?? GREY );
		// The baked shade (its vertices' grey) times the livery's colour.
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
	const at = ( [ x, y, z ] ) => [ x * across, y * along, z * along ];
	const { left, right, back, top, low, nose } = art.lights;
	return {
		geometry: mergeGeometries( parts ),
		lights: { left: at( left ), right: at( right ), back: at( back ), top: at( top ), low: at( low ), nose: at( nose ) },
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
