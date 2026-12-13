import './ride.css';
import { BIKE_KG, RIDER_KG, addTo, clockOf, easeGrade, headwindOf, newTotals, shouldSend, speedStep, summaryOf, trainerGrade, windWords } from './ride-rules.js';
import { bluetoothState, isApple, pairSensor, simulatedRider } from './ride-sensors.js';
import { fitName, fitOf } from './ride-fit.js';

// Ride mode, the Supporter Pass's: a real bike on a smart trainer (or with a power meter) rides the
// game's bike (rides/bike.js) round the real Earth, Zwift-style, in the browser. The rider pairs their
// sensors over Web Bluetooth (ride-sensors.js), their watts against the slope of the real road under
// the bike make its speed (ride-rules.js), and a smart trainer is sent that slope back so the climbs
// are felt in the legs. A bar along the top shows power, heart rate, cadence, speed, distance, climb
// and time; at the end, a summary with the ride as a .FIT file (ride-fit.js) for Strava or Garmin.
//
// main.js gives it the game: createRideMode( { driver, isPro, openPass, spot, startBike, leaveBike,
// stats } ), where spot() is where the bike is ({ lat, lon, alt } or null), startBike() puts the
// bike under the rider and drives on (from the pause), and leaveBike() is called once the ride's over.

const KG_KEY = 'world-drive.ride-kg';
const DIFFICULTY_KEY = 'world-drive.ride-difficulty';
// Watts older than this are no watts: the sensor's dropped, or the rider stopped pedalling (a power
// meter stops sending when the cranks stop).
const STALE_MS = 3000;
// The watts shown: the last 3 seconds' average, as a bike computer's (a second's swing is noise).
const SHOWN_AVERAGE = 3000;
// A point for the .FIT file this often.
const SAMPLE_MS = 1000;
// The simulated rider's watts to begin with (the ride's slider changes them).
const SIMULATED_START = 180;

