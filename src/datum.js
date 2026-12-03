// The project's datum: the geodetic elevation of its site point (the editor's level 0, what every
// level is reckoned from: an item's up, a pour's bottom, a pipe's invert), so levels can be shown
// and typed as the drawings give them: EL 2.618. One setting for the project, saved with the layout
// as the `datum` extra ({ el }), and set over MCP by create_project's datum or set_datum. No scene, no
// DOM: the editor (datum-setting.js), the MCP server and the tests use the same.
//
// A level is metres above the site point; its EL is the level plus the datum's el. With no datum
// (el null) levels are shown as they always were, above the site point.

// The most a datum can be, either way (m): below the Dead Sea to over Everest, with room.
export const DATUM_RANGE = 9000;

// The datum as kept: { el: number (m, to the millimetre) or null }.
export function normaliseDatum( data ) {

	const value = data && typeof data === 'object' ? data.el : data;
	if ( value === null || value === undefined || value === '' ) return { el: null };
	const n = Number( value );
	return { el: Number.isFinite( n ) && Math.abs( n ) <= DATUM_RANGE ? Math.round( n * 1000 ) / 1000 : null };

}

// As saved with the layout: { el }, or null with none set (nothing saved).
export function saveDatum( datum ) {

	const { el } = normaliseDatum( datum );
	return el === null ? null : { el };

}

// A level's geodetic EL (m), or the level itself with no datum.
export function toElevation( level, el ) {

	return el === null || el === undefined ? level : level + el;

}

// An EL back to a level above the site point.
export function fromElevation( elevation, el ) {

	return el === null || el === undefined ? elevation : elevation - el;

}

// A level as the P panels write it: "EL 2.618" with a datum (to the millimetre), else "1.25" above
// the site point (to the centimetre, as they always have).
export function elevationText( level, el ) {

	if ( el === null || el === undefined ) return clean( level ).toFixed( 2 );
	return `EL ${ clean( level + el ).toFixed( 3 ) }`;

}

// A datum in words: "site point = EL 2.618", or "none".
export function datumText( el ) {

	return el === null || el === undefined ? 'none' : `site point = EL ${ el.toFixed( 3 ) }`;

}

// -0.00 written as 0.00.
const clean = v => Math.abs( v ) < 0.0005 ? 0 : v;
