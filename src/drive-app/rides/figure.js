import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { empty, loadArt } from './art.js';

// The rides' drivers in their Blender art (scripts/blender/figure.py): one smooth figure on a
// skeleton, posed for each ride as parts.js's driver() sat its own (hips at `at`, hands on the wheel,
// feet at the pedals, leaning), then set in that pose as plain meshes, so a ride's driver costs what
// the old one did to draw. The suit takes the ride's colour; a helmet and visor (or a bus driver's
// cap) go on the head. driver() tags its body group with how it sat (userData.figure); a ride's build
// keeps the old driver if the art can't be had.

const suits = new Map();
const helmets = new Map();
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const _q = new Quaternion();
const _p = new Quaternion();
const _m = new Matrix4();

// A ride's build with its drivers dressed in the figure, once that's loaded.
export function withDrivers( build ) {

	return async () => {

		const model = await build();
		await dressDrivers( model );
		return model;

	};

}

export async function dressDrivers( model ) {

	const bodies = [];
	model?.traverse( o => {

		if ( o.userData.figure ) bodies.push( o );

	} );
	if ( ! bodies.length ) return;
	const art = await loadArt( 'figure' );
	if ( ! art ) return;
	for ( const body of bodies ) {

		try {

			sit( body, art, body.userData.figure );

		} catch ( error ) {

			console.warn( 'Couldn\'t sit the Blender driver', error );

		}

	}

}

// In place of what's in `body` (a group at the hips, scaled to the driver's size), the figure as it
// sits there: hands at `hands` ([ x, y, z ] the right's, mirrored for the left), feet at z `feet`
// (and height `feetY`, the ankles, if not below the knees), all in the body's parent's frame, as
// driver() takes them.
export function sit( body, art, { at, hands, feet, feetY, suit, helmet, visor, cap, lean = 0.25, size = 1 } ) {

	const figure = clone( art.getObjectByName( 'figure' ) );
	for ( const name of [ 'kit', 'shoes' ] ) figure.getObjectByName( name )?.removeFromParent();
	empty( body );
	body.add( figure );
	const bone = name => figure.getObjectByName( name );
	// The headgear on the head's bone, as it was modelled on the head.
	const head = bone( 'head' );
	const gear = cap ? [ 'cap' ] : [ 'helmet', 'visor' ];
	body.updateWorldMatrix( true, true );
	for ( const name of gear ) {

		const part = art.getObjectByName( name ).clone( true );
		figure.add( part );
		part.updateWorldMatrix( true, true );
		head.attach( part );

	}

	// Leaning forward from the waist, the head kept up to look ahead.
	turn( bone( 'spine' ), body, 1, 0, 0, - lean * 0.55 );
	turn( bone( 'chest' ), body, 1, 0, 0, - lean * 0.45 );
	turn( bone( 'neck' ), body, 1, 0, 0, lean * 0.7 );
	// Arms to the wheel and legs to the pedals, each bending at its middle joint.
	const local = ( [ x, y, z ] ) => [ ( x - at[ 0 ] ) / size, ( y - at[ 1 ] ) / size, ( z - at[ 2 ] ) / size ];
	const [ hx, hy, hz ] = local( hands );
	const footZ = ( feet - at[ 2 ] ) / size;
	const ankleY = feetY === undefined ? - 0.36 : ( feetY - at[ 1 ] ) / size;
	for ( const [ s, n ] of [ [ - 1, 'L' ], [ 1, 'R' ] ] ) {

		reach( body, bone( `upperarm_${ n }` ), bone( `forearm_${ n }` ), bone( `hand_${ n }` ), [ s * Math.abs( hx ), hy, hz + 0.05 ], [ s, - 0.7, 0.45 ] );
		aim( bone( `hand_${ n }` ), body, [ s * Math.abs( hx ) * 0.9, hy - 0.01, hz - 0.1 ] );
		reach( body, bone( `thigh_${ n }` ), bone( `shin_${ n }` ), bone( `foot_${ n }` ), [ s * 0.12, ankleY, footZ + 0.08 ], [ s * 0.15, 0.4, - 1 ] );
		const ankle = bone( `foot_${ n }` ).getWorldPosition( _c );
		body.worldToLocal( ankle );
		aim( bone( `foot_${ n }` ), body, [ ankle.x, ankle.y - 0.06, ankle.z - 0.16 ] );

	}

	// Set in that pose: each skinned mesh's vertices where its bones put them, as plain meshes. (Its
	// own updateMatrixWorld keeps a skinned mesh's bind matrix's inverse up to date with where it is.)
	body.updateWorldMatrix( true, false );
	body.updateMatrixWorld( true );
	const meshes = [];
	figure.traverse( o => {

		if ( o.isSkinnedMesh ) meshes.push( set( o, body ) );
		else if ( o.isMesh ) {

			const m = new Mesh( o.geometry, o.material );
			_m.copy( body.matrixWorld ).invert().multiply( o.matrixWorld );
			m.applyMatrix4( _m );
			m.userData.hideInCab = true;
			meshes.push( m );

		}

	} );
	body.remove( figure );
	for ( const m of meshes ) {

		m.castShadow = true;
		m.receiveShadow = true;
		const name = m.material.name.replace( /\.\d+$/, '' );
		if ( name === 'suit' ) m.material = shade( suits, m.material, suit );
		else if ( name === 'helmet' ) m.material = shade( helmets, m.material, helmet );
		else if ( name === 'visor' ) m.material = shade( helmets, m.material, visor );
		else if ( name === 'cap' ) m.material = shade( suits, m.material, suit );
		if ( [ 'skin', 'eye', 'helmet', 'visor', 'cap', 'peak' ].includes( name ) ) m.userData.hideInCab = true;
		body.add( m );

	}

}

