// Ride mode's sensors (ride-mode.js): a heart rate strap, a power meter, a smart trainer, or a cadence
// sensor, paired over Web Bluetooth with the standard Bluetooth SIG services every one of them speaks
// (no maker's own protocol), and a simulated rider for trying it without any.
//
// Web Bluetooth is in Chrome and Edge on computers and Android, and on iPhone and iPad in the Bluefy
// browser (Safari and Chrome on iOS leave it out). Each pairing must come from a tap (the browser's
// rule), so each sensor has its own button.
//
// Every sensor tells its readings to onReading( { watts, hr, cadence, speed } ) (any it measures,
// others left out), and onState( 'connected' | 'reconnecting' | 'lost' ) as its link comes and goes.

// The services and characteristics (Bluetooth SIG assigned numbers).
export const HEART_RATE = 0x180d;
export const HEART_RATE_MEASUREMENT = 0x2a37;
export const CYCLING_POWER = 0x1818;
export const CYCLING_POWER_MEASUREMENT = 0x2a63;
export const FITNESS_MACHINE = 0x1826;
export const INDOOR_BIKE_DATA = 0x2ad2;
export const FTMS_CONTROL_POINT = 0x2ad9;
export const FTMS_FEATURE = 0x2acc;
export const CYCLING_SPEED_CADENCE = 0x1816;
export const CSC_MEASUREMENT = 0x2a5b;

// FTMS control point op codes, and its answer's.
const REQUEST_CONTROL = 0x00;
const START = 0x07;
const SIMULATION = 0x11;

export function bluetoothState() {

	if ( typeof navigator === 'undefined' || ! navigator.bluetooth?.requestDevice ) return 'missing';
	return 'ok';

}

// Which browser to suggest, for the message when there's no Web Bluetooth here: on an iPhone or iPad
// (an iPad says it's a Mac, but has a touch screen), Bluefy; elsewhere Chrome or Edge.
export function isApple( nav = typeof navigator === 'undefined' ? {} : navigator ) {

	const ua = nav.userAgent ?? '';
	return /iPhone|iPad|iPod/.test( ua ) || ( /Macintosh/.test( ua ) && ( nav.maxTouchPoints ?? 0 ) > 1 );

}

// --- the readings, from each characteristic's bytes (DataView) ---

// Heart Rate Measurement: flags, then the rate as a byte or (flag bit 0) two.
export function parseHeartRate( view ) {

	const flags = view.getUint8( 0 );
	const hr = flags & 1 ? view.getUint16( 1, true ) : view.getUint8( 1 );
	return { hr };

}

// Cycling Power Measurement: flags (16 bits), the instantaneous power (signed, W), then optional
// fields in order; the crank revolution data (flag bit 5) gives cadence, from the last reading's
// (`last`, kept by the caller: { revs, time }).
export function parsePower( view, last = null ) {

	const flags = view.getUint16( 0, true );
	const watts = view.getInt16( 2, true );
	let at = 4;
	if ( flags & 0x01 ) at += 1; // pedal power balance
	if ( flags & 0x04 ) at += 2; // accumulated torque
	if ( flags & 0x10 ) at += 6; // wheel revolutions (32 bits) and their last event time
	let crank = null;
	if ( flags & 0x20 && view.byteLength >= at + 4 ) crank = { revs: view.getUint16( at, true ), time: view.getUint16( at + 2, true ) };
	const cadence = crank ? cadenceOf( last, crank, 1024 ) : undefined;
	return { watts, ...cadence !== undefined ? { cadence } : {}, crank };

}

// Cycling Speed and Cadence Measurement: wheel data (flag bit 0) then crank data (bit 1).
export function parseCsc( view, last = null ) {

	const flags = view.getUint8( 0 );
	let at = 1;
	if ( flags & 1 ) at += 6;
	if ( ! ( flags & 2 ) || view.byteLength < at + 4 ) return { crank: null };
	const crank = { revs: view.getUint16( at, true ), time: view.getUint16( at + 2, true ) };
	const cadence = cadenceOf( last, crank, 1024 );
	return { ...cadence !== undefined ? { cadence } : {}, crank };

}

// Revolutions a minute between two crank readings (16-bit counters that wrap), or undefined when
// there's nothing new to go by (the same event again), and 0 once it's stood still a while.
export function cadenceOf( last, now, ticks ) {

	if ( ! last ) return undefined;
	const revs = ( now.revs - last.revs + 0x10000 ) % 0x10000;
	const time = ( now.time - last.time + 0x10000 ) % 0x10000;
	if ( revs === 0 || time === 0 ) return undefined;
	const rpm = revs / ( time / ticks ) * 60;
	return rpm > 250 ? undefined : Math.round( rpm );

}

