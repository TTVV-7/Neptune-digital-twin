// Real sea ice (docs/world-drive.md, "Real tides and sea ice"): reading the Worker's answers
// (sea-feeds.js), apart from drawing them (seaice.js), so node can test them.

// sea-feeds.js's ICE_DIGITS: a square's share of ice in tenths.
const DIGITS = '0123456789A';
const DEG = Math.PI / 180;
const KM_PER_DEGREE = 111.2;

// The whole Earth's answer's grid (180 lines of 360 of DIGITS, 89.5° S first, 179.5° W first), or
// null if it isn't one.
export function iceGrid( answer ) {

	const grid = answer?.grid;
	if ( ! Array.isArray( grid ) || grid.length !== 180 ) return null;
	for ( const line of grid ) if ( typeof line !== 'string' || line.length !== 360 || /[^0-9A]/.test( line ) ) return null;
	return grid;

}

export const iceAt = {

	// The share of row r's square c that's ice (0..1).
	share( grid, r, c ) {

		return DIGITS.indexOf( grid[ r ][ c ] ) / 10;

	},

	// The share of the 1° square ( lat, lon ) is in.
	square( grid, lat, lon ) {

		const r = Math.min( 179, Math.max( 0, Math.floor( lat + 90 ) ) );
		const c = ( ( Math.floor( lon + 180 ) % 360 ) + 360 ) % 360;
		return iceAt.share( grid, r, c );

	},

	// Whether there's any ice within two squares of ( lat, lon ).
	near( grid, lat, lon ) {

		for ( let dr = - 2; dr <= 2; dr ++ ) {

			for ( let dc = - 2; dc <= 2; dc ++ ) {

				if ( iceAt.square( grid, Math.min( 89.9, Math.max( - 89.9, lat + dr ) ), lon + dc ) > 0 ) return true;

			}

		}

		return false;

	},

	// The share of ice at ( lat, lon ) from a cell's points ([ [ lat, lon, share ] ], those with any
	// ice): the nearest's, fading out from half the grid's step to its whole step (no point there: the
	// grid's open water or land), so the ice's edge isn't a cliff. `reach` km: a little over the grid's diagonal (0.25° is ~28 km).
	points( points, lat, lon, reach = 36 ) {

		let best = null;
		let far = Infinity;
		const across = Math.cos( lat * DEG );
		for ( const point of points ?? [] ) {

			let dLon = point[ 1 ] - lon;
			dLon -= Math.round( dLon / 360 ) * 360;
			const d = Math.hypot( point[ 0 ] - lat, dLon * across ) * KM_PER_DEGREE;
			if ( d < far ) [ best, far ] = [ point, d ];

		}

		if ( ! best ) return 0;
		const fade = 1 - Math.min( 1, Math.max( 0, ( far - reach / 2 ) / ( reach / 2 ) ) );
		return Math.max( 0, Math.min( 1, best[ 2 ] ) ) * fade;

	},

};

// The chip's words for the ice round the vehicle (0..1), or '' for none worth a word.
export function iceWords( cover ) {

	if ( cover >= 0.9 ) return `🧊 Pack ice · ${ Math.round( cover * 100 ) }% frozen`;
	if ( cover >= 0.15 ) return `🧊 Sea ice · ${ Math.round( cover * 100 ) }% frozen`;
	if ( cover >= 0.03 ) return '🧊 Loose ice floes';
	return '';

}
