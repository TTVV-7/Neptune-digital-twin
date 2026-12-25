// How big a picture a touch screen's asked to hold, and how a page that ran out of memory for it is kept
// from asking for as much again.

// The picture itself is smoothed (four samples a pixel, colour and depth), and with its copies comes to about
// 44 bytes a pixel: an iPad's four million, at two a point, are 170 MB, as much as the whole city round it. A
// big phone's 1.6 million aren't cut by this; an 11 inch iPad gets 1.5 a point.
export const MOST_PIXELS = 2.3e6;

// The pixels a point to draw at: `ratio` asked for, on a screen of `device`, width by height points.
export function drawRatio( ratio, { device, width, height, most = Infinity } ) {

	return Math.min( device, ratio, Math.max( 0.75, Math.sqrt( most / Math.max( 1, width * height ) ) ) );

}

// Out of memory while driving (the graphics taken away, or the page closed): for a week the steps above
// `floor()` aren't tried again, however smooth it is. quality.js goes by the speed alone, and climbed straight
// back to the picture that didn't fit. Each time again is two steps further down.
const KEPT = 'world-drive.city-lighter', WEEK = 7 * 86400000, FIRST = 2;
export function createFloor( { store, steps, now = Date.now } ) {

	const read = () => {

		try {

			const { level, at } = JSON.parse( store.getItem( KEPT ) );
			return Number.isInteger( level ) && now() - at < WEEK ? Math.max( 0, Math.min( steps, level ) ) : 0;

		} catch { return 0; }

	};
	return {
		get: read,
		lower() {

			const level = Math.min( steps, read() + FIRST );
			try { store.setItem( KEPT, JSON.stringify( { level, at: now() } ) ); } catch { /* private mode */ }
			return level;

		},
	};

}