// Indoor Bike Data (FTMS): flags (16 bits), then each field its flag says is there, in order. Bit 0
// is backwards: 0 means the instantaneous speed IS there.
export function parseIndoorBike( view ) {

	const flags = view.getUint16( 0, true );
	let at = 2;
	const out = {};
	const u16 = () => {

		const v = view.getUint16( at, true );
		at += 2;
		return v;

	};

	if ( ! ( flags & 0x0001 ) ) out.speed = u16() / 100 / 3.6;
	if ( flags & 0x0002 ) at += 2; // average speed
	if ( flags & 0x0004 ) out.cadence = Math.round( u16() / 2 );
	if ( flags & 0x0008 ) at += 2; // average cadence
	if ( flags & 0x0010 ) at += 3; // total distance
	if ( flags & 0x0020 ) at += 2; // resistance level
	if ( flags & 0x0040 ) {

		out.watts = view.getInt16( at, true );
		at += 2;

	}

	if ( flags & 0x0080 ) at += 2; // average power
	if ( flags & 0x0100 ) at += 5; // expended energy
	if ( flags & 0x0200 ) out.hr = view.getUint8( at );
	return out;

}

// Set Indoor Bike Simulation Parameters: wind (0.001 m/s), grade (0.01%), Crr (0.0001), CW (0.01
// kg/m), little-endian.
export function simulationBytes( grade100, { wind = 0, crr = 0.004, cw = 0.51 } = {} ) {

	const bytes = new DataView( new ArrayBuffer( 7 ) );
	bytes.setUint8( 0, SIMULATION );
	bytes.setInt16( 1, Math.round( wind * 1000 ), true );
	bytes.setInt16( 3, Math.max( - 32768, Math.min( 32767, Math.round( grade100 ) ) ), true );
	bytes.setUint8( 5, Math.round( crr * 10000 ) );
	bytes.setUint8( 6, Math.round( cw * 100 ) );
	return bytes.buffer;

}

// --- pairing ---

// kind: 'hr' (a heart rate strap or watch), 'power' (a smart trainer or a power meter: a trainer's
// FTMS is used if it has it, for its readings and for the climb), 'cadence' (a speed/cadence sensor).
// Resolves to the sensor: { kind, name, controllable, setGrade( grade100 ), disconnect() }.
export async function pairSensor( kind, { onReading, onState = () => {} } ) {

	const bluetooth = navigator.bluetooth;
	const filters = kind === 'hr' ? [ { services: [ HEART_RATE ] } ]
		: kind === 'cadence' ? [ { services: [ CYCLING_SPEED_CADENCE ] } ]
			: [ { services: [ FITNESS_MACHINE ] }, { services: [ CYCLING_POWER ] } ];
	const device = await bluetooth.requestDevice( { filters, optionalServices: [ HEART_RATE, CYCLING_POWER, FITNESS_MACHINE, CYCLING_SPEED_CADENCE ] } );
	const sensor = { kind, name: device.name || ( kind === 'hr' ? 'Heart rate' : kind === 'cadence' ? 'Cadence' : 'Power' ), controllable: false, device };
	let control = null;
	let closing = false;
	const heard = new WeakSet();

	async function hook() {

		const server = await device.gatt.connect();
		const services = new Map();
		for ( const uuid of [ HEART_RATE, CYCLING_POWER, FITNESS_MACHINE, CYCLING_SPEED_CADENCE ] ) {

			try {

				services.set( uuid, await server.getPrimaryService( uuid ) );

			} catch {

				// Not on this one.

			}

		}

		control = null;
		sensor.controllable = false;
		if ( kind === 'hr' ) {

			await listen( services.get( HEART_RATE ), HEART_RATE_MEASUREMENT, view => onReading( parseHeartRate( view ) ) );

		} else if ( kind === 'cadence' ) {

			let last = null;
			await listen( services.get( CYCLING_SPEED_CADENCE ), CSC_MEASUREMENT, view => {

				const { cadence, crank } = parseCsc( view, last );
				if ( crank ) last = crank;
				if ( cadence !== undefined ) onReading( { cadence } );

			} );

		} else {

			// Power: a power meter's own service (a crank or pedal meter, or a trainer that has it too)
			// is the truest watts; a trainer's FTMS gives watts and cadence when that's all it has, and
			// takes the climb.
			const ftms = services.get( FITNESS_MACHINE );
			const power = services.get( CYCLING_POWER );
			let last = null;
			if ( power ) {

				await listen( power, CYCLING_POWER_MEASUREMENT, view => {

					const reading = parsePower( view, last );
					if ( reading.crank ) last = reading.crank;
					delete reading.crank;
					onReading( reading );

				} );

			}

			if ( ftms ) {

				if ( ! power ) await listen( ftms, INDOOR_BIKE_DATA, view => onReading( parseIndoorBike( view ) ) ).catch( () => {} );
				try {

					control = await ftms.getCharacteristic( FTMS_CONTROL_POINT );
					// Its answers come as indications, which must be on before it's written to.
					await control.startNotifications();
					await write( control, new Uint8Array( [ REQUEST_CONTROL ] ) );
					await write( control, new Uint8Array( [ START ] ) ).catch( () => {} );
					sensor.controllable = true;

				} catch {

					control = null;

				}

			}

		}

		onState( 'connected' );

	}

	async function listen( service, uuid, fn ) {

		if ( ! service ) throw new Error( 'That sensor has no ' + ( kind === 'hr' ? 'heart rate' : kind === 'cadence' ? 'cadence' : 'power' ) + ' readings.' );
		const characteristic = await service.getCharacteristic( uuid );
		// (Connected again, a browser may hand back the same characteristic: heard once, not twice.)
		if ( ! heard.has( characteristic ) ) {

			heard.add( characteristic );
			characteristic.addEventListener( 'characteristicvaluechanged', e => fn( e.target.value ) );

		}

		await characteristic.startNotifications();

	}

	// Dropped (out of range, a flat battery, the trainer asleep): tried again a few times, then given
	// up on (ride-mode.js says so; the ride carries on with what's left).
	device.addEventListener( 'gattserverdisconnected', async () => {

		if ( closing ) return;
		onState( 'reconnecting' );
		for ( const wait of [ 500, 1500, 3000, 6000, 10000 ] ) {

			await new Promise( resolve => setTimeout( resolve, wait ) );
			if ( closing ) return;
			try {

				await hook();
				return;

			} catch {

				// Again, after a longer wait.

			}

		}

		onState( 'lost' );

	} );

	await hook();

	// Writes are queued: two at once fail ("GATT operation already in progress").
	let writing = Promise.resolve();
	// The climb (hundredths of a percent) and the headwind (m/s, negative behind).
	sensor.setGrade = ( grade100, wind = 0 ) => {

		if ( ! control ) return Promise.resolve( false );
		writing = writing.then( () => write( control, simulationBytes( grade100, { wind } ) ) ).then( () => true, () => false );
		return writing;

	};

	sensor.disconnect = () => {

		closing = true;
		try {

			device.gatt.disconnect();

		} catch {

			// Already gone.

		}

	};

	return sensor;

}

