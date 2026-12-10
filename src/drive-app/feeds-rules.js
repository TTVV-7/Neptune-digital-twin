// The rules of live planes and live waves on the Earth (docs/world-drive.md, "Live planes and
// waves"), apart from drawing them (planes.js, waves.js), so node can test them
// (scripts/test-drive-feeds.mjs). The Worker's answers are worker/drive/live-feeds.js's.

const DEG = Math.PI / 180;
const G = 9.81;
const FEET = 0.3048;
const KNOT = 1852 / 3600;
const M_PER_DEG = 111320;

// ---- Waves ----

// How far (degrees) from the car a grid point of the wave model may be and still say what the sea
// is like there: the model's grid is every 0.5°, and the sea along a coast is between its points.
export const WAVES_REACH = 1.2;
// A sea with no answer (no data, a lake, a bay the model's grid hasn't, the feed off): a light chop.
export const CALM = { height: 0.35, period: 4, from: 240, swell: null, wind: { height: 0.35, period: 4, from: 240 } };
// The model's sea, never higher (m) than this, so a hurricane's sea can still be driven (its
// significant height can be 15 m).
export const MOST_HEIGHT = 8;

// The sea at ( lat, lon ) in degrees from the Worker's points (its answer's), the nearest within
// WAVES_REACH: { height, period, from, swell: { height, period, from } | null, wind: ... | null },
// heights in metres (significant: the mean of the highest third, crest to trough), periods in
// seconds, `from` the way the waves come from (degrees clockwise from north). Null with none near.
export function seaAt( points, lat, lon ) {

	let best = null;
	let bestFar = WAVES_REACH ** 2;
	const across = Math.cos( lat * DEG );
	for ( const point of points ?? [] ) {

		let dLon = point[ 1 ] - lon;
		dLon -= Math.round( dLon / 360 ) * 360;
		const far = ( point[ 0 ] - lat ) ** 2 + ( dLon * across ) ** 2;
		if ( far <= bestFar ) {

			best = point;
			bestFar = far;

		}

	}

	if ( ! best ) return null;
	const [ , , height, period, from, sh, sp, sd, wh, wp, wd ] = best;
	const system = ( h, p, d ) => h > 0.02 && p > 0.5 && Number.isFinite( d ) ? { height: Math.min( h, MOST_HEIGHT ), period: p, from: d } : null;
	return {
		height: Math.min( height, MOST_HEIGHT ),
		period: period > 0.5 ? period : 6,
		from: Number.isFinite( from ) ? from : 270,
		swell: system( sh, sp, sd ),
		wind: system( wh, wp, wd ),
	};

}

// How much of the open sea's waves reach ( lat, lon ), sheltered by land: the model's grid is every
// 0.5°, so its nearest point to a bay (San Francisco's, a harbour behind a breakwater of hills) is
// out in the open sea. Each of the sea's systems is looked for along the way it comes from, over
// `kindAt( lat, lon )`'s map (sea.js's waterAtNow: 'land', 'coast', 'sea' or 'lake', every 1/24°;
// null without it), one square at a time out to SHELTER squares: land in the way within that cuts it
// down, the nearer the more (a swell more than a wind's waves, which the wind there raises again over
// a short stretch of water). { swell, wind }, each 0..1 (1: open sea that way, or no map).
const SHELTER = 16;
const SQUARE = 1 / 24;
export function shelterOf( sea, lat, lon, kindAt ) {

	const open = from => {

		if ( ! from ) return 1;
		const way = from.from * DEG;
		const across = Math.max( 0.1, Math.cos( lat * DEG ) );
		for ( let step = 1; step <= SHELTER; step ++ ) {

			const kind = kindAt( lat + Math.cos( way ) * SQUARE * step, lon + Math.sin( way ) * SQUARE * step / across )?.kind;
			if ( kind === undefined ) return 1;
			if ( kind === 'land' ) return ( step - 1 ) / SHELTER;

		}

		return 1;

	};
	const swell = open( sea.swell ?? sea );
	const wind = open( sea.wind ?? sea );
	return { swell: swell ** 2, wind: Math.min( 1, wind * 2.5 ) };

}

