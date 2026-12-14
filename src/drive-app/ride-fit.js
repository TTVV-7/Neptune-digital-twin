// A ride (ride-mode.js) as a .FIT activity file, Garmin's format, which Strava, Garmin Connect,
// TrainingPeaks, intervals.icu and the rest all take as an upload: the route ridden on the real map
// (GPS points), with the height, power, heart rate, cadence, speed and distance each second, and a lap,
// session and activity summing it up. Marked as a virtual ride (sport cycling, sub-sport
// virtual_activity), as Zwift's are, so Strava files it as a Virtual Ride and not an outdoor one.
//
// Written by hand to the FIT protocol (little-endian definition and data messages between a 14-byte
// header and a CRC), as it's small: no SDK in the page.
//
// fitOf( { start, samples, summary } ): start (ms since 1970), samples [ { t (ms), lat, lon, alt (m),
// hr, cadence, watts, metres (ridden so far), speed (m/s) } ] a second or so apart, summary as
// ride-rules.js's summaryOf. Returns a Uint8Array.
//
// (A direct "Send to Strava" would post these same bytes to Strava's upload API from the Worker, once
// there's a Strava API app to sign in with: see ride-mode.js's `exporters`.)

// FIT's clock starts at 1989-12-31T00:00:00Z.
const FIT_EPOCH = 631065600;
const PROFILE_VERSION = 2132;

// Base types: [ id, bytes, the "no value" it's sent as ].
const T = {
	enum: [ 0x00, 1, 0xff ],
	uint8: [ 0x02, 1, 0xff ],
	sint16: [ 0x83, 2, 0x7fff ],
	uint16: [ 0x84, 2, 0xffff ],
	sint32: [ 0x85, 4, 0x7fffffff ],
	uint32: [ 0x86, 4, 0xffffffff ],
	uint32z: [ 0x8c, 4, 0 ],
};

// The messages used: global number and fields [ number, type ].
const MESSAGES = {
	fileId: { global: 0, fields: { type: [ 0, 'enum' ], manufacturer: [ 1, 'uint16' ], product: [ 2, 'uint16' ], serial: [ 3, 'uint32z' ], created: [ 4, 'uint32' ] } },
	event: { global: 21, fields: { timestamp: [ 253, 'uint32' ], event: [ 0, 'enum' ], eventType: [ 1, 'enum' ] } },
	record: { global: 20, fields: { timestamp: [ 253, 'uint32' ], lat: [ 0, 'sint32' ], lon: [ 1, 'sint32' ], altitude: [ 2, 'uint16' ], hr: [ 3, 'uint8' ], cadence: [ 4, 'uint8' ], distance: [ 5, 'uint32' ], speed: [ 6, 'uint16' ], power: [ 7, 'uint16' ] } },
	lap: { global: 19, fields: {
		timestamp: [ 253, 'uint32' ], event: [ 0, 'enum' ], eventType: [ 1, 'enum' ], start: [ 2, 'uint32' ], startLat: [ 3, 'sint32' ], startLon: [ 4, 'sint32' ], endLat: [ 5, 'sint32' ], endLon: [ 6, 'sint32' ],
		elapsed: [ 7, 'uint32' ], timer: [ 8, 'uint32' ], distance: [ 9, 'uint32' ], calories: [ 11, 'uint16' ], avgSpeed: [ 13, 'uint16' ], maxSpeed: [ 14, 'uint16' ],
		avgHr: [ 15, 'uint8' ], maxHr: [ 16, 'uint8' ], avgCadence: [ 17, 'uint8' ], avgPower: [ 19, 'uint16' ], maxPower: [ 20, 'uint16' ], ascent: [ 21, 'uint16' ], sport: [ 25, 'enum' ], subSport: [ 39, 'enum' ],
	} },
	session: { global: 18, fields: {
		timestamp: [ 253, 'uint32' ], event: [ 0, 'enum' ], eventType: [ 1, 'enum' ], start: [ 2, 'uint32' ], startLat: [ 3, 'sint32' ], startLon: [ 4, 'sint32' ], sport: [ 5, 'enum' ], subSport: [ 6, 'enum' ],
		elapsed: [ 7, 'uint32' ], timer: [ 8, 'uint32' ], distance: [ 9, 'uint32' ], calories: [ 11, 'uint16' ], avgSpeed: [ 14, 'uint16' ], maxSpeed: [ 15, 'uint16' ],
		avgHr: [ 16, 'uint8' ], maxHr: [ 17, 'uint8' ], avgCadence: [ 18, 'uint8' ], avgPower: [ 20, 'uint16' ], maxPower: [ 21, 'uint16' ], ascent: [ 22, 'uint16' ],
		firstLap: [ 25, 'uint16' ], laps: [ 26, 'uint16' ], np: [ 34, 'uint16' ],
	} },
	activity: { global: 34, fields: { timestamp: [ 253, 'uint32' ], timer: [ 0, 'uint32' ], sessions: [ 1, 'uint16' ], type: [ 2, 'enum' ], event: [ 3, 'enum' ], eventType: [ 4, 'enum' ], local: [ 5, 'uint32' ] } },
};

