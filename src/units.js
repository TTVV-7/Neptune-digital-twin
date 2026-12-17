// Lengths in the units the person works in: metric (metres, the default) or imperial (feet and
// inches, to a sixteenth). Everything is kept in metres; only what's shown and what's typed change.
//
// Typed, either system is understood whichever is shown: "3.5" (metres, or feet in imperial),
// "3500 mm", "350 cm", "3.5 m", "12'", "12' 6\"", "12'-6 1/2\"", "12 ft 6 in", "6.5\"", "1/2\"",
// "12ft", "150 in". A bare number is in the units shown: metres, or feet in imperial.
//
// The choice is the person's (kept in this browser): setUnits, onUnits. Pure apart from that, so the
// Worker can use it too (always metric there).

const STORAGE = 'world-drive-build.units';
export const UNITS = [ 'metric', 'imperial' ];
const INCH = 0.0254;
const FOOT = 0.3048;

let current = 'metric';
const listeners = new Set();
try {

	if ( typeof localStorage !== 'undefined' && localStorage.getItem( STORAGE ) === 'imperial' ) current = 'imperial';

} catch {

	// No storage (the Worker, a private window): metric.

}

export function getUnits() {

	return current;

}

export const isImperial = () => current === 'imperial';

export function setUnits( units ) {

	const next = units === 'imperial' ? 'imperial' : 'metric';
	if ( next === current ) return;
	current = next;
	try {

		localStorage.setItem( STORAGE, current );

	} catch {

		// Not kept: it still changes for now.

	}

	for ( const fn of listeners ) fn( current );

}

// Called with the units whenever they change; returns a function that stops it.
export function onUnits( fn ) {

	listeners.add( fn );
	return () => listeners.delete( fn );

}

// --- shown --------------------------------------------------------------------------------------

// Feet and inches to a 1/denominator of an inch: 12'-6 1/2", 0'-3", -2'-0 1/16".
export function feetInches( metres, denominator = 16 ) {

	if ( ! Number.isFinite( metres ) ) return '';
	const sign = metres < 0 ? '-' : '';
	let parts = Math.round( Math.abs( metres ) / INCH * denominator );
	const feet = Math.floor( parts / ( 12 * denominator ) );
	parts -= feet * 12 * denominator;
	const inches = Math.floor( parts / denominator );
	let num = parts - inches * denominator;
	let den = denominator;
	while ( num && num % 2 === 0 && den % 2 === 0 ) {

		num /= 2;
		den /= 2;

	}

	const fraction = num ? `${ inches ? ' ' : '' }${ num }/${ den }` : '';
	return `${ sign }${ feet }'-${ inches || ! num ? inches : '' }${ fraction }"`;

}

// A length as it's shown, with its unit: "3.500 m", or 11'-5 13/16". places: metric decimals.
export function formatLength( metres, places = 3, units = current ) {

	if ( ! Number.isFinite( metres ) ) return '';
	return units === 'imperial' ? feetInches( metres ) : `${ metres.toFixed( places ) } m`;

}

// A length as a figure on a dimension (no unit in metric: "3.500"; feet and inches in imperial).
export function formatFigure( metres, places = 3, units = current ) {

	if ( ! Number.isFinite( metres ) ) return '';
	return units === 'imperial' ? feetInches( metres ) : metres.toFixed( places );

}

// An area as it's shown: "12.5 m²", or "134.5 ft²".
export function formatArea( squareMetres, places = 1, units = current ) {

	if ( ! Number.isFinite( squareMetres ) ) return '';
	return units === 'imperial' ? `${ ( squareMetres / FOOT / FOOT ).toFixed( places ) } ft²` : `${ squareMetres.toFixed( places ) } m²`;

}

// A volume as it's shown: "3.20 m³", or "4.19 yd³".
export function formatVolume( cubicMetres, places = 2, units = current ) {

	if ( ! Number.isFinite( cubicMetres ) ) return '';
	return units === 'imperial' ? `${ ( cubicMetres / 0.764554857984 ).toFixed( places ) } yd³` : `${ cubicMetres.toFixed( places ) } m³`;

}

