import { Group } from 'three';
import { empty, fillWheel, loadArt, partOf } from './art.js';
import { sit } from './figure.js';

// The go-kart (src/kart.js) in its Blender art (scripts/blender/go-kart.py): the moulded bodywork,
// frame and engine as one fixed part, its wheels in the code's knuckles and hubs (which steer, spin
// and fold as they did), and the rides' figure (figure.js) in the seat, in the kart's blue suit. The
// code's own kart stays as it is if either can't be had.
export async function dressKart( kart, art ) {

	const { mounts, spinners } = kart.userData.parts;
	const body = partOf( art, 'body' );
	const figure = await loadArt( 'figure' );
	if ( ! body || ! figure ) return;
	for ( const { spinner, front, side } of spinners ) fillWheel( spinner, art, front ? 'wheel_front' : 'wheel_rear', side );
	empty( kart, mounts );
	// Its meshes straight in the kart, as the code's were: the Garage's decals go onto those.
	kart.add( body );
	kart.updateMatrixWorld( true );
	const meshes = [];
	body.traverse( o => o.isMesh && meshes.push( o ) );
	for ( const mesh of meshes ) kart.attach( mesh );
	kart.remove( body );
	const driver = new Group();
	const at = [ 0, 0.25, 0.22 ];
	driver.position.set( ...at );
	kart.add( driver );
	sit( driver, figure, { at, hands: [ 0.115, 0.47, - 0.15 ], feet: - 0.6, feetY: 0.17, suit: 0x1f5cff, helmet: 0xf6f7f8, visor: 0x16263e, lean: 0.15 } );

}
