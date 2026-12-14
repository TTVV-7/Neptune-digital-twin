import { CanvasTexture, EquirectangularReflectionMapping, SRGBColorSpace } from 'three';

// A reflection of a plain sky over plain ground, for the paint to shine with (the world's own sky
// isn't a picture it can reflect). Made once; the renderer turns it into what it lights with.
let environment = null;
export function getEnvironment() {

	if ( environment ) return environment;
	const canvas = document.createElement( 'canvas' );
	canvas.width = 128;
	canvas.height = 64;
	const ctx = canvas.getContext( '2d' );
	const gradient = ctx.createLinearGradient( 0, 0, 0, 64 );
	gradient.addColorStop( 0, '#5b8fd0' );
	gradient.addColorStop( 0.45, '#d8e8f6' );
	gradient.addColorStop( 0.5, '#f4f6f2' );
	gradient.addColorStop( 0.53, '#7d7a72' );
	gradient.addColorStop( 1, '#3c3b38' );
	ctx.fillStyle = gradient;
	ctx.fillRect( 0, 0, 128, 64 );
	environment = new CanvasTexture( canvas );
	environment.mapping = EquirectangularReflectionMapping;
	environment.colorSpace = SRGBColorSpace;
	return environment;

}
