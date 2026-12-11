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

// What a plane is, from its ADS-B emitter category and type: { kind, length (m), span (m), name
// (its maker and model, "Boeing 777-300ER", or null), deck ('hump' a 747's, 'double' an A380's,
// or null) }. Kinds: 'light' (a single prop, high wing), 'small' (a turboprop: high wing, two
// props, T-tail), 'regional' (engines on the tail, T-tail: a CRJ, a business jet), 'jet' (an
// airliner's two engines under the wings), 'heavy' (a wide-body's two), 'jumbo' (four), 'heli'.
// A type it knows (AIRCRAFT) has its own size and name; otherwise its kind's.
const FOUR = /^(B74|A38|A34[0-6]|A124|AN22|IL96|C5M?$)/;
const HEAVY = /^(A3[3-9]|A34|A35|A38|B74|B76|B77|B78|IL96|MD11|DC10|A124|C5M?$|C17$|AN22)/;
const HELI = /^(EC|AS3|AS5|AW|B06|B407|B412|B429|R22|R44|R66|S76|S92|H1|H60|EH10|MI8|BK17|A109|A139|A169)/;
const REAR = /^(CRJ|CL[36]|GLF|GL[57X]|C25|C5[0-6]|C68|C700|C750|E5[05]P|LJ|F2TH|FA[5-8]|H25|PRM1|HDJT|MD8|MD9|B712|DC9)/;
const PROPS = /^(DH8|AT[4-7]|SF3|B190|PC12|C208|BE20|B350|DHC6|SW4|JS[34]|D328|E120)/;
const AIRCRAFT = {
	A19N: [ 'Airbus A319neo', 33.8, 35.8 ], A20N: [ 'Airbus A320neo', 37.6, 35.8 ], A21N: [ 'Airbus A321neo', 44.5, 35.8 ],
	A318: [ 'Airbus A318', 31.4, 34.1 ], A319: [ 'Airbus A319', 33.8, 35.8 ], A320: [ 'Airbus A320', 37.6, 35.8 ], A321: [ 'Airbus A321', 44.5, 35.8 ],
	BCS1: [ 'Airbus A220-100', 35, 35.1 ], BCS3: [ 'Airbus A220-300', 38.7, 35.1 ],
	B736: [ 'Boeing 737-600', 31.2, 34.3 ], B737: [ 'Boeing 737-700', 33.6, 35.8 ], B738: [ 'Boeing 737-800', 39.5, 35.8 ], B739: [ 'Boeing 737-900', 42.1, 35.8 ],
	B37M: [ 'Boeing 737 MAX 7', 35.6, 35.9 ], B38M: [ 'Boeing 737 MAX 8', 39.5, 35.9 ], B39M: [ 'Boeing 737 MAX 9', 42.2, 35.9 ], B3XM: [ 'Boeing 737 MAX 10', 43.8, 35.9 ],
	B752: [ 'Boeing 757-200', 47.3, 38 ], B753: [ 'Boeing 757-300', 54.4, 38 ],
	B762: [ 'Boeing 767-200', 48.5, 47.6 ], B763: [ 'Boeing 767-300', 54.9, 47.6 ], B764: [ 'Boeing 767-400', 61.4, 51.9 ],
	B772: [ 'Boeing 777-200', 63.7, 60.9 ], B77L: [ 'Boeing 777-200LR', 63.7, 64.8 ], B773: [ 'Boeing 777-300', 73.9, 60.9 ], B77W: [ 'Boeing 777-300ER', 73.9, 64.8 ],
	B778: [ 'Boeing 777-8', 70.9, 71.8 ], B779: [ 'Boeing 777-9', 76.7, 71.8 ],
	B788: [ 'Boeing 787-8', 56.7, 60.1 ], B789: [ 'Boeing 787-9', 62.8, 60.1 ], B78X: [ 'Boeing 787-10', 68.3, 60.1 ],
	B744: [ 'Boeing 747-400', 70.7, 64.4 ], B748: [ 'Boeing 747-8', 76.3, 68.4 ], B74F: [ 'Boeing 747 Freighter', 70.7, 64.4 ],
	A332: [ 'Airbus A330-200', 58.8, 60.3 ], A333: [ 'Airbus A330-300', 63.7, 60.3 ], A338: [ 'Airbus A330-800', 58.8, 64 ], A339: [ 'Airbus A330-900', 63.7, 64 ],
	A343: [ 'Airbus A340-300', 63.7, 60.3 ], A346: [ 'Airbus A340-600', 75.4, 63.5 ],
	A359: [ 'Airbus A350-900', 66.8, 64.8 ], A35K: [ 'Airbus A350-1000', 73.8, 64.8 ], A388: [ 'Airbus A380', 72.7, 79.8 ],
	MD11: [ 'McDonnell Douglas MD-11', 61.6, 51.7 ],
	E170: [ 'Embraer E170', 29.9, 26 ], E75L: [ 'Embraer E175', 31.7, 28.7 ], E75S: [ 'Embraer E175', 31.7, 26 ], E190: [ 'Embraer E190', 36.2, 28.7 ],
	E195: [ 'Embraer E195', 38.7, 28.7 ], E290: [ 'Embraer E190-E2', 36.3, 33.7 ], E295: [ 'Embraer E195-E2', 41.5, 35.1 ],
	CRJ2: [ 'Bombardier CRJ200', 26.8, 21.2 ], CRJ7: [ 'Bombardier CRJ700', 32.5, 23.2 ], CRJ9: [ 'Bombardier CRJ900', 36.2, 24.9 ], CRJX: [ 'Bombardier CRJ1000', 39.1, 26.2 ],
	DH8A: [ 'Dash 8-100', 22.3, 25.9 ], DH8C: [ 'Dash 8-300', 25.7, 27.4 ], DH8D: [ 'Dash 8-400', 32.8, 28.4 ],
	AT43: [ 'ATR 42', 22.7, 24.6 ], AT45: [ 'ATR 42', 22.7, 24.6 ], AT72: [ 'ATR 72', 27.2, 27.1 ], AT75: [ 'ATR 72', 27.2, 27.1 ], AT76: [ 'ATR 72', 27.2, 27.1 ],
	DHC6: [ 'Twin Otter', 15.8, 19.8 ], C208: [ 'Cessna Caravan', 11.5, 15.9 ], PC12: [ 'Pilatus PC-12', 14.4, 16.3 ], B350: [ 'King Air 350', 14.2, 17.7 ], BE20: [ 'King Air 200', 13.3, 16.6 ],
	C150: [ 'Cessna 150', 7.3, 10.2 ], C152: [ 'Cessna 152', 7.3, 10.2 ], C172: [ 'Cessna 172', 8.3, 11 ], C182: [ 'Cessna 182', 8.8, 11 ], PA28: [ 'Piper Cherokee', 7.3, 10.7 ],
	SR20: [ 'Cirrus SR20', 7.9, 11.7 ], SR22: [ 'Cirrus SR22', 7.9, 11.7 ], DA40: [ 'Diamond DA40', 8.1, 11.9 ],
	GLF5: [ 'Gulfstream G550', 29.4, 28.5 ], GLF6: [ 'Gulfstream G650', 30.4, 30.4 ], GLEX: [ 'Global Express', 30.3, 28.7 ], CL35: [ 'Challenger 350', 20.9, 21 ],
	CL60: [ 'Challenger 600', 20.9, 19.6 ], C68A: [ 'Citation Latitude', 19.7, 22 ], E55P: [ 'Phenom 300', 15.6, 16.2 ], C56X: [ 'Citation Excel', 16, 17.2 ],
	B06: [ 'Bell 206', 12, 10.2 ], B407: [ 'Bell 407', 12.7, 10.7 ], EC35: [ 'Airbus H135', 12.2, 10.2 ], EC45: [ 'Airbus H145', 13.6, 11 ],
	AS50: [ 'Airbus H125', 12.9, 10.7 ], R44: [ 'Robinson R44', 11.7, 10.1 ], S76: [ 'Sikorsky S-76', 16, 13.4 ],
};
const SIZES = { heli: [ 13, 11 ], jumbo: [ 70, 65 ], heavy: [ 64, 62 ], light: [ 8.5, 11 ], small: [ 27, 26 ], regional: [ 30, 24 ], jet: [ 38, 35 ] };
export function planeKind( category, type ) {

	const t = String( type ?? '' ).toUpperCase();
	const kind = category === 'A7' || HELI.test( t ) ? 'heli'
		: FOUR.test( t ) ? 'jumbo'
			: category === 'A5' || HEAVY.test( t ) ? 'heavy'
				: REAR.test( t ) ? 'regional'
					: PROPS.test( t ) ? 'small'
						: category === 'A1' || /^(C1[5-9]|C20|C21|PA|SR2|DA4|BE3|BE[56])/.test( t ) ? 'light'
							: category === 'A2' && ! /^(E1|E7|E2|BCS)/.test( t ) ? 'small'
								: 'jet';
	const known = AIRCRAFT[ t ];
	const [ length, span ] = known ? [ known[ 1 ], known[ 2 ] ] : SIZES[ kind ];
	return { kind, length, span, name: known?.[ 0 ] ?? null, deck: /^B74/.test( t ) ? 'hump' : /^A38/.test( t ) ? 'double' : null };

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

// Airlines by the ICAO code a callsign starts with: [ name, body, tail, belly, stripe, engines ]
// (colours; belly, stripe and engines null where they're the body's or plain grey): each one's
// colours, roughly, so that its planes can be told apart from the ground.
const AIRLINES = {
	AAL: [ 'American', 0xc9ccd1, 0x0c2d6b, null, 0xc8102e, null ], UAL: [ 'United', 0xffffff, 0x0a2a5e, 0x0033a0, null, 0x0033a0 ],
	DAL: [ 'Delta', 0xffffff, 0xc01933, 0x0a2240, null, 0x0a2240 ], SWA: [ 'Southwest', 0x304cb2, 0x304cb2, 0xe31837, 0xffbf27, 0x304cb2 ],
	ASA: [ 'Alaska', 0xffffff, 0x01426a, null, 0x48a9c5, 0x01426a ], JBU: [ 'JetBlue', 0xffffff, 0x003876, 0x003876, null, 0x5f9fd6 ],
	FFT: [ 'Frontier', 0xffffff, 0x248168, null, null, 0x248168 ], NKS: [ 'Spirit', 0xffe600, 0xffe600, null, null, 0x1a1a1a ],
	HAL: [ 'Hawaiian', 0xffffff, 0x5d1f74, null, 0xd60f7b, null ], SCX: [ 'Sun Country', 0xffffff, 0xf26522, 0x1c2a4a, null, 0xf26522 ],
	AAY: [ 'Allegiant', 0xffffff, 0x003b71, null, 0xf7a800, 0x003b71 ], MXY: [ 'Breeze', 0xffffff, 0x0b2340, null, 0x5ec2e7, 0x0b2340 ],
	SKW: [ 'SkyWest', 0xffffff, 0x0e3a6b, null, null, null ], ENY: [ 'Envoy', 0xc9ccd1, 0x0c2d6b, null, 0xc8102e, null ],
	RPA: [ 'Republic', 0xffffff, 0x0a2a5e, null, null, null ], JIA: [ 'PSA', 0xc9ccd1, 0x0c2d6b, null, 0xc8102e, null ],
	EDV: [ 'Endeavor', 0xffffff, 0xc01933, 0x0a2240, null, null ], PDT: [ 'Piedmont', 0xc9ccd1, 0x0c2d6b, null, 0xc8102e, null ],
	EJA: [ 'NetJets', 0xffffff, 0x1d2c4c, null, 0xb08d57, null ], LXJ: [ 'Flexjet', 0xffffff, 0x2e2e2e, null, 0xb7121b, null ],
	FDX: [ 'FedEx', 0xffffff, 0x4d148c, 0x9a9fa6, null, 0x4d148c ], UPS: [ 'UPS', 0x351c15, 0x351c15, null, 0xffb500, 0x351c15 ],
	GTI: [ 'Atlas Air', 0xffffff, 0x002f6c, null, null, null ], CKS: [ 'Kalitta', 0xffffff, 0xc8102e, null, null, null ],
	DHK: [ 'DHL', 0xffcc00, 0xffcc00, null, 0xd40511, 0xffcc00 ], DHL: [ 'DHL', 0xffcc00, 0xffcc00, null, 0xd40511, 0xffcc00 ],
	ACA: [ 'Air Canada', 0xffffff, 0x1a1a1a, 0x1a1a1a, null, 0x1a1a1a ], JZA: [ 'Jazz', 0xffffff, 0x1a1a1a, 0x1a1a1a, null, null ],
	ROU: [ 'Air Canada Rouge', 0xffffff, 0xc8102e, 0x1a1a1a, null, 0xc8102e ], WJA: [ 'WestJet', 0xffffff, 0x00aaa5, 0x0d2b4e, null, 0x00aaa5 ],
	WEN: [ 'WestJet Encore', 0xffffff, 0x00aaa5, 0x0d2b4e, null, null ], POE: [ 'Porter', 0xffffff, 0x002c5f, 0x002c5f, null, 0x002c5f ],
	FLE: [ 'Flair', 0xffffff, 0x2b2b2b, null, 0x9bcf3c, 0x2b2b2b ], TSC: [ 'Air Transat', 0xffffff, 0x2d3a8c, null, 0x00a6d6, 0x2d3a8c ],
	PCO: [ 'Pacific Coastal', 0xffffff, 0x00447c, null, null, null ], HRB: [ 'Harbour Air', 0xffffff, 0x1d5fa8, null, 0xf2b705, null ],
	AMX: [ 'Aeroméxico', 0xffffff, 0x0b2343, 0x0b2343, null, 0x0b2343 ], VOI: [ 'Volaris', 0xffffff, 0xa12a8e, null, null, 0xa12a8e ],
	VIV: [ 'Viva', 0xffffff, 0x00a84f, null, null, 0x00a84f ], CMP: [ 'Copa', 0xffffff, 0x0032a0, null, 0xc8a100, null ],
	AVA: [ 'Avianca', 0xffffff, 0xda291c, null, null, 0xda291c ], LAN: [ 'LATAM', 0xffffff, 0x1b0088, 0x1b0088, 0xe8114b, null ],
	TAM: [ 'LATAM', 0xffffff, 0x1b0088, 0x1b0088, 0xe8114b, null ], GLO: [ 'Gol', 0xffffff, 0xff7020, null, null, 0xff7020 ],
	AZU: [ 'Azul', 0xffffff, 0x1b3d8f, 0x1b3d8f, null, null ], ARG: [ 'Aerolíneas Argentinas', 0xffffff, 0x1a4b8c, null, 0x6cace4, null ],
	BAW: [ 'British Airways', 0xffffff, 0xeb2226, 0x1b2a4a, null, 0x9aa0a8 ], VIR: [ 'Virgin Atlantic', 0xffffff, 0xe10a0a, null, null, 0xe10a0a ],
	EZY: [ 'easyJet', 0xffffff, 0xff6600, null, null, 0xff6600 ], RYR: [ 'Ryanair', 0xffffff, 0x073590, 0x073590, 0xf1c933, 0x073590 ],
	WZZ: [ 'Wizz Air', 0xffffff, 0xc6007e, null, 0x2f2a85, 0xc6007e ], EIN: [ 'Aer Lingus', 0xe8f2ed, 0x006272, null, null, 0x006272 ],
	AFR: [ 'Air France', 0xffffff, 0x002157, null, 0xe4002b, 0xc9ccd1 ], KLM: [ 'KLM', 0x00a1de, 0x00a1de, 0xffffff, null, 0xc9ccd1 ],
	DLH: [ 'Lufthansa', 0xffffff, 0x05164d, 0x05164d, null, 0x05164d ], SWR: [ 'Swiss', 0xffffff, 0xe2001a, null, null, 0xc9ccd1 ],
	AUA: [ 'Austrian', 0xffffff, 0xd81e05, 0xd81e05, null, null ], SAS: [ 'SAS', 0xffffff, 0x000f80, null, null, 0x000f80 ],
	FIN: [ 'Finnair', 0xffffff, 0x0b1560, null, null, 0x0b1560 ], IBE: [ 'Iberia', 0xffffff, 0xd7192d, null, 0xffcc00, null ],
	TAP: [ 'TAP Air Portugal', 0xffffff, 0x00995c, null, 0xed1c24, null ], ITY: [ 'ITA Airways', 0xffffff, 0x0d1e64, null, null, 0x0d1e64 ],
	THY: [ 'Turkish', 0xffffff, 0xc70a0c, null, null, 0xc9ccd1 ], UAE: [ 'Emirates', 0xffffff, 0xd71921, null, 0xd71921, 0xc9ccd1 ],
	QTR: [ 'Qatar', 0xffffff, 0x5c0632, null, null, 0x5c0632 ], ETD: [ 'Etihad', 0xd9cdb4, 0x8e7448, null, null, 0x8e7448 ],
	ETH: [ 'Ethiopian', 0xffffff, 0x007a3d, null, 0xfcdd09, null ], SAA: [ 'South African', 0xffffff, 0x00763c, null, 0xffb612, null ],
	SIA: [ 'Singapore', 0xffffff, 0x1d3a7a, null, 0xf2a900, 0x1d3a7a ], CPA: [ 'Cathay Pacific', 0xffffff, 0x005d63, null, 0x005d63, null ],
	JAL: [ 'Japan Airlines', 0xffffff, 0xc8102e, null, null, 0xc9ccd1 ], ANA: [ 'ANA', 0xffffff, 0x13448f, 0x13448f, 0x00a0e9, 0x13448f ],
	KAL: [ 'Korean Air', 0x9fd4ef, 0x9fd4ef, 0xc9ccd1, null, null ], AAR: [ 'Asiana', 0xd9d9d6, 0xc8102e, null, null, null ],
	CCA: [ 'Air China', 0xffffff, 0xd7000f, null, null, null ], CES: [ 'China Eastern', 0xffffff, 0x00418d, 0x00418d, 0xd7000f, null ],
	CSN: [ 'China Southern', 0xffffff, 0x0071bc, null, 0x0071bc, null ], EVA: [ 'EVA Air', 0xffffff, 0x00684f, 0x00684f, 0xf39800, null ],
	CAL: [ 'China Airlines', 0xffffff, 0xd0a0b3, 0x0c2d6b, null, null ], PAL: [ 'Philippine Airlines', 0xffffff, 0x0038a8, null, 0xce1126, null ],
	QFA: [ 'Qantas', 0xffffff, 0xe0001b, null, null, 0xc9ccd1 ], ANZ: [ 'Air New Zealand', 0xffffff, 0x111111, null, null, 0x111111 ],
	VOZ: [ 'Virgin Australia', 0xffffff, 0xd10a11, null, null, 0xd10a11 ], JST: [ 'Jetstar', 0xffffff, 0xff5115, null, null, 0x1a1a1a ],
	AIC: [ 'Air India', 0xffffff, 0xd7193f, null, 0x7a1b46, null ], IGO: [ 'IndiGo', 0xffffff, 0x0e2d6e, 0x0e2d6e, null, 0x0e2d6e ],
};
export function airlineOf( callsign ) {

	const code = String( callsign ?? '' ).trim().toUpperCase().slice( 0, 3 );
	const known = AIRLINES[ code ];
	if ( ! known ) return null;
	const [ name, body, tail, belly, stripe, engines ] = known;
	return { code, name, body, tail, belly: belly ?? body, stripe, engines: engines ?? 0xc9ccd1 };

}

// What a plane is called on its label: "United 97" (its airline and flight number), else its
// callsign as heard ("N123AB"), else null.
export function flightName( callsign ) {

	const sign = String( callsign ?? '' ).trim().toUpperCase();
	if ( ! sign ) return null;
	const airline = airlineOf( sign );
	const number = sign.slice( 3 );
	return airline && /^[0-9]/.test( number ) ? `${ airline.name } ${ number.replace( /^0+(?=.)/, '' ) }` : sign;

}

// A tail's colour from the callsign's airline: its own (AIRLINES) or, for one not in it (its first
// three letters), one of a few liveries' colours, the same for every one of that airline's planes.
const TAILS = [ 0xc8102e, 0x003a70, 0x0f4c81, 0xe35205, 0x00843d, 0x6d2077, 0xd4a017, 0x1d4f91, 0x9e1b32, 0x00a3e0 ];
export function tailColour( callsign ) {

	const known = airlineOf( callsign );
	if ( known ) return known.tail;
	const airline = String( callsign ?? '' ).slice( 0, 3 );
	if ( ! /^[A-Z]{3}$/.test( airline ) ) return 0xf2f2f2;
	let hash = 0;
	for ( const c of airline ) hash = ( hash * 31 + c.charCodeAt( 0 ) ) >>> 0;
	return TAILS[ hash % TAILS.length ];

}

// A plane's livery: { body, tail, belly, stripe (or null), engines } colours, its airline's
// (airlineOf) or a white body with tailColour's tail.
export function liveryOf( callsign ) {

	return airlineOf( callsign ) ?? { code: null, body: 0xf4f5f7, tail: tailColour( callsign ), belly: 0xf4f5f7, stripe: null, engines: 0xc9ccd1 };

}

// The chip's words for the planes in sight (within `near` m): "✈ 6 planes nearby".
export function planeWords( count ) {

	return count ? `✈ ${ count } plane${ count === 1 ? '' : 's' } nearby` : '';

}
