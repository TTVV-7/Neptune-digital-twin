// Ride mode's sums (ride-mode.js), kept apart from the page so they can be tested on their own: how
// fast a rider goes on the real road for the watts they put out, the climb they're on, as it's sent
// to a smart trainer, and what a ride adds up to by its end.
//
// The speed is the usual road-cycling power balance (as Zwift, Rouvy or any bike computer's "virtual
// speed" works it out): the rider's watts, less the drivetrain's losses, push against the slope
// (gravity), the tyres (rolling resistance) and the air (drag, which grows with the square of speed).
// m dv/dt = P/v − m g (sin θ + Crr cos θ) − ½ ρ CdA v².

export const GRAVITY = 9.81;
// Air at sea level, 15 °C (kg/m³).
export const AIR = 1.225;
// A road bike on tarmac: rolling resistance, drag area (rider on the hoods, m²), drivetrain efficiency.
export const CRR = 0.004;
export const CDA = 0.32;
export const DRIVETRAIN = 0.976;
// The rider's and bike's weights when none are given (kg).
export const RIDER_KG = 75;
export const BIKE_KG = 8;
// What the game's road can be, as a gradient: Google's 3D mesh has kerbs and steps that read as 60%
// for a metre, which nobody's legs (or trainer) should feel. Real roads top out near 25-30%.
export const MOST_GRADE = 0.2;
// The gradient is eased over this many metres ridden, as the slope of the road rather than of each
// bump in the mesh.
export const GRADE_EASE = 12;
// A stop: brakes at about 0.5 g. And the most speed the game will ride a bike at (m/s, 100 km/h).
export const BRAKE = 5;
export const MOST_SPEED = 100 / 3.6;
// Below this speed, the watts push as if it were going this fast (P/v has no answer at a standstill):
// it gets going from stopped as a rider does, quickly but not at once.
const SLOWEST = 1.2;

// The speed (m/s) after `dt` seconds at `watts`, from `speed`, on `grade` (rise over run: 0.05 for
// 5%), for a rider and bike of `kg`, braking or not, into a `headwind` (m/s of the wind against the
// way it's going at the rider's height: negative for a tailwind, see headwindOf). Drag goes with the
// square of the speed through the air, not over the road: into 5 m/s of headwind at 30 km/h it's
// pushing through 48 km/h of air.
export function speedStep( { speed, watts, grade, kg = RIDER_KG + BIKE_KG, dt, braking = false, crr = CRR, cda = CDA, headwind = 0 } ) {

	const g = clamp( grade, - MOST_GRADE, MOST_GRADE );
	const angle = Math.atan( g );
	const v = Math.max( 0, speed );
	const push = Math.max( 0, watts ) * DRIVETRAIN / Math.max( v, SLOWEST );
	const slope = kg * GRAVITY * Math.sin( angle );
	// Rolling resistance and drag only hold it back while it's moving.
	const rolling = v > 0.05 ? kg * GRAVITY * crr * Math.cos( angle ) : 0;
	const air = v + ( Number.isFinite( headwind ) ? headwind : 0 );
	const drag = 0.5 * AIR * cda * air * Math.abs( air );
	let accel = ( push - slope - rolling - drag ) / kg;
	if ( braking ) accel -= BRAKE;
	let next = v + accel * dt;
	// Stopped on a climb with no watts, it stays put rather than rolling back down (a foot down).
	if ( next < 0 ) next = 0;
	return Math.min( next, MOST_SPEED );

}

// The steady speed (m/s) `watts` hold on `grade`: for tests and the summary's "at 200 W" sums.
export function steadySpeed( watts, grade, kg = RIDER_KG + BIKE_KG, headwind = 0 ) {

	let speed = 0;
	for ( let i = 0; i < 6000; i ++ ) speed = speedStep( { speed, watts, grade, kg, dt: 0.05, headwind } );
	return speed;

}

