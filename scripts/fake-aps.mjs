// A stand-in for Autodesk Platform Services on this machine, for DWG import's tests (worker/drive/dwg.js,
// scripts/test-dwg.mjs, scripts/test-dwg-ui.mjs): the Worker is pointed at it with APS_BASE. It
// answers the calls dwg.js makes as APS's docs describe them (only the fields read):
//
//   POST /authentication/v2/token          2-legged OAuth (Basic client id:secret, client_credentials)
//   POST /oss/v2/buckets                   a bucket (409 once it's there)
//   GET/POST .../objects/:key/signeds3upload, PUT to the signed URL, GET .../signeds3download,
//   DELETE .../objects/:key                OSS's signed S3 upload and download (the "S3" is here too)
//   GET/PATCH /da/us-east/v3/forgeapps/me  the app's nickname (409 once it has an Activity)
//   GET/POST /da/us-east/v3/activities[/:id/versions|/aliases[/:alias]]
//   POST/GET/DELETE /da/us-east/v3/workitems[/:id]
//
// A WorkItem "converts" by checking its input is a DWG (AC10...) and putting `dxf` (a fixture from
// the DXF tests) where its Result argument says; it's pending, then inprogress for `polls` polls,
// then done. `mode`: 'ok'; 'fail' (failedInstructions, with a report at its reportUrl); 'hang' (in
// progress for ever). Every request is kept in `requests` ({ method, path, auth, body }).
//
// node scripts/fake-aps.mjs [port] runs it by itself (with scripts/fixtures/r2000-site-mm.dxf), for
// trying the editor locally: APS_BASE=http://127.0.0.1:<port> and any APS_CLIENT_ID/SECRET in
// .dev.vars.drive.

import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export const FAKE_CLIENT_ID = 'FakeApsClientId0123456789abcdef';
export const FAKE_CLIENT_SECRET = 'fake-aps-secret-not-real';

