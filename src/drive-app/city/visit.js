// What's kept for one visit to City Drive: the hour, and the time and weather picked. Going to another place
// opens the page again, and they carry on there; a new visit starts on a clear afternoon. A visit is a tab,
// until it's been left alone for FRESH.
const FRESH = 30 * 60000;
const NAME = key => `world-drive.city-visit-${ key }`;
const tab = () => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };

export function visitNote( key, { storage = tab(), now = Date.now } = {} ) {

	return {
		read() {

			try {

				const note = JSON.parse( storage.getItem( NAME( key ) ) );
				return note && now() - note.at < FRESH ? note.value : null;

			} catch { return null; /* none, or private mode */ }

		},
		write( value ) {

			try { storage.setItem( NAME( key ), JSON.stringify( { at: now(), value } ) ); } catch { /* full, or private mode */ }

		},
	};

}
