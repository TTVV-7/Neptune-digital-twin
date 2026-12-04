// What the Measure tool (measure-tool.js) reads out, as plain numbers: a distance between two
// points, a path's running length, an area clicked round, and how far a point is off a line. Points
// are [ east, north, up ] metres from the site point (up null, or left out, on the ground). No
// three.js, so Node tests can import it.

import { ERRORS } from './polygon-edit.js';
import { MIN_POINTS, isSimple, perimeter, polygonArea } from './polygon.js';
import { PRECISION, formatLength } from './markup-design.js';
import { elevationText } from './datum.js';

const DEG = Math.PI / 180;
const upOf = p => typeof p[ 2 ] === 'number' && Number.isFinite( p[ 2 ] ) ? p[ 2 ] : null;
const plan = ( a, b ) => Math.hypot( b[ 0 ] - a[ 0 ], b[ 1 ] - a[ 1 ] );

// A bearing (degrees clockwise from north) as a surveyor writes it: N or S, the angle off north or
// south in degrees and minutes, then E or W (N 36°52′ E).
export function quadrantBearing( bearing ) {

	const b = ( ( bearing % 360 ) + 360 ) % 360;
	const [ from, angle, to ] = b <= 90 ? [ 'N', b, 'E' ] : b < 180 ? [ 'S', 180 - b, 'E' ] : b < 270 ? [ 'S', b - 180, 'W' ] : [ 'N', 360 - b, 'W' ];
	const minutes = Math.round( angle * 60 );
	return `${ from } ${ Math.floor( minutes / 60 ) }°${ String( minutes % 60 ).padStart( 2, '0' ) }′ ${ to }`;

}

// From a to b: { type: 'distance', plan, slope, de, dn, dup, bearing, quadrant, grade }. The
// distance on plan and on the slope (m), how far east, north and up (dup null without heights),
// the bearing (degrees clockwise from north) and the grade (% up over the distance on plan; null
// without heights or with no distance on plan).
export function distanceReading( a, b ) {

	const de = b[ 0 ] - a[ 0 ];
	const dn = b[ 1 ] - a[ 1 ];
	const ua = upOf( a ), ub = upOf( b );
	const dup = ua !== null && ub !== null ? ub - ua : null;
	const flat = Math.hypot( de, dn );
	const bearing = ( Math.atan2( de, dn ) / DEG + 360 ) % 360;
	return {
		type: 'distance',
		plan: flat,
		slope: Math.hypot( flat, dup ?? 0 ),
		de,
		dn,
		dup,
		bearing,
		quadrant: quadrantBearing( bearing ),
		grade: dup !== null && flat > 1e-9 ? dup / flat * 100 : null,
	};

}

// From a to b seen in an elevation (the view cube's, plan-view.js), `right` the way across the
// screen ([ east, north, 0 ]): { type: 'height', dup, across, slope, angle, grade, levels }. How far
// up (m, negative down), how far across the view (m, square to the way it looks: what's seen of
// the distance on plan), the distance on the slope between them as seen, its angle above level
// (degrees) and its grade (%, null straight up), and the two levels (m above the site point).
export function heightReading( a, b, right ) {

	const ua = upOf( a ) ?? 0, ub = upOf( b ) ?? 0;
	const dup = ub - ua;
	const across = ( b[ 0 ] - a[ 0 ] ) * right[ 0 ] + ( b[ 1 ] - a[ 1 ] ) * right[ 1 ];
	const flat = Math.abs( across );
	return {
		type: 'height',
		dup,
		across,
		slope: Math.hypot( flat, dup ),
		angle: Math.atan2( Math.abs( dup ), flat ) / DEG,
		grade: flat > 1e-9 ? dup / flat * 100 : null,
		levels: [ ua, ub ],
	};

}

// Two levels as the P panels write them (EL with a datum: datum.js), from the first to the second.
export function levelsText( levels, el = null ) {

	return `Levels ${ levels.map( v => elevationText( v, el ) ).join( ' → ' ) }`;

}

// Along points in turn: { type: 'path', total, segments } (m on plan).
export function pathReading( points ) {

	const segments = [];
	for ( let i = 1; i < points.length; i ++ ) segments.push( plan( points[ i - 1 ], points[ i ] ) );
	return { type: 'path', total: segments.reduce( ( sum, s ) => sum + s, 0 ), segments };

}

