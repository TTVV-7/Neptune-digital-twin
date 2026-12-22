// Cities rebuilt from photos (scripts/new-york/, City Drive's real-looks.js), each a picture card in the
// galaxy view and on the Earth's sheet there (orrery.js) that goes straight to driving in it, in City
// Drive (Tom, 2026-12-22: "once New York and Vancouver are ready, maybe those two also have pictures").
// Plain data with no imports, so the play stats (stats-protocol.js, the Worker too) can read the ids.
//
// A card shows only once its city's rebuild is in: the site's build (vite.drive.config.js) lists the
// ids that have both their looks (src/drive-app/city/looks/<id>.js) and their picture
// (drive/public<picture>, taken in the rebuilt city: scripts/shots-city-looks.mjs), so merging a
// rebuild is what turns its card on, and nothing here needs a switch.
export const CITY_CARDS = [
	{
		id: 'new-york', name: 'New York',
		place: { name: 'Times Square', lat: 40.75765, lon: - 73.98577 },
		picture: '/art/cities/new-york.webp',
	},
	{
		id: 'vancouver', name: 'Vancouver',
		place: { name: 'Vancouver', lat: 49.2827, lon: - 123.1207 },
		picture: '/art/cities/vancouver.webp',
	},
];

// The cards to show: those the build found ready (none where nothing says: node, the Worker).
export function cityCards( ready = typeof __CITY_CARDS__ === 'undefined' ? [] : __CITY_CARDS__ ) {

	return CITY_CARDS.filter( card => ready.includes( card.id ) );

}
