// Builds a neighbouring area's map (place.js) off the page's own thread, so the drive carries on
// while the next square over is fetched and worked out. Asked by outskirts.js:
//   { core }                                  the first square's east-west scale, how its ground was moved down, and its part of the world
//   { id, lat, lon, half, dx, dy }            build the square with its middle dx east, dy north of the first's
// and answers { id, city } (its ground's arrays handed over, not copied) or { id, error }.
import { buildPlace } from './place.js';

async function elevationPicture( url ) {

	const res = await fetch( url );
	if ( ! res.ok ) throw new Error( `elevation ${ res.status }` );
	const blob = await res.blob();
	const image = await createImageBitmap( blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );
	const canvas = new OffscreenCanvas( image.width, image.height );
	const ctx = canvas.getContext( '2d', { willReadFrequently: true } );
	ctx.drawImage( image, 0, 0 );
	return { width: image.width, height: image.height, data: ctx.getImageData( 0, 0, image.width, image.height ).data, bytes: blob.size };

}

let core = null;
self.onmessage = async ( { data } ) => {

	if ( data.core ) { core = data.core; return; }
	const { id, lat, lon, half, dx, dy } = data;
	try {

		const { city, took } = await buildPlace( { lat, lon, half, name: 'Outskirts', decodeElevation: elevationPicture, cos: core.cos, region: core.region, shift: { ...core.shift, dx: - dx, dy: - dy } } );
		const { heights, kinds, moved } = city.ground;
		self.postMessage( { id, city, took }, [ heights.buffer, kinds.buffer, moved.buffer ] );

	} catch ( err ) {

		self.postMessage( { id, error: String( err?.message ?? err ) } );

	}

};
