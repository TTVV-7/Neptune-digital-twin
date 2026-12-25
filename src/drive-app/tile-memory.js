// What each of Google's tiles keeps in the page's memory once it's drawn (since 2026-12-25, players
// saying the 3D Earth crashes). Left to the tiles' library, a tile's picture is held twice for as long
// as the tile is: unpacked in memory (an ImageBitmap) and on the graphics card. So is the whole file it
// came in, by the loader its credits are read from. In a bot's drive (scripts/soak-earth.mjs) that was
// a third of all the page held, on a phone and on a computer, and a browser short of memory closes the
// page or takes its 3D away.

// The small copy of its picture a tile keeps (px a side), for water.js, which reads the ground's colours
// off it (at this size: its COPY).
export const SMALL = 64;

// A tile just unpacked (the tiles' 'load-model' event): lets go of its file now, and of its big picture
// as soon as the graphics card has it.
export function lightenTile( { scene, tile } ) {

	// (Its credits are the glTF's asset.copyright, which stays: GoogleCloudAuthPlugin.)
	const metadata = tile?.engineData?.metadata;
	if ( metadata?.parser ) metadata.parser = null;
	scene.traverse( part => {

		for ( const material of [ part.material ].flat() ) if ( material?.map ) spend( material.map );

	} );

}

// Once `texture` is on the graphics card, its picture swapped for the small copy. Nothing sends it there
// again: that takes a new version of it (needsUpdate), which nothing gives a tile's.
export function spend( texture, shrink = small ) {

	if ( typeof ImageBitmap === 'undefined' || ! ( texture.image instanceof ImageBitmap ) ) return;
	const sent = texture.onUpdate;
	texture.onUpdate = () => {

		texture.onUpdate = sent;
		sent?.( texture );
		const big = texture.image;
		if ( ! ( big instanceof ImageBitmap ) || big.width <= SMALL ) return;
		let gone = false;
		const letGo = () => {

			gone = true;

		};
		texture.addEventListener( 'dispose', letGo );
		return shrink( big ).then( copy => {

			// (The tile gone meanwhile: the library has closed the big one, and there's no one to close this.)
			if ( gone ) return copy.close();
			texture.image = copy;
			big.close();

		} ).catch( () => {

			// A browser that won't make the copy: the picture's kept, as it was.

		} ).finally( () => texture.removeEventListener( 'dispose', letGo ) );

	};

}

function small( picture ) {

	return createImageBitmap( picture, { resizeWidth: SMALL, resizeHeight: SMALL, premultiplyAlpha: 'none', colorSpaceConversion: 'none' } );

}