// `sea` as it is where it's sheltered by `shelter` (shelterOf's): its systems' heights cut down, its
// height theirs together.
export function sheltered( sea, shelter ) {

	if ( shelter.swell >= 1 && shelter.wind >= 1 ) return sea;
	const cut = ( system, by ) => system && { ...system, height: system.height * by };
	const swell = cut( sea.swell, shelter.swell );
	const wind = cut( sea.wind, shelter.wind );
	const height = swell || wind ? Math.hypot( swell?.height ?? 0, wind?.height ?? 0 ) : sea.height * shelter.swell;
	return { ...sea, height, swell, wind };

}

// The waves that make up `sea` (seaAt's), as many as the shader sums (WAVE_COUNT): each { amp (m),
// length (m), speed (rad/s: its angular frequency), x, z (the way it travels, in the scene: x west, z
// north), q (Gerstner's steepness, 0..1: how sharp its crests are) }. Each of the sea's systems (its
// swell and its wind's waves; or the sea as a whole, with neither) is a few waves round its way and
// its period, sharing its energy, so that together they're as high as the model says (the
// significant height is four times the sea's standard deviation) and never repeat as one wave
// would. Deep water: a wave of period T is g T² / 2π long.
export const WAVE_COUNT = 6;
const SPLITS = {
	swell: [ { turn: 0, period: 1, share: 0.5 }, { turn: - 14, period: 0.86, share: 0.3 }, { turn: 11, period: 1.17, share: 0.2 } ],
	wind: [ { turn: 0, period: 1, share: 0.45 }, { turn: 32, period: 0.74, share: 0.3 }, { turn: - 27, period: 0.61, share: 0.25 } ],
};

export function wavesOf( sea ) {

	const systems = [];
	if ( sea.swell ) systems.push( [ sea.swell, SPLITS.swell ] );
	if ( sea.wind ) systems.push( [ sea.wind, SPLITS.wind ] );
	if ( ! systems.length ) systems.push( [ sea, SPLITS.swell ], [ { ...sea, height: sea.height * 0.35, period: Math.max( 2.5, sea.period * 0.45 ) }, SPLITS.wind ] );
	// (One system: its three waves and three of the other's way, so there are always WAVE_COUNT.)
	if ( systems.length === 1 ) systems.push( [ { ...systems[ 0 ][ 0 ], height: systems[ 0 ][ 0 ].height * 0.3, period: Math.max( 2.5, systems[ 0 ][ 0 ].period * 0.5 ), from: systems[ 0 ][ 0 ].from + 25 }, systems[ 0 ][ 0 ] === sea.wind ? SPLITS.swell : SPLITS.wind ] );
	// The systems' heights scaled together to the sea's own.
	const total = Math.hypot( ...systems.map( ( [ s ] ) => s.height ) );
	const scale = total > 0 ? sea.height / total : 0;
	const waves = [];
	for ( const [ system, splits ] of systems ) {

		const sigma = system.height * scale / 4;
		for ( const { turn, period, share } of splits ) {

			const T = system.period * period;
			const omega = 2 * Math.PI / T;
			const k = omega * omega / G;
			const amp = sigma * Math.sqrt( 2 * share );
			// The way it goes: from `from`, so towards from + 180°, east and north; the scene's x is west.
			const to = ( system.from + turn + 180 ) * DEG;
			waves.push( { amp, length: 2 * Math.PI / k, speed: omega, x: - Math.sin( to ), z: Math.cos( to ), q: 0 } );

		}

	}

	// Sharper crests the steeper the sea, Gerstner's loops never closing (their sum of q k a under 1).
	const steep = waves.reduce( ( sum, w ) => sum + w.amp * 2 * Math.PI / w.length, 0 );
	for ( const w of waves ) w.q = steep > 0 ? Math.min( 0.85 / steep, 1.6 ) * 0.9 : 0;
	return waves.slice( 0, WAVE_COUNT );

}