// The road bike's rider (bike.js): the figure in cycling kit (its jersey in `jersey`) and a road
// helmet, hips at `at` (in the body's parent's frame, as the body is), bent over to the bars with
// hands at `hands` (the right's, mirrored for the left), and left skinned, so its legs can go round
// with the pedals: returns pedal( left, right ), each foot's pedal [ x, y, z ] and its crank's angle.
export function ride( body, art, { at, hands, jersey, lean = 1.3 } ) {

	const figure = clone( art.getObjectByName( 'figure' ) );
	for ( const name of [ 'suit', 'boots' ] ) figure.getObjectByName( name )?.removeFromParent();
	empty( body );
	body.add( figure );
	const bone = name => figure.getObjectByName( name );
	body.updateWorldMatrix( true, true );
	const helmet = art.getObjectByName( 'road_helmet' ).clone( true );
	figure.add( helmet );
	helmet.updateWorldMatrix( true, true );
	bone( 'head' ).attach( helmet );
	turn( bone( 'spine' ), body, 1, 0, 0, - lean * 0.55 );
	turn( bone( 'chest' ), body, 1, 0, 0, - lean * 0.45 );
	turn( bone( 'neck' ), body, 1, 0, 0, lean * 0.75 );
	// Shoulders rolled forward, reaching for the hoods.
	for ( const n of [ 'L', 'R' ] ) turn( bone( `shoulder_${ n }` ), body, 1, 0, 0, - 0.35 );
	const [ hx, hy, hz ] = [ hands[ 0 ] - at[ 0 ], hands[ 1 ] - at[ 1 ], hands[ 2 ] - at[ 2 ] ];
	for ( const [ s, n ] of [ [ - 1, 'L' ], [ 1, 'R' ] ] ) {

		reach( body, bone( `upperarm_${ n }` ), bone( `forearm_${ n }` ), bone( `hand_${ n }` ), [ s * Math.abs( hx ), hy, hz + 0.04 ], [ s * 0.6, - 0.3, 0.6 ] );
		aim( bone( `hand_${ n }` ), body, [ s * Math.abs( hx ), hy + 0.01, hz - 0.1 ] );

	}

	figure.traverse( o => {

		if ( ! o.isMesh ) return;
		o.castShadow = true;
		o.receiveShadow = true;
		// (Bent over and pedalling, it's far from where it was bound: always drawn.)
		o.frustumCulled = false;
		const name = o.material.name.replace( /\.\d+$/, '' );
		if ( name === 'jersey' ) o.material = shade( suits, o.material, jersey );
		if ( [ 'skin', 'eye', 'road_helmet', 'vent', 'glasses' ].includes( name ) ) o.userData.hideInCab = true;

	} );
	// The legs' bones as they are now, to start from each time they're posed.
	const legs = [ [ - 1, 'L' ], [ 1, 'R' ] ].map( ( [ s, n ] ) => {

		const bones = [ 'thigh', 'shin', 'foot' ].map( b => bone( `${ b }_${ n }` ) );
		return { s, bones, rest: bones.map( b => b.quaternion.clone() ) };

	} );
	const target = [ 0, 0, 0 ];
	return ( ...feet ) => {

		for ( const [ i, { s, bones, rest } ] of legs.entries() ) {

			const [ [ x, y, z ], angle ] = feet[ i ];
			bones.forEach( ( b, k ) => b.quaternion.copy( rest[ k ] ) );
			bones[ 0 ].updateWorldMatrix( true, true );
			// The ankle a little above and behind the pedal's spindle, the knee forward and a little out.
			target[ 0 ] = x - at[ 0 ];
			target[ 1 ] = y - at[ 1 ] + 0.075;
			target[ 2 ] = z - at[ 2 ] + 0.045;
			reach( body, bones[ 0 ], bones[ 1 ], bones[ 2 ], target, [ s * 0.12, 0.25, - 1 ] );
			const heel = Math.sin( angle ) * 0.05;
			aim( bones[ 2 ], body, [ target[ 0 ], target[ 1 ] - 0.05 + heel, target[ 2 ] - 0.16 ] );

		}

	};

}

