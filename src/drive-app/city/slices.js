// Work done a little at a time, so the drive it's done under doesn't stall. The builder is a generator
// that stops at `yield` wherever it could rest; it's run to its end at once with whole(), or with
// slowly(), a few milliseconds at a time with a breath between.
export function whole( parts ) {

	for ( ;; ) {

		const { done, value } = parts.next();
		if ( done ) return value;

	}

}

// How long (ms) to work before a breath: well under a frame, which has its own drawing to do.
const SLICE = 6;

/**
 * @param run called with each go's work, to do it (for whatever has to be set round it)
 * @param pause a breath: resolves to false to give up, and then so does this (null)
 */
export async function slowly( parts, { run = work => work(), pause } ) {

	for ( ;; ) {

		const last = run( () => {

			const until = performance.now() + SLICE;
			for ( ;; ) {

				const step = parts.next();
				if ( step.done || performance.now() > until ) return step;

			}

		} );
		if ( last.done ) return last.value;
		if ( ! await pause() ) return null;

	}

}
