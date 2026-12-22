import { CanvasTexture, Vector2 } from 'three';

// A canvas that's a sheet of many small pictures (shop names) sent to the graphics card a picture at a time.
// Marking its texture as changed sends the whole sheet again: 16 MB for one new name, twice a second while
// driving down a shopping street.
let renderer = null;
const scratches = new Map();

// The renderer that has the sheets. Till there is one, sheets go whole.
export const sendPartsWith = it => { renderer = it; };

/**
 * @param texture a CanvasTexture; parts: [ [ x, y, w, h ], … ] in its canvas's own pixels, whole ones
 */
export function sendParts( texture, parts ) {

	if ( ! parts.length ) return;
	const held = renderer?.properties.get( texture ), sheet = texture.image;
	// (Not sent yet, or about to be sent whole anyway.)
	if ( ! held?.__webglTexture || held.__version !== texture.version ) return void ( texture.needsUpdate = true );
	const mipmaps = texture.generateMipmaps, at = new Vector2();
	parts.forEach( ( [ x, y, w, h ], i ) => {

		const key = `${ w }x${ h }`;
		if ( ! scratches.has( key ) ) {

			const canvas = document.createElement( 'canvas' );
			canvas.width = w;
			canvas.height = h;
			// (Only ever copied from: it's never on the graphics card itself.)
			scratches.set( key, { g: canvas.getContext( '2d' ), picture: new CanvasTexture( canvas ) } );

		}

		const { g, picture } = scratches.get( key );
		g.clearRect( 0, 0, w, h );
		g.drawImage( sheet, x, y, w, h, 0, 0, w, h );
		// The smaller copies are made once, after the last.
		texture.generateMipmaps = mipmaps && i === parts.length - 1;
		renderer.copyTextureToTexture( picture, texture, null, at.set( x, texture.flipY ? sheet.height - y - h : y ) );

	} );
	texture.generateMipmaps = mipmaps;

}
