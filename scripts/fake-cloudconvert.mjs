// A stand-in for CloudConvert's API v2 on this machine, for DWG import's tests (worker/drive/dwg.js,
// scripts/test-dwg.mjs, scripts/test-dwg-ui.mjs): the Worker is pointed at it with
// CLOUDCONVERT_BASE (its `base`, which ends in /v2). It answers the calls dwg.js makes as
// CloudConvert's docs describe them (only the fields read):
//
//   POST   /v2/jobs        a job of tasks (Bearer key): import/upload, convert, export/url; the
//                          upload task's result.form is { url, parameters }
//   POST   /upload/:task   the upload form (multipart: its parameters, then `file`, which must come
//                          last, as the storage behind CloudConvert's form reads nothing after it)
//   GET    /v2/jobs/:id    the job and its tasks: waiting till the upload, then processing for
//                          `polls` polls, then finished (the export task's result.files[0].url) or error
//   GET    /files/:id/:name the converted file (the export URL: no key)
//   DELETE /v2/jobs/:id    the job deleted
//
// The convert task "converts" by checking its input is a DWG (AC10...) and giving `dxf` (a fixture
// from the DXF tests) back. `state.mode`: 'ok'; 'fail' (the convert task errors, CONVERSION_FAILED,
// with a long message, and the export task INPUT_TASK_FAILED); 'task-credits' (the convert task
// errors with CREDITS_EXCEEDED); 'credits' (POST /jobs answers 402 CREDITS_EXCEEDED); 'rate' (POST
// /jobs answers 429); 'hang' (processing for ever). Every request is kept in `requests`
// ({ method, path, auth, body, fields }).
//
// node scripts/fake-cloudconvert.mjs [port] runs it by itself (with scripts/fixtures/r2000-site-mm.dxf),
// for trying the editor locally: CLOUDCONVERT_BASE=http://127.0.0.1:<port>/v2 and
// CLOUDCONVERT_API_KEY=<FAKE_CC_KEY> in .dev.vars.drive.

import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export const FAKE_CC_KEY = 'fake-cloudconvert-key-not-real';

