import { TRACE_LAYERS, traceDefaults, traceDrawing, grayOf } from './trace-design.js';
import { KIND, makeUnderlay } from './cad-underlay-design.js';

// Trace into CAD lines: an image underlay (a scanned drawing, most often a scanned PDF's page) traced
// into straight lines, arcs and circles (trace-design.js, in a Web Worker: trace-worker.js), laid
// exactly over it as a CAD underlay of its own (cad-underlays.js). So the object snaps find its
// lines' ends, middles, crossings and arcs' centres, Measure measures between them, and Export DXF
// takes them (they're `traced`, so the plan's export includes them). Its P panel's "Trace into CAD
// lines…" opens a card: what to trace (the picture as the project keeps it, or for sharper lines
// the PDF or picture it came from, drawn again at up to TRACE_SIDE px: the scanned PDF still open
// from this visit, or picked again), how much detail, whether lettering is kept (on a layer of its
// own, off to start with) and whether lines are squared to the drawing. The trace is one step to
// undo, and the picture stays under it (hide it in the Show panel, or lower its opacity).

// The longest side (px) a picture is traced at: about 150 dpi on an E-size sheet, which keeps a
// big scan's working memory (a few bytes a pixel, several times over) to a few hundred megabytes.
const TRACE_SIDE = 6000;
// Detail: how far (as a share of the default) a line may stray from the ink, and how big a speck
// is left out.
const DETAIL = {
	fine: { tolerance: 0.75, specks: 0.6 },
	normal: { tolerance: 1, specks: 1 },
	rough: { tolerance: 1.6, specks: 1.8 },
};

