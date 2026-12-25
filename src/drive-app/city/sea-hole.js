import { Vector2, Vector4 } from 'three';
import { addHitFilter } from '../../walk.js';

// The sea lies under the whole city, at its own level, and a great hall two storeys down by the river is lower than that (halls.js): a
// box of the scene with no sea in it, neither drawn (water.js) nor run into. Only the hall nearest the camera needs one.
// at: its middle ( x, z ) and the way it lies ( x, z ); size: half its length and width, 0 for none.
export const seaHole = { at: { value: new Vector4( 0, 0, 1, 0 ) }, size: { value: new Vector2() } };

export const inSeaHole = ( x, z ) => {

	const { x: mx, y: mz, z: ux, w: uz } = seaHole.at.value, { x: long, y: wide } = seaHole.size.value, dx = x - mx, dz = z - mz;
	return Math.abs( dx * ux + dz * uz ) < long && Math.abs( dz * ux - dx * uz ) < wide;

};

addHitFilter( hit => hit.object.name !== 'water' || ! inSeaHole( hit.point.x, hit.point.z ) );