// Weather reports give the wind 10 m up; down at a rider's 1.2 m, over open ground, it's about this
// share of it (the wind's log profile, roughness 3 cm).
export const RIDER_WIND = 0.6;

// The headwind (m/s, negative a tailwind) from the wind ({ east, north }: m/s it blows toward, as
// weather-rules.js's windOf gives it, 10 m up) for a bike heading `heading` degrees clockwise from
// north. A crosswind counts only as much of it as is along the road (as Zwift and most bike computers
// do: its side push on a rider barely changes their speed).
export function headwindOf( wind, heading ) {

	if ( ! wind ) return 0;
	const rad = heading * Math.PI / 180;
	const along = ( wind.east || 0 ) * Math.sin( rad ) + ( wind.north || 0 ) * Math.cos( rad );
	return - along * RIDER_WIND;

}

// The wind as the bar says it: "Headwind 14 km/h", "Tailwind 9 km/h", "Crosswind 20 km/h", or ''
// when it's calm (under 1 m/s along the road or across).
export function windWords( wind, heading ) {

	if ( ! wind ) return '';
	const rad = heading * Math.PI / 180;
	const along = ( wind.east || 0 ) * Math.sin( rad ) + ( wind.north || 0 ) * Math.cos( rad );
	const across = ( wind.east || 0 ) * Math.cos( rad ) - ( wind.north || 0 ) * Math.sin( rad );
	const kmh = x => Math.round( Math.abs( x ) * RIDER_WIND * 3.6 );
	if ( Math.abs( along ) * RIDER_WIND < 1 && Math.abs( across ) * RIDER_WIND < 1 ) return '';
	if ( Math.abs( across ) > Math.abs( along ) * 1.5 ) return `Crosswind ${ kmh( Math.hypot( along, across ) ) } km/h`;
	return along < 0 ? `Headwind ${ kmh( along ) } km/h` : `Tailwind ${ kmh( along ) } km/h`;

}

// The gradient eased toward `grade` over the `metres` just ridden (exponential, over GRADE_EASE).
export function easeGrade( eased, grade, metres ) {

	const g = clamp( grade, - MOST_GRADE, MOST_GRADE );
	if ( ! Number.isFinite( eased ) ) return g;
	const k = 1 - Math.exp( - Math.max( 0, metres ) / GRADE_EASE );
	return eased + ( g - eased ) * k;

}

// A smart trainer's resistance: the gradient as it's sent (FTMS's Set Indoor Bike Simulation
// Parameters, in 0.01% steps), scaled by `difficulty` (0 to 1, the trainer difficulty Zwift calls it:
// 0.5 feels half the climb) and only for climbs when `downhill` is false. Returns hundredths of a
// percent, a whole number.
export function trainerGrade( grade, { difficulty = 1, downhill = true } = {} ) {

	let g = clamp( grade, - MOST_GRADE, MOST_GRADE ) * clamp( difficulty, 0, 1 );
	if ( ! downhill && g < 0 ) g = 0;
	return Math.round( g * 10000 );

}

// Whether a gradient has changed enough to tell the trainer again (every write is a Bluetooth round
// trip; most trainers take one a second at most): 0.5% or more, or a second since the last with any
// change at all.
export function shouldSend( last, next, sinceMs ) {

	if ( last === null ) return true;
	if ( sinceMs < 1000 ) return false;
	return Math.abs( next - last ) >= 50 || ( next !== last && sinceMs >= 3000 );

}

// A ride's running totals: add a second (or any step) at a time with addTo, sum up with summaryOf.
export function newTotals() {

	return {
		seconds: 0, metres: 0, climb: 0, joules: 0,
		powerSeconds: 0, maxWatts: 0,
		hrSum: 0, hrSeconds: 0, maxHr: 0,
		cadenceSum: 0, cadenceSeconds: 0,
		maxSpeed: 0, lastHeight: null,
		// Normalized power: the rolling 30 s average's fourth powers (Coggan's NP).
		window: [], windowSum: 0, np4: 0, npCount: 0,
	};

}

