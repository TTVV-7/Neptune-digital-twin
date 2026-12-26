import { sunHeight } from './sun-rules.js';

// The time of day and the weather a pass holder can pick on the real 3D Earth (sky-pick.js draws the
// choice; daylight.js and weather.js take it). Plain functions, tested in node
// (scripts/test-sky-pick.mjs).

export const TIMES = [
	{ id: 'live', name: 'Real' },
	{ id: 'day', name: 'Day' },
	{ id: 'sunset', name: 'Sunset' },
	{ id: 'night', name: 'Night' },
	{ id: 'dawn', name: 'Dawn' },
];

// Each weather as the Worker would answer it (weather-rules.js); none for a clear sky, and for the
// real one, which it's asked for.
export const WEATHERS = [
	{ id: 'live', name: 'Real' },
	{ id: 'clear', name: 'Clear' },
	{ id: 'clouds', name: 'Cloudy', answer: { kind: 'clouds', cloud: 1, wind: 3, windFrom: 250 } },
	{ id: 'rain', name: 'Rain', answer: { kind: 'rain', strength: 'moderate', cloud: 1, wind: 6, windFrom: 240 } },
	{ id: 'storm', name: 'Storm', answer: { kind: 'storm', cloud: 1, wind: 15, windFrom: 230 } },
	{ id: 'snow', name: 'Snow', answer: { kind: 'snow', strength: 'moderate', cloud: 1, wind: 3, windFrom: 320 } },
	{ id: 'fog', name: 'Fog', answer: { kind: 'fog', cloud: 1, wind: 1, windFrom: 270, visibility: 900 } },
];

// How high the sun is (degrees) at a low sun, a few minutes before it sets or after it's up.
const LOW = 4;
const STEP = 5 * 60e3, DAY = 24 * 3600e3;

// The moment (ms), nearest `now`, whose sun is the picked one's at a place: so it goes down where it
// really does there. Day is mid-afternoon (the highest it gets, near enough, where that's low); the
// night its darkest. Where today has none (a summer's midnight sun, a winter's dark), another season's
// (near the poles neither half of the year has a sunset, only the weeks between).
export function timeOf( id, lat, lon, now ) {

	// The local day by the sun round now, from midnight.
	const start = now - ( ( now + lon / 360 * DAY ) % DAY + DAY ) % DAY;
	const looks = [ 0, 91, 182, 273 ].map( days => {

		let best = null, before = sunHeight( lat, lon, start + days * DAY - STEP );
		for ( let at = start + days * DAY; at < start + ( days + 1 ) * DAY; at += STEP ) {

			const height = sunHeight( lat, lon, at ), rising = height > before, hour = ( at - start - days * DAY ) / 3600e3;
			before = height;
			let off;
			if ( id === 'day' ) off = Math.abs( hour - 14.5 );
			else if ( id === 'night' ) off = height + 90;
			else if ( rising !== ( id === 'dawn' ) ) continue;
			else off = Math.abs( height - LOW );
			if ( ! best || off < best.off ) best = { at, off, height };

		}

		return best;

	} );
	const good = { day: h => h > 8, night: h => h < - 10, sunset: h => Math.abs( h - LOW ) < 2, dawn: h => Math.abs( h - LOW ) < 2 }[ id ];
	const found = looks.filter( Boolean );
	return ( found.find( look => good( look.height ) ) ?? found[ 0 ] )?.at ?? now;

}