export function createRideMode( { driver, isPro, openPass, spot, startBike, leaveBike, stats = null } ) {

	const sensors = { power: null, hr: null, cadence: null };
	const latest = { watts: null, wattsAt: 0, hr: null, hrAt: 0, cadence: null, cadenceAt: 0, history: [] };
	const sheet = buildSheet();
	const hud = buildHud();
	const summarySheet = buildSummary();
	let ride = null;
	let wakeLock = null;

	// --- the readings ---

	// Any sensor's reading, kept as the latest of each kind. Watts from a power meter win over a
	// trainer's own when both are paired (sensors.power is whichever was paired for power).
	function heard( reading, from ) {

		const now = performance.now();
		if ( Number.isFinite( reading.watts ) && ( from === 'power' || ! sensors.power ) ) {

			latest.watts = Math.max( 0, reading.watts );
			latest.wattsAt = now;
			latest.history.push( [ now, latest.watts ] );
			while ( latest.history.length && latest.history[ 0 ][ 0 ] < now - SHOWN_AVERAGE ) latest.history.shift();

		}

		// A strap's heart rate wins over one a trainer passes on.
		if ( Number.isFinite( reading.hr ) && reading.hr > 0 && ( from === 'hr' || ! sensors.hr ) ) {

			latest.hr = reading.hr;
			latest.hrAt = now;

		}

		if ( Number.isFinite( reading.cadence ) && ( from === 'cadence' || ! sensors.cadence ) ) {

			latest.cadence = reading.cadence;
			latest.cadenceAt = now;

		}

	}

	const fresh = ( value, at ) => value !== null && performance.now() - at < STALE_MS ? value : null;
	const watts = () => fresh( latest.watts, latest.wattsAt ) ?? 0;
	const shownWatts = () => {

		if ( fresh( latest.watts, latest.wattsAt ) === null ) return null;
		const { history } = latest;
		return history.length ? history.reduce( ( sum, [ , w ] ) => sum + w, 0 ) / history.length : latest.watts;

	};

	const heartRate = () => fresh( latest.hr, latest.hrAt );
	const cadence = () => fresh( latest.cadence, latest.cadenceAt );

	// --- pairing ---

	async function pair( kind ) {

		const slot = kind === 'sim' ? 'power' : kind;
		sensors[ slot ]?.disconnect();
		sensors[ slot ] = null;
		const status = sheet.querySelector( `.sensor[data-kind="${ slot }"] .status` );
		const setStatus = text => status.textContent = text;
		try {

			let sensor;
			if ( kind === 'sim' ) {

				sensor = simulatedRider( { target: SIMULATED_START, onReading: r => heard( r, 'power' ), onState: () => {} } );
				// (It's a heart rate and cadence sensor too.)
				if ( ! sensors.hr ) setStatusOf( 'hr', 'From the simulated rider' );
				if ( ! sensors.cadence ) setStatusOf( 'cadence', 'From the simulated rider' );

			} else {

				setStatus( 'Pick it in the list...' );
				sensor = await pairSensor( kind, {
					onReading: r => heard( r, slot ),
					onState: state => {

						const name = sensors[ slot ]?.name ?? 'Sensor';
						const text = state === 'connected' ? connectedText( sensors[ slot ] ) : state === 'reconnecting' ? `${ name }: reconnecting...` : `${ name }: lost. Pair it again.`;
						setStatus( text );
						hud.setWarning( slot, state === 'connected' ? null : text );

					},
				} );

			}

			sensors[ slot ] = sensor;
			setStatus( connectedText( sensor ) );
			sheet.querySelector( `.sensor[data-kind="${ slot }"]` ).classList.add( 'paired' );
			stats?.add( 'ride_mode', kind === 'power' ? sensor.controllable ? 'trainer' : 'power' : kind );
			// A trainer's resistance gets the climb at once, not after the first metres.
			if ( ride ) ride.sentGrade = null;

		} catch ( err ) {

			// Cancelled in the browser's list is no error to show.
			setStatus( err?.name === 'NotFoundError' ? 'Not paired' : `Couldn't pair: ${ err?.message ?? err }` );

		}

		refreshSheet();

	}

	function setStatusOf( slot, text ) {

		sheet.querySelector( `.sensor[data-kind="${ slot }"] .status` ).textContent = text;

	}

	function connectedText( sensor ) {

		if ( ! sensor ) return 'Not paired';
		if ( sensor.simulated ) return 'Simulated rider (set the watts while riding)';
		return sensor.controllable ? `${ sensor.name }: connected, hills on` : `${ sensor.name }: connected`;

	}

	// --- the sheet ---

	function open() {

		stats?.add( 'ride_mode', 'open' );
		if ( ! isPro() ) {

			stats?.add( 'ride_mode', 'pass' );
			openPass( 'Ride mode is part of the Supporter Pass: pair your smart trainer, power meter and heart rate strap, and ride your real bike round the real Earth.' );
			return;

		}

		if ( bluetoothState() === 'missing' ) stats?.add( 'ride_mode', 'no_bluetooth' );
		refreshSheet();
		if ( ! sheet.open ) sheet.showModal();

	}

	function refreshSheet() {

		const missing = bluetoothState() === 'missing';
		const note = sheet.querySelector( '.no-bluetooth' );
		note.hidden = ! missing;
		note.innerHTML = isApple()
			? '<b>This browser can\'t talk to Bluetooth sensors.</b> Safari and Chrome on iPhone and iPad leave Web Bluetooth out. Install the free <a href="https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055" target="_blank" rel="noopener">Bluefy browser</a> from the App Store and open <b>worlddrive.app</b> in it: your trainer and heart rate strap pair from there. You can still try ride mode with the simulated rider here.'
			: '<b>This browser can\'t talk to Bluetooth sensors.</b> Open worlddrive.app in Chrome or Edge (on a computer or Android) to pair your trainer. On iPhone or iPad, use the free Bluefy browser. You can still try ride mode with the simulated rider here.';
		for ( const button of sheet.querySelectorAll( '.pair' ) ) button.disabled = missing;
		const powered = !! sensors.power;
		const start = sheet.querySelector( '.start' );
		start.disabled = ! powered;
		start.textContent = ride ? 'Keep riding' : 'Start riding';
		sheet.querySelector( '.need' ).hidden = powered;
		sheet.querySelector( '.difficulty-row' ).hidden = ! sensors.power?.controllable || sensors.power?.simulated;

	}

	function buildSheet() {

		const dialog = document.createElement( 'dialog' );
		dialog.id = 'ride-mode';
		dialog.setAttribute( 'aria-labelledby', 'ride-title' );
		dialog.innerHTML = `
			<header><h2 id="ride-title">🚴 Ride mode</h2><button type="button" class="close" aria-label="Close">&times;</button></header>
			<p class="lead">Ride your real bike round the real Earth. Pair a smart trainer or power meter: your watts, the slope of the real road and the real wind there now set your speed, and a smart trainer gets harder up the hills and into the wind.</p>
			<p class="wind-note small">The real wind comes with Live weather (in the pause menu, with Weather effects on).</p>
			<p class="no-bluetooth" role="status" hidden></p>
			<div class="sensors">
				<div class="sensor" data-kind="power"><span class="icon" aria-hidden="true">⚡</span><div><b>Smart trainer or power meter</b><span class="status">Not paired</span></div><button type="button" class="pair" data-kind="power">Pair</button></div>
				<div class="sensor" data-kind="hr"><span class="icon" aria-hidden="true">❤️</span><div><b>Heart rate</b><span class="status">Not paired (optional)</span></div><button type="button" class="pair" data-kind="hr">Pair</button></div>
				<div class="sensor" data-kind="cadence"><span class="icon" aria-hidden="true">🔄</span><div><b>Cadence sensor</b><span class="status">Optional: most trainers and power meters send cadence</span></div><button type="button" class="pair" data-kind="cadence">Pair</button></div>
			</div>
			<button type="button" class="sim">No sensors here? Try it with a simulated rider</button>
			<div class="settings">
				<label>Your weight <input type="number" class="kg" min="30" max="200" step="1" inputmode="numeric" /> kg</label>
				<label class="difficulty-row">Trainer difficulty <input type="range" class="difficulty" min="0" max="100" step="10" /> <span class="difficulty-value"></span></label>
			</div>
			<p class="need">Pair a trainer or power meter (or the simulated rider) to start.</p>
			<p class="small">Steer with A and D (or the arrows, or the buttons on a touch screen); S brakes. Your ride is saved as a .FIT file at the end, for Strava or Garmin Connect.</p>
			<button type="button" class="primary start" disabled>Start riding</button>`;
		dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
		dialog.addEventListener( 'click', e => e.target === dialog && dialog.close() );
		dialog.addEventListener( 'keydown', e => e.stopPropagation() );
		for ( const button of dialog.querySelectorAll( '.pair' ) ) button.addEventListener( 'click', () => pair( button.dataset.kind ) );
		dialog.querySelector( '.sim' ).addEventListener( 'click', () => pair( 'sim' ) );
		const kg = dialog.querySelector( '.kg' );
		kg.value = String( storedNumber( KG_KEY, RIDER_KG ) );
		kg.addEventListener( 'change', () => {

			const value = Math.min( 200, Math.max( 30, Number( kg.value ) || RIDER_KG ) );
			kg.value = String( value );
			store( KG_KEY, value );

		} );
		const difficulty = dialog.querySelector( '.difficulty' );
		const shown = dialog.querySelector( '.difficulty-value' );
		difficulty.value = String( storedNumber( DIFFICULTY_KEY, 50 ) );
		shown.textContent = `${ difficulty.value }%`;
		difficulty.addEventListener( 'input', () => {

			shown.textContent = `${ difficulty.value }%`;
			store( DIFFICULTY_KEY, Number( difficulty.value ) );
			if ( ride ) ride.sentGrade = null;

		} );
		dialog.querySelector( '.start' ).addEventListener( 'click', () => {

			dialog.close();
			begin();

		} );
		document.body.append( dialog );
		return dialog;

	}

	// --- riding ---

	async function begin() {

		if ( ! sensors.power ) return;
		if ( ! ride ) {

			ride = {
				start: Date.now(), totals: newTotals(), samples: [], lastSample: - Infinity,
				grade: NaN, sentGrade: null, sentAt: 0, sentWind: 0, headwind: 0, walls: driver.walls,
			};
			stats?.add( 'ride_mode', 'start' );

		}

		driver.pedals = pedals;
		// Ridden into a wall, a bike slides along it rather than bouncing into the air.
		driver.walls = 'slide';
		hud.show( true, !! sensors.power?.simulated );
		keepAwake( true );
		await startBike();

	}

	// The bike's speed each step (drive.js calls it while it's on the ground), and the ride's totals.
	const pedals = {
		step( dt, speed, grade, braking ) {

			if ( ! ride ) return speed;
			const metres = Math.max( 0, speed ) * dt;
			ride.grade = easeGrade( ride.grade, grade, metres );
			const kg = storedNumber( KG_KEY, RIDER_KG ) + BIKE_KG;
			const w = watts();
			// The real wind where it's riding (Live weather's, OpenWeather's through the Worker: weather.js
			// hands it to the driver), against or behind it along the road.
			ride.headwind = headwindOf( driver.wind, driver.heading );
			const next = speedStep( { speed, watts: w, grade: ride.grade, kg, dt, braking, headwind: ride.headwind } );
			addTo( ride.totals, { dt, watts: w, hr: heartRate(), cadence: cadence(), metres, height: driver.y, speed: next } );
			// The bike's legs go round at the rider's cadence (rides/bike.js).
			const bike = bikeModel();
			if ( bike ) bike.userData.cadence = cadence() ?? ( w > 5 ? 85 : 0 );
			sendGrade();
			const now = Date.now();
			if ( now - ride.lastSample >= SAMPLE_MS ) {

				ride.lastSample = now;
				const where = spot();
				ride.samples.push( {
					t: now, lat: where?.lat, lon: where?.lon, alt: where?.alt,
					hr: heartRate(), cadence: cadence(), watts: Math.round( w ), metres: ride.totals.metres, speed: next,
				} );

			}

			hud.update();
			return next;

		},
	};

	function bikeModel() {

		let found = null;
		driver.entry?.pivot.traverse( object => {

			if ( ! found && object.userData.cadence !== undefined && object.name === 'Road bike' ) found = object;

		} );
		return found;

	}

	// The climb to the trainer: eased, scaled by the difficulty, and no more often than it can take.
	function sendGrade() {

		const sensor = sensors.power;
		if ( ! sensor?.controllable ) return;
		const difficulty = storedNumber( DIFFICULTY_KEY, 50 ) / 100;
		const next = trainerGrade( ride.grade, { difficulty: sensor.simulated ? 1 : difficulty } );
		const now = performance.now();
		const windShift = Math.abs( ride.headwind - ride.sentWind ) >= 1 && now - ride.sentAt >= 1000;
		if ( ! windShift && ! shouldSend( ride.sentGrade, next, now - ride.sentAt ) ) return;
		ride.sentWind = ride.headwind;
		ride.sentGrade = next;
		ride.sentAt = now;
		// The headwind goes too (FTMS's wind speed: positive into it), so the trainer pushes back
		// into a headwind as the road does.
		sensor.setGrade( next, sensor.simulated ? 0 : ride.headwind * difficulty );

	}

	// The ride's over: the bike back to the game's own pedals, and the summary.
	function finish() {

		if ( ! ride ) return;
		const done = ride;
		ride = null;
		driver.pedals = null;
		driver.walls = done.walls;
		hud.show( false );
		keepAwake( false );
		const bike = bikeModel();
		if ( bike ) bike.userData.cadence = null;
		leaveBike?.();
		if ( done.totals.seconds < 1 ) return;
		stats?.add( 'ride_mode', 'finish' );
		showSummary( done );

	}

	// The screen stays on while riding (an iPad on the bars, nobody touching it).
	async function keepAwake( on ) {

		try {

			if ( on && ! wakeLock && navigator.wakeLock ) {

				wakeLock = await navigator.wakeLock.request( 'screen' );
				wakeLock.addEventListener?.( 'release', () => wakeLock = null );

			} else if ( ! on && wakeLock ) {

				await wakeLock.release();
				wakeLock = null;

			}

		} catch {

			// Not allowed here (or not in this browser): the screen's own settings rule.

		}

	}

	document.addEventListener( 'visibilitychange', () => {

		// The lock is let go when the page is hidden; taken again on coming back mid-ride.
		if ( document.visibilityState === 'visible' && ride ) keepAwake( true );

	} );

	// --- the ride's bar ---

	function buildHud() {

		const bar = document.createElement( 'div' );
		bar.id = 'ride-hud';
		bar.hidden = true;
		bar.innerHTML = `
			<div class="cells">
				<div class="cell power"><b class="watts">--</b><span>W</span></div>
				<div class="cell"><b class="hr">--</b><span>bpm</span></div>
				<div class="cell"><b class="cadence">--</b><span>rpm</span></div>
				<div class="cell"><b class="kmh">0.0</b><span>km/h</span></div>
				<div class="cell"><b class="km">0.00</b><span>km</span></div>
				<div class="cell"><b class="climb">0</b><span>m up</span></div>
				<div class="cell"><b class="grade">0.0%</b><span>grade</span></div>
				<div class="cell"><b class="time">0:00</b><span>time</span></div>
			</div>
			<div class="sim-row" hidden><label>Simulated rider <input type="range" class="sim-watts" min="0" max="600" step="10" value="${ SIMULATED_START }" aria-label="Simulated watts" /> <b class="sim-value">${ SIMULATED_START } W</b></label></div>
			<p class="wind" hidden></p>
			<p class="warning" role="status" hidden></p>
			<div class="buttons"><button type="button" class="sensors-open">Sensors</button><button type="button" class="end">End ride</button></div>`;
		const $ = s => bar.querySelector( s );
		const warnings = new Map();
		$( '.end' ).addEventListener( 'click', () => finish() );
		$( '.sensors-open' ).addEventListener( 'click', () => {

			// From the pause, where the sheet's Keep riding drives on again.
			if ( driver.active ) driver.stop();
			open();

		} );
		$( '.sim-watts' ).addEventListener( 'input', e => {

			if ( sensors.power?.simulated ) sensors.power.target = Number( e.target.value );
			$( '.sim-value' ).textContent = `${ e.target.value } W`;

		} );
		// Let go of, the slider gives the keys back to the game (steering, Esc), which ignores keys
		// while an input has them.
		$( '.sim-watts' ).addEventListener( 'change', e => e.target.blur() );
		// Taps on the bar are the bar's, not the game's.
		for ( const type of [ 'pointerdown', 'touchstart' ] ) bar.addEventListener( type, e => e.stopPropagation(), { passive: true } );
		document.body.append( bar );
		let shownAt = 0;
		return {
			show( on, simulated = false ) {

				bar.hidden = ! on;
				document.body.classList.toggle( 'riding', on );
				$( '.sim-row' ).hidden = ! simulated;

			},
			update() {

				// Four times a second is plenty for numbers.
				const now = performance.now();
				if ( now - shownAt < 250 || ! ride ) return;
				shownAt = now;
				const w = shownWatts();
				const hr = heartRate();
				const rpm = cadence();
				$( '.watts' ).textContent = w === null ? '--' : String( Math.round( w ) );
				$( '.hr' ).textContent = hr === null ? '--' : String( Math.round( hr ) );
				$( '.cadence' ).textContent = rpm === null ? '--' : String( Math.round( rpm ) );
				$( '.kmh' ).textContent = ( Math.abs( driver.speed ) * 3.6 ).toFixed( 1 );
				$( '.km' ).textContent = ( ride.totals.metres / 1000 ).toFixed( 2 );
				$( '.climb' ).textContent = String( Math.round( ride.totals.climb ) );
				const grade = Number.isFinite( ride.grade ) ? ride.grade * 100 : 0;
				$( '.grade' ).textContent = `${ grade.toFixed( 1 ) }%`;
				bar.querySelector( '.grade' ).parentElement.dataset.steep = grade >= 6 ? 'hard' : grade >= 3 ? 'up' : grade <= - 3 ? 'down' : '';
				$( '.time' ).textContent = clockOf( ride.totals.seconds );
				const words = windWords( driver.wind, driver.heading );
				$( '.wind' ).hidden = ! words;
				$( '.wind' ).textContent = words ? `💨 ${ words }` : '';

			},
			setWarning( slot, text ) {

				if ( text ) warnings.set( slot, text );
				else warnings.delete( slot );
				$( '.warning' ).hidden = ! warnings.size;
				$( '.warning' ).textContent = [ ...warnings.values() ].join( ' · ' );

			},
		};

	}

	// --- the summary ---

	function buildSummary() {

		const dialog = document.createElement( 'dialog' );
		dialog.id = 'ride-summary';
		dialog.setAttribute( 'aria-labelledby', 'ride-summary-title' );
		dialog.innerHTML = `
			<header><h2 id="ride-summary-title">Ride done 🎉</h2><button type="button" class="close" aria-label="Close">&times;</button></header>
			<p class="where"></p>
			<dl class="numbers"></dl>
			<h3>Save it to Strava or Garmin</h3>
			<div class="exports"></div>
			<p class="small how">Strava: on strava.com, the + button, then <a href="https://www.strava.com/upload/select" target="_blank" rel="noopener">Upload activity</a>, and pick the file. Garmin Connect: <a href="https://connect.garmin.com/modern/import-data" target="_blank" rel="noopener">Import data</a>. It's marked as a virtual ride, as Zwift's are.</p>
			<button type="button" class="primary done">Done</button>`;
		dialog.querySelector( '.close' ).addEventListener( 'click', () => dialog.close() );
		dialog.querySelector( '.done' ).addEventListener( 'click', () => dialog.close() );
		dialog.addEventListener( 'keydown', e => e.stopPropagation() );
		document.body.append( dialog );
		return dialog;

	}

	// The ways a finished ride leaves the game. Each is { label, run( ride, file ) }. Only the .FIT file
	// for now; a "Send to Strava" one would sign in with Strava (OAuth, through a Strava API app the
	// Worker holds the secret of) and post the same file to Strava's uploads API from the Worker.
	const exporters = [
		{
			id: 'fit', label: 'Save the .FIT file',
			run( done, bytes, name ) {

				const url = URL.createObjectURL( new Blob( [ bytes ], { type: 'application/vnd.ant.fit' } ) );
				const a = Object.assign( document.createElement( 'a' ), { href: url, download: name } );
				document.body.append( a );
				a.click();
				a.remove();
				setTimeout( () => URL.revokeObjectURL( url ), 60000 );

			},
		},
		{
			// On a phone or iPad, the share sheet: Save to Files, AirDrop, Mail... (where a download may
			// not be offered).
			id: 'share', label: 'Share the .FIT file',
			available: bytes => {

				try {

					return !! navigator.canShare?.( { files: [ new File( [ bytes ], 'ride.fit', { type: 'application/octet-stream' } ) ] } );

				} catch {

					return false;

				}

			},
			run( done, bytes, name ) {

				navigator.share( { files: [ new File( [ bytes ], name, { type: 'application/octet-stream' } ) ], title: 'World Drive ride' } ).catch( () => {} );

			},
		},
	];

	function showSummary( done ) {

		const s = summaryOf( done.totals );
		done.summary = s;
		const row = ( name, value ) => value === null || value === undefined ? '' : `<div><dt>${ name }</dt><dd>${ value }</dd></div>`;
		const n = ( x, digits = 0 ) => Number.isFinite( x ) ? x.toFixed( digits ) : null;
		summarySheet.querySelector( '.numbers' ).innerHTML = [
			row( 'Time', clockOf( s.seconds ) ),
			row( 'Distance', `${ n( s.km, 2 ) } km` ),
			row( 'Climbed', `${ n( s.climb ) } m` ),
			row( 'Avg speed', `${ n( s.avgKmh, 1 ) } km/h` ),
			row( 'Avg power', s.avgWatts !== null ? `${ n( s.avgWatts ) } W` : null ),
			row( 'Normalized power', s.np !== null && s.seconds >= 60 ? `${ n( s.np ) } W` : null ),
			row( 'Max power', `${ n( s.maxWatts ) } W` ),
			row( 'Avg heart rate', s.avgHr !== null ? `${ n( s.avgHr ) } bpm` : null ),
			row( 'Max heart rate', s.maxHr ? `${ n( s.maxHr ) } bpm` : null ),
			row( 'Avg cadence', s.avgCadence !== null ? `${ n( s.avgCadence ) } rpm` : null ),
			row( 'Work', `${ n( s.kj ) } kJ` ),
			row( 'Calories', `~${ n( s.kcal ) } kcal` ),
		].join( '' );
		const first = done.samples.find( p => Number.isFinite( p.lat ) );
		summarySheet.querySelector( '.where' ).textContent = first ? `From ${ first.lat.toFixed( 4 ) }, ${ first.lon.toFixed( 4 ) } on the real map.` : '';
		const bytes = fitOf( { start: done.start, samples: done.samples, summary: s } );
		const name = fitName( done.start );
		summarySheet.querySelector( '.exports' ).replaceChildren( ...exporters.filter( e => ! e.available || e.available( bytes ) ).map( e => {

			const button = Object.assign( document.createElement( 'button' ), { type: 'button', className: `export ${ e.id }`, textContent: e.label } );
			button.addEventListener( 'click', () => {

				stats?.add( 'ride_mode', 'fit' );
				e.run( done, bytes, name );

			} );
			return button;

		} ) );
		// For tests: the last ride's file.
		api.lastFit = bytes;
		api.lastSummary = s;
		summarySheet.showModal();

	}

	const api = {
		open,
		finish,
		pair,
		get riding() {

			return !! ride;

		},
		get sensors() {

			return sensors;

		},
		get ride() {

			return ride;

		},
		lastFit: null,
		lastSummary: null,
	};
	return api;

}

function storedNumber( key, fallback ) {

	try {

		const raw = localStorage.getItem( key );
		const value = Number( raw );
		return raw !== null && raw !== '' && Number.isFinite( value ) && value >= 0 ? value : fallback;

	} catch {

		return fallback;

	}

}

function store( key, value ) {

	try {

		localStorage.setItem( key, String( value ) );

	} catch {

		// Kept for this visit only.

	}

}
