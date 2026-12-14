// Meteorite strikes on the Moon (docs/world-drive.md, "Meteorite strikes on the Moon"): plain numbers,
// no three.js, tested in node (scripts/test-drive-moon-strikes.mjs); moon-strikes.js draws them.
// Like Mars's weather (mars-weather-rules.js), everything comes from the time and the place, hashed,
// so everyone on the Moon at the same moment sees the same strikes in the same places.
//
// What's real about it:
// - The Moon has no air to burn meteoroids up, so they hit the ground at tens of km/s. NASA's Lunar
//   Impact Monitoring has filmed hundreds of the flashes from the Earth since 2005; LRO has found
//   hundreds of fresh craters that weren't there a few years before. A strike throws its dust out in
//   clean arcs that fall back as fast as they went up (no air to hold them), so its ejecta curtain is
//   a sharp-edged cone, not a cloud.
// - The Earth's meteor showers are streams of comet dust the Moon passes through too: the flashes
//   NASA counts go up several times during them (the 2006 Geminids, the 2013 Lyrids...). Their peaks
//   are the IMO's (International Meteor Organization) dates, the same every year to a day or so.
// What's made up: where and when each strike is (hashed), and how often: far more often than real,
// so a player sees some (the real Moon gets a flash big enough to see from the Earth every hour or
// so, over the whole near side).

const RAD = Math.PI / 180;

// The Earth's major annual showers: their peak (month, day, UTC) and how many days either side they're
// strong (their activity falls to 1/e that far off the peak), and how many times the usual strikes
// they bring at their peak.
export const SHOWERS = [
	{ name: 'Quadrantids', month: 1, day: 3, width: 0.5, boost: 3 },
	{ name: 'Lyrids', month: 4, day: 22, width: 1, boost: 2 },
	{ name: 'Eta Aquariids', month: 5, day: 6, width: 2.5, boost: 2.5 },
	{ name: 'Perseids', month: 8, day: 12, width: 2, boost: 4 },
	{ name: 'Orionids', month: 10, day: 21, width: 2.5, boost: 2 },
	{ name: 'Leonids', month: 11, day: 17, width: 1, boost: 2 },
	{ name: 'Geminids', month: 12, day: 14, width: 1.2, boost: 4 },
];

// The shower strongest at `ms`, if any is above a fifth of its peak: { name, factor } (factor: how many
// times the usual strikes, 1 and up), else { name: null, factor: 1 }.
export function showerAt( ms ) {

	const date = new Date( ms );
	let best = { name: null, factor: 1 };
	for ( const shower of SHOWERS ) {

		// Its peak this year, last year and next (a peak near New Year).
		for ( const year of [ date.getUTCFullYear() - 1, date.getUTCFullYear(), date.getUTCFullYear() + 1 ] ) {

			const days = ( ms - Date.UTC( year, shower.month - 1, shower.day, 12 ) ) / 86400000;
			const level = Math.exp( - ( ( days / shower.width ) ** 2 ) );
			if ( level < 0.2 ) continue;
			const factor = 1 + ( shower.boost - 1 ) * level;
			if ( factor > best.factor ) best = { name: shower.name, factor };

		}

	}

	return best;

}

// Strikes: the Moon cut into cells STRIKE.cell m square; each STRIKE.every s (each cell's own offset
// in that) a cell may have one, at a hashed time in its slot and a hashed place in it. `chance`: a
// cell's chance in a slot with no shower. `within`: how far (m) from the car they're looked for.
// `lasts`: s a strike is shown for (its flash, its ejecta, its glow cooling). `fresh`: s its crater
// is "fresh", for driving to; `reach`: m from its middle that counts. `rush`: s of boost rush.
export const STRIKE = { cell: 1500, every: 120, chance: 0.06, within: 3500, lasts: 75, fresh: 90, reach: 26, rush: 8, size: [ 0.6, 1.8 ] };

function mix( h ) {

	h = Math.imul( h ^ ( h >>> 16 ), 0x7feb352d );
	h = Math.imul( h ^ ( h >>> 15 ), 0x846ca68b );
	return ( h ^ ( h >>> 16 ) ) >>> 0;

}

const unit = h => h / 0x100000000;

