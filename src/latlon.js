// Typed coordinates, shared by the game's globe search (drive-app/panel.js, places.js) and Build's
// searches (build-home/main.js, product.js): a site's coordinates go straight there, not to the
// place search (which would answer with the nearest address instead).

// "49.3054, -123.0491", "49.3054 -123.0491" or "49.3054° N, 123.0491° W" as { lat, lon }, or null;
// also degrees, minutes and seconds as Wikipedia and maps write them ("37°14′0″N 115°48′30″W",
// "37°14'0\"N, 115°48'30\"W", "N 49° 18.3′, W 123° 2.9′"), which players paste in (2026-12-10: five
// tries in a row got "Type a place or an address" from the search).
export function parseLatLon( text ) {

	const trimmed = String( text ).trim();
	const match = trimmed.match( /^([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EW])?$/i );
	if ( ! match ) return parseDms( trimmed );
	const lat = Number( match[ 1 ] ) * ( /s/i.test( match[ 2 ] ?? '' ) ? - 1 : 1 );
	const lon = Number( match[ 3 ] ) * ( /w/i.test( match[ 4 ] ?? '' ) ? - 1 : 1 );
	if ( Math.abs( lat ) > 90 || Math.abs( lon ) > 180 ) return null;
	return { lat, lon };

}

// One of a place's two numbers in degrees (°), minutes (′ or ') and perhaps seconds (″, " or ''),
// with its N, S, E or W before or after.
const DMS = String.raw`([NSEW])?\s*(\d{1,3}(?:\.\d+)?)\s*°\s*(?:(\d{1,2}(?:\.\d+)?)\s*['′’]\s*(?:(\d{1,2}(?:\.\d+)?)\s*(?:"|″|”|''|′′)\s*)?)?([NSEW])?`;
const DMS_PAIR = new RegExp( `^${ DMS }\\s*[,;]?\\s*${ DMS }$`, 'i' );

function parseDms( text ) {

	const match = text.match( DMS_PAIR );
	if ( ! match ) return null;
	const parts = [ match.slice( 1, 6 ), match.slice( 6, 11 ) ].map( ( [ before, d, m, s, after ] ) => {

		if ( before && after ) return null;
		const minutes = Number( m ?? 0 );
		const seconds = Number( s ?? 0 );
		if ( minutes >= 60 || seconds >= 60 ) return null;
		return { value: Number( d ) + minutes / 60 + seconds / 3600, side: ( before ?? after ?? '' ).toUpperCase() };

	} );
	if ( parts.includes( null ) ) return null;
	// Longitude written first ("115°48′30″W 37°14′0″N"): the other way round.
	if ( /[EW]/.test( parts[ 0 ].side ) && ! /[EW]/.test( parts[ 1 ].side ) ) parts.reverse();
	const [ latPart, lonPart ] = parts;
	if ( /[EW]/.test( latPart.side ) || /[NS]/.test( lonPart.side ) ) return null;
	const lat = latPart.value * ( latPart.side === 'S' ? - 1 : 1 );
	const lon = lonPart.value * ( lonPart.side === 'W' ? - 1 : 1 );
	if ( Math.abs( lat ) > 90 || Math.abs( lon ) > 180 ) return null;
	return { lat, lon };

}