// The sea's surface at ( x, z ) in the scene at time t (s) from `waves` (wavesOf's): how far over
// its still level it is (m) and its slope ( dy/dx, dy/dz ). Gerstner's waves move the water to and
// fro as well as up and down, so the point over ( x, z ) is found by stepping back from where the
// water there would be moved to, twice (close enough for waves that aren't breaking).
export function surfaceAt( waves, x, z, t ) {

	let [ px, pz ] = [ x, z ];
	for ( let pass = 0; pass < 2; pass ++ ) {

		let [ dx, dz ] = [ 0, 0 ];
		for ( const w of waves ) {

			const k = 2 * Math.PI / w.length;
			const c = Math.cos( k * ( w.x * px + w.z * pz ) - w.speed * t );
			dx += w.q * w.amp * w.x * c;
			dz += w.q * w.amp * w.z * c;

		}

		[ px, pz ] = [ x - dx, z - dz ];

	}

	let [ y, sx, sz ] = [ 0, 0, 0 ];
	for ( const w of waves ) {

		const k = 2 * Math.PI / w.length;
		const phase = k * ( w.x * px + w.z * pz ) - w.speed * t;
		y += w.amp * Math.sin( phase );
		const slope = w.amp * k * Math.cos( phase );
		sx += slope * w.x;
		sz += slope * w.z;

	}

	return { y, sx, sz };

}

// How choppy the sea looks (0..1): the foam on its crests, from how high it is for how long its waves
// are (whitecaps start round a fresh breeze's sea, a metre or so of short waves).
export function foamOf( sea ) {

	const wind = sea.wind ?? sea;
	const steep = wind.height / Math.max( 1, G * wind.period ** 2 / ( 2 * Math.PI ) );
	return Math.min( 1, Math.max( 0, ( steep - 0.012 ) / 0.03 ) ) * Math.min( 1, wind.height / 1.2 );

}

// The chip's words for the sea: "🌊 1.8 m waves from the WNW, every 11 s".
const POINTS = [ 'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW' ];
export function compass( degrees ) {

	return POINTS[ Math.round( ( ( degrees % 360 ) + 360 ) % 360 / 22.5 ) % 16 ];

}

// Extreme waves (the pause menu's switch, for fun): the sea EXTREME.height times as high, its waves
// EXTREME.period times the period (so far shorter and steeper), between EXTREME.least and
// EXTREME.most m high; with no answer (a lake, a feed that's down), EXTREME_BASE's swell made so.
export const EXTREME = { height: 4, period: 0.55, least: 5, most: 12 };
export const EXTREME_BASE = { height: 1.5, period: 12, from: 285, swell: { height: 1.5, period: 12, from: 285 }, wind: null };

export function extremeOf( sea ) {

	const real = sea ?? EXTREME_BASE;
	const grow = system => system && { ...system, height: system.height * EXTREME.height, period: system.period * EXTREME.period };
	const height = Math.min( EXTREME.most, Math.max( EXTREME.least, real.height * EXTREME.height ) );
	return { ...real, height, period: real.period * EXTREME.period, swell: grow( real.swell ), wind: grow( real.wind ) };

}

export function seaWords( sea ) {

	const main = sea.swell && ( ! sea.wind || sea.swell.height >= sea.wind.height ) ? sea.swell : sea;
	return `🌊 ${ sea.height < 0.95 ? sea.height.toFixed( 1 ) : Math.round( sea.height * 10 ) / 10 } m waves from the ${ compass( main.from ) }, every ${ Math.round( main.period ) } s`;

}

// ---- Planes ----

// The plane's place now, from its last report (the Worker's row: see live-feeds.js's planesOf) heard
// `since` s ago: flown on along its track at its speed, turning as it was turning (for at most
// TURNING s: a turn ends) and climbing as it was (never under the ground's height, `floor` m over the
// ellipsoid). `geoid` m: the sea's height over the ellipsoid there, which a pressure altitude (over
// the sea, roughly) is put on when it has no GPS height. { lat, lon, height (m over the ellipsoid),
// track (degrees), speed (m/s), climb (m/s) }.
const TURNING = 20;
export function planeNow( row, since, { geoid = 0, floor = - Infinity } = {} ) {

	const [ , , , , lat, lon, geom, baro, gs, track, rate, turn, ago ] = row;
	const t = Math.max( 0, since + ago );
	const speed = gs * KNOT;
	const climb = rate * FEET / 60;
	const turning = Math.max( - 3, Math.min( 3, turn ) );
	const turned = Math.min( t, TURNING );
	// Along an arc while it turns, then straight on: east and north (m).
	let east = 0;
	let north = 0;
	let way = track;
	if ( Math.abs( turning ) > 0.01 && turned > 0 ) {

		const r = speed / ( Math.abs( turning ) * DEG );
		const a0 = track * DEG;
		const a1 = ( track + turning * turned ) * DEG;
		const sign = Math.sign( turning );
		east += sign * r * ( Math.cos( a0 ) - Math.cos( a1 ) );
		north += sign * r * ( Math.sin( a1 ) - Math.sin( a0 ) );
		way = track + turning * turned;

	} else {

		east += speed * turned * Math.sin( track * DEG );
		north += speed * turned * Math.cos( track * DEG );

	}

	const straight = t - turned;
	east += speed * straight * Math.sin( way * DEG );
	north += speed * straight * Math.cos( way * DEG );
	const base = geom !== null ? geom * FEET : baro * FEET + geoid;
	// (A climb or a descent levels off: at most a minute of it is flown on.)
	const height = Math.max( floor, base + climb * Math.min( t, 60 ) );
	return {
		lat: lat + north / M_PER_DEG,
		lon: lon + east / ( M_PER_DEG * Math.max( 0.05, Math.cos( lat * DEG ) ) ),
		height,
		track: ( ( way % 360 ) + 360 ) % 360,
		speed,
		climb: t < 60 ? climb : 0,
	};

}

