// What the Utilities & roads panel (utilities.js) says of a main, a manhole or a street, in words.
// No page, for the tests.

import { feetInches, formatArea, formatLength, formatVolume, isImperial } from '../units.js';
import { CITIES, SYSTEMS } from './utility-shapes.js';
import { CONDITION } from './road-index.js';
import { WATER_COVER, specOf, thickness } from './road-specs.js';

// What the cities' lists have where they don't know.
const NOT_SAID = /^(<blank>|ZZZ|XXX|OTHER)$/;
const MATERIALS = { CI: 'cast iron', DI: 'ductile iron', ST: 'steel', AC: 'asbestos cement', PVC: 'PVC', HDPE: 'HDPE', PE: 'polyethylene', CONC: 'concrete', RC: 'reinforced concrete', VC: 'vitrified clay', CU: 'copper', BR: 'brick', CMP: 'corrugated metal', GI: 'galvanized iron', RPVC: 'rigid PVC', WOOD: 'wood stave', FRP: 'fibreglass', CIPP: 'lined (CIPP)' };

// What a main or a manhole is: { title, rows: [ [ what, value, assumed? ] ] }. level: the scene's level
// 0 above the sea.
export function describe( item, level = null ) {

	const long = m => isImperial() ? feetInches( m, 1 ) : formatLength( m, 1 );
	const feet = ( ...levels ) => isImperial() ? `, ${ levels.map( v => ( v / 0.3048 ).toFixed( 1 ) ).join( ' to ' ) } ft` : '';
	const rows = [];
	if ( item.manhole ) {

		if ( item.el !== null ) rows.push( [ 'Cover level', `${ item.el.toFixed( 2 ) } m${ feet( item.el ) } (as published)` ] );
		rows.push( [ 'Depth', long( item.deep ), ! item.told ], [ 'From', CITIES[ item.by ] ] );
		return { title: item.manhole, rows };

	}

	const kind = SYSTEMS[ item.system ];
	const title = item.name || ( item.duct ? 'Abandoned duct' : item.sewer ? 'Abandoned sewer' : kind.one );
	if ( item.system === 'tunnel' ) return { title, rows: [ [ 'Kind', item.tunnel === 'rail' ? 'rail tunnel' : `${ item.tunnel } tunnel` ], [ 'Depth to its top', long( item.cover ), true ] ] };
	// What the city itself marks as an estimate, by its bit (tiles.py).
	const guessed = bit => ( item.guessed & bit ) ? 'estimated by the city' : false;
	if ( item.mm ) rows.push( [ 'Size', `${ item.mm } mm`, guessed( 4 ) ] );
	else rows.push( [ 'Size', `${ item.assumedMm } mm`, true ] );
	// (Vancouver says what wires are in a duct, its neighbours what the duct's made of.)
	if ( item.mat && ! NOT_SAID.test( item.mat ) ) rows.push( [ ( item.system === 'duct' || item.duct ) && ! item.by ? 'Wires' : 'Material', MATERIALS[ item.mat ] ?? String( item.mat ), guessed( 1 ) ] );
	if ( item.year ) rows.push( [ 'Laid', String( item.year ), guessed( 2 ) ] );
	if ( item.voltage ) rows.push( [ 'Voltage', [ ...new Set( String( item.voltage ).split( ';' ) ) ].map( v => Number( v ) ? `${ Number( v ) / 1000 } kV` : v ).join( ' and ' ) ] );
	if ( item.substance ) rows.push( [ 'Carries', String( item.substance ).replaceAll( '_', ' ' ) ] );
	if ( item.operator ) rows.push( [ 'Operator', item.operator ] );
	if ( item.up !== undefined ) {

		rows.push( [ 'Invert', `${ item.up.toFixed( 2 ) } m to ${ item.down.toFixed( 2 ) } m${ feet( item.up, item.down ) } (as published)`, guessed( 8 ) ] );
		rows.push( [ 'Ground to invert', `${ long( item.deep[ 0 ] ) } to ${ long( item.deep[ 1 ] ) }` ] );

	} else rows.push( [ 'Cover over it', long( item.cover ), true ] );
	if ( item.system === 'water' && WATER_COVER[ item.by ] ) rows.push( [ 'New mains need', `${ long( WATER_COVER[ item.by ][ 0 ] ) } of cover (${ WATER_COVER[ item.by ][ 1 ] })` ] );
	rows.push( [ 'Length', long( item.long ) ] );
	rows.push( [ 'From', item.by === undefined ? 'OpenStreetMap, which has only some' : CITIES[ item.by ] ] );
	return { title, rows };

}

// What a street is, and what its city's standards ask such a one to be built of: { title, rows, builds,
// notes, source }. out: what's been dug out of its pavement on this site (pavement.js).
export function describeRoad( road, out = null ) {

	const long = m => isImperial() ? feetInches( m, 1 ) : formatLength( m, 1 );
	const spec = specOf( road.city, road.key );
	const rows = [ [ 'Class', road.class ], [ 'City', road.cityName ] ];
	if ( road.truck ) rows.push( [ 'Truck route', road.truck === 1 ? 'yes' : 'restricted' ] );
	if ( road.lanes ) rows.push( [ 'Lanes', String( road.lanes ) ] );
	if ( road.width ) rows.push( [ 'Paved width', long( road.width ) ] );
	if ( road.year ) rows.push( [ 'Built', String( road.year ) ] );
	if ( road.pci ) rows.push( [ 'Pavement in 2023', CONDITION[ road.pci ] ] );
	if ( spec?.traffic && ! spec.instead ) rows.push( [ 'Meant for', spec.traffic ] );
	if ( spec?.width && ! spec.instead ) rows.push( [ 'New ones are', spec.width ] );
	const made = { title: road.name || road.class, rows, builds: [], notes: [] };
	if ( ! spec ) {

		made.notes.push( 'No published standard for what a street of this class is built of.' );
		return made;

	}

	const total = layers => isImperial() ? `${ ( thickness( layers ) / 25.4 ).toFixed( 0 ) }″` : `${ thickness( layers ) } mm`;
	if ( spec.instead ) made.notes.push( `${ spec.instead }'s own pavement standard isn't in here yet. This is its neighbour's for the same kind of street, assumed in its place.` );
	made.builds.push( { what: `${ spec.instead ? 'Assumed' : spec.typical ? 'Typical of a new one' : 'Least for a new one' }${ spec.sub ? `, ${ spec.sub }` : '' } (${ total( spec.layers ) })`, layers: spec.layers } );
	for ( const [ what, layers ] of spec.others ?? [] ) made.builds.push( { what: `If ${ what } (${ total( layers ) })`, layers } );
	if ( out?.area > 0.5 ) made.notes.push( `Dug out of it on this site, at the first thickness above: about ${ formatArea( out.area, 0 ) } of pavement, ${ formatVolume( out.asphalt, 1 ) } of asphalt, ${ formatVolume( out.base, 1 ) } of base and ${ formatVolume( out.subbase, 1 ) } of subbase.` );
	if ( spec.note ) made.notes.push( spec.note );
	made.notes.push( 'What the standard asks of new work, not what\'s there: an older street can be thicker, thinner or on concrete. Core it to know.' );
	made.source = spec.document;
	return made;

}
