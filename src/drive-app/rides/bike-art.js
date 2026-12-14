import { empty, fillWheel, loadArt, partOf } from './art.js';
import { ride } from './figure.js';

// The road bike (bike.js) in its Blender art (scripts/blender/road-bike.py): its frame welded in one
// piece with the saddle and drivetrain, deep carbon wheels in the code's hubs, and its rider the rides'
// figure in cycling kit, bent to the bars, legs going round with the cranks. The fork, bars and cranks
// are the code's, as they move. Each part stays as the code drew it if its art can't be had.
export async function dressBike( bike, art ) {

	const parts = bike.userData.parts;
	const frame = partOf( art, 'frame' );
	if ( frame ) {

		empty( parts.frame );
		parts.frame.add( frame );
		parts.frame.updateMatrixWorld( true );
		const meshes = [];
		frame.traverse( o => o.isMesh && meshes.push( o ) );
		for ( const mesh of meshes ) parts.frame.attach( mesh );
		parts.frame.remove( frame );

	}

	for ( const { spinner } of parts.spinners ) fillWheel( spinner, art, 'wheel', 1 );
	const figure = await loadArt( 'figure' );
	if ( ! figure ) return;
	const { rider, hips, hands, jersey } = parts;
	rider.position.fromArray( hips );
	parts.pedal = ride( rider, figure, { at: hips, hands, jersey } );
	parts.pose();

}
