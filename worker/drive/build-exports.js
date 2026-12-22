import { HttpError, randomToken, sha256Hex } from '../http.js';
import { itemShown, normaliseLayers } from '../../src/cad-layers.js';
import { normaliseDatum } from '../../src/datum.js';
import { fileStem, ifcOf, ifcSummary } from '../../src/ifc-export.js';
import { inPhase, normalisePhases, phaseIndex } from '../../src/phases.js';
import { blankOf } from '../../src/blank-site.js';

// A project's files for the MCP server's export tools: a few hundred kB, too big to answer a tool
// call with, so it gives a link instead, that works for an hour for whoever has it (as a share link
// does, for as long as it's shared). Nothing is stored but the link (migrations/0038_build_exports.sql,
// its token hashed): the file is written when it's opened, from the project as it's saved then.

export const EXPORT_MS = 60 * 60 * 1000;
const TOKEN = /^[\w-]{32}$/;

// The project's IFC file, as the editor's Export IFC writes it (src/ifc-export.js): what's shown
// (not hidden by hand or on a layer switched off) and, given a phase's id, in that phase. Its solids
// are left out and counted (skipped): their meshes need the editor's solid modeller (src/solids.js).
export function projectIfc( row, layout, { phase = null, now = Date.now() } = {} ) {

	const layers = normaliseLayers( layout.extras?.cadLayers );
	const phases = normalisePhases( layout.extras?.phases );
	const at = phase === null ? - 1 : phaseIndex( phases, phase );
	const shown = layout.items.filter( item => item.hidden !== true && itemShown( item, layers ) );
	const items = shown.filter( item => at < 0 || inPhase( item, phases, at ) );
	const onMap = ! blankOf( layout ) && Number.isFinite( row.lat ) && Number.isFinite( row.lon );
	const out = ifcOf( items, { name: row.name || row.site || 'World Drive Build project', datum: normaliseDatum( layout.extras?.datum ).el, site: onMap ? { lat: row.lat, lon: row.lon } : null, phases: phases.phases, time: new Date( now ) } );
	return { ...out, file: `${ fileStem( row.name || row.site ) }.ifc`, summary: ifcSummary( out ), hidden: layout.items.length - shown.length };

}

// A link to download it: { url, expires } (expires: ms).
export async function exportLink( { env, url, now }, row, { format, phase = null } ) {

	const token = randomToken( 24 );
	const expires = now + EXPORT_MS;
	await env.DB.batch( [
		env.DB.prepare( 'DELETE FROM build_exports WHERE expires_at <= ?' ).bind( now ),
		env.DB.prepare( 'INSERT INTO build_exports ( token_hash, layout_id, format, phase, expires_at ) VALUES ( ?, ?, ?, ?, ? )' ).bind( await sha256Hex( token ), row.id, format, phase, expires ),
	] );
	return { url: new URL( `/build/api/exports/${ token }`, url.origin ).href, expires };

}

// GET /build/api/exports/:token: the file. Opened from a chat or fetched by a script, so from any
// site (build.js takes it before its same-origin checks): the token is all it goes by.
export async function getExport( { request, env, now }, token ) {

	if ( request.method !== 'GET' ) throw new HttpError( 405, 'Method not allowed', {}, { Allow: 'GET' } );
	const row = TOKEN.test( token ) ? await env.DB.prepare( 'SELECT l.name, l.site, l.lat, l.lon, l.data, e.phase FROM build_exports e JOIN build_layouts l ON l.id = e.layout_id WHERE e.token_hash = ? AND e.expires_at > ?' ).bind( await sha256Hex( token ), now ).first() : null;
	if ( ! row ) throw new HttpError( 404, 'This download link has expired. Ask Claude to export the project again.' );
	const layout = JSON.parse( row.data );
	// The phase it was for, removed since: not quietly everything instead.
	if ( row.phase !== null && phaseIndex( normalisePhases( layout.extras?.phases ), row.phase ) < 0 ) throw new HttpError( 404, 'The phase this was exported for has been removed. Ask Claude to export the project again.' );
	const { text, file } = projectIfc( row, layout, { phase: row.phase, now } );
	return new Response( text, { headers: {
		'Content-Type': 'application/x-step',
		'Content-Disposition': `attachment; filename="${ file }"`,
		'Cache-Control': 'private, no-store',
		'X-Content-Type-Options': 'nosniff',
		'X-Robots-Tag': 'noindex',
		'Referrer-Policy': 'no-referrer',
	} } );

}