// (Older browsers, an older Bluefy among them, have only writeValue.)
function write( characteristic, data ) {

	return characteristic.writeValueWithResponse ? characteristic.writeValueWithResponse( data ) : characteristic.writeValue( data );

}

// --- the simulated rider ---

// For trying ride mode without a trainer: watts that wander a little round `target` (set from the
// ride's slider), a cadence that goes with them, and a heart rate that follows the effort a minute or
// so behind, as a real one does. It even takes the climb, as a trainer would, leaning on the watts a
// little up a hill. Ticks four times a second.
export function simulatedRider( { onReading, onState = () => {}, target = 200, seed = 1 } ) {

	let random = seed;
	const noise = () => {

		random = ( random * 16807 ) % 2147483647;
		return random / 2147483647 - 0.5;

	};

	let hr = 95;
	let watts = target;
	let grade = 0;
	const sensor = {
		kind: 'sim', name: 'Simulated rider', controllable: true, simulated: true,
		target,
		setGrade( grade100 ) {

			grade = grade100 / 10000;
			return Promise.resolve( true );

		},
		disconnect() {

			clearInterval( timer );

		},
		tick( dt = 0.25 ) {

			// A real rider pushes a bit harder up a climb, and eases off down one.
			const aim = Math.max( 0, sensor.target * ( 1 + clamp( grade, - 0.1, 0.1 ) * 2 ) );
			watts += ( aim - watts ) * Math.min( 1, dt * 2 ) + noise() * aim * 0.08;
			watts = Math.max( 0, watts );
			const cadence = watts < 5 ? 0 : Math.round( 78 + Math.min( 20, watts / 25 ) + noise() * 4 );
			const goal = 60 + Math.min( 120, watts * 0.38 );
			hr += ( goal - hr ) * Math.min( 1, dt / 25 );
			onReading( { watts: Math.round( watts ), cadence, hr: Math.round( hr ) } );

		},
	};
	const timer = setInterval( () => sensor.tick( 0.25 ), 250 );
	onState( 'connected' );
	return sensor;

}

function clamp( x, lo, hi ) {

	return Math.min( hi, Math.max( lo, x ) );

}