// The unit a box takes, for its label: "m" or "ft".
export const lengthUnit = ( units = current ) => units === 'imperial' ? 'ft' : 'm';

// --- typed --------------------------------------------------------------------------------------

const NUMBER = String.raw`(?:\d+\.?\d*|\.\d+)`;
// A number, or a whole and a fraction ("6 1/2", "6-1/2"), or a fraction alone ("1/2").
const AMOUNT = String.raw`(?:${ NUMBER }(?:[\s-]+\d+\/\d+)?|\d+\/\d+)`;

function amount( text ) {

	const t = text.trim();
	const mixed = t.match( /^(\d+(?:\.\d*)?)[\s-]+(\d+)\/(\d+)$/ );
	if ( mixed ) return Number( mixed[ 1 ] ) + Number( mixed[ 2 ] ) / Number( mixed[ 3 ] );
	const fraction = t.match( /^(\d+)\/(\d+)$/ );
	if ( fraction ) return Number( fraction[ 1 ] ) / Number( fraction[ 2 ] );
	return Number( t );

}

// A typed length in metres, or NaN if it isn't one.
export function parseLength( text, units = current ) {

	let t = String( text ?? '' ).trim().toLowerCase().replace( /[’′]/g, '\'' ).replace( /[”″]|''/g, '"' );
	if ( ! t ) return NaN;
	let sign = 1;
	if ( /^[+-]/.test( t ) ) {

		if ( t[ 0 ] === '-' ) sign = - 1;
		t = t.slice( 1 ).trim();

	}

	// 3,500 mm (thousands) or 3,5 (a decimal comma).
	t = /^\d{1,3}(,\d{3})+\s*mm$/.test( t ) ? t.replaceAll( ',', '' ) : t.replace( /(\d),(\d)/, '$1.$2' );
	// Feet and inches: 12' 6", 12'-6 1/2", 12 ft 6 in, 12ft, 6", 6 in, 1/2".
	const imperial = t.match( new RegExp( String.raw`^(?:(${ AMOUNT })\s*(?:'|ft|feet|foot))?\s*-?\s*(?:(${ AMOUNT })\s*(?:"|in|inch|inches))?$` ) );
	if ( imperial && ( imperial[ 1 ] !== undefined || imperial[ 2 ] !== undefined ) ) {

		const feet = imperial[ 1 ] !== undefined ? amount( imperial[ 1 ] ) : 0;
		const inches = imperial[ 2 ] !== undefined ? amount( imperial[ 2 ] ) : 0;
		const value = feet * FOOT + inches * INCH;
		return Number.isFinite( value ) ? sign * Math.round( value * 1e6 ) / 1e6 : NaN;

	}

	const metric = t.match( new RegExp( String.raw`^(${ NUMBER })\s*(mm|cm|m)?$` ) );
	if ( metric ) {

		const value = Number( metric[ 1 ] );
		const scale = metric[ 2 ] === 'mm' ? 0.001 : metric[ 2 ] === 'cm' ? 0.01 : metric[ 2 ] === 'm' ? 1 : units === 'imperial' ? FOOT : 1;
		return sign * Math.round( value * scale * 1e6 ) / 1e6;

	}

	// A bare fraction or mixed number, in the units shown.
	if ( /^\d+(?:\.\d*)?[\s-]+\d+\/\d+$|^\d+\/\d+$/.test( t ) ) return sign * amount( t ) * ( units === 'imperial' ? FOOT : 1 );
	return NaN;

}

// Whether a key can be part of a typed length (while dragging or turning): digits, a point or
// comma, a sign, the feet and inch marks, a fraction's slash, a space, and a unit's letters once
// something's typed.
export function lengthKey( key, typed = '' ) {

	return /^[0-9.,;@ +'"/-]$/.test( key ) || ( !! typed && /^[a-z]$/i.test( key ) && /^[mcftinhoe]$/i.test( key ) );

}