export async function startFakeAps( { dxf, port = 0, clientId = FAKE_CLIENT_ID, clientSecret = FAKE_CLIENT_SECRET, polls = 1 } = {} ) {

	const requests = [];
	const tokens = new Set();
	const buckets = new Map();
	// Uploads by id: { bucket, key, bytes }; objects by "bucket/key": bytes.
	const uploads = new Map();
	const objects = new Map();
	const activities = new Map();
	const aliases = new Map();
	const workitems = new Map();
	const state = { mode: 'ok', polls, nickname: clientId, workitems: 0, tokens: 0 };
	let base = '';

	const server = createServer( async ( req, res ) => {

		const chunks = [];
		for await ( const chunk of req ) chunks.push( chunk );
		const raw = Buffer.concat( chunks );
		const url = new URL( req.url, 'http://x' );
		const path = url.pathname;
		let body = null;
		if ( /json/.test( req.headers[ 'content-type' ] ?? '' ) ) {

			try {

				body = JSON.parse( raw.toString( 'utf8' ) );

			} catch {

				return send( 400, { developerMessage: 'Body isn\'t JSON' } );

			}

		}

		requests.push( { method: req.method, path, auth: req.headers.authorization ?? null, body, size: raw.length } );

		function send( status, answer, type = 'application/json' ) {

			res.writeHead( status, { 'Content-Type': type } );
			res.end( type === 'application/json' ? JSON.stringify( answer ) : answer );

		}

		// --- the token ---
		if ( req.method === 'POST' && path === '/authentication/v2/token' ) {

			const form = new URLSearchParams( raw.toString( 'utf8' ) );
			const basic = `Basic ${ Buffer.from( `${ clientId }:${ clientSecret }` ).toString( 'base64' ) }`;
			if ( req.headers.authorization !== basic ) return send( 401, { errorCode: 'AUTH-001', developerMessage: 'The client_id specified does not have access to the api product' } );
			if ( form.get( 'grant_type' ) !== 'client_credentials' ) return send( 400, { developerMessage: 'grant_type' } );
			const want = [ 'code:all', 'data:write', 'data:read', 'bucket:create', 'bucket:read' ];
			const scopes = ( form.get( 'scope' ) ?? '' ).split( ' ' );
			if ( ! want.every( s => scopes.includes( s ) ) ) return send( 400, { developerMessage: 'scope' } );
			const token = `fake-token-${ randomUUID() }`;
			tokens.add( token );
			state.tokens ++;
			return send( 200, { access_token: token, token_type: 'Bearer', expires_in: 3599 } );

		}

		// --- "S3": the signed URLs ---
		const s3 = /^\/s3\/(put|get)\/([\w-]+)$/.exec( path );
		if ( s3 ) {

			if ( s3[ 1 ] === 'put' && req.method === 'PUT' ) {

				const upload = uploads.get( s3[ 2 ] );
				if ( ! upload ) return send( 403, '<Error>AccessDenied</Error>', 'application/xml' );
				upload.bytes = raw;
				res.writeHead( 200, { ETag: '"fake"' } );
				return res.end();

			}

			if ( s3[ 1 ] === 'get' && req.method === 'GET' ) {

				const bytes = objects.get( Buffer.from( s3[ 2 ], 'base64url' ).toString() );
				if ( ! bytes ) return send( 404, '<Error>NoSuchKey</Error>', 'application/xml' );
				res.writeHead( 200, { 'Content-Type': 'application/octet-stream', 'Content-Length': bytes.length } );
				return res.end( bytes );

			}

			return send( 405, '<Error>MethodNotAllowed</Error>', 'application/xml' );

		}

		// A WorkItem's report (as Design Automation's reportUrl, a signed URL).
		const reportAt = /^\/reports\/([\w-]+)$/.exec( path );
		if ( reportAt && req.method === 'GET' ) return send( 200, workitems.get( reportAt[ 1 ] )?.report ?? '', 'text/plain' );

		// Everything else needs the token.
		const bearer = ( req.headers.authorization ?? '' ).replace( /^Bearer /, '' );
		if ( ! tokens.has( bearer ) ) return send( 401, { developerMessage: 'The token is not valid' } );

		// --- OSS ---
		if ( req.method === 'POST' && path === '/oss/v2/buckets' ) {

			if ( ! /^[-_.a-z0-9]{3,128}$/.test( body?.bucketKey ?? '' ) ) return send( 400, { reason: 'Invalid bucket key' } );
			if ( body.policyKey !== 'transient' ) return send( 400, { reason: 'Expected transient here' } );
			if ( buckets.has( body.bucketKey ) ) return send( 409, { reason: 'Bucket already exists' } );
			buckets.set( body.bucketKey, { policyKey: body.policyKey, region: req.headers[ 'x-ads-region' ] } );
			return send( 200, { bucketKey: body.bucketKey, policyKey: body.policyKey, bucketOwner: clientId } );

		}

		const object = /^\/oss\/v2\/buckets\/([^/]+)\/objects\/([^/]+?)(\/signeds3(upload|download))?$/.exec( path );
		if ( object ) {

			const bucket = decodeURIComponent( object[ 1 ] ), key = decodeURIComponent( object[ 2 ] ), id = `${ bucket }/${ key }`;
			if ( ! buckets.has( bucket ) ) return send( 404, { reason: 'Bucket not found' } );
			if ( object[ 4 ] === 'upload' && req.method === 'GET' ) {

				const uploadKey = randomUUID();
				uploads.set( uploadKey, { bucket, key, bytes: null } );
				return send( 200, { uploadKey, uploadExpiration: new Date( Date.now() + 3600e3 ).toISOString(), urlExpiration: new Date( Date.now() + 3600e3 ).toISOString(), urls: [ `${ base }/s3/put/${ uploadKey }` ] } );

			}

			if ( object[ 4 ] === 'upload' && req.method === 'POST' ) {

				const upload = uploads.get( body?.uploadKey );
				if ( ! upload || upload.bucket !== bucket || upload.key !== key ) return send( 400, { reason: 'uploadKey isn\'t this object\'s' } );
				if ( ! upload.bytes ) return send( 400, { reason: 'Nothing was uploaded' } );
				objects.set( id, upload.bytes );
				uploads.delete( body.uploadKey );
				return send( 200, { bucketKey: bucket, objectKey: key, objectId: `urn:adsk.objects:os.object:${ id }`, size: upload.bytes.length, contentType: 'application/octet-stream', location: `${ base }/oss/v2/buckets/${ bucket }/objects/${ key }` } );

			}

			if ( object[ 4 ] === 'download' && req.method === 'GET' ) {

				if ( ! objects.has( id ) ) return send( 404, { reason: 'Object not found' } );
				return send( 200, { status: 'complete', url: `${ base }/s3/get/${ Buffer.from( id ).toString( 'base64url' ) }`, size: objects.get( id ).length, params: {} } );

			}

			if ( ! object[ 3 ] && req.method === 'DELETE' ) {

				if ( ! objects.delete( id ) ) return send( 404, { reason: 'Object not found' } );
				res.writeHead( 200 );
				return res.end();

			}

			return send( 405, { reason: 'Method not allowed' } );

		}

		// --- Design Automation ---
		const da = /^\/da\/us-east\/v3\/(.*)$/.exec( path )?.[ 1 ];
		if ( da === undefined ) return send( 404, { developerMessage: 'No such API' } );
		if ( da === 'forgeapps/me' && req.method === 'GET' ) return send( 200, state.nickname );
		if ( da === 'forgeapps/me' && req.method === 'PATCH' ) {

			if ( activities.size ) return send( 409, { diagnostic: 'Cannot set nickname: the app has resources' } );
			state.nickname = body?.nickname;
			res.writeHead( 200 );
			return res.end();

		}

		if ( da === 'activities' && req.method === 'POST' ) {

			const problem = activityProblem( body );
			if ( problem || ! /^\w+$/.test( body.id ?? '' ) ) return send( 400, { diagnostic: problem ?? 'id' } );
			if ( activities.has( body.id ) ) return send( 409, { diagnostic: 'Activity already exists' } );
			activities.set( body.id, [ body ] );
			return send( 200, { ...body, id: `${ state.nickname }.${ body.id }`, version: 1 } );

		}

		const versions = /^activities\/(\w+)\/versions$/.exec( da );
		if ( versions && req.method === 'POST' ) {

			const list = activities.get( versions[ 1 ] );
			if ( ! list ) return send( 404, { diagnostic: 'No such activity' } );
			const problem = activityProblem( body );
			if ( problem || body.id ) return send( 400, { diagnostic: problem ?? 'A version takes no id' } );
			list.push( { ...body, id: versions[ 1 ] } );
			return send( 200, { ...body, id: `${ state.nickname }.${ versions[ 1 ] }`, version: list.length } );

		}

		const aliasList = /^activities\/(\w+)\/aliases(?:\/(\w+))?$/.exec( da );
		if ( aliasList ) {

			const [ , activity, alias ] = aliasList;
			const list = activities.get( activity );
			if ( ! list ) return send( 404, { diagnostic: 'No such activity' } );
			const version = Number( body?.version );
			if ( ! Number.isInteger( version ) || version < 1 || version > list.length ) return send( 400, { diagnostic: 'No such version' } );
			if ( req.method === 'POST' && ! alias ) {

				if ( ! /^\w+$/.test( body.id ?? '' ) || body.id === '$LATEST' ) return send( 400, { diagnostic: 'alias id' } );
				if ( aliases.has( `${ activity }+${ body.id }` ) ) return send( 409, { diagnostic: 'Alias already exists' } );
				aliases.set( `${ activity }+${ body.id }`, version );
				return send( 200, { id: body.id, version } );

			}

			if ( req.method === 'PATCH' && alias ) {

				if ( ! aliases.has( `${ activity }+${ alias }` ) ) return send( 404, { diagnostic: 'No such alias' } );
				aliases.set( `${ activity }+${ alias }`, version );
				return send( 200, { id: alias, version } );

			}

			return send( 405, { diagnostic: 'Method not allowed' } );

		}

		const oneActivity = /^activities\/([^/]+)$/.exec( da );
		if ( oneActivity && req.method === 'GET' ) {

			const found = resolveActivity( decodeURIComponent( oneActivity[ 1 ] ) );
			if ( ! found ) return send( 404, { diagnostic: 'No such activity' } );
			return send( 200, { ...found.activity, id: `${ state.nickname }.${ found.name }`, version: found.version } );

		}

		if ( da === 'workitems' && req.method === 'POST' ) {

			const found = resolveActivity( body?.activityId ?? '' );
			if ( ! found ) return send( 400, { diagnostic: `Activity ${ body?.activityId } not found` } );
			const args = body.arguments ?? {};
			for ( const [ name, param ] of Object.entries( found.activity.parameters ) ) {

				if ( param.required && ! args[ name ]?.url ) return send( 400, { diagnostic: `Argument ${ name } is required` } );
				if ( args[ name ] && args[ name ].verb !== param.verb ) return send( 400, { diagnostic: `Argument ${ name }: verb ${ param.verb }` } );

			}

			const id = randomUUID().replace( /-/g, '' );
			workitems.set( id, { id, status: 'pending', polls: 0, args, mode: state.mode } );
			state.workitems ++;
			return send( 200, { id, status: 'pending', stats: { timeQueued: new Date().toISOString() } } );

		}

		const item = /^workitems\/(\w+)$/.exec( da );
		if ( item && req.method === 'GET' ) {

			const work = workitems.get( item[ 1 ] );
			if ( ! work ) return send( 404, { diagnostic: 'No such workitem' } );
			await advance( work );
			return send( 200, { id: work.id, status: work.status, progress: work.status === 'inprogress' ? '50%' : undefined, reportUrl: work.reportUrl, stats: {} } );

		}

		if ( item && req.method === 'DELETE' ) {

			const work = workitems.get( item[ 1 ] );
			if ( ! work ) return send( 404, { diagnostic: 'No such workitem' } );
			work.status = 'cancelled';
			res.writeHead( 204 );
			return res.end();

		}

		return send( 404, { developerMessage: 'No such API' } );

	} );

	// What's wrong with an Activity's definition for AutoCAD, as Design Automation would refuse it.
	function activityProblem( a ) {

		if ( ! /^Autodesk\.AutoCAD\+\d+_\d+$/.test( a?.engine ?? '' ) ) return 'engine: an AutoCAD engine id';
		if ( ! Array.isArray( a.commandLine ) || ! a.commandLine[ 0 ]?.includes( 'accoreconsole.exe' ) ) return 'commandLine';
		for ( const match of a.commandLine.join( ' ' ).matchAll( /\$\(args\[(\w+)\]\.path\)/g ) ) if ( ! a.parameters?.[ match[ 1 ] ] ) return `commandLine names args[${ match[ 1 ] }], which isn't a parameter`;
		for ( const match of a.commandLine.join( ' ' ).matchAll( /\$\(settings\[(\w+)\]\.path\)/g ) ) if ( ! a.settings?.[ match[ 1 ] ] ) return `commandLine names settings[${ match[ 1 ] }], which isn't a setting`;
		return null;

	}

	// "nickname.Activity+alias" to { name, activity, version }, or null.
	function resolveActivity( id ) {

		const match = /^([\w-]+)\.(\w+)\+(\w+)$/.exec( id );
		if ( ! match || match[ 1 ] !== state.nickname ) return null;
		const version = aliases.get( `${ match[ 2 ] }+${ match[ 3 ] }` );
		const list = activities.get( match[ 2 ] );
		return version && list ? { name: match[ 2 ], activity: list[ version - 1 ], version } : null;

	}

	// A WorkItem's next state as it's polled: pending, inprogress for state.polls polls, then done.
	async function advance( work ) {

		if ( work.status !== 'pending' && work.status !== 'inprogress' ) return;
		work.status = 'inprogress';
		if ( work.mode === 'hang' || ++ work.polls <= state.polls ) return;
		const input = await fetch( work.args.HostDwg.url ).then( r => r.ok ? r.arrayBuffer() : null ).catch( () => null );
		const isDwg = input && Buffer.from( input ).subarray( 0, 4 ).toString( 'latin1' ) === 'AC10';
		if ( work.mode === 'fail' || ! isDwg ) {

			work.status = 'failedInstructions';
			work.reportUrl = `${ base }/reports/${ work.id }`;
			work.report = `[11/24/2026 10:00:00] Starting work item ${ work.id }\n[11/24/2026 10:00:01] Command: _.DXFOUT\n[11/24/2026 10:00:02] Error: Drawing file is not valid.\n[11/24/2026 10:00:02] End AutoCAD Core Engine standard output dump.\n[11/24/2026 10:00:02] Error: AutoCAD Core Console output contains error(s).\n[11/24/2026 10:00:02] End script phase.\n[11/24/2026 10:00:02] Error: An unexpected error happened during phase CoreEngineExecution of job.\n`;
			return;

		}

		const put = await fetch( work.args.Result.url, { method: 'PUT', body: dxf } );
		work.status = put.ok ? 'success' : 'failedUpload';
		work.reportUrl = `${ base }/reports/${ work.id }`;
		work.report = `[11/24/2026 10:00:00] Starting work item ${ work.id }\n[11/24/2026 10:00:03] Uploading result.dxf\n`;

	}

	await new Promise( resolve => server.listen( port, '127.0.0.1', resolve ) );
	base = `http://127.0.0.1:${ server.address().port }`;
	return {
		base, requests, state, buckets, objects, activities, aliases,
		// What's in OSS now (the Worker deletes each conversion's objects as it ends).
		objectKeys: () => [ ...objects.keys() ],
		close: () => new Promise( resolve => server.close( resolve ) ),
	};

}

if ( import.meta.url === `file://${ process.argv[ 1 ] }` ) {

	const dxf = readFileSync( join( import.meta.dirname, 'fixtures', 'r2000-site-mm.dxf' ) );
	const aps = await startFakeAps( { dxf, port: Number( process.argv[ 2 ] ) || 7409 } );
	console.log( `Fake APS on ${ aps.base } (client id ${ FAKE_CLIENT_ID }, secret ${ FAKE_CLIENT_SECRET })` );

}
