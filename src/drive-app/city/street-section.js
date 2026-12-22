// What runs along a street, from the left of its line to the right: cars parked at the kerb, lanes, bus lanes, bike lanes. Where a city's own records
// say (street-records.js), place.js works it out for each piece of street and keeps it with its lanes (city.lanes, the seventh of a
// street's), written small; build.js paints it, roadnet.js drives by it and models.js parks by it.
//
// A section: [ { kind, x0, x1 (m right of the middle), way (1 along the line, -1 back) } ... ]. Kinds: 'park', 'lane', 'bus', 'bike', 'gap' (a painted
// buffer).
const LETTERS = { park: 'P', lane: 'L', bus: 'B', bike: 'K', gap: 'G' }, KINDS = Object.fromEntries( Object.entries( LETTERS ).map( ( [ kind, letter ] ) => [ letter, kind ] ) );
const PARK = 2.3, BIKE = 1.6, GAP = 0.9, BUS = 3.2, LEAST = 2.7;

/**
 * How a street `width` m wide is divided.
 * @param line street-records.js's: drives, lanes, parks, busRight...
 * @param along whether the record's line and the street's run the same way
 * @param oneway whether it's driven one way (along its line)
 * @returns written small: a letter, its width in dm and its way for each strip
 */
export function sectionFor( line, width, { along = true, oneway = false } = {} ) {

	const [ right, left ] = along ? [ 'Right', 'Left' ] : [ 'Left', 'Right' ];
	const bus = { r: line[ `bus${ right }` ], l: line[ `bus${ left }` ] }, bike = { r: line[ `bike${ right }` ], l: line[ `bike${ left }` ] };
	// (Cars at both kerbs, or at the one the bus lane isn't at.)
	const park = { r: line.parks > 0 && bus.r !== 1, l: line.parks > 1 && bus.l !== 1 };
	if ( line.parks === 1 && bus.r === 1 && bus.l !== 1 ) park.l = true;
	const sides = {};
	const lay = () => {

		for ( const s of [ 'r', 'l' ] ) {

			const way = oneway || s === 'r' ? 1 : - 1, out = sides[ s ] = [];
			// (From the kerb in: a bike lane the parked cars keep the traffic from runs at the kerb, a painted one outside them.)
			if ( bike[ s ] === 2 ) out.push( [ 'bike', BIKE, way ], [ 'gap', GAP, way ] );
			if ( park[ s ] ) out.push( [ 'park', PARK, way ] );
			if ( bike[ s ] === 1 ) out.push( [ 'bike', BIKE, way ] );
			if ( bus[ s ] ) out.push( [ 'bus', BUS, way ] );

		}

		return width - [ ...sides.r, ...sides.l ].reduce( ( sum, strip ) => sum + strip[ 1 ], 0 );

	};

	// What's left is the lanes'. Where that's under one each way (or one, where it's driven one way), something gives: the cars parked on the left, on the
	// right, the bike lanes, then the bus lanes.
	const least = LEAST * ( oneway ? 1 : ( bus.r ? 0 : 1 ) + ( bus.l ? 0 : 1 ) );
	let room = lay();
	for ( const give of [ () => { park.l = false; }, () => { park.r = false; }, () => { bike.l = bike.r = 0; }, () => { bus.l = bus.r = 0; } ] ) {

		if ( room >= least - 0.05 ) break;
		give();
		room = lay();

	}

	// As many lanes as it's said to have (less the buses' own), none narrower than 2.7 m nor so wide that it'd be two.
	const said = line.lanes - ( bus.r ? 1 : 0 ) - ( bus.l ? 1 : 0 );
	const fit = Math.max( 1, Math.floor( room / LEAST + 0.02 ) );
	let count = Math.min( fit, Math.max( said, Math.ceil( room / 5 ) ) ), back = 0;
	if ( ! oneway ) {

		// (Both ways: as many each way, but for a side whose one lane is the buses'.)
		const both = ! bus.r && ! bus.l || bus.r && bus.l;
		if ( both ) count = Math.max( bus.r ? 0 : Math.min( 2, fit ), count - count % 2 );
		back = both ? count / 2 : bus.r ? Math.max( 1, Math.ceil( count / 2 ) ) : Math.floor( count / 2 );

	}

	const strips = [ ...sides.l ];
	if ( count < 1 ) strips.push( ...room > 0.2 ? [ [ 'gap', room, 1 ] ] : [] );
	else for ( let k = 0; k < count; k ++ ) strips.push( [ 'lane', room / count, k < back ? - 1 : 1 ] );
	strips.push( ...sides.r.reverse() );
	return strips.map( ( [ kind, wide, way ] ) => `${ LETTERS[ kind ] }${ Math.round( wide * 10 ) }${ way < 0 ? '-' : '' }` ).join( ' ' );

}

const read = new Map();
// A street's section, as `city.lanes` keeps it (null: not known).
export function sectionOf( lanes ) {

	const text = lanes?.[ 6 ];
	if ( ! text ) return null;
	let section = read.get( text );
	if ( ! section ) {

		section = [ ...text.matchAll( /([A-Z])(\d+)(-?)/g ) ].map( ( [ , letter, wide, back ] ) => ( { kind: KINDS[ letter ], wide: wide / 10, way: back ? - 1 : 1 } ) );
		let x = - section.reduce( ( sum, strip ) => sum + strip.wide, 0 ) / 2;
		for ( const strip of section ) { strip.x0 = x; strip.x1 = x += strip.wide; }
		read.set( text, section );

	}

	return section;

}

export const middleOf = strip => ( strip.x0 + strip.x1 ) / 2;

/**
 * Its painted lines: [ { paint, off (m left of the middle), on (0 unbroken) } ].
 * @param between 'yellow' or 'white': the colour that keeps the two ways apart
 */
export function linesOf( section, between = 'yellow' ) {

	const out = [], add = ( paint, x, on = 0 ) => out.push( { paint, off: - x, on } );
	const lanes = section.filter( strip => strip.kind === 'lane' ).length, marked = lanes > 2 || section.some( strip => strip.kind === 'bus' || strip.kind === 'bike' );
	for ( let i = 1; i < section.length; i ++ ) {

		const a = section[ i - 1 ], b = section[ i ], x = b.x0;
		if ( a.way !== b.way && a.kind !== 'park' && b.kind !== 'park' ) { add( between, x + 0.13 ); add( between, x - 0.13 ); continue; }
		// (Where parked cars start: only on the streets with lanes to tell them from.)
		if ( a.kind === 'park' || b.kind === 'park' ) { if ( marked ) add( 'white', x ); continue; }
		add( 'white', x, a.kind === 'lane' && b.kind === 'lane' ? 3 : 0 );

	}

	return out;

}

/**
 * What a street's laid with, where the map says (its road_surface): 2 stone setts (Belgian blocks, cobbles),
 * 3 dirt or gravel, 0 asphalt.
 */
export function surfaceOf( { road_surface: said, class: kind } ) {

	if ( ! said || kind === 'motorway' || kind === 'trunk' ) return 0;
	try {

		let stone = 0, loose = 0;
		for ( const { value, between } of JSON.parse( said ) ) {

			const part = between ? between[ 1 ] - between[ 0 ] : 1;
			if ( value === 'paving_stones' ) stone += part;
			else if ( value === 'gravel' || value === 'dirt' || value === 'unpaved' ) loose += part;

		}

		return stone > 0.5 ? 2 : loose > 0.5 ? 3 : 0;

	} catch { return 0; }

}