// What a plane is, from its ADS-B emitter category and type: { kind: 'light' | 'small' | 'jet' |
// 'heavy' (a wide-body's two engines) | 'jumbo' (four) | 'heli', length (m), span (m) }.
const FOUR = /^(B74|A38|A34[0-6]|A124|AN22|IL96|C5M?$)/;
const HEAVY = /^(A3[3-9]|A34|A35|A38|B74|B76|B77|B78|IL96|MD11|DC10|A124|C5M?$|C17$|AN22)/;
const HELI = /^(EC|AS3|AS5|AW|B06|B407|B412|B429|R22|R44|R66|S76|S92|H1|H60|EH10|MI8|BK17|A109|A139|A169)/;
export function planeKind( category, type ) {

	const t = String( type ?? '' ).toUpperCase();
	if ( category === 'A7' || HELI.test( t ) ) return { kind: 'heli', length: 13, span: 11 };
	if ( FOUR.test( t ) ) return { kind: 'jumbo', length: 70, span: 65 };
	if ( category === 'A5' || HEAVY.test( t ) ) return { kind: 'heavy', length: 64, span: 62 };
	if ( category === 'A1' || /^(C1[5-9]|C20|C21|PA|SR2|DA4|BE3|BE[56])/.test( t ) ) return { kind: 'light', length: 8.5, span: 11 };
	if ( category === 'A2' || /^(DH8|AT[47]|CRJ|E1[3-9]|SF3|B190|PC12|C208|BE20)/.test( t ) ) return { kind: 'small', length: 27, span: 26 };
	return { kind: 'jet', length: 38, span: 35 };

}

// A plane's lights at time t (s), each 0..1: the red beacon's flash (about once a second), the white
// strobes' double flash (on the wingtips, every 1.2 s), and its landing lights (on below 10,000 ft
// coming down, or anywhere under 3,000 ft). `seed` keeps each plane's flashes out of step.
export function lightsAt( t, seed, { height = 10000, climb = 0 } = {} ) {

	const beat = ( period, at, long ) => {

		const p = ( ( t + seed * period ) % period + period ) % period;
		return p >= at && p < at + long ? 1 : 0;

	};
	return {
		beacon: beat( 1.1, 0, 0.12 ),
		strobe: Math.max( beat( 1.2, 0, 0.05 ), beat( 1.2, 0.15, 0.05 ) ),
		landing: height < 900 || ( height < 3050 && climb < - 1 ) ? 1 : 0,
	};

}

// A tail's colour from the callsign's airline (its first three letters): the same for every one of
// that airline's planes, one of a few liveries' colours.
const TAILS = [ 0xc8102e, 0x003a70, 0x0f4c81, 0xe35205, 0x00843d, 0x6d2077, 0xd4a017, 0x1d4f91, 0x9e1b32, 0x00a3e0 ];
export function tailColour( callsign ) {

	const airline = String( callsign ?? '' ).slice( 0, 3 );
	if ( ! /^[A-Z]{3}$/.test( airline ) ) return 0xf2f2f2;
	let hash = 0;
	for ( const c of airline ) hash = ( hash * 31 + c.charCodeAt( 0 ) ) >>> 0;
	return TAILS[ hash % TAILS.length ];

}

// The chip's words for the planes in sight (within `near` m): "✈ 6 planes nearby".
export function planeWords( count ) {

	return count ? `✈ ${ count } plane${ count === 1 ? '' : 's' } nearby` : '';

}
