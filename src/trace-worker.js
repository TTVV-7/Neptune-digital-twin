import { traceImage } from './trace-design.js';

// The worker that traces a scanned drawing into CAD lines (trace-design.js), so the seconds it
// takes on a big sheet never hold up the editor. It gets { id, gray, width, height, options } (the
// grey pixels handed over, not copied) and answers { id, progress, stage } as it goes, then
// { id, trace } or { id, failed }.

self.onmessage = ( { data: { id, gray, width, height, options } } ) => {

	try {

		const trace = traceImage( gray, width, height, options, ( stage, progress ) => self.postMessage( { id, stage, progress } ) );
		self.postMessage( { id, trace } );

	} catch ( err ) {

		self.postMessage( { id, failed: err?.message ?? String( err ) } );

	}

};
