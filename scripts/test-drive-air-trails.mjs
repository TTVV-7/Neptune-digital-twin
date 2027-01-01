// npm run test:drive-air-trails: the two streams of light off a car's back corners in a jump
// (src/drive-air-trails.js), in node, no browser.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Bone, BoxGeometry, Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three';
import { backCorners, createAirTrails } from '../src/drive-air-trails.js';

const SIZE = { width: 1.8, height: 1.4, length: 4.4, rear: 2.2, scale: 1 };
const ROW = 6;

// A plain box of a body, standing on the ground.
function body( width, height, length, at = 0 ) {

	const mesh = new Mesh( new BoxGeometry( width, height, length ), new MeshBasicMaterial() );
	mesh.position.set( 0, height / 2, at );
	return new Group().add( mesh );

}

function rig() {

	const root = new Group(), pivot = new Object3D();
	const car = body( 1.548, 1.4, 4.4 );
	pivot.add( car );
	const trails = createAirTrails( root, new Color( 0x4fb4ff ) );
	// (Its shader's been readied.)
	trails.mesh.onAfterRender( null, null, null, null, trails.mesh.material );
	const go = ( seconds, jumping, speed = 25, dt = 1 / 60, tyres = null ) => {

		for ( let t = 0; t < seconds - 1e-9; t += dt ) {

			pivot.position.z -= speed * dt;
			pivot.updateMatrixWorld( true );
			trails.update( pivot, SIZE, speed, jumping, dt, tyres );

		}

	};
	const { position, color } = trails.mesh.geometry.attributes;
	// Each row's strength at the line's middle, newest first, and where its left line is.
	const rows = () => Array.from( { length: trails.mesh.geometry.drawRange.count / ( 2 * ( ROW - 1 ) * 6 ) + 1 }, ( _, i ) => ( { alpha: color.getW( i * 2 * ROW + 2 ), x: position.getX( i * 2 * ROW ), right: position.getX( ( i * 2 + 1 ) * ROW ), z: position.getZ( i * 2 * ROW ) } ) );
	return { root, pivot, car, trails, go, rows };

}

