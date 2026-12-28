// The map's statues, drawn: statues-plan.js says which figure stands where, scripts/blender/statues.py made them.
import { BufferAttribute, BufferGeometry, Group, Matrix3, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { paintedMaterial } from './bushes.js';
import { Copies } from './district.js';
import { STATUES } from './statues-plan.js';

const TOUCH = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
const FAR = TOUCH ? 160 : 340, CELL = 200;
let loading = null, shapes = null;

/** The figures, fetched the first time a place has one: wait for it before buildStatues. */
export function loadStatues() {

	return loading ??= new GLTFLoader().setMeshoptDecoder( MeshoptDecoder ).loadAsync( '/cities/kit/statues.glb' ).then( ( { scene } ) => shapes = shapesOf( scene ), err => { loading = null; console.warn( 'City Drive: no statues', err?.message ?? err ); } );

}

// Each as one shape: its shade in its colours, its plinth in its own (a copy's colour stains only the figure: rooftops.js's ownPaint).
export function shapesOf( scene ) {

	const made = {}, v = new Vector3();
	scene.updateMatrixWorld( true );
	for ( const node of scene.children ) {

		const position = [], normal = [], color = [], leaf = [], index = [];
		node.traverse( o => {

			if ( ! o.isMesh ) return;
			const g = o.geometry, turn = new Matrix3().getNormalMatrix( o.matrixWorld ), { position: p, normal: n, color: c } = g.attributes, own = o.material.name !== 'figure', base = o.material.color, first = position.length / 3;
			for ( let i = 0; i < p.count; i ++ ) {

				position.push( ...v.fromBufferAttribute( p, i ).applyMatrix4( o.matrixWorld ) );
				normal.push( ...v.fromBufferAttribute( n, i ).applyMatrix3( turn ).normalize() );
				const shade = c ? [ c.getX( i ), c.getY( i ), c.getZ( i ) ] : [ 1, 1, 1 ];
				color.push( ...[ base.r, base.g, base.b ].map( ( v, k ) => Math.round( 255 * Math.min( 1, ( own ? v : 1 ) * shade[ k ] ) ) ) );
				leaf.push( 0, 0, 0, own ? 128 : 0 );

			}

			for ( let i = 0; i < ( g.index?.count ?? p.count ); i ++ ) index.push( first + ( g.index ? g.index.getX( i ) : i ) );

		} );
		const g = made[ node.name ] = new BufferGeometry();
		g.setAttribute( 'position', new BufferAttribute( new Float32Array( position ), 3 ) );
		g.setAttribute( 'normal', new BufferAttribute( new Float32Array( normal ), 3 ) );
		g.setAttribute( 'color', new BufferAttribute( new Uint8Array( color ), 3, true ) );
		g.setAttribute( 'leaf', new BufferAttribute( new Uint8Array( leaf ), 4, true ) );
		g.setIndex( index );

	}
	return made;

}

/** @param list planStatues()'s; at( e, n ) the ground's height */
export function buildStatues( list, at ) {

	const group = new Group(), cells = [], material = paintedMaterial(), copies = {};
	group.name = 'statues';
	if ( shapes ) for ( let i = 0; i < list.length; i += 6 ) {

		const name = STATUES[ list[ i ] ], x = list[ i + 1 ] / 10, y = list[ i + 2 ] / 10, turn = list[ i + 3 ] / 100, size = list[ i + 5 ] / 100;
		if ( ! shapes[ name ] ) continue;
		if ( ! copies[ name ] ) ( copies[ name ] = new Copies( shapes[ name ], material, CELL ) ).smash = `statue-${ name }`;
		// (Level on a slope: as low as its foot's lowest side, and its base goes 0.3 m down.)
		const low = Math.min( ...[ [ 0, 0 ], [ 0.7, 0 ], [ - 0.7, 0 ], [ 0, 0.7 ], [ 0, - 0.7 ] ].map( ( [ a, b ] ) => at( x + a, y + b ) ) );
		copies[ name ].add( x, Math.max( low, at( x, y ) - 0.25 ), y, turn, 0, size, size, size, list[ i + 4 ] );

	}
	for ( const name in copies ) copies[ name ].build( group, cells, ! TOUCH, FAR );
	return { group, count: list.length / 6, update( camera ) { for ( const cell of cells ) cell.mesh.visible = Math.hypot( cell.x - camera.x, cell.z - camera.z ) < cell.range + cell.half; } };

}