export function setUpTrace( { models, sidebar, toast, showBanner, cadUnderlays, imageUnderlays } ) {

	const history = sidebar.history;
	const card = document.createElement( 'section' );
	card.className = 'cad-import-card trace-card';
	card.hidden = true;
	card.setAttribute( 'role', 'dialog' );
	card.setAttribute( 'aria-label', 'Trace into CAD lines' );
	document.body.append( card );
	const picker = Object.assign( document.createElement( 'input' ), { type: 'file', accept: '.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp', hidden: true } );
	document.body.append( picker );

	// { entry, picked: { name, bytes, pdf } | null, running: { id } | null }
	let job = null;
	let worker = null;
	let runs = 0;

	// The PDF still open from this visit, if it's the one this picture came from.
	const openScan = entry => {

		const scan = cadUnderlays?.lastScan;
		if ( ! scan ) return null;
		return entry.params.file.startsWith( scan.base ) ? scan : null;

	};

	// The page a scanned PDF's picture is of ("Plan p3.png": 3).
	const pageOf = entry => Number( entry.params.file.match( / p(\d+)\.png$/i )?.[ 1 ] ) || 1;

	function open( entry ) {

		job = { entry, picked: null, running: null };
		render();
		card.hidden = false;

	}

	function close() {

		if ( job?.running ) cancel();
		job = null;
		card.hidden = true;

	}

	function render() {

		const { entry, picked } = job;
		const p = entry.params;
		const scan = openScan( entry );
		const sharper = picked ? `${ html( picked.name ) }${ picked.pdf ? `, page <input class="trace-page" type="number" min="1" step="1" value="${ pageOf( entry ) }" aria-label="Page">` : '' }` : scan ? `${ html( scan.name ) }, page <input class="trace-page" type="number" min="1" max="${ scan.pages }" step="1" value="${ pageOf( entry ) }" aria-label="Page"> (still open)` : 'the PDF or picture it came from';
		card.innerHTML = `
			<header><span class="title">Trace into CAD lines</span><button type="button" class="close" title="Cancel" aria-label="Cancel">×</button></header>
			<p class="hint">Finds the straight lines, arcs and circles in <b>${ html( entry.state.name ) }</b> and lays them over it as CAD lines you can snap to, measure and export as DXF. Set its scale (or calibrate it) first: the lines are as true as the picture is.</p>
			<fieldset class="trace-source"><legend>Trace from</legend>
				<label><input type="radio" name="trace-source" value="kept" ${ scan || picked ? '' : 'checked' }><span>The picture as kept (${ p.px[ 0 ].toLocaleString( 'en-CA' ) } × ${ p.px[ 1 ].toLocaleString( 'en-CA' ) } px)</span></label>
				<label><input type="radio" name="trace-source" value="sharp" ${ scan || picked ? 'checked' : '' }><span>Sharper: ${ sharper } <button type="button" class="pick">${ picked || scan ? 'Another…' : 'Pick it…' }</button></span></label>
			</fieldset>
			<div class="grid">
				<label>Detail <select class="trace-detail"><option value="fine">fine (follows every wobble)</option><option value="normal" selected>normal</option><option value="rough">rough (a noisy scan)</option></select></label>
				<label><input type="checkbox" class="trace-square" checked> Square lines to the drawing</label>
				<label><input type="checkbox" class="trace-text"> Keep lettering too (its own layer, off; takes room)</label>
			</div>
			<p class="size trace-status">A big sheet takes a while. The picture stays under the lines.</p>
			<footer><button type="button" class="cancel">Cancel</button><button type="button" class="go primary">Trace</button></footer>`;
		card.querySelector( '.close' ).addEventListener( 'click', close );
		card.querySelector( '.cancel' ).addEventListener( 'click', close );
		card.querySelector( '.go' ).addEventListener( 'click', () => run() );
		card.querySelector( '.pick' ).addEventListener( 'click', () => picker.click() );
		card.addEventListener( 'keydown', e => {

			e.stopPropagation();
			if ( e.key === 'Escape' ) close();

		} );

	}

	picker.addEventListener( 'change', async () => {

		const file = picker.files?.[ 0 ];
		picker.value = '';
		if ( ! file || ! job ) return;
		const bytes = new Uint8Array( await file.arrayBuffer() );
		job.picked = { name: file.name, bytes, pdf: /\.pdf$/i.test( file.name ) || String.fromCharCode( ...bytes.subarray( 0, 4 ) ) === '%PDF' };
		render();

	} );

	const status = text => {

		const el = card.querySelector( '.trace-status' );
		if ( el ) el.textContent = text;

	};

	// The grey pixels to trace: { gray, width, height }, at most TRACE_SIDE px on the longer side.
	async function pixelsOf( source, page ) {

		let bitmap;
		if ( source === 'kept' ) bitmap = await bitmapOf( new Blob( [ dataUrlBytes( job.entry.params.image ) ], { type: job.entry.params.image.slice( 5, job.entry.params.image.indexOf( ';' ) ) } ) );
		else {

			const from = job.picked ?? openScan( job.entry );
			if ( ! from ) throw new Error( 'pick the PDF or picture it came from first' );
			if ( from.pdf ) {

				status( `Drawing page ${ page } of ${ from.name }…` );
				const { openScannedPdf } = await import( './pdf-render.js' );
				const doc = await openScannedPdf( from.bytes );
				try {

					if ( page > doc.pages ) throw new Error( `${ from.name } has ${ doc.pages } page${ doc.pages === 1 ? '' : 's' }` );
					const drawn = await doc.render( page, TRACE_SIDE );
					bitmap = await bitmapOf( drawn.blob );

				} finally {

					doc.close();

				}

			} else bitmap = await bitmapOf( new Blob( [ from.bytes ] ) );

		}

		// The same sheet as the picture: its shape within 2% (else the lines wouldn't land on it).
		const [ pw, ph ] = job.entry.params.px;
		const ratio = ( bitmap.width / bitmap.height ) / ( pw / ph );
		if ( Math.abs( ratio - 1 ) > 0.02 ) throw new Error( `that's ${ bitmap.width } × ${ bitmap.height } px, not the shape of this picture (${ pw } × ${ ph }): pick the page it was made from` );
		const k = Math.min( 1, TRACE_SIDE / Math.max( bitmap.width, bitmap.height ) );
		const width = Math.max( 1, Math.round( bitmap.width * k ) ), height = Math.max( 1, Math.round( bitmap.height * k ) );
		const canvas = Object.assign( document.createElement( 'canvas' ), { width, height } );
		const context = canvas.getContext( '2d', { willReadFrequently: true } );
		context.fillStyle = '#ffffff';
		context.fillRect( 0, 0, width, height );
		context.imageSmoothingQuality = 'high';
		context.drawImage( bitmap, 0, 0, width, height );
		bitmap.close?.();
		const gray = grayOf( context.getImageData( 0, 0, width, height ).data );
		canvas.width = canvas.height = 0;
		return { gray, width, height };

	}

	function traceInWorker( pixels, options ) {

		worker ??= new Worker( new URL( './trace-worker.js', import.meta.url ), { type: 'module' } );
		const id = ++ runs;
		job.running = { id };
		return new Promise( ( resolve, reject ) => {

			const listen = ( { data } ) => {

				if ( data.id !== id ) return;
				if ( data.stage ) {

					status( `${ data.stage }… ${ Math.round( data.progress * 100 ) }%` );
					return;

				}

				worker.removeEventListener( 'message', listen );
				if ( data.failed ) reject( new Error( data.failed ) );
				else resolve( data.trace );

			};
			worker.addEventListener( 'message', listen );
			worker.addEventListener( 'error', e => reject( new Error( e.message || 'the tracer stopped' ) ), { once: true } );
			job.running.reject = reject;
			worker.postMessage( { id, gray: pixels.gray, width: pixels.width, height: pixels.height, options }, [ pixels.gray.buffer ] );

		} );

	}

	function cancel() {

		// The worker is stopped (a trace can't be interrupted inside it) and made again next time.
		worker?.terminate();
		worker = null;
		job?.running?.reject?.( new Error( 'cancelled' ) );
		if ( job ) job.running = null;

	}

	// Traced and laid over the picture. Options (for tests and the console): { source, page, detail,
	// square, text } as the card's.
	async function run( given = {} ) {

		if ( ! job || job.running ) return null;
		const read = selector => card.querySelector( selector );
		const source = given.source ?? read( 'input[name="trace-source"]:checked' )?.value ?? 'kept';
		const page = given.page ?? ( Math.round( Number( read( '.trace-page' )?.value ) ) || pageOf( job.entry ) );
		const detail = DETAIL[ given.detail ?? read( '.trace-detail' )?.value ] ?? DETAIL.normal;
		const square = given.square ?? read( '.trace-square' )?.checked ?? true;
		const keepText = given.text ?? read( '.trace-text' )?.checked ?? false;
		const go = read( '.go' );
		if ( go ) go.disabled = true;
		const entry = job.entry;
		try {

			status( 'Reading the picture…' );
			const pixels = await pixelsOf( source, page );
			const defaults = traceDefaults( pixels.width, pixels.height );
			const options = {
				square,
				keepText,
				minSize: Math.max( 3, Math.round( defaults.minSize * detail.specks ) ),
				tolerance: null,
				tolerancePerStroke: detail.tolerance,
			};
			const { width, height } = pixels;
			const trace = await traceInWorker( pixels, options );
			if ( ! job ) return null;
			job.running = null;
			status( 'Laying the lines over the picture…' );
			const made = await lay( entry, trace, { width, height } );
			if ( made ) close();
			else if ( go ) go.disabled = false;
			return made;

		} catch ( err ) {

			if ( job ) job.running = null;
			if ( go ) go.disabled = false;
			if ( err.message !== 'cancelled' ) {

				status( `Could not trace it: ${ err.message }` );
				showBanner( `Could not trace ${ entry.state.name }: ${ err.message }`, 12000 );

			}

			return null;

		}

	}

	// The trace as a CAD underlay laid exactly over the picture: its middle at the picture's middle,
	// turned as it is, at its level (or draped as it is).
	async function lay( entry, trace, { width, height } ) {

		const target = history.resolve( entry ) ?? entry;
		const p = target.params;
		const metresPerPixel = p.width / width;
		const drawing = traceDrawing( trace, { width, height, metresPerPixel } );
		const name = `${ target.state.name } lines`;
		const { params, report } = makeUnderlay( drawing, { name: `${ name }.dxf`, units: 'm', maxBytes: cadUnderlays.roomFor() } );
		if ( ! report.fits ) {

			showBanner( `${ target.state.name }: the traced lines are too big for the project (${ report.warnings.find( w => /^Too big/.test( w ) ) ?? '' }). Try Detail: rough, leave out lettering, or Replace image with a smaller part of the sheet`, 14000 );
			return null;

		}

		params.traced = true;
		params.base = [ 0, 0 ];
		// Lettering off to start with, as its layer says.
		for ( const layer of params.layers ) if ( layer.name === TRACE_LAYERS.text[ 0 ] ) layer.off = true;
		const own = models.toConfig( target );
		const config = { kind: KIND, name, east: own.east, north: own.north, up: own.up ?? null, heading: own.heading ?? 0, scale: 1, params };
		const entryMade = await models.load( config );
		const step = {
			label: `trace ${ target.state.name }`,
			refs: [ entryMade ],
			undo: () => {

				const made = history.resolve( entryMade );
				if ( made ) {

					step.config = models.toConfig( made );
					models.remove( made );

				}

			},
			redo: async () => {

				const back = await models.load( step.config ?? config );
				step.refs = [ back ];

			},
		};
		history.push( step );
		sidebar.select?.( entryMade );
		const s = trace.stats;
		const notes = report.dropped.length || report.tolerance > 0.002 ? ` (${ report.warnings.filter( w => /left out|simplified/i.test( w ) ).join( '; ' ).toLowerCase() })` : '';
		toast( `${ target.state.name }: traced ${ s.lines.toLocaleString( 'en-CA' ) } lines, ${ s.arcs.toLocaleString( 'en-CA' ) } arcs and ${ s.circles.toLocaleString( 'en-CA' ) } circles in ${ ( s.ms / 1000 ).toFixed( 1 ) } s${ notes }. Snap to them and measure; their layers are in the Show panel` );
		return entryMade;

	}

	const api = {
		open,
		close,
		run,
		card,
		get state() {

			return job ? { entry: job.entry, running: !! job.running, picked: job.picked?.name ?? null } : null;

		},
		// For tests: a file as if picked.
		pick: async ( name, bytes ) => {

			if ( ! job ) return;
			job.picked = { name, bytes, pdf: /\.pdf$/i.test( name ) };
			render();

		},
	};
	imageUnderlays.trace = entry => open( entry );
	if ( window.twin ) window.twin.trace = api;
	return api;

}

async function bitmapOf( blob ) {

	if ( typeof createImageBitmap === 'function' ) return createImageBitmap( blob );
	const url = URL.createObjectURL( blob );
	try {

		const image = new Image();
		image.src = url;
		await image.decode();
		return image;

	} finally {

		URL.revokeObjectURL( url );

	}

}

function dataUrlBytes( url ) {

	const binary = atob( url.slice( url.indexOf( ',' ) + 1 ) );
	const bytes = new Uint8Array( binary.length );
	for ( let i = 0; i < binary.length; i ++ ) bytes[ i ] = binary.charCodeAt( i );
	return bytes;

}

function html( s ) {

	return String( s ).replace( /[&<>"']/g, c => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } )[ c ] );

}