describe( 'light trails in a jump', () => {

	test( 'none on the ground, nor over a kerb', () => {

		const { trails, go } = rig();
		go( 1, false );
		assert.equal( trails.mesh.visible, false );
		go( 0.15, true );
		assert.equal( trails.mesh.visible, false );
		go( 0.5, false );
		assert.equal( trails.mesh.visible, false );

	} );

	test( 'in a jump, a line from each back corner to where it left the ground', () => {

		const { trails, go, rows, pivot } = rig();
		go( 1, false );
		const lip = pivot.position.z;
		go( 0.6, true );
		assert.ok( trails.mesh.visible );
		const all = rows();
		assert.ok( Math.abs( all[ 0 ].x + 1.8 * 0.43 ) < 0.06 && Math.abs( all[ 0 ].right - 1.8 * 0.43 ) < 0.06 );
		assert.ok( Math.abs( all[ 0 ].z - ( pivot.position.z + 2.2 ) ) < 1e-4, 'joined to the car' );
		assert.ok( Math.abs( all.at( - 1 ).z - ( lip + 2.2 ) ) < 1, 'from the lip' );
		assert.ok( all[ 0 ].alpha > 0.8 && all.at( - 1 ).alpha === 0 );

	} );

	test( 'landed, they fade out and nothing is left', () => {

		const { trails, go, rows } = rig();
		go( 0.8, true );
		const before = Math.max( ...rows().map( r => r.alpha ) );
		go( 0.4, false );
		assert.ok( Math.max( ...rows().map( r => r.alpha ) ) < before * 0.7 );
		go( 0.7, false );
		assert.equal( trails.mesh.visible, false );
		assert.equal( trails.mesh.geometry.drawRange.count, 0 );

	} );

	test( 'they start on the body itself, not its box: mirrors, a blade and a spoiler are left out', () => {

		const pivot = new Object3D();
		const part = ( w, h, l, x, y, z ) => { const m = new Mesh( new BoxGeometry( w, h, l ), new MeshBasicMaterial() ); m.position.set( x, y, z ); pivot.add( m ); };
		part( 1.6, 1, 4, 0, 0.7, 0 );
		part( 2.2, 0.2, 0.2, 0, 0.7, - 1 );
		part( 3, 0.8, 0.2, 0, 0.5, - 2.2 );
		part( 1.4, 0.05, 0.3, 0, 1.4, 2.2 );
		for ( const [ i, { x, y, z } ] of backCorners( pivot ).entries() ) {

			assert.ok( Math.abs( x - ( i ? 0.8 : - 0.8 ) ) < 1e-5 && Math.abs( z - 2 ) < 1e-5 && y > 0.2 && y < 1.2, `${ x } ${ y } ${ z }` );

		}

	} );

	test( 'a scooter has them on its back wheel, not out at its handlebars', () => {

		const pivot = new Object3D();
		const part = ( w, h, l, x, y, z ) => { const m = new Mesh( new BoxGeometry( w, h, l ), new MeshBasicMaterial() ); m.position.set( x, y, z ); pivot.add( m ); };
		part( 0.08, 0.24, 0.24, 0, 0.12, 0.55 );
		part( 0.8, 0.04, 0.04, 0, 1, - 0.4 );
		part( 0.4, 1.6, 0.2, 0, 1, 0 );
		for ( const [ i, { x, y, z } ] of backCorners( pivot ).entries() ) {

			assert.ok( Math.abs( x - ( i ? 0.04 : - 0.04 ) ) < 1e-5 && Math.abs( z - 0.67 ) < 1e-5 && y < 0.24, `${ x } ${ y } ${ z }` );

		}

	} );

	test( 'at bumper height, however tall it is and at whatever scale it is driven', () => {

		for ( const [ height, scale, up ] of [ [ 3, 1, 0.6 ], [ 3.4, 0.8, 0.6 ], [ 1, 1, 0.48 ] ] ) {

			const pivot = new Object3D();
			pivot.scale.setScalar( scale );
			pivot.add( body( 1.7, height, 4 ) );
			for ( const { y, z } of backCorners( pivot, scale ) ) assert.ok( Math.abs( y * scale - up ) < 1e-5 && Math.abs( z - 2 ) < 1e-5, `${ y } ${ z }` );

		}

	} );

	test( 'a model with bones is measured as it is drawn', () => {

		// (Its points a hundredth of the size, and a bone that makes them whole: the pickup's kind.)
		const shape = new BoxGeometry( 0.017, 0.015, 0.05 ), count = shape.attributes.position.count;
		shape.setAttribute( 'skinIndex', new Uint16BufferAttribute( new Array( count * 4 ).fill( 0 ), 4 ) );
		shape.setAttribute( 'skinWeight', new Float32BufferAttribute( Array.from( { length: count * 4 }, ( _, i ) => i % 4 ? 0 : 1 ), 4 ) );
		const mesh = new SkinnedMesh( shape, new MeshBasicMaterial() ), bone = new Bone();
		bone.scale.setScalar( 100 );
		bone.position.y = 0.75;
		const model = new Group().add( mesh, bone ), pivot = new Object3D().add( model );
		pivot.position.set( 40, 3, - 20 );
		pivot.updateMatrixWorld( true );
		mesh.bind( new Skeleton( [ bone ], [ new Matrix4() ] ), new Matrix4() );
		for ( const [ i, { x, y, z } ] of backCorners( pivot ).entries() ) assert.ok( Math.abs( x - ( i ? 0.85 : - 0.85 ) ) < 1e-4 && Math.abs( z - 2.5 ) < 1e-4 && y > 0, `${ x } ${ y } ${ z }` );

	} );

	test( 'turned into a boat, they come off the boat, and off the car again after', () => {

		const { pivot, car, go, rows } = rig();
		const boat = body( 2.4, 1.6, 6, - 0.5 );
		boat.visible = false;
		pivot.add( boat );
		const starts = () => {

			go( 2, false );
			go( 0.5, true );
			return [ rows()[ 0 ].x, rows()[ 0 ].z - pivot.position.z ];

		};
		const near = ( [ x, z ], wide, back ) => assert.ok( Math.abs( x + wide / 2 ) < 0.06 && Math.abs( z - back ) < 1e-3, `${ x } ${ z }` );
		near( starts(), 1.548, 2.2 );
		[ car.visible, boat.visible ] = [ false, true ];
		near( starts(), 2.4, 2.5 );
		[ car.visible, boat.visible ] = [ true, false ];
		near( starts(), 1.548, 2.2 );

	} );

	test( 'two jumps close together are never joined', () => {

		const { go, rows } = rig();
		go( 0.5, true );
		go( 0.2, false );
		go( 0.35, true );
		const all = rows();
		const gap = all.findIndex( ( r, i ) => i > 0 && Math.abs( r.z - all[ i - 1 ].z ) > 2 );
		assert.ok( gap > 0, 'both are there' );
		assert.equal( all[ gap ].alpha, 0 );
		assert.equal( all[ gap - 1 ].alpha, 0 );

	} );

	test( 'at 15 and 144 frames a second they are as long, and the buffers never overflow', () => {

		const long = dt => {

			const { go, rows } = rig();
			go( 4, true, 25, dt );
			const all = rows();
			assert.ok( all.every( r => Number.isFinite( r.z + r.alpha ) ) );
			return all.at( - 1 ).z - all[ 0 ].z;

		};
		const slow = long( 1 / 15 ), fast = long( 1 / 144 );
		assert.ok( Math.abs( slow - fast ) < 3 && fast > 20, `${ slow } ${ fast }` );

	} );

	test( 'the frame moved, they go with it', () => {

		const { trails, pivot, go, rows } = rig();
		go( 0.6, true );
		const before = rows();
		const move = new Matrix4().makeTranslation( 100, 0, 0 );
		trails.transform( move );
		pivot.position.x += 100;
		go( 1 / 60, true );
		assert.ok( rows().every( r => r.x > 90 ) && before.every( r => r.x < 10 ) );

	} );


	test( 'supersonic, two short marks off the outer edges of the rear tyres, gone once it slows', () => {

		const { pivot, go, rows, trails } = rig();
		const tyres = [ new Vector3( - 0.7, 0.05, 1.5 ), new Vector3( 0.7, 0.05, 1.5 ) ];
		go( 1, false, 60, 1 / 60, tyres );
		const all = rows().filter( r => r.alpha > 0 );
		assert.ok( trails.mesh.visible && all.length );
		assert.ok( Math.abs( all[ 0 ].x + 0.84 ) < 0.08 && Math.abs( all[ 0 ].right - 0.84 ) < 0.08, `${ all[ 0 ].x } ${ all[ 0 ].right }` );
		const long = all.at( - 1 ).z - ( pivot.position.z + 1.5 );
		assert.ok( long >= 1.9 && long < 6, `${ long }` );
		go( 0.4, false, 30 );
		assert.equal( trails.mesh.visible, false );

	} );

} );
