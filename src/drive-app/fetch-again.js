// A file that may be slow to answer: asked for again when nothing's heard of it for a while, rather than
// waited on for ever (a dropped connection can leave a fetch open and silent). Answers as fetch does.
export async function fetchAgain( url, { patience = 10000, tries = 3, fetcher = ( ...args ) => fetch( ...args ), ...options } = {} ) {

	for ( let n = 1; ; n ++ ) {

		const stop = new AbortController();
		// (Only till it starts to answer: a big file on a slow line may take its time after.)
		const timer = setTimeout( () => stop.abort(), patience * n );
		try { return await fetcher( url, { ...options, signal: stop.signal } ); } catch ( err ) { if ( n >= tries ) throw err; } finally { clearTimeout( timer ); }

	}

}

// For a file that's made again under the same name, as a city's are whenever it's worked on: the site lets a
// browser keep its copy for an hour, and show that once more for a week after, so someone who'd been to a
// place saw it as it was, not as it is now. With this it asks first whether its copy is still the one
// (no bytes, when it is).
export const NEWEST = { cache: 'no-cache' };
