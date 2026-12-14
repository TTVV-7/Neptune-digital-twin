// Real tides (docs/world-drive.md, "Real tides and sea ice"): the sums, apart from fetching and
// drawing them (tides.js), so node can test them (scripts/test-tides.mjs).
//
// The tide anywhere on the sea, from DGFI-TUM's EOT20 global ocean tide model (CC BY 4.0, Hart-Davis
// et al. 2021): each of nine constituents' amplitude and Greenwich phase lag there, kept as
// A cos G and A sin G (mm) in drive/public/tides (scripts/tides/make-tides.py). The water's height
// over its mean at a moment is the sum of f A cos( V + u - G ) over them: V each one's equilibrium
// argument (the Moon's and the Sun's mean longitudes then), f and u its 18.6-year nodal corrections
// (Schureman's, as tide tables use).

export const CONSTITUENTS = [ 'M2', 'S2', 'N2', 'K2', 'K1', 'O1', 'P1', 'Q1', 'M4' ];
export const TILE = 5;
// The model's grid, degrees.
export const STEP = 0.125;
export const PER = Math.round( TILE / STEP );
const NONE = 32767;
// A point whose constituents add up to more than this (mm) is one of the model's few bad ones (up a
// river: the Amazon's mouth, the St. Lawrence by Quebec), left out. The Bay of Fundy's add to ~7 m.
const MOST = 12000;
const sane = point => point.reduce( ( sum, [ a, b ] ) => sum + Math.hypot( a, b ), 0 ) <= MOST;
const RAD = Math.PI / 180;
const DAY = 86400e3;

// The constituents' equilibrium arguments V (degrees) and nodal corrections f, u (degrees) at `ms`
// (ms since 1970, UTC): [ [ V, f, u ] ] in CONSTITUENTS' order.
export function argumentsAt( ms ) {

	// Julian centuries from J2000.0 (UT for TT: a minute's difference moves the Moon 0.5').
	const T = ( ms / DAY + 2440587.5 - 2451545 ) / 36525;
	const s = 218.3164477 + 481267.88123421 * T; // the Moon's mean longitude
	const h = 280.4664567 + 36000.7697489 * T; // the Sun's
	const p = 83.3532465 + 4069.0137287 * T; // the lunar perigee's
	const N = ( 125.04452 - 1934.136261 * T ) * RAD; // the Moon's ascending node
	// Greenwich mean solar time as an angle from the Sun's lower transit (Doodson's T): 180° at midnight.
	const hours = ( ( ms % DAY ) + DAY ) % DAY / 3600e3;
	const t = 15 * hours + 180;
	const [ c1, c2, c3, s1, s2, s3 ] = [ Math.cos( N ), Math.cos( 2 * N ), Math.cos( 3 * N ), Math.sin( N ), Math.sin( 2 * N ), Math.sin( 3 * N ) ];
	const fM2 = 1.0004 - 0.0373 * c1 + 0.0002 * c2;
	const uM2 = - 2.14 * s1;
	const fK1 = 1.006 + 0.115 * c1 - 0.0088 * c2 + 0.0006 * c3;
	const uK1 = - 8.86 * s1 + 0.68 * s2 - 0.07 * s3;
	const fO1 = 1.0089 + 0.1871 * c1 - 0.0147 * c2 + 0.0014 * c3;
	const uO1 = 10.8 * s1 - 1.34 * s2 + 0.19 * s3;
	const fK2 = 1.0241 + 0.2863 * c1 + 0.0083 * c2 - 0.0015 * c3;
	const uK2 = - 17.74 * s1 + 0.68 * s2 - 0.04 * s3;
	return [
		[ 2 * t + 2 * h - 2 * s, fM2, uM2 ], // M2
		[ 2 * t, 1, 0 ], // S2
		[ 2 * t + 2 * h - 3 * s + p, fM2, uM2 ], // N2
		[ 2 * t + 2 * h, fK2, uK2 ], // K2
		[ t + h - 90, fK1, uK1 ], // K1
		[ t + h - 2 * s + 90, fO1, uO1 ], // O1
		[ t - h + 90, 1, 0 ], // P1
		[ t + h - 3 * s + p + 90, fO1, uO1 ], // Q1
		[ 4 * t + 4 * h - 4 * s, fM2 * fM2, 2 * uM2 ], // M4
	];

}

// The tide (m over the water's mean) at `ms` from a point's constituents: [ [ A cos G, A sin G ] ]
// (mm), CONSTITUENTS' order.
export function tideAt( point, ms ) {

	let sum = 0;
	const args = argumentsAt( ms );
	for ( let k = 0; k < CONSTITUENTS.length; k ++ ) {

		const [ V, f, u ] = args[ k ];
		const angle = ( V + u ) * RAD;
		sum += f * ( point[ k ][ 0 ] * Math.cos( angle ) + point[ k ][ 1 ] * Math.sin( angle ) );

	}

	return sum / 1000;

}

// The tide's turns after `ms`: the next high and low water (tideAt's highest and lowest, looked for
// every 6 minutes over the next 26 hours, then pinned to the minute): [ { at, height, high } ].
export function turnsAfter( point, ms, hours = 26 ) {

	const step = 6 * 60e3;
	const turns = [];
	let [ a, b ] = [ tideAt( point, ms ), tideAt( point, ms + step ) ];
	for ( let t = ms + step; t < ms + hours * 3600e3; t += step ) {

		const c = tideAt( point, t + step );
		if ( ( b - a ) * ( c - b ) <= 0 && b !== a ) {

			// Within the two steps round it, to the minute.
			let [ best, height ] = [ t, b ];
			for ( let m = t - step; m <= t + step; m += 60e3 ) {

				const v = tideAt( point, m );
				if ( b > a ? v > height : v < height ) [ best, height ] = [ m, v ];

			}

			turns.push( { at: best, height, high: b > a } );

		}

		[ a, b ] = [ b, c ];

	}

	return turns;

}

