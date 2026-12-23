import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace, TextureLoader } from 'three';

// The rooms behind shop windows (scripts/blender/shop-rooms.py's pictures), one picture for every shop
// of every square: shops.js's and york-shops.js's.
const SMALL = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
let rooms = null;
export function roomPictures() {

	if ( rooms ) return rooms;
	rooms = { value: null };
	new TextureLoader().load( `/cities/kit/shop-rooms${ SMALL ? '-small' : '' }.webp`, texture => {

		texture.colorSpace = SRGBColorSpace;
		texture.minFilter = LinearMipmapLinearFilter;
		texture.anisotropy = 1;
		rooms.value = texture;
		ready.value = 1;

	} );
	return rooms;

}

export const ready = { value: 0 };
export const blank = new CanvasTexture( typeof document === 'undefined' ? null : Object.assign( document.createElement( 'canvas' ), { width: 4, height: 4 } ) );
