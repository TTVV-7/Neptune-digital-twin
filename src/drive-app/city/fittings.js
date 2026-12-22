import { BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';

// What the Workshop puts on the front of the car (workshop-rules.js's FITTINGS), made to its width:
// a bull bar of black tube with two lamps, a bulldozer's curved yellow blade, or a wrecking ram, a
// steel wedge with teeth. Each stands on the ground just ahead of the car: x across, y up, and -z
// ahead, its back at z = 0.

const paint = ( color, roughness = 0.6, metalness = 0.3 ) => new MeshStandardMaterial( { color, roughness, metalness, side: DoubleSide } );
const YELLOW = 0xf2b01e, DARK = 0x23262b, STEEL = 0x8b939c;

function part( group, geometry, material, [ x, y, z ], [ rx, ry, rz ] = [ 0, 0, 0 ] ) {

	const mesh = new Mesh( geometry, material );
	mesh.position.set( x, y, z );
	mesh.rotation.set( rx, ry, rz );
	mesh.castShadow = true;
	group.add( mesh );
	return mesh;

}

function bar( wide, high ) {

	const group = new Group(), tube = paint( DARK, 0.35, 0.8 ), lamp = new MeshStandardMaterial( { color: 0xfff6d8, emissive: 0xffe7a0, emissiveIntensity: 0.7 } );
	const top = Math.min( 0.95, high * 0.62 ), low = Math.min( 0.32, top * 0.4 );
	const across = ( y, long, z ) => part( group, new CylinderGeometry( 0.045, 0.045, long, 10 ), tube, [ 0, y, z ], [ 0, 0, Math.PI / 2 ] );
	across( low, wide * 1.02, - 0.2 );
	across( ( low + top ) / 2, wide * 0.94, - 0.24 );
	across( top, wide * 0.62, - 0.2 );
	for ( const s of [ - 1, 1 ] ) {

		part( group, new CylinderGeometry( 0.05, 0.05, top - low + 0.12, 10 ), tube, [ s * wide * 0.3, ( top + low ) / 2, - 0.22 ] );
		part( group, new CylinderGeometry( 0.045, 0.045, ( top + low ) / 2 - low + 0.06, 10 ), tube, [ s * wide * 0.49, low + ( top - low ) / 4, - 0.2 ] );
		part( group, new BoxGeometry( 0.08, 0.08, 0.5 ), tube, [ s * wide * 0.3, low, 0.02 ] );
		part( group, new CylinderGeometry( 0.1, 0.08, 0.09, 16 ), tube, [ s * wide * 0.16, top + 0.12, - 0.2 ], [ Math.PI / 2, 0, 0 ] );
		part( group, new CylinderGeometry( 0.085, 0.085, 0.02, 16 ), lamp, [ s * wide * 0.16, top + 0.12, - 0.25 ], [ Math.PI / 2, 0, 0 ] );

	}

	return group;

}

function blade( wide, high ) {

	const group = new Group(), yellow = paint( YELLOW, 0.55, 0.15 ), dark = paint( DARK, 0.5, 0.6 ), steel = paint( STEEL, 0.35, 0.85 );
	const w = wide / 2 + 0.28, top = Math.max( 0.75, Math.min( 1.15, high * 0.72 ) );
	// The curve of it, side on, from its cutting edge up: hollow to the front.
	const curve = [];
	for ( let i = 0; i <= 8; i ++ ) { const t = i / 8; curve.push( [ - 0.55 + Math.sin( t * Math.PI ) * 0.2 + t * 0.06, 0.1 + t * ( top - 0.1 ) ] ); }
	const position = [];
	const quad = ( a, b, c, d ) => { for ( const v of [ a, b, c, a, c, d ] ) position.push( ...v ); };
	for ( let i = 0; i < 8; i ++ ) {

		const [ z0, y0 ] = curve[ i ], [ z1, y1 ] = curve[ i + 1 ];
		quad( [ - w, y0, z0 ], [ w, y0, z0 ], [ w, y1, z1 ], [ - w, y1, z1 ] );
		quad( [ - w, y0, z0 + 0.07 ], [ - w, y1, z1 + 0.07 ], [ w, y1, z1 + 0.07 ], [ w, y0, z0 + 0.07 ] );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new Float32BufferAttribute( position, 3 ) );
	geometry.computeVertexNormals();
	part( group, geometry, yellow, [ 0, 0, 0 ] );
	part( group, new BoxGeometry( w * 2 + 0.04, 0.12, 0.05 ), steel, [ 0, 0.1, - 0.57 ], [ 0.25, 0, 0 ] );
	part( group, new BoxGeometry( w * 2 + 0.04, 0.07, 0.12 ), yellow, [ 0, top, - 0.45 ] );
	for ( const s of [ - 1, 1 ] ) {

		part( group, new BoxGeometry( 0.05, top - 0.02, 0.3 ), yellow, [ s * w, ( top + 0.1 ) / 2, - 0.45 ] );
		part( group, new BoxGeometry( 0.12, 0.14, 0.62 ), dark, [ s * w * 0.55, 0.36, - 0.08 ] );
		part( group, new CylinderGeometry( 0.045, 0.045, 0.6, 10 ), steel, [ s * w * 0.3, top * 0.62, - 0.12 ], [ Math.PI / 2 - 0.35, 0, 0 ] );
		part( group, new BoxGeometry( 0.07, top - 0.15, 0.08 ), dark, [ s * w * 0.55, top / 2 + 0.05, - 0.3 ] );

	}

	return group;

}

function ram( wide, high ) {

	const group = new Group(), steel = paint( STEEL, 0.4, 0.8 ), dark = paint( DARK, 0.5, 0.6 ), yellow = paint( YELLOW, 0.55, 0.15 );
	const w = wide / 2 + 0.28, top = Math.max( 0.8, Math.min( 1.25, high * 0.78 ) ), out = 0.95, back = 0.12;
	const long = Math.hypot( w, out - back ), turn = Math.atan2( out - back, w );
	for ( const s of [ - 1, 1 ] ) {

		const middle = [ s * w / 2, 0, - ( out + back ) / 2 ];
		part( group, new BoxGeometry( long, top - 0.1, 0.07 ), steel, [ middle[ 0 ], ( top + 0.1 ) / 2, middle[ 2 ] ], [ 0, - s * turn, 0 ] );
		// A band of yellow and black, and a heavy rib along its top and its foot.
		for ( let i = 0; i < 6; i ++ ) {

			const t = ( i + 0.5 ) / 6;
			part( group, new BoxGeometry( long / 6, 0.16, 0.075 ), i % 2 ? yellow : dark, [ s * w * t, top * 0.72, - out + ( out - back ) * t - 0.012 ], [ 0, - s * turn, 0 ] );

		}

		for ( const y of [ 0.12, top ] ) part( group, new BoxGeometry( long, 0.1, 0.14 ), dark, [ middle[ 0 ], y, middle[ 2 ] ], [ 0, - s * turn, 0 ] );
		for ( let i = 0; i < 3; i ++ ) {

			const t = ( i + 0.7 ) / 3.4;
			part( group, new ConeGeometry( 0.075, 0.34, 8 ), steel, [ s * ( w * t + 0.08 ), top * 0.38, - out + ( out - back ) * t - 0.17 ], [ - Math.PI / 2, 0, - s * 0.5 ] );

		}

		part( group, new BoxGeometry( 0.12, 0.16, 0.7 ), dark, [ s * w * 0.55, 0.4, - 0.1 ] );

	}

	part( group, new BoxGeometry( 0.14, top + 0.06, 0.16 ), dark, [ 0, ( top + 0.1 ) / 2, - out ] );
	part( group, new ConeGeometry( 0.11, 0.5, 10 ), steel, [ 0, top * 0.38, - out - 0.28 ], [ - Math.PI / 2, 0, 0 ] );
	return group;

}

const MAKE = { bar, blade, ram };

// The fitting called `id`, for a car `wide` m across and `high` m tall.
export function makeFitting( id, { wide, high } ) {

	const group = MAKE[ id ]( wide, high );
	group.name = `fitting-${ id }`;
	return group;

}

export function dropFitting( group ) {

	group.removeFromParent();
	const materials = new Set();
	group.traverse( o => { if ( o.isMesh ) o.geometry.dispose(), materials.add( o.material ); } );
	materials.forEach( material => material.dispose() );

}
