// A scanned PDF's page drawn as a picture, for an image underlay: pdf.js (Mozilla's PDF renderer)
// reads what pdf.js-the-reader (./pdf.js) can't, a page that is a picture (a scan, in JPEG, JBIG2,
// CCITT fax or Flate), and draws it on a canvas. It's loaded only when a scanned PDF is imported, so
// the editor doesn't carry it otherwise.
//
// openScannedPdf( bytes ) -> Promise of { pages, render( page, maxSide ) -> Promise of { blob (a PNG),
//   width, height (px), dpi (dots a sheet inch), sheet: [ width, height ] (inches, as shown) } }.
// The page is drawn at as many dots an inch as fit maxSide px on its longer side (and at most
// MAX_DPI: a scan has no more in it than that), so dpi scales it: a 1:100 drawing at that dpi.

const MAX_DPI = 400;

let library = null;

// pdf.js's image decoders in WebAssembly (JBIG2 and CCITT fax, JPEG 2000, colour profiles), by the
// file name it asks for: bundled by Vite (hashed names), so fetched by the page (BinaryDataFactory)
// rather than from a folder by the worker.
const WASM = {
	'jbig2.wasm': () => import( 'pdfjs-dist/wasm/jbig2.wasm?url' ),
	'openjpeg.wasm': () => import( 'pdfjs-dist/wasm/openjpeg.wasm?url' ),
	'qcms_bg.wasm': () => import( 'pdfjs-dist/wasm/qcms_bg.wasm?url' ),
};

async function load() {

	library ??= Promise.all( [ import( 'pdfjs-dist' ), import( 'pdfjs-dist/build/pdf.worker.min.mjs?url' ) ] ).then( ( [ pdfjs, worker ] ) => {

		pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
		return pdfjs;

	} );
	return library;

}

class BundledData {

	async fetch( { kind, filename } ) {

		if ( kind !== 'wasmUrl' || ! WASM[ filename ] ) throw new Error( `no ${ kind } ${ filename } here` );
		const res = await fetch( ( await WASM[ filename ]() ).default );
		if ( ! res.ok ) throw new Error( `${ filename }: ${ res.status }` );
		return new Uint8Array( await res.arrayBuffer() );

	}

}

export async function openScannedPdf( bytes ) {

	const pdfjs = await load();
	// pdf.js takes the bytes over (to its worker): a copy, so the caller's stay usable.
	const task = pdfjs.getDocument( { data: bytes.slice(), isEvalSupported: false, wasmUrl: 'bundled/', useWorkerFetch: false, BinaryDataFactory: BundledData } );
	const doc = await task.promise;
	return {
		pages: doc.numPages,
		async render( number = 1, maxSide = 4096 ) {

			const page = await doc.getPage( Math.min( Math.max( 1, Math.round( number ) ), doc.numPages ) );
			const sheet = page.getViewport( { scale: 1 } );
			const inches = [ sheet.width / 72, sheet.height / 72 ];
			const dpi = Math.max( 1, Math.floor( Math.min( MAX_DPI, maxSide / Math.max( ...inches ) ) ) );
			const viewport = page.getViewport( { scale: dpi / 72 } );
			const canvas = document.createElement( 'canvas' );
			canvas.width = Math.round( viewport.width );
			canvas.height = Math.round( viewport.height );
			const context = canvas.getContext( '2d' );
			// White under it: a scan with no background (a bilevel image mask) shows as on paper.
			context.fillStyle = '#ffffff';
			context.fillRect( 0, 0, canvas.width, canvas.height );
			await page.render( { canvasContext: context, canvas, viewport, background: '#ffffff' } ).promise;
			page.cleanup();
			const blob = await new Promise( ( resolve, reject ) => canvas.toBlob( b => b ? resolve( b ) : reject( new Error( 'the page could not be drawn' ) ), 'image/png' ) );
			return { blob, width: canvas.width, height: canvas.height, dpi, sheet: inches };

		},
		// Its worker's copy let go (the loading task's destroy: the document has none).
		close: () => task.destroy(),
	};

}
