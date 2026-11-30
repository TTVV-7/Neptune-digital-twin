// The plan view's numbers (plan-view.js): looking straight down, north up, east to the right. The
// view is { east, north, halfHeight }: the ground point in the middle of the screen, in metres east
// and north of the site point, and half the height of the screen in metres on the ground. Grid
// lines, their labels, the scale bar and zooming about the cursor are worked out here, with no
// three.js and no page, so they can be tested in Node.

// Half the view's height on the ground, in metres: from a few metres across to ten kilometres
// (tool default).
export const PLAN_ZOOM = { min: 2, max: 5000 };

// Minor grid lines at least this far apart on screen (px), major lines at least MAJOR_PX apart
// (tool default). Never more than MAX_LINES lines each way.
const MINOR_PX = 12;
const MAJOR_PX = 60;
const MAX_LINES = 400;

// The 1-2-5 step (0.1, 0.2, 0.5, 1, 2, 5, 10...) at least this many metres.
export function niceStep( metres ) {

	if ( ! ( metres > 0 ) ) return 1;
	const power = 10 ** Math.floor( Math.log10( metres ) );
	for ( const f of [ 1, 2, 5, 10 ] ) {

		// A hair under, so a step that is already nice (1000) isn't pushed up by rounding.
		if ( f * power >= metres * ( 1 - 1e-9 ) ) return tidy( f * power );

	}

	return tidy( 10 * power );

}

// The next 1-2-5 step up from one.
function stepUp( step ) {

	return niceStep( step * 1.01 );

}

// The grid's steps at this many metres a pixel: minor lines at least MINOR_PX apart, and major
// ones (the labelled ones) a whole number of minor steps, at least twice as far apart and
// MAJOR_PX on screen: 1 and 5, 2 and 10, 5 and 10, 50 and 200...
export function gridSteps( metresPerPixel ) {

	const minor = niceStep( MINOR_PX * metresPerPixel );
	let major = stepUp( minor );
	while ( ! isMultiple( major, minor ) || major / metresPerPixel < MAJOR_PX ) major = stepUp( major );
	return { minor, major };

}

// The grid lines over the ground in view ({ east0, east1, north0, north1 }, metres east and north
// of the site point), on whole steps from the site point: { east: [ { at, major } ], north: [...] }.
// With more than MAX_LINES minor lines one way, only the major lines; never more than MAX_LINES.
export function gridLines( view, { minor, major } ) {

	const along = ( from, to ) => {

		let step = minor;
		if ( ( to - from ) / step + 1 > MAX_LINES ) step = major;
		const lines = [];
		for ( let k = Math.ceil( from / step - 1e-9 ); k * step <= to + 1e-9 && lines.length < MAX_LINES; k ++ ) {

			const at = tidy( k * step );
			lines.push( { at, major: isMultiple( at, major ) } );

		}

		return lines;

	};
	return { east: along( view.east0, view.east1 ), north: along( view.north0, view.north1 ) };

}

// A grid line's label, as Claude's view_site labels its grid (worker/drive/site-view.js): E+20,
// E-15, E0, N+2.5. axis: 'east' or 'north'.
export function gridLabel( metres, axis ) {

	const value = Number( metres.toFixed( 2 ) ) || 0;
	return `${ axis === 'north' ? 'N' : 'E' }${ value > 0 ? '+' : '' }${ value }`;

}

// The scale bar at this many metres a pixel: a 1-2-5 length whose bar is min to max pixels long,
// or the nearest to that: { metres, pixels, label } ('20 m', '1 km', '50 cm').
export function scaleBar( metresPerPixel, { min = 80, max = 160 } = {} ) {

	const up = niceStep( min * metresPerPixel );
	const down = previousStep( up );
	const off = metres => {

		const pixels = metres / metresPerPixel;
		return pixels < min ? min - pixels : pixels > max ? pixels - max : 0;

	};
	const metres = off( down ) < off( up ) ? down : up;
	return { metres, pixels: metres / metresPerPixel, label: lengthLabel( metres ) };

}

// The 1-2-5 step below one.
function previousStep( step ) {

	const power = 10 ** Math.floor( Math.log10( step ) + 1e-9 );
	const f = Math.round( step / power );
	return tidy( f === 1 ? power / 2 : f === 2 ? power : 2 * power );

}

// A length as the scale bar says it.
export function lengthLabel( metres ) {

	if ( metres >= 1000 ) return `${ tidy( metres / 1000 ) } km`;
	if ( metres < 1 ) return `${ Math.round( metres * 100 ) } cm`;
	return `${ tidy( metres ) } m`;

}

// The ground in view (metres east and north of the site point) for a view and the screen's width
// over its height: left and right are east, top and bottom north.
export function orthoFrame( { east, north, halfHeight, aspect } ) {

	const halfWidth = halfHeight * aspect;
	return { left: east - halfWidth, right: east + halfWidth, top: north + halfHeight, bottom: north - halfHeight };

}

// Zoom by `factor` (under 1 zooms in) about a ground point { east, north }, the one under the
// cursor, which stays there: the new view. The half height is kept within PLAN_ZOOM, and the
// centre moves only as far as the zoom the limit allowed.
export function zoomAbout( { east, north, halfHeight }, { east: pe, north: pn }, factor ) {

	const to = Math.min( PLAN_ZOOM.max, Math.max( PLAN_ZOOM.min, halfHeight * factor ) );
	const applied = to / halfHeight;
	return { east: pe + ( east - pe ) * applied, north: pn + ( north - pn ) * applied, halfHeight: to };

}

// The ground point at a point on screen (-1 to 1 across and up, as three.js's NDC), and back.
export function screenToGround( { east, north, halfHeight }, aspect, ndcX, ndcY ) {

	return { east: east + ndcX * halfHeight * aspect, north: north + ndcY * halfHeight };

}

export function groundToScreen( { east, north, halfHeight }, aspect, pointEast, pointNorth ) {

	return { x: ( pointEast - east ) / ( halfHeight * aspect ), y: ( pointNorth - north ) / halfHeight };

}

function isMultiple( value, step ) {

	const n = value / step;
	return Math.abs( n - Math.round( n ) ) < 1e-6;

}

// Rid of floating point dust: 0.30000000000000004 is 0.3.
function tidy( value ) {

	return Number( value.toPrecision( 12 ) );

}
