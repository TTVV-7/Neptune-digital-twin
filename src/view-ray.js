import { Vector3 } from 'three';

// Walking in third person, the frame is drawn from behind the walker's shoulder, but the camera
// goes back to his eyes once it's drawn (player.js), so walking goes on from there. Clicks, drags
// and the wheel come between frames: aimed from the eyes, they'd hit something other than what's
// under the pointer in the picture, the more so the nearer it is. So a ray from the screen starts
// from where the last frame was drawn: this far from the camera (nothing while the camera is
// where it draws from: first person, flying, driving, or during the frame itself).
export const viewOffset = new Vector3();

const DOWN = new Vector3( 0, - 1, 0 );
const DEG = Math.PI / 180;

// raycaster.setFromCamera, from where the picture on screen was drawn. In plan view
// (plan-view.js: camera.userData.plan is set, and its projection is orthographic, though it is
// still the one PerspectiveCamera) the ray goes straight down from the point on screen, at the
// camera's near plane; in an elevation or the bottom view, along the way it looks (plan.dir), only
// as far as its section reaches (plan.reach), so what's cut away can't be picked.
export function setFromView( raycaster, ndc, camera ) {

	const plan = camera.userData.plan;
	if ( plan ) {

		raycaster.ray.origin.set( ndc.x, ndc.y, - 1 ).unproject( camera );
		raycaster.ray.direction.copy( plan.dir ?? DOWN );
		raycaster.near = 0;
		raycaster.far = plan.reach ?? Infinity;
		raycaster.camera = camera;
		return raycaster;

	}

	raycaster.far = Infinity;
	raycaster.setFromCamera( ndc, camera );
	raycaster.ray.origin.add( viewOffset );
	return raycaster;

}

// Metres across one pixel of the screen at a point in the scene, the canvas this many pixels
// high: the same everywhere in plan view.
export function worldPerPixel( camera, point, canvasHeight ) {

	const height = canvasHeight || 1;
	if ( camera.userData.plan ) return 2 * camera.userData.plan.halfHeight / height;
	const distance = camera.position.distanceTo( point );
	return 2 * distance * Math.tan( camera.fov * DEG / 2 ) / camera.zoom / height;

}
