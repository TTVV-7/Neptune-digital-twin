// The daily courier race's rules, shared by the page (/courier/) and the Worker (worker/drive/courier.js):
// which course a day has, how a ride's line is packed, and whether a run posted could have been ridden.
// The day turns at midnight UTC.
import { COURSES } from './courses.js';

export const STEP = 1 / 60;	// s: the ride's own clock
export const SAMPLE = 15;	// steps between the spots of a ride's line (4 a second)
export const TOP_SPEED = 11;	// m/s: about 40 km/h
export const BOOST_SPEED = 16;	// m/s, for a moment after a close shave
export const FINE = 3;	// s added for each red light ran
export const REACH = 8;	// m: near enough to a drop to hand it over (the whole width of its street)
export const LONGEST = 300;	// s: a ride longer than this isn't kept

export const dayOf = now => new Date( now ).toISOString().slice( 0, 10 );
export const courseOf = day => COURSES[ Math.floor( Date.parse( day ) / 86400000 ) % COURSES.length ];

// A ride's line, [ [ x, y ], … ] in metres, as base64 of 16-bit decimetres.
export function packLine( spots ) {

	const bytes = new Uint8Array( spots.length * 4 ), view = new DataView( bytes.buffer );
	spots.forEach( ( [ x, y ], i ) => { view.setInt16( i * 4, Math.round( x * 10 ) ); view.setInt16( i * 4 + 2, Math.round( y * 10 ) ); } );
	let text = '';
	for ( const byte of bytes ) text += String.fromCharCode( byte );
	return btoa( text );

}

export function unpackLine( packed ) {

	const text = atob( packed ), bytes = Uint8Array.from( text, c => c.charCodeAt( 0 ) ), view = new DataView( bytes.buffer );
	const spots = [];
	for ( let i = 0; i + 4 <= bytes.length; i += 4 ) spots.push( [ view.getInt16( i ) / 10, view.getInt16( i + 2 ) / 10 ] );
	return spots;

}

export const MAX_LINE = Math.ceil( ( LONGEST / ( SAMPLE * STEP ) + 2 ) * 4 / 3 ) * 4;

// Whether { ms (riding and fines), reds, line } is a ride of `course` anyone could have made: it starts at the
// start, never moves faster than a bike, calls at each drop in turn, and is as long as its time says. (The page
// runs in the rider's browser, so a made-up line that keeps to all this still passes.)
export function runOk( course, { ms, reds, line } ) {

	if ( ! course || ! Number.isSafeInteger( ms ) || ! Number.isSafeInteger( reds ) || reds < 0 || reds > 100 ) return false;
	if ( typeof line !== 'string' || line.length > MAX_LINE || ! /^[A-Za-z0-9+/]+=*$/.test( line ) ) return false;
	let spots;
	try { spots = unpackLine( line ); } catch { return false; }
	const ride = ms / 1000 - reds * FINE, every = SAMPLE * STEP;
	if ( ride <= 0 || ride > LONGEST || Math.abs( ( spots.length - 1 ) * every - ride ) > every * 1.5 ) return false;
	const apart = ( a, b ) => Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ] );
	if ( spots.length < 2 || apart( spots[ 0 ], course.start ) > 3 ) return false;
	let next = 0;
	for ( let i = 1; i < spots.length; i ++ ) {

		// (Out wide round a corner covers more ground than the street does.)
		if ( apart( spots[ i - 1 ], spots[ i ] ) > BOOST_SPEED * every + 3 ) return false;
		if ( next < course.drops.length && apart( spots[ i ], course.drops[ next ] ) <= REACH + BOOST_SPEED * every ) next ++;

	}

	return next === course.drops.length && apart( spots[ spots.length - 1 ], course.drops[ next - 1 ] ) <= REACH + BOOST_SPEED * every;

}
