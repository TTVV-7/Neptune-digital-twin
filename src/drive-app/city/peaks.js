// Famous rocks the free height map has far too low: a radar can't see down a cliff, so Sugarloaf came out
// 100 m short of itself, and Christ the Redeemer stood on a slope under his own road. Each is given back its
// summit and its shape there; everything round it stays as the map has it (whichever is higher counts).
// top: m above the sea. heading: degrees from north its length runs (or, with `ridge`, the way it faces, away
// from the ridge behind it). long, wide: m from the middle to where it's `drop` m down, along and across that.
// steep: how straight its sides are (1 a cone, 3 a dome with walls). ridge: how much slower it falls behind.
export const PEAKS = [
	{ id: 'sugarloaf', lat: - 22.94945, lon: - 43.15655, top: 396, heading: 80, long: 240, wide: 180, drop: 300, steep: 2.7 },
	{ id: 'corcovado', lat: - 22.95192, lon: - 43.21049, top: 704, heading: 90, long: 130, wide: 125, drop: 200, steep: 1.2, ridge: 0.3, level: 14 },
	{ id: 'dois-irmaos', lat: - 22.99075, lon: - 43.23983, top: 533, heading: 60, long: 170, wide: 120, drop: 220, steep: 1.7 },
	{ id: 'pedra-da-gavea', lat: - 22.9984, lon: - 43.2843, top: 842, heading: 90, long: 170, wide: 110, drop: 170, steep: 3.5 },
];

const M = 111320;

function shaped( peak, east, north ) {

	const s = Math.sin( peak.heading * Math.PI / 180 ), c = Math.cos( peak.heading * Math.PI / 180 );
	let along = east * s + north * c;
	const across = east * c - north * s;
	if ( along < 0 && peak.ridge ) along *= peak.ridge;
	const from = Math.hypot( along / peak.long, across / peak.wide ), level = ( peak.level ?? 0 ) / peak.wide;
	return peak.top - peak.drop * Math.max( 0, from - level ) ** peak.steep;

}

// The ground's height (m above the sea) at a spot the height map has at `h`.
export function peaked( lat, lon, h ) {

	for ( const peak of PEAKS ) {

		const north = ( lat - peak.lat ) * M;
		if ( north > 700 || north < - 700 ) continue;
		const east = ( lon - peak.lon ) * M * Math.cos( peak.lat * Math.PI / 180 );
		if ( east < 700 && east > - 700 ) h = Math.max( h, shaped( peak, east, north ) );

	}

	return h;

}
