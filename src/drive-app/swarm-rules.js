// The rules of the globe's crowd of satellites (satellite-swarm.js; docs/world-drive.md, "The night
// sky: satellites and the aurora"): the Worker's packed elements (worker/drive/sky-feeds.js's swarmOf)
// read back, and each orbit set at a time, its mean elements carried on with the Earth's J2 pull, for
// the shader to fly on for the next minute (Kepler's equation). Good to some tens of km against SGP4 a
// couple of days from the elements' epoch: a light where the satellite is, on a globe.

const MU = 398600.4418;
const RE = 6378.137;
const J2 = 1.08262668e-3;
const TAU = Math.PI * 2;
const BYTES = 15;

// The Worker's answer ({ at, count, data }) read back: { count, epoch (ms), n (rad/min), e, i, node,
// perigee, anomaly (rad) as Float64Arrays }, or null.
export function swarmElements( answer ) {

	const { at, count, data } = answer ?? {};
	if ( ! Number.isFinite( at ) || ! Number.isInteger( count ) || count <= 0 || typeof data !== 'string' ) return null;
	let binary;
	try {

		binary = atob( data );

	} catch {

		return null;

	}

	if ( binary.length < count * BYTES ) return null;
	const bytes = new Uint8Array( binary.length );
	for ( let k = 0; k < binary.length; k ++ ) bytes[ k ] = binary.charCodeAt( k );
	const view = new DataView( bytes.buffer );
	const out = { count, epoch: new Float64Array( count ), n: new Float64Array( count ), e: new Float64Array( count ), i: new Float64Array( count ), node: new Float64Array( count ), perigee: new Float64Array( count ), anomaly: new Float64Array( count ) };
	const angle = v => v / 65536 * TAU;
	for ( let k = 0; k < count; k ++ ) {

		const o = k * BYTES;
		out.epoch[ k ] = at + view.getInt16( o, true ) * 60e3;
		out.n[ k ] = ( view.getUint16( o + 2, true ) + view.getUint8( o + 4 ) * 65536 ) / 1e6 * TAU / 1440;
		out.e[ k ] = view.getUint16( o + 5, true ) / 65535;
		out.i[ k ] = view.getUint16( o + 7, true ) / 65535 * Math.PI;
		out.node[ k ] = angle( view.getUint16( o + 9, true ) );
		out.perigee[ k ] = angle( view.getUint16( o + 11, true ) );
		out.anomaly[ k ] = angle( view.getUint16( o + 13, true ) );

	}

	return out;

}

// Satellite k's orbit at `ms`: { a (km), e, M (rad), n (rad/min), p, q (the orbit's plane: towards
// the perigee and 90° on, unit vectors in the inertial frame) }.
export function orbitAt( el, k, ms ) {

	const n = el.n[ k ];
	const e = el.e[ k ];
	const i = el.i[ k ];
	const a = Math.cbrt( MU / ( n / 60 ) ** 2 );
	const p = a * ( 1 - e * e );
	const j = 1.5 * J2 * ( RE / p ) ** 2 * n;
	const cosI = Math.cos( i );
	const dt = ( ms - el.epoch[ k ] ) / 60e3;
	const node = el.node[ k ] - j * cosI * dt;
	const perigee = el.perigee[ k ] + j * ( 2 - 2.5 * Math.sin( i ) ** 2 ) * dt;
	const M = ( ( el.anomaly[ k ] + n * dt ) % TAU + TAU ) % TAU;
	const [ cO, sO, cw, sw, sI ] = [ Math.cos( node ), Math.sin( node ), Math.cos( perigee ), Math.sin( perigee ), Math.sin( i ) ];
	return {
		a, e, M, n,
		p: [ cO * cw - sO * sw * cosI, sO * cw + cO * sw * cosI, sw * sI ],
		q: [ - cO * sw - sO * cw * cosI, - sO * sw + cO * cw * cosI, cw * sI ],
	};

}

// Every orbit set at `ms`, into arrays { p, q (3 a satellite), orbit (4: a, e, M, n) }.
export function swarmBase( el, ms, arrays ) {

	for ( let k = 0; k < el.count; k ++ ) {

		const o = orbitAt( el, k, ms );
		arrays.p.set( o.p, k * 3 );
		arrays.q.set( o.q, k * 3 );
		arrays.orbit.set( [ o.a, o.e, o.M, o.n ], k * 4 );

	}

}

// Where satellite k is `minutes` after its orbit was set `orbit` (as the shader works it out): [ x, y,
// z ] km in the inertial frame.
export function placeOnOrbit( orbit, minutes ) {

	const { a, e, n, p, q } = orbit;
	const M = orbit.M + n * minutes;
	let E = M + e * Math.sin( M );
	for ( let k = 0; k < 5; k ++ ) E -= ( E - e * Math.sin( E ) - M ) / ( 1 - e * Math.cos( E ) );
	const [ x, y ] = [ a * ( Math.cos( E ) - e ), a * Math.sqrt( 1 - e * e ) * Math.sin( E ) ];
	return [ 0, 1, 2 ].map( c => p[ c ] * x + q[ c ] * y );

}

// The legend's count, rounded down to the hundred: "16,900".
export function swarmCount( n ) {

	return ( Math.floor( n / 100 ) * 100 ).toLocaleString( 'en-US' );

}