// Round points (the last joining the first): { type: 'area', area (m²), perimeter (m), error }, the
// error (as an outline's: polygon-edit.js) when there are too few points or the sides cross.
export function areaReading( points ) {

	const flat = points.map( p => [ p[ 0 ], p[ 1 ] ] );
	if ( flat.length < MIN_POINTS ) return { type: 'area', area: 0, perimeter: 0, error: ERRORS.few };
	if ( ! isSimple( flat ) ) return { type: 'area', area: 0, perimeter: 0, error: ERRORS.cross };
	return { type: 'area', area: polygonArea( flat ), perimeter: perimeter( flat ), error: null };

}

// How far p is off the line through a and b: { type: 'offset', distance (m, square to the line),
// side ('left' or 'right' looking from a to b), foot (where the square from p meets the line),
// along (m from a to the foot, negative behind a), length (m from a to b) }.
export function offsetReading( a, b, p ) {

	const dx = b[ 0 ] - a[ 0 ], dy = b[ 1 ] - a[ 1 ];
	const length = Math.hypot( dx, dy ) || 1;
	const ux = dx / length, uy = dy / length;
	const along = ( p[ 0 ] - a[ 0 ] ) * ux + ( p[ 1 ] - a[ 1 ] ) * uy;
	const left = ( p[ 1 ] - a[ 1 ] ) * ux - ( p[ 0 ] - a[ 0 ] ) * uy;
	return { type: 'offset', distance: Math.abs( left ), side: left >= 0 ? 'left' : 'right', foot: [ a[ 0 ] + ux * along, a[ 1 ] + uy * along ], along, length: Math.hypot( dx, dy ) };

}

// The lines the card shows (and Copy copies), lengths to `precision` metres; levels as EL with a
// datum (el, datum.js).
export function readingText( reading, precision = PRECISION, el = null ) {

	const m = v => formatLength( v, precision );
	const places = Math.max( 0, Math.round( - Math.log10( precision ) ) );
	if ( reading.type === 'height' ) {

		// Heights to the millimetre at least, as levels are.
		const mm = v => formatLength( v, Math.min( precision, 0.001 ) );
		const r = reading;
		return [
			`Height ${ mm( Math.abs( r.dup ) ) } ${ r.dup >= 0 ? 'up' : 'down' }`,
			`Across ${ mm( Math.abs( r.across ) ) } · on the slope ${ mm( r.slope ) }`,
			r.grade === null ? 'Straight up (90.0°)' : `Slope ${ r.angle.toFixed( 1 ) }° · grade ${ r.grade.toFixed( 1 ) } %`,
			levelsText( r.levels, el ),
		];

	}

	if ( reading.type === 'distance' ) {

		const r = reading;
		const lines = [ `Distance ${ m( r.plan ) } on plan`, `Δ east ${ m( r.de ) } · Δ north ${ m( r.dn ) }`, `Bearing ${ r.bearing.toFixed( 1 ) }° (${ r.quadrant })` ];
		if ( r.dup !== null ) lines.push( `Slope ${ m( r.slope ) } · Δ up ${ m( r.dup ) }` );
		if ( r.grade !== null ) lines.push( `Grade ${ r.grade.toFixed( 1 ) } %` );
		return lines;

	}

	if ( reading.type === 'path' ) {

		const count = reading.segments.length;
		return [ `Total ${ m( reading.total ) } on plan`, `${ count } segment${ count === 1 ? '' : 's' }: ${ reading.segments.map( s => s.toFixed( places ) ).join( ' + ' ) } m` ];

	}

	if ( reading.type === 'area' ) {

		if ( reading.error ) return [ reading.error ];
		return [ `Area ${ reading.area.toFixed( places ) } m²`, `Perimeter ${ m( reading.perimeter ) }` ];

	}

	// Where the square from the point meets the line: between its ends, or past one.
	const { along, length } = reading;
	const foot = along < 0 ? `Its foot ${ m( - along ) } past one end` : along > length ? `Its foot ${ m( along - length ) } past one end` : `Its foot ${ m( along ) } from one end, ${ m( length - along ) } from the other`;
	return [ `Offset ${ m( reading.distance ) } square to the line`, foot ];

}