export async function startFakeCloudConvert( { dxf, port = 0, key = FAKE_CC_KEY, polls = 1 } = {} ) {

	const requests = [];
	const jobs = new Map();
	// Upload task id to its job.
	const uploads = new Map();
	const state = { mode: 'ok', polls, jobs: 0, deleted: 0 };
	let base = '';
	let origin = '';

	const server = createServer( async ( req, res ) => {

		const chunks = [];
		for await ( const chunk of req ) chunks.push( chunk );
		const raw = Buffer.concat( chunks );
		const url = new URL( req.url, 'http://x' );
		const path = url.pathname;
		const type = req.headers[ 'content-type' ] ?? '';

		function send( status, answer, contentType = 'application/json' ) {

			res.writeHead( status, { 'Content-Type': contentType } );
			res.end( contentType === 'application/json' ? JSON.stringify( answer ) : answer );

		}

		let body = null;
		if ( /json/.test( type ) ) {

			try {

				body = JSON.parse( raw.toString( 'utf8' ) );

			} catch {

				return send( 400, { message: 'The body isn\'t JSON', code: 'INVALID_DATA' } );

			}

		}

		// The multipart form's fields in order (the file as { file, filename, size }).
		let fields = null;
		if ( /multipart\/form-data/.test( type ) ) {

			const form = await new Request( 'http://x', { method: 'POST', headers: { 'Content-Type': type }, body: raw } ).formData().catch( () => null );
			if ( ! form ) return send( 400, '<Error>MalformedPOSTRequest</Error>', 'application/xml' );
			fields = [];
			for ( const [ name, value ] of form ) fields.push( typeof value === 'string' ? [ name, value ] : [ name, { filename: value.name, bytes: Buffer.from( await value.arrayBuffer() ) } ] );

		}

		requests.push( { method: req.method, path, auth: req.headers.authorization ?? null, body, fields: fields?.map( ( [ n, v ] ) => [ n, typeof v === 'string' ? v : { filename: v.filename, size: v.bytes.length } ] ) ?? null } );

		// --- the upload form (as CloudConvert's storage: no key, its signed parameters) ---
		const uploadAt = /^\/upload\/([\w-]+)$/.exec( path );
		if ( uploadAt && req.method === 'POST' ) {

			const job = uploads.get( uploadAt[ 1 ] );
			if ( ! job ) return send( 403, '<Error>AccessDenied</Error>', 'application/xml' );
			const task = job.tasks.find( t => t.id === uploadAt[ 1 ] );
			if ( task.status !== 'waiting' ) return send( 403, '<Error>AccessDenied: already uploaded</Error>', 'application/xml' );
			if ( ! fields?.length ) return send( 400, '<Error>MalformedPOSTRequest</Error>', 'application/xml' );
			const last = fields[ fields.length - 1 ];
			if ( last[ 0 ] !== 'file' || typeof last[ 1 ] === 'string' ) return send( 400, '<Error>InvalidArgument: the file must be the last field</Error>', 'application/xml' );
			for ( const [ name, value ] of Object.entries( task.result.form.parameters ) ) {

				if ( ! fields.some( ( [ n, v ] ) => n === name && v === String( value ) ) ) return send( 403, `<Error>AccessDenied: ${ name }</Error>`, 'application/xml' );

			}

			job.input = last[ 1 ].bytes;
			task.status = 'finished';
			task.result = { files: [ { filename: last[ 1 ].filename, size: job.input.length } ] };
			job.status = 'processing';
			res.writeHead( 201 );
			return res.end();

		}

		// --- the export URL (signed: no key) ---
		const file = /^\/files\/([\w-]+)\/([^/]+)$/.exec( path );
		if ( file && req.method === 'GET' ) {

			const job = jobs.get( file[ 1 ] );
			if ( ! job?.output ) return send( 404, '<Error>NoSuchKey</Error>', 'application/xml' );
			res.writeHead( 200, { 'Content-Type': 'application/dxf', 'Content-Length': job.output.length } );
			return res.end( job.output );

		}

		// --- the API: everything needs the key ---
		const api = /^\/v2\/(.*)$/.exec( path )?.[ 1 ];
		if ( api === undefined ) return send( 404, { message: 'Not found', code: 'NOT_FOUND' } );
		if ( req.headers.authorization !== `Bearer ${ key }` ) return send( 401, { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' } );

		if ( api === 'jobs' && req.method === 'POST' ) {

			if ( state.mode === 'credits' ) return send( 402, { message: 'You have exceeded your credits. Please upgrade your plan or buy more credits.', code: 'CREDITS_EXCEEDED' } );
			if ( state.mode === 'rate' ) return send( 429, { message: 'Too Many Attempts.', code: 'TOO_MANY_REQUESTS' } );
			const problem = jobProblem( body );
			if ( problem ) return send( 422, { message: 'The given data was invalid.', code: 'INVALID_DATA', errors: { tasks: [ problem ] } } );
			const id = randomUUID();
			const tasks = Object.entries( body.tasks ).map( ( [ name, t ] ) => ( { id: randomUUID(), name, job_id: id, operation: t.operation, status: 'waiting', message: null, code: null, payload: t, result: null, depends_on_task_ids: [] } ) );
			for ( const t of tasks ) if ( t.payload.input ) t.depends_on_task_ids = [ tasks.find( o => o.name === t.payload.input ).id ];
			const upload = tasks.find( t => t.operation === 'import/upload' );
			upload.result = { form: { url: `${ origin }/upload/${ upload.id }`, parameters: { expires: Math.floor( Date.now() / 1000 ) + 3600, max_file_count: 1, max_file_size: 10000000000, redirect: `${ origin }/v2/upload/${ upload.id }/done`, signature: randomUUID().replace( /-/g, '' ) } } };
			const job = { id, tag: body.tag ?? null, status: 'waiting', created_at: new Date().toISOString(), tasks, polls: 0, mode: state.mode, input: null, output: null };
			jobs.set( id, job );
			uploads.set( upload.id, job );
			state.jobs ++;
			return send( 201, { data: view( job ) } );

		}

		const one = /^jobs\/([\w-]+)$/.exec( api );
		if ( one && req.method === 'GET' ) {

			const job = jobs.get( one[ 1 ] );
			if ( ! job ) return send( 404, { message: 'Job not found', code: 'NOT_FOUND' } );
			advance( job );
			return send( 200, { data: view( job ) } );

		}

		if ( one && req.method === 'DELETE' ) {

			if ( ! jobs.delete( one[ 1 ] ) ) return send( 404, { message: 'Job not found', code: 'NOT_FOUND' } );
			state.deleted ++;
			res.writeHead( 204 );
			return res.end();

		}

		return send( 404, { message: 'Not found', code: 'NOT_FOUND' } );

	} );

	// What's wrong with a job for a DWG to DXF conversion, as CloudConvert would refuse it.
	function jobProblem( b ) {

		const tasks = b?.tasks;
		if ( ! tasks || typeof tasks !== 'object' ) return 'tasks: an object of named tasks';
		const list = Object.entries( tasks );
		const of = op => list.filter( ( [ , t ] ) => t?.operation === op );
		if ( of( 'import/upload' ).length !== 1 || of( 'convert' ).length !== 1 || of( 'export/url' ).length !== 1 || list.length !== 3 ) return 'one import/upload, one convert, one export/url';
		const [ [ importName ], [ convertName, convert ], [ , exported ] ] = [ of( 'import/upload' )[ 0 ], of( 'convert' )[ 0 ], of( 'export/url' )[ 0 ] ];
		if ( convert.input !== importName ) return 'convert: input names the import task';
		if ( convert.input_format !== 'dwg' || convert.output_format !== 'dxf' ) return 'convert: dwg to dxf';
		if ( exported.input !== convertName ) return 'export/url: input names the convert task';
		return null;

	}

	// A job's next state as it's polled: processing for state.polls polls after the upload, then done.
	function advance( job ) {

		if ( job.status !== 'processing' ) return;
		const convert = job.tasks.find( t => t.operation === 'convert' );
		const exported = job.tasks.find( t => t.operation === 'export/url' );
		convert.status = 'processing';
		if ( job.mode === 'hang' || ++ job.polls <= state.polls ) return;
		const isDwg = job.input?.subarray( 0, 4 ).toString( 'latin1' ) === 'AC10';
		if ( job.mode === 'fail' || job.mode === 'task-credits' || ! isDwg ) {

			Object.assign( convert, job.mode === 'task-credits'
				? { status: 'error', code: 'CREDITS_EXCEEDED', message: 'You have exceeded your credits. Please upgrade your plan or buy more credits.' }
				: { status: 'error', code: 'CONVERSION_FAILED', message: `Conversion failed: the input file could not be opened as a drawing (cadconverter exited with code 1). ${ 'Details: invalid header section; '.repeat( 40 ) }` } );
			Object.assign( exported, { status: 'error', code: 'INPUT_TASK_FAILED', message: 'Input task has failed' } );
			job.status = 'error';
			return;

		}

		job.output = dxf;
		convert.status = 'finished';
		convert.result = { files: [ { filename: 'drawing.dxf', size: dxf.length } ] };
		exported.status = 'finished';
		exported.result = { files: [ { filename: 'drawing.dxf', size: dxf.length, url: `${ origin }/files/${ job.id }/drawing.dxf` } ] };
		job.status = 'finished';

	}

	const view = job => ( { id: job.id, tag: job.tag, status: job.status, created_at: job.created_at, tasks: job.tasks.map( ( { payload, ...t } ) => ( { ...t, engine: t.operation === 'convert' ? 'cadconverter' : undefined } ) ) } );

	await new Promise( resolve => server.listen( port, '127.0.0.1', resolve ) );
	origin = `http://127.0.0.1:${ server.address().port }`;
	base = `${ origin }/v2`;
	return {
		base, requests, state, jobs,
		close: () => new Promise( resolve => server.close( resolve ) ),
	};

}

if ( import.meta.url === `file://${ process.argv[ 1 ] }` ) {

	const dxf = readFileSync( join( import.meta.dirname, 'fixtures', 'r2000-site-mm.dxf' ) );
	const cc = await startFakeCloudConvert( { dxf, port: Number( process.argv[ 2 ] ) || 7410 } );
	console.log( `Fake CloudConvert on ${ cc.base } (key ${ FAKE_CC_KEY })` );

}