// The art's material in a ride's colour, one per colour.
function shade( cache, material, color ) {

	if ( color === undefined ) return material;
	const key = `${ material.name } ${ color }`;
	if ( ! cache.has( key ) ) {

		const copy = material.clone();
		copy.color.setHex( color );
		copy.userData.shared = true;
		cache.set( key, copy );

	}

	return cache.get( key );

}

// A plain mesh of a skinned one as posed, in `frame`'s space, its normals made again.
function set( skinned, frame ) {

	const from = skinned.geometry;
	const count = from.attributes.position.count;
	const positions = new Float32Array( count * 3 );
	_m.copy( frame.matrixWorld ).invert().multiply( skinned.matrixWorld );
	for ( let i = 0; i < count; i ++ ) {

		_a.fromBufferAttribute( from.attributes.position, i );
		skinned.applyBoneTransform( i, _a );
		_a.applyMatrix4( _m ).toArray( positions, i * 3 );

	}

	const geometry = new BufferGeometry();
	geometry.setAttribute( 'position', new BufferAttribute( positions, 3 ) );
	if ( from.attributes.color ) geometry.setAttribute( 'color', from.attributes.color );
	if ( from.index ) geometry.setIndex( from.index );
	geometry.computeVertexNormals();
	const mesh = new Mesh( geometry, skinned.material );
	mesh.name = skinned.name;
	return mesh;

}

// Turn a bone about an axis of `frame` (its x, y, z), by `angle`.
function turn( bone, frame, x, y, z, angle ) {

	frame.getWorldQuaternion( _p );
	_a.set( x, y, z ).applyQuaternion( _p ).normalize();
	_q.setFromAxisAngle( _a, angle );
	rotate( bone, _q );

}

// Rotate a bone by a world rotation `q` about its head.
function rotate( bone, q ) {

	bone.parent.getWorldQuaternion( _p );
	const local = _p.clone().invert().multiply( q ).multiply( _p );
	bone.quaternion.premultiply( local );
	bone.updateWorldMatrix( false, true );

}

// Point a bone (its head to its child's) at `target`, a point in `frame`.
function aim( bone, frame, target ) {

	const child = bone.children.find( c => c.isBone );
	const head = bone.getWorldPosition( new Vector3() );
	const from = child ? child.getWorldPosition( new Vector3() ).sub( head ) : new Vector3( 0, 1, 0 ).applyQuaternion( bone.getWorldQuaternion( new Quaternion() ) );
	const to = frame.localToWorld( new Vector3( ...target ) ).sub( head );
	if ( from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10 ) return;
	rotate( bone, new Quaternion().setFromUnitVectors( from.normalize(), to.normalize() ) );

}

// Two bones (upper, lower, then the end's bone) reaching the end to `target`, bent toward `pole`
// (a direction in `frame`); straight at it if it's out of reach.
function reach( frame, upper, lower, end, target, pole ) {

	const root = upper.getWorldPosition( new Vector3() );
	const a = lower.getWorldPosition( new Vector3() ).distanceTo( root );
	const b = end.getWorldPosition( new Vector3() ).distanceTo( lower.getWorldPosition( new Vector3() ) );
	const goal = frame.localToWorld( new Vector3( ...target ) );
	const along = goal.clone().sub( root );
	const d = Math.min( along.length(), ( a + b ) * 0.999 );
	along.normalize();
	const bend = new Vector3( ...pole ).transformDirection( frame.matrixWorld );
	bend.sub( along.clone().multiplyScalar( bend.dot( along ) ) ).normalize();
	const x = ( a * a - b * b + d * d ) / ( 2 * d );
	const h = Math.sqrt( Math.max( 0, a * a - x * x ) );
	const joint = root.clone().addScaledVector( along, x ).addScaledVector( bend, h );
	aim( upper, frame, frame.worldToLocal( joint ).toArray() );
	aim( lower, frame, frame.worldToLocal( goal.clone() ).toArray() );

}
