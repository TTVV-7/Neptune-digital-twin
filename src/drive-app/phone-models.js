// A vehicle's model as a phone can carry it (since 2026-12-21): Safari on an iPhone drops the whole
// page's 3D once it's out of graphics memory, and the pickup everyone starts in took 96 MB of it for
// its pictures, with the screen drawn twice over for its windows. Applied by the glTF loader itself
// (GLTFLoader.register), so every ride, the Garage's turntable and other drivers' cars alike. Computers
// keep the models as they are.

// A model whose pictures would take more than this (MB, with their smaller copies) has each brought
// down to SMALL pixels across: they're one to each part of the car, sharper than a phone draws it.
const HEAVY = 24;
const SMALL = 512;
// See-through glass (KHR_materials_transmission) has three.js draw everything behind it into a
// picture of its own first, every frame, for a bend in the light no one sees at this size. Plain
// tinted glass instead: how much of what's behind it is lost through glass that lets it all through.
const TINT = 0.45;

export function phoneModels() {

	return { name: 'world-drive-phone', afterRoot: ( { scene } ) => lighten( scene ) };

}

export async function lighten( scene ) {

	const materials = new Set();
	scene.traverse( object => object.isMesh && [ object.material ].flat().forEach( material => materials.add( material ) ) );
	const textures = new Set();
	for ( const material of materials ) {

		plainGlass( material );
		for ( const value of Object.values( material ) ) if ( value?.isTexture && value.image?.width ) textures.add( value );

	}

	// (Several textures can share a picture.)
	const images = new Set( [ ...textures ].map( texture => texture.image ) );
	const size = [ ...images ].reduce( ( sum, { width, height } ) => sum + width * height * 4 * 4 / 3 / 2 ** 20, 0 );
	if ( size <= HEAVY || typeof createImageBitmap !== 'function' ) return;
	const smaller = new Map();
	for ( const image of images ) {

		const small = await shrink( image );
		if ( small ) smaller.set( image, small );

	}

	for ( const texture of textures ) {

		const image = smaller.get( texture.image );
		if ( ! image ) continue;
		texture.image = image;
		texture.needsUpdate = true;

	}

	for ( const image of smaller.keys() ) image.close?.();

}

export function plainGlass( material ) {

	if ( ! ( material.transmission > 0 ) ) return;
	material.opacity *= 1 - material.transmission * ( 1 - TINT );
	material.transmission = 0;
	material.transmissionMap = null;
	material.transparent = true;
	material.depthWrite = false;
	material.needsUpdate = true;

}

// The picture at most SMALL across, or null to leave it as it is (small already, or the browser
// can't).
async function shrink( image ) {

	const { width, height } = image;
	const by = SMALL / Math.max( width, height );
	if ( by >= 1 ) return null;
	const resizeWidth = Math.max( 1, Math.round( width * by ) );
	const resizeHeight = Math.max( 1, Math.round( height * by ) );
	try {

		const small = await createImageBitmap( image, { resizeWidth, resizeHeight, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );
		if ( small.width === resizeWidth && small.height === resizeHeight ) return small;
		small.close();

	} catch {

		// As it was, then.

	}

	return null;

}