// Enum values.
const FILE_ACTIVITY = 4;
const DEVELOPMENT = 255;
const CYCLING = 2;
const VIRTUAL_ACTIVITY = 58;
const EV = { timer: 0, session: 8, lap: 9, activity: 26 };
const EV_TYPE = { start: 0, stop: 1, stopAll: 4 };

const fitTime = ms => Math.round( ms / 1000 ) - FIT_EPOCH;
const semicircles = deg => Number.isFinite( deg ) ? Math.round( deg * 2 ** 31 / 180 ) : null;
const scaled = ( x, scale, offset = 0 ) => Number.isFinite( x ) ? Math.round( ( x + offset ) * scale ) : null;
const whole = x => Number.isFinite( x ) && x > 0 ? Math.round( x ) : null;

export function fitOf( { start, samples, summary } ) {

	const out = new Writer();
	const locals = new Map();
	const put = ( name, values ) => {

		const message = MESSAGES[ name ];
		if ( ! locals.has( name ) ) {

			// Each kind of message gets its own local number, defined once before its first one.
			const local = locals.size;
			locals.set( name, local );
			const fields = Object.values( message.fields );
			out.u8( 0x40 | local );
			out.u8( 0 );
			out.u8( 0 );
			out.u16( message.global );
			out.u8( fields.length );
			for ( const [ number, type ] of fields ) {

				out.u8( number );
				out.u8( T[ type ][ 1 ] );
				out.u8( T[ type ][ 0 ] );

			}

		}

		out.u8( locals.get( name ) );
		for ( const [ key, [ , type ] ] of Object.entries( message.fields ) ) out.value( type, values[ key ] );

	};

	const first = samples[ 0 ] ?? { t: start };
	const last = samples[ samples.length - 1 ] ?? first;
	const end = Math.max( start, last.t );
	const elapsed = ( end - start ) / 1000;
	const timer = summary?.seconds ?? elapsed;
	const startedLat = samples.find( s => Number.isFinite( s.lat ) );

	put( 'fileId', { type: FILE_ACTIVITY, manufacturer: DEVELOPMENT, product: 1, serial: ( start / 1000 ) >>> 0 || 1, created: fitTime( start ) } );
	put( 'event', { timestamp: fitTime( start ), event: EV.timer, eventType: EV_TYPE.start } );
	for ( const s of samples ) {

		put( 'record', {
			timestamp: fitTime( s.t ), lat: semicircles( s.lat ), lon: semicircles( s.lon ),
			// Altitude: metres, scale 5 offset 500.
			altitude: Number.isFinite( s.alt ) ? Math.min( 0xfffe, Math.max( 0, scaled( s.alt, 5, 500 ) ) ) : null,
			hr: whole( s.hr ), cadence: Number.isFinite( s.cadence ) ? Math.round( s.cadence ) : null,
			distance: scaled( s.metres, 100 ), speed: scaled( s.speed, 1000 ), power: Number.isFinite( s.watts ) ? Math.max( 0, Math.round( s.watts ) ) : null,
		} );

	}

	put( 'event', { timestamp: fitTime( end ), event: EV.timer, eventType: EV_TYPE.stopAll } );
	const totals = {
		start: fitTime( start ), startLat: semicircles( startedLat?.lat ), startLon: semicircles( startedLat?.lon ), sport: CYCLING, subSport: VIRTUAL_ACTIVITY,
		elapsed: scaled( elapsed, 1000 ), timer: scaled( timer, 1000 ), distance: scaled( ( summary?.km ?? ( last.metres ?? 0 ) / 1000 ) * 1000, 100 ),
		calories: whole( summary?.kcal ), avgSpeed: scaled( ( summary?.avgKmh ?? 0 ) / 3.6, 1000 ), maxSpeed: scaled( ( summary?.maxKmh ?? 0 ) / 3.6, 1000 ),
		avgHr: whole( summary?.avgHr ), maxHr: whole( summary?.maxHr ), avgCadence: whole( summary?.avgCadence ),
		avgPower: whole( summary?.avgWatts ), maxPower: whole( summary?.maxWatts ), ascent: Number.isFinite( summary?.climb ) ? Math.round( summary.climb ) : null,
	};
	put( 'lap', { ...totals, timestamp: fitTime( end ), event: EV.lap, eventType: EV_TYPE.stop, endLat: semicircles( last.lat ), endLon: semicircles( last.lon ) } );
	put( 'session', { ...totals, timestamp: fitTime( end ), event: EV.session, eventType: EV_TYPE.stop, firstLap: 0, laps: 1, np: whole( summary?.np ) } );
	// The local time's offset from UTC, as the activity's local timestamp.
	const offset = - new Date( end ).getTimezoneOffset() * 60;
	put( 'activity', { timestamp: fitTime( end ), timer: scaled( timer, 1000 ), sessions: 1, type: 0, event: EV.activity, eventType: EV_TYPE.stop, local: fitTime( end ) + offset } );

	const data = out.bytes();
	const file = new Uint8Array( 14 + data.length + 2 );
	const view = new DataView( file.buffer );
	view.setUint8( 0, 14 );
	view.setUint8( 1, 0x20 );
	view.setUint16( 2, PROFILE_VERSION, true );
	view.setUint32( 4, data.length, true );
	file.set( [ 0x2e, 0x46, 0x49, 0x54 ], 8 );
	view.setUint16( 12, crcOf( file.subarray( 0, 12 ) ), true );
	file.set( data, 14 );
	view.setUint16( 14 + data.length, crcOf( file.subarray( 0, 14 + data.length ) ), true );
	return file;

}

