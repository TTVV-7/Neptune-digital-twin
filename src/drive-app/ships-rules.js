// The rules for the real ships on the Earth (ships.js, docs/world-drive.md "Real ships"), kept apart
// from three so node's tests can take them: what kind of ship each is, where it is now, and the
// words on its label and the chip.
//
// A ship's row is the Worker's (worker/drive/ships.js's shipsOf): [ mmsi, lat, lon, speed (knots),
// course (degrees), heading (degrees, or null), name, type (AIS ship type, 0-99), length (m, or null),
// beam (m, or null), age (s since heard), destination, moored (0 or 1) ].

// Where the Worker's ships are (degrees: Finland's Digitraffic's reach, worker/drive/ships.js): the
// page only asks while the car's within it.
export const SHIPS_BOX = { south: 57, north: 67, west: 15, east: 32 };
export const inShipsBox = ( lat, lon ) => lat >= SHIPS_BOX.south && lat <= SHIPS_BOX.north && lon >= SHIPS_BOX.west && lon <= SHIPS_BOX.east;

const KNOT = 1852 / 3600;
const METRES_PER_DEGREE = 111320;
const DEG = Math.PI / 180;
// A ship's carried on along its course for this long (s) at most past its last report.
const CARRY = 10 * 60;

// The Baltic's icebreakers, which AIS only calls "other" (type 90): Finland's, Sweden's and
// Estonia's.
const ICEBREAKERS = new Set( [ 'URHO', 'SISU', 'VOIMA', 'OTSO', 'KONTIO', 'POLARIS', 'FENNICA', 'NORDICA', 'ATLE', 'YMER', 'FREJ', 'ODEN', 'IDUN', 'TARMO', 'BOTNICA', 'ALE', 'TOR VIKING', 'BALDER VIKING', 'VIDAR VIKING' ] );

// Each kind: its words, and its usual length and beam (m) for a ship that doesn't say.
const KINDS = {
	passenger: { word: 'Passenger ship', length: 120, beam: 22 },
	ferry: { word: 'Ferry', length: 35, beam: 9 },
	cargo: { word: 'Cargo ship', length: 140, beam: 22 },
	tanker: { word: 'Tanker', length: 150, beam: 25 },
	tug: { word: 'Tug', length: 28, beam: 10 },
	pilot: { word: 'Pilot boat', length: 16, beam: 5 },
	rescue: { word: 'Rescue boat', length: 18, beam: 6 },
	icebreaker: { word: 'Icebreaker', length: 100, beam: 24 },
	fishing: { word: 'Fishing boat', length: 20, beam: 6 },
	sailing: { word: 'Sailing boat', length: 12, beam: 4 },
	pleasure: { word: 'Motor boat', length: 10, beam: 3.5 },
	fast: { word: 'Fast craft', length: 30, beam: 8 },
	navy: { word: 'Navy ship', length: 60, beam: 10 },
	work: { word: 'Work boat', length: 40, beam: 10 },
	other: { word: 'Ship', length: 40, beam: 10 },
};

// What kind of ship a row is: { kind, word, length (m), beam (m) }.
export function shipKind( row ) {

	const type = row[ 7 ] ?? 0;
	const name = String( row[ 6 ] ?? '' ).toUpperCase().trim();
	let kind = 'other';
	if ( ICEBREAKERS.has( name ) ) kind = 'icebreaker';
	else if ( type >= 60 && type <= 69 ) kind = ( row[ 8 ] ?? 0 ) && row[ 8 ] < 60 ? 'ferry' : 'passenger';
	else if ( type >= 70 && type <= 79 ) kind = 'cargo';
	else if ( type >= 80 && type <= 89 ) kind = 'tanker';
	else if ( type >= 40 && type <= 49 ) kind = 'fast';
	else if ( type === 52 || type === 31 || type === 32 || type === 53 ) kind = 'tug';
	else if ( type === 50 ) kind = 'pilot';
	else if ( type === 51 || type === 55 ) kind = 'rescue';
	else if ( type === 30 ) kind = 'fishing';
	else if ( type === 36 ) kind = 'sailing';
	else if ( type === 37 ) kind = 'pleasure';
	else if ( type === 35 ) kind = 'navy';
	else if ( type === 33 || type === 34 || type === 54 || type === 58 || type === 59 ) kind = 'work';
	const spec = KINDS[ kind ];
	const length = row[ 8 ] > 0 ? row[ 8 ] : spec.length;
	// (A beam that doesn't fit its length is a mistyped one.)
	const beam = row[ 9 ] > 0 && row[ 9 ] < length * 0.7 ? row[ 9 ] : Math.min( spec.beam, length * 0.35 );
	return { kind, word: spec.word, length, beam };

}

