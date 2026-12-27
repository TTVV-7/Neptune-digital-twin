import { HttpError, isObject, json, readJson } from '../http.js';
import { readSave } from '../../src/drive-app/heist/highway/jobs.js';
import { currentAccount } from './accounts.js';
import { database, takeTurn } from './players.js';

// Highway Heist's garage, kept with the account so it's the same one on every device (docs/world-drive.md,
// "Highway Heist"). The page joins what it has to what's here (carry.js, jobs.js's joinSaves) and sends the
// whole of it back; a write only goes in on top of the one it was made from (`rev`), so two devices at once
// never lose each other's. It's a single-player save: read for sense (readSave), not for cheating.

const LIMIT = 60000, DAILY = 3000, MARKS = 12;

// GET /api/heist-save: { by, rev, save, marks }, by: whose it is (null signed out); save null: none yet.
export async function getHeistSave( context ) {

	const account = context.env.DB ? await currentAccount( context ) : null;
	return json( account ? await kept( database( context.env ), account ) : { by: null } );

}

// POST /api/heist-save { by, rev, mark, save }: the same as GET's answer, after it went in; or with
// `stale: true` as it is now, when it's been written since `rev` or somebody else is signed in.
export async function postHeistSave( context ) {

	const { request, env, limits, now } = context;
	const account = await currentAccount( context );
	if ( ! account ) throw new HttpError( 401, 'Sign in first' );
	const db = database( env ), body = await readJson( request, LIMIT );
	if ( ! isObject( body ) || ! isObject( body.save ) || ! Number.isInteger( body.rev ) || body.rev < 0 || ! /^[\w-]{8,40}$/.test( body.mark ) ) throw new HttpError( 400, 'Bad request' );
	const was = await kept( db, account );
	if ( body.by !== was.by || body.rev !== was.rev ) return json( { ...was, stale: true } );
	await takeTurn( limits, request, 'heist-save', now, DAILY );
	const save = JSON.stringify( readSave( JSON.stringify( body.save ) ) ), marks = JSON.stringify( [ ...was.marks, body.mark ].slice( - MARKS ) );
	const { meta } = await ( was.rev
		? db.prepare( 'UPDATE heist_saves SET save = ?, marks = ?, rev = rev + 1, updated_at = ? WHERE account_id = ? AND rev = ?' ).bind( save, marks, now, account.id, was.rev )
		: db.prepare( 'INSERT INTO heist_saves ( save, marks, rev, updated_at, account_id ) VALUES ( ?, ?, 1, ?, ? ) ON CONFLICT ( account_id ) DO NOTHING' ).bind( save, marks, now, account.id ) ).run();
	return json( { ...await kept( db, account ), ...meta.changes ? {} : { stale: true } } );

}

async function kept( db, account ) {

	const row = await db.prepare( 'SELECT save, rev, marks FROM heist_saves WHERE account_id = ?' ).bind( account.id ).first();
	return { by: String( account.id ), rev: row?.rev ?? 0, save: row ? JSON.parse( row.save ) : null, marks: row ? JSON.parse( row.marks ) : [] };

}
