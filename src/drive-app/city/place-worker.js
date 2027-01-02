// Builds a place off the page's own thread: its map fetched and worked out (place.js), then its ground,
// streets and buildings shaped (build.js) and cut into squares (tiles.js), so the page can carry on: the
// loading game while the first place is made, the drive while the squares next to it are. Asked by
// square-maker.js:
//   { page }                                  what the page is ({ touch, noLand }), before anything else
//   { id, open: { lat, lon, name, only } }    the place to open (`only`: as buildCity's, or 'map' for its map alone)
//   { id, shape: { city, look, exclude, extras, only } }   one whose map is made already: as buildCity takes them
//   { id, beside: { lat, lon, half, dx, dy }, core }   the square dx east, dy north of the first's middle; core: the first one's
//                                             scale, how its ground was moved down, its part of the world, its walls' styles, its look
//   { id, blocks: { dx, dy, side, lat0, lon0, cos, small } }   the plain blocks of the buildings of a square far off (skyline.js),
//                                             or { blocks: { tile: [ z, x, y ], lat0, lon0, cos } }   those of a map tile, for from-above.js
// and answers { id, progress }, { id, city, took, counts }, and last { id, city, made } (its arrays handed over, not
// copied: square-shapes.js) or { id, error }.
let parts = null;
// Map tiles' blocks, read once each.
const blocksKept = new Map();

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

async function answer( { id, open, shape, beside, core, blocks } ) {

	if ( blocks ) {

		const { archiveOf, blocksIn, heightOf, tileBlocks, layersOf, release, steadily } = await parts, version = await release( fetch );
		const tileOf = async ( z, x, y ) => {

			const tile = await steadily( () => archiveOf( version, 'buildings' ).getZxy( z, x, y ) );
			return tile?.data ? { layers: layersOf( tile.data ), bytes: tile.data.byteLength } : null;

		};
		const made = blocks.tile ? await tileBlocks( blocks, tileOf, heightOf ) : await blocksIn( { ...blocks, heightOf }, tileOf, blocksKept );
		self.postMessage( { id, ...made }, [ made.blocks.buffer ] );
		return;

	}

	const { buildPlace, buildCity, buildOutskirt, openCityKit, packSquare, placeLook } = await parts;
	if ( beside ) {

		const { lat, lon, half, dx, dy } = beside;
		const { city } = await buildPlace( { lat, lon, half, name: 'Outskirts', decodeElevation: elevationPicture, cos: core.cos, region: core.region, shift: { ...core.shift, dx: - dx, dy: - dy } } );
		// (Its buildings are drawn from the first square's styles.)
		openCityKit( core.kit );
		const { made, buffers } = packSquare( await buildOutskirt( city, { look: core.look, bare: true } ) );
		const { heights, kinds, moved, canopy, snow } = city.ground;
		self.postMessage( { id, city, made }, [ ...buffers, heights.buffer, kinds.buffer, moved.buffer, ...( canopy ? [ canopy.buffer ] : [] ), ...( snow ? [ snow.buffer ] : [] ) ] );
		return;

	}

	if ( open ) {

		const built = await buildPlace( { ...open, decodeElevation: elevationPicture, progress: ( share, label ) => self.postMessage( { id, progress: [ share, label ] } ) } );
		const { city } = built;
		shape = { city, look: placeLook( open.lat, open.lon, city.raised, city.dry ), only: open.only };
		// (The map first: the page has things to do with it meanwhile.)
		self.postMessage( { id, city, took: built.took, counts: built.counts } );
		// (On a phone that's all: its shapes are asked for next, of another worker.)
		if ( open.only === 'map' ) return;

	}

	const { city, ...rest } = shape;
	const { made, buffers } = packSquare( buildCity( city, { ...rest, bare: true } ) );
	self.postMessage( { id, made }, buffers );

}

self.onmessage = ( { data } ) => {

	if ( data.page ) {

		// (A worker can't tell that it's on a phone, which the builders go by as they load.)
		Object.defineProperty( self.navigator, 'maxTouchPoints', { value: data.page.touch } );
		// (Nor what its page's address switches off: ?land=0, place.js.)
		self.noLand = data.page.noLand;
		// { up } once it's all here (square-maker.js gives up on one that never says so).
		parts = Promise.all( [ import( './place.js' ), import( './build.js' ), import( './square-shapes.js' ), import( './looks.js' ), import( './skyline.js' ) ] ).then( all => Object.assign( {}, ...all ) );
		parts.then( () => self.postMessage( { up: true } ), err => self.postMessage( { up: false, error: String( err?.message ?? err ) } ) );
		return;

	}

	answer( data ).catch( err => self.postMessage( { id: data.id, error: String( err?.message ?? err ) } ) );

};