// `dt` seconds of riding: `watts`, `hr` (bpm or null), `cadence` (rpm or null), `metres` ridden in it
// and the `height` the bike's at (metres, for the climb), its `speed` (m/s).
export function addTo( totals, { dt, watts = 0, hr = null, cadence = null, metres = 0, height = null, speed = 0 } ) {

	if ( ! ( dt > 0 ) ) return totals;
	totals.seconds += dt;
	totals.metres += Math.max( 0, metres );
	totals.joules += Math.max( 0, watts ) * dt;
	totals.powerSeconds += dt;
	totals.maxWatts = Math.max( totals.maxWatts, watts );
	if ( hr > 0 ) {

		totals.hrSum += hr * dt;
		totals.hrSeconds += dt;
		totals.maxHr = Math.max( totals.maxHr, hr );

	}

	if ( cadence > 0 ) {

		totals.cadenceSum += cadence * dt;
		totals.cadenceSeconds += dt;

	}

	totals.maxSpeed = Math.max( totals.maxSpeed, speed );
	if ( Number.isFinite( height ) ) {

		// Only real climbing counts: the mesh's bumps under a metre or so each way are smoothed out by
		// taking the rise from the lowest point since, once it's gone up by 1 m.
		if ( totals.lastHeight === null ) totals.lastHeight = height;
		else if ( height - totals.lastHeight >= 1 ) {

			totals.climb += height - totals.lastHeight;
			totals.lastHeight = height;

		} else if ( height < totals.lastHeight ) totals.lastHeight = height;

	}

	// Normalized power, a second at a time.
	totals.window.push( [ dt, watts ] );
	totals.windowSum += dt;
	while ( totals.windowSum > 30 && totals.window.length > 1 ) totals.windowSum -= totals.window.shift()[ 0 ];
	const avg = totals.window.reduce( ( sum, [ t, w ] ) => sum + t * w, 0 ) / totals.windowSum;
	if ( totals.seconds >= 30 ) {

		totals.np4 += avg ** 4 * dt;
		totals.npCount += dt;

	}

	return totals;

}

// The summary card's numbers.
export function summaryOf( totals ) {

	const avg = ( sum, n ) => n > 0 ? sum / n : null;
	const avgWatts = avg( totals.joules, totals.powerSeconds );
	const np = totals.npCount > 0 ? ( totals.np4 / totals.npCount ) ** 0.25 : avgWatts;
	return {
		seconds: totals.seconds,
		km: totals.metres / 1000,
		climb: totals.climb,
		avgWatts,
		maxWatts: totals.maxWatts,
		np,
		kj: totals.joules / 1000,
		// The usual rule of thumb: the body's about 24% efficient and 1 kcal is 4.184 kJ, so a
		// kilojoule on the pedals is near enough a kilocalorie burned.
		kcal: totals.joules / 1000 / ( 0.24 * 4.184 ),
		avgHr: avg( totals.hrSum, totals.hrSeconds ),
		maxHr: totals.maxHr || null,
		avgCadence: avg( totals.cadenceSum, totals.cadenceSeconds ),
		avgKmh: totals.seconds > 0 ? totals.metres / totals.seconds * 3.6 : 0,
		maxKmh: totals.maxSpeed * 3.6,
	};

}

// 1:02:03 or 12:03.
export function clockOf( seconds ) {

	const s = Math.max( 0, Math.floor( seconds ) );
	const h = Math.floor( s / 3600 );
	const m = Math.floor( s / 60 ) % 60;
	const pad = n => String( n ).padStart( 2, '0' );
	return h ? `${ h }:${ pad( m ) }:${ pad( s % 60 ) }` : `${ m }:${ pad( s % 60 ) }`;

}

function clamp( x, lo, hi ) {

	return Math.min( hi, Math.max( lo, Number.isFinite( x ) ? x : 0 ) );

}