// Whether the tide's rising at `ms`.
export function rising( point, ms ) {

	return tideAt( point, ms + 5 * 60e3 ) > tideAt( point, ms );

}

// The tile ( lat, lon ) degrees is in: "row_column" (5° squares, lon -180..180).
export function tileOf( lat, lon ) {

	const east = ( ( lon + 180 ) % 360 + 360 ) % 360 - 180;
	return `${ Math.floor( lat / TILE ) }_${ Math.floor( east / TILE ) }`;

}

// A tile's bytes (make-tides.py's): { south, west, points: Map( row * PER + column => point ) }, or
// null if they aren't one.
export function readTile( name, buffer ) {

	const bytes = new Uint8Array( buffer );
	if ( bytes.length < 4 + PER * PER / 8 || String.fromCharCode( ...bytes.subarray( 0, 4 ) ) !== 'TID1' ) return null;
	const [ row, column ] = name.split( '_' ).map( Number );
	const view = new DataView( buffer instanceof ArrayBuffer ? buffer : bytes.buffer, bytes.byteOffset );
	const points = new Map();
	let at = 4 + PER * PER / 8;
	const n = CONSTITUENTS.length;
	for ( let i = 0; i < PER * PER; i ++ ) {

		if ( ! ( bytes[ 4 + ( i >> 3 ) ] >> ( i & 7 ) & 1 ) ) continue;
		if ( at + n * 4 > bytes.length ) return null;
		const point = [];
		for ( let k = 0; k < n; k ++ ) point.push( [ view.getInt16( at + k * 4, true ), view.getInt16( at + k * 4 + 2, true ) ] );
		if ( sane( point ) ) points.set( i, point );
		at += n * 4;

	}

	return { south: row * TILE, west: column * TILE, points };

}

// The coarse grid's bytes (1°, everywhere at sea): { point( lat, lon ) } or null.
export function readCoarse( buffer ) {

	const bytes = new Uint8Array( buffer );
	const n = CONSTITUENTS.length;
	if ( bytes.length !== 4 + 180 * 360 * n * 4 || String.fromCharCode( ...bytes.subarray( 0, 4 ) ) !== 'TID1' ) return null;
	const view = new DataView( buffer instanceof ArrayBuffer ? buffer : bytes.buffer, bytes.byteOffset );
	const at = ( r, c ) => {

		const o = 4 + ( r * 360 + c ) * n * 4;
		if ( view.getInt16( o, true ) === NONE ) return null;
		const point = Array.from( { length: n }, ( _, k ) => [ view.getInt16( o + k * 4, true ), view.getInt16( o + k * 4 + 2, true ) ] );
		return sane( point ) ? point : null;

	};

	return {

		// The nearest 1° square's with sea, within two squares.
		point( lat, lon ) {

			const r0 = Math.min( 179, Math.max( 0, Math.floor( lat + 90 ) ) );
			const c0 = ( ( Math.floor( lon + 180 ) % 360 ) + 360 ) % 360;
			for ( let d = 0; d <= 2; d ++ ) {

				for ( let dr = - d; dr <= d; dr ++ ) {

					for ( let dc = - d; dc <= d; dc ++ ) {

						if ( Math.max( Math.abs( dr ), Math.abs( dc ) ) !== d ) continue;
						const r = r0 + dr;
						if ( r < 0 || r > 179 ) continue;
						const got = at( r, ( c0 + dc + 360 ) % 360 );
						if ( got ) return got;

					}

				}

			}

			return null;

		},

	};

}

// The nearest of a tile's points to ( lat, lon ), within `reach` grid steps (a coast's water is often
// a step or two off the model's last sea point): its constituents, or null.
export function nearestIn( tile, lat, lon, reach = 6 ) {

	if ( ! tile ) return null;
	const east = ( ( lon + 180 ) % 360 + 360 ) % 360 - 180;
	const r0 = Math.round( ( lat - tile.south ) / STEP );
	const c0 = Math.round( ( east - tile.west ) / STEP );
	let best = null;
	let far = Infinity;
	for ( let dr = - reach; dr <= reach; dr ++ ) {

		for ( let dc = - reach; dc <= reach; dc ++ ) {

			const [ r, c ] = [ r0 + dr, c0 + dc ];
			if ( r < 0 || c < 0 || r >= PER || c >= PER ) continue;
			const point = tile.points.get( r * PER + c );
			const d = dr * dr + ( dc * Math.cos( lat * RAD ) ) ** 2;
			if ( point && d < far ) [ best, far ] = [ point, d ];

		}

	}

	return best;

}

// The chip's words for the tide: "Tide 1.8 m ↑ · high 3:12 PM", from tideAt's height, rising's and
// the next turn (turnsAfter's first), the time as `clock( ms )` has it.
export function tideWords( height, up, turn, clock ) {

	const sign = height >= 0 ? '+' : '−';
	const words = `Tide ${ sign }${ Math.abs( height ).toFixed( 1 ) } m ${ up ? '↑' : '↓' }`;
	return turn ? `${ words } · ${ turn.high ? 'high' : 'low' } ${ clock( turn.at ) }` : words;

}