// The file's name: world-drive-ride-2026-12-13-1745.fit.
export function fitName( start ) {

	const d = new Date( start );
	const pad = n => String( n ).padStart( 2, '0' );
	return `world-drive-ride-${ d.getFullYear() }-${ pad( d.getMonth() + 1 ) }-${ pad( d.getDate() ) }-${ pad( d.getHours() ) }${ pad( d.getMinutes() ) }.fit`;

}

// FIT's CRC-16.
const CRC_TABLE = [ 0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400 ];
export function crcOf( bytes ) {

	let crc = 0;
	for ( const byte of bytes ) {

		let tmp = CRC_TABLE[ crc & 0xf ];
		crc = ( crc >> 4 ) & 0x0fff;
		crc = crc ^ tmp ^ CRC_TABLE[ byte & 0xf ];
		tmp = CRC_TABLE[ crc & 0xf ];
		crc = ( crc >> 4 ) & 0x0fff;
		crc = crc ^ tmp ^ CRC_TABLE[ ( byte >> 4 ) & 0xf ];

	}

	return crc;

}

class Writer {

	constructor() {

		this.buffer = new DataView( new ArrayBuffer( 4096 ) );
		this.length = 0;

	}

	room( n ) {

		if ( this.length + n <= this.buffer.byteLength ) return;
		const bigger = new DataView( new ArrayBuffer( Math.max( this.buffer.byteLength * 2, this.length + n ) ) );
		new Uint8Array( bigger.buffer ).set( new Uint8Array( this.buffer.buffer, 0, this.length ) );
		this.buffer = bigger;

	}

	u8( v ) {

		this.room( 1 );
		this.buffer.setUint8( this.length ++, v );

	}

	u16( v ) {

		this.room( 2 );
		this.buffer.setUint16( this.length, v, true );
		this.length += 2;

	}

	// A field's value, or its type's "no value" when there's none (null, NaN, out of range).
	value( type, v ) {

		const [ , size, none ] = T[ type ];
		this.room( size );
		const signed = type.startsWith( 'sint' );
		const most = signed ? 2 ** ( size * 8 - 1 ) - 1 : 2 ** ( size * 8 ) - 1;
		const least = signed ? - most : 0;
		const ok = Number.isFinite( v ) && v >= least && v <= most && v !== none;
		const x = ok ? Math.round( v ) : none;
		const at = this.length;
		if ( size === 1 ) this.buffer.setUint8( at, x );
		else if ( size === 2 ) signed ? this.buffer.setInt16( at, x, true ) : this.buffer.setUint16( at, x, true );
		else signed ? this.buffer.setInt32( at, x, true ) : this.buffer.setUint32( at, x, true );
		this.length += size;

	}

	bytes() {

		return new Uint8Array( this.buffer.buffer.slice( 0, this.length ) );

	}

}
