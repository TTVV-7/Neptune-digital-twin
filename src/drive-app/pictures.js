import { NoColorSpace, RedFormat, Texture } from 'three';
import { takeEarly } from './early.js';

// The big pictures (the Earth's, its city lights, the other worlds'), fetched and unpacked off the main
// thread where the browser can (createImageBitmap), so a 4096 × 2048 one doesn't hold a frame up by
// the tenths of a second a phone takes over it, and let go of once the graphics card has it (32 MB
// unpacked, kept for nothing otherwise: a phone's page has little to spare). An older Safari, whose
// picture bitmaps come out upside down or in the wrong colours (as three.js's GLTFLoader has it),
// and anything else that won't, has them as plain images.

// url: the picture; colorSpace, anisotropy: the texture's; grey: only its red is ever read, kept as
// one byte a pixel rather than four. Resolves to the texture (its picture spent once it's been
// drawn with: free it with dispose(), and load it again to have it back), or rejects.
export async function loadPicture( url, { colorSpace = NoColorSpace, anisotropy = 4, grey = false } = {} ) {

	const response = await takeEarly( url );
	if ( ! response.ok ) throw new Error( `${ url } didn't load (${ response.status })` );
	const blob = await response.blob();
	const map = bitmapsWork() ? await fromBitmap( blob ) : await fromImage( blob );
	map.name = url;
	map.colorSpace = colorSpace;
	map.anisotropy = anisotropy;
	if ( grey ) map.format = RedFormat;
	return map;

}

async function fromBitmap( blob ) {

	// (Turned over here: a bitmap can't be as it's sent to the graphics card.)
	const bitmap = await createImageBitmap( blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );
	const map = new Texture( bitmap );
	map.flipY = false;
	map.needsUpdate = true;
	map.onUpdate = () => {

		map.onUpdate = null;
		bitmap.close();

	};
	return map;

}

async function fromImage( blob ) {

	const image = new Image();
	image.src = URL.createObjectURL( blob );
	try {

		await image.decode();

	} finally {

		URL.revokeObjectURL( image.src );

	}

	const map = new Texture( image );
	map.needsUpdate = true;
	return map;

}

// Whether this browser's picture bitmaps can be trusted.
export function bitmapsWork( agent = globalThis.navigator?.userAgent ?? '' ) {

	if ( typeof createImageBitmap !== 'function' ) return false;
	// (Every browser on an iPhone is Safari underneath, whatever it calls itself: by iOS's version there.)
	const ios = agent.match( /(?:iPhone|iPad).* OS (\d+)_/ );
	if ( ios ) return Number( ios[ 1 ] ) >= 17;
	const safari = /^((?!chrome|android).)*safari/i.test( agent );
	if ( safari ) return Number( agent.match( /Version\/(\d+)/ )?.[ 1 ] ?? 0 ) >= 17;
	return Number( agent.match( /Firefox\/(\d+)/ )?.[ 1 ] ?? 98 ) >= 98;

}