// Where a ship is `since` s after the answer it came in was heard: { lat, lon, heading (degrees, the
// way its bow points), speed (m/s) }. One under way goes on along its course at its speed (for CARRY
// s at most past its report); one moored or at anchor stays.
export function shipNow( row, since ) {

	const [ , lat, lon, knots, course, heading, , , , , age, , moored ] = row;
	const speed = moored ? 0 : Math.max( 0, knots ) * KNOT;
	const t = Math.min( CARRY, Math.max( 0, since + ( age ?? 0 ) ) );
	const north = speed * t * Math.cos( course * DEG );
	const east = speed * t * Math.sin( course * DEG );
	return {
		lat: lat + north / METRES_PER_DEGREE,
		lon: lon + east / ( METRES_PER_DEGREE * Math.max( 0.01, Math.cos( lat * DEG ) ) ),
		// (A ship that doesn't say which way it points is taken to point where it's going.)
		heading: heading ?? course ?? 0,
		speed,
	};

}

// A ship's name as its label shows it: AIS's capitals in title case ("VIKING XPRS" "Viking XPRS",
// "MSC VIOLETTA II" kept), or its kind's word if it has none.
export function shipName( row ) {

	const name = String( row[ 6 ] ?? '' ).trim().replace( /\s+/g, ' ' );
	if ( ! name ) return shipKind( row ).word;
	return name.split( ' ' ).map( word => {

		// Roman numerals, short letter groups (MSC, M/S) and ones with digits kept as they are.
		if ( /^[IVX]+$/.test( word ) || /\d/.test( word ) || ( word.length <= 3 && ! /^(OF|THE|AND|DE|LA)$/.test( word ) ) || /[/.]/.test( word ) ) return word;
		return word[ 0 ] + word.slice( 1 ).toLowerCase();

	} ).join( ' ' );

}

// The second line of a ship's label: its kind and length ("Passenger ship · 213 m"), and its speed if
// it's under way ("Cargo ship · 180 m · 19 kn").
export function shipDetail( row ) {

	const { word } = shipKind( row );
	const parts = [ word ];
	if ( row[ 8 ] > 0 ) parts.push( `${ Math.round( row[ 8 ] ) } m` );
	if ( ! row[ 12 ] && row[ 3 ] >= 0.5 ) parts.push( `${ Math.round( row[ 3 ] ) } kn` );
	return parts.join( ' · ' );

}

const WAYS = [ 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' ];

// The compass way (N, NE...) from a place to another, both { lat, lon }, and how far (m).
export function shipBearing( from, to ) {

	const north = ( to.lat - from.lat ) * METRES_PER_DEGREE;
	const east = ( to.lon - from.lon ) * METRES_PER_DEGREE * Math.cos( from.lat * DEG );
	const degrees = ( Math.atan2( east, north ) / DEG + 360 ) % 360;
	return { way: WAYS[ Math.round( degrees / 45 ) % 8 ], far: Math.hypot( north, east ) };

}

// The chip: the nearest ship and how many there are near ("🚢 MyStar 2.1 km NE · 9 ships near"),
// or '' with none.
export function shipWords( nearest, count ) {

	if ( ! nearest || ! count ) return '';
	const far = nearest.far < 950 ? `${ Math.max( 10, Math.round( nearest.far / 10 ) * 10 ) } m` : `${ ( nearest.far / 1000 ).toFixed( nearest.far < 9950 ? 1 : 0 ) } km`;
	return `🚢 ${ nearest.name } ${ far } ${ nearest.way }${ count > 1 ? ` · ${ count } ships near` : '' }`;

}