// The strikes within `within` m of ( lat, lon ) on a world of `radius` m that hit in the last
// STRIKE.fresh s before `ms` (and any that hit up to `ahead` s after, for the tests): [ { id, lat, lon,
// at (ms it hit), age (s since), size (0.6 to 1.8: how big, its ejecta's reach and its crater) } ],
// nearest first.
export function strikesNear( lat, lon, ms, { radius, within = STRIKE.within, factor = showerAt( ms ).factor } = {} ) {

	const out = [];
	const mPerLat = radius * RAD;
	const dLat = STRIKE.cell / mPerLat;
	const ci = Math.floor( lat / dLat );
	const rows = Math.ceil( within / STRIKE.cell );
	const chance = Math.min( 0.9, STRIKE.chance * factor );
	for ( let i = ci - rows; i <= ci + rows; i ++ ) {

		const rowLat = ( i + 0.5 ) * dLat;
		if ( Math.abs( rowLat ) > 88 ) continue;
		const dLon = STRIKE.cell / ( mPerLat * Math.cos( rowLat * RAD ) );
		const cj = Math.floor( lon / dLon );
		for ( let j = cj - rows; j <= cj + rows; j ++ ) {

			const salt = mix( Math.imul( i, 0x27d4eb2d ) ^ mix( j ^ 0x2545f491 ) );
			const offset = unit( mix( salt ^ 0x68e31da4 ) ) * STRIKE.every;
			const s = ms / 1000 + offset;
			const slot = Math.floor( s / STRIKE.every );
			// This slot's and the last (a strike late in the last one may still be fresh).
			for ( const k of [ slot - 1, slot ] ) {

				let h = mix( salt ^ Math.imul( k, 0x85ebca6b ) );
				if ( unit( h = mix( h ) ) >= chance ) continue;
				const when = ( k * STRIKE.every - offset + unit( h = mix( h ) ) * STRIKE.every ) * 1000;
				const age = ( ms - when ) / 1000;
				if ( age < 0 || age > Math.max( STRIKE.fresh, STRIKE.lasts ) ) continue;
				const sLat = ( i + unit( h = mix( h ) ) ) * dLat;
				const sLon = ( j + unit( h = mix( h ) ) ) * dLon;
				const away = Math.hypot( ( sLat - lat ) * mPerLat, ( sLon - lon ) * mPerLat * Math.cos( lat * RAD ) );
				if ( away > within ) continue;
				const size = STRIKE.size[ 0 ] + ( STRIKE.size[ 1 ] - STRIKE.size[ 0 ] ) * unit( h = mix( h ) ) ** 2;
				out.push( { id: `${ i },${ j },${ k }`, lat: sLat, lon: sLon, at: when, age, size, away, seed: unit( h = mix( h ) ) } );

			}

		}

	}

	return out.sort( ( a, b ) => a.away - b.away );

}

// Whether a car at ( east, north ) m from a strike's middle has reached it while it's fresh.
export function reached( strike, east, north ) {

	return strike.age >= 1 && strike.age <= STRIKE.fresh && Math.hypot( east, north ) <= STRIKE.reach * strike.size;

}

// Its chip: the nearest fresh strike's way and distance, and the shower if one's on.
export function chipOf( { strike, shower } ) {

	const showerText = shower?.name ? `${ shower.name } on: ${ shower.factor >= 1.95 ? Math.round( shower.factor ) : shower.factor.toFixed( 1 ) }× the strikes` : null;
	if ( strike && strike.away < 3500 && strike.age <= STRIKE.fresh ) {

		const way = [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ][ Math.round( ( ( strike.bearing % 360 ) + 360 ) % 360 / 45 ) % 8 ];
		const far = strike.away < 1000 ? `${ Math.round( strike.away / 10 ) * 10 } m` : `${ ( strike.away / 1000 ).toFixed( 1 ) } km`;
		const left = Math.max( 0, Math.ceil( STRIKE.fresh - strike.age ) );
		return `☄️ Fresh meteorite crater ${ far } ${ way } · ${ left } s to reach it for a boost${ showerText ? ` · ${ showerText }` : '' }`;

	}

	return showerText ? `☄️ ${ showerText } on the Moon` : null;

}
