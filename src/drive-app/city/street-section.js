// What runs along a street, from the left of its line to the right: cars parked at the kerb, lanes, bus lanes, bike lanes. Where a city's own records
// say (street-records.js), place.js works it out for each piece of street and keeps it with its lanes (city.lanes, the seventh of a
// street's), written small; build.js paints it, roadnet.js drives by it and models.js parks by it.
//
// A section: [ { kind, x0, x1 (m right of the middle), way (1 along the line, -1 back) } ... ]. Kinds: 'park', 'lane', 'bus', 'bike', 'gap' (a painted
// buffer).
// (`swing`: a lane whose way's changed with the traffic, over a bridge. It's read back as a 'lane' with `swing`.)
// (`track`: a bike lane ridden both ways. It's read back as a 'bike' with `both`.)
const LETTERS = { park: 'P', lane: 'L', bus: 'B', bike: 'K', gap: 'G', track: 'T', swing: 'S' }, KINDS = { ...Object.fromEntries( Object.entries( LETTERS ).map( ( [ kind, letter ] ) => [ letter, kind ] ) ), T: 'bike', S: 'lane' };
const PARK = 2.3, BIKE = 1.6, TRACK = 2.6, GAP = 0.9, BUS = 3.2, LEAST = 2.7;
// A bus lane that's the one nearest the middle of the street (else it's at the kerb, or outside the cars parked there).
const MIDDLE = 3;

/**
 * How a street `width` m wide is divided.
 * @param line street-records.js's: drives, lanes, parks, busRight...
 * @param along whether the record's line and the street's run the same way
 * @param oneway whether it's driven one way (along its line)
 * @param hand 1 where they drive on the right, -1 on the left
 * @returns written small: a letter, its width in dm and its way for each strip
 */
export function sectionFor( line, width, { along = true, oneway = false, hand = 1 } = {} ) {

	const [ right, left ] = along ? [ 'Right', 'Left' ] : [ 'Left', 'Right' ];
	const bus = { r: line[ `bus${ right }` ], l: line[ `bus${ left }` ] }, bike = { r: line[ `bike${ right }` ], l: line[ `bike${ left }` ] };
	// (Cars at both kerbs, or at the one the bus lane isn't at.)
	const park = { r: line.parks > 0 && bus.r !== 1, l: line.parks > 1 && bus.l !== 1 };
	if ( line.parks === 1 && bus.r === 1 && bus.l !== 1 ) park.l = true;
	// (Where it's said which side: lane-records.js.)
	if ( line.parkRight !== undefined ) { park.r = !! line[ `park${ right }` ] && bus.r !== 1; park.l = !! line[ `park${ left }` ] && bus.l !== 1; }
	// (On a one-way street, the bikes that ride against its traffic: on the far side, if there's a lane there.)
	const ahead = hand > 0 ? 'r' : 'l', far = hand > 0 ? 'l' : 'r', counter = line.against === 1 && oneway ? bike[ far ] ? far : ahead : null;
	const sides = {};
	const lay = () => {

		for ( const s of [ 'r', 'l' ] ) {

			const way = oneway || s === ahead ? 1 : - 1, out = sides[ s ] = [], ride = counter === s ? - 1 : way;
			// (From the kerb in: a bike lane the parked cars keep the traffic from runs at the kerb, a painted one outside them.)
			if ( bike[ s ] === 2 ) out.push( line.against === 2 ? [ 'track', TRACK, way ] : [ 'bike', BIKE, ride ], [ 'gap', GAP, ride ] );
			if ( park[ s ] ) out.push( [ 'park', PARK, way ] );
			if ( bike[ s ] === 1 ) out.push( [ 'bike', BIKE, ride ] );
			if ( bus[ s ] && ( bus[ s ] !== MIDDLE || oneway ) ) out.push( [ 'bus', BUS, way ] );

		}

		// (Those down the middle, from the left.)
		sides.middle = oneway ? [] : [ 'l', 'r' ].filter( s => bus[ s ] === MIDDLE ).map( s => [ 'bus', BUS, s === ahead ? 1 : - 1 ] );
		return width - [ ...sides.r, ...sides.l, ...sides.middle ].reduce( ( sum, strip ) => sum + strip[ 1 ], 0 );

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
		back = both ? count / 2 : bus[ ahead ] ? Math.max( 1, Math.ceil( count / 2 ) ) : Math.floor( count / 2 );

	}

	const strips = [ ...sides.l ], onLeft = hand > 0 ? back : count - back;
	if ( count < 1 ) strips.push( ...sides.middle, ...room > 0.2 ? [ [ 'gap', room, 1 ] ] : [] );
	else for ( let k = 0; k <= count; k ++ ) {

		if ( k === onLeft ) strips.push( ...sides.middle );
		if ( k < count ) strips.push( [ 'lane', room / count, ( k < onLeft ) === ( hand > 0 ) && ! oneway ? - 1 : 1 ] );

	}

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

		section = [ ...text.matchAll( /([A-Z])(\d+)(-?)/g ) ].map( ( [ , letter, wide, back ] ) => ( { kind: KINDS[ letter ], wide: wide / 10, way: back ? - 1 : 1, ...letter === 'T' && { both: true }, ...letter === 'S' && { swing: true } } ) );
		let x = - section.reduce( ( sum, strip ) => sum + strip.wide, 0 ) / 2;
		for ( const strip of section ) { strip.x0 = x; strip.x1 = x += strip.wide; }
		read.set( text, section );

	}

	return section;

}

export const middleOf = strip => ( strip.x0 + strip.x1 ) / 2;

/**
 * How wide a street that has such lanes is, from what's usual for its kind: with room for them beside its other lanes.
 * (Not one driven one way: half of a wide road as often as not, and drawn wide already.)
 */
export function widthFor( line, usual, oneway = false ) {

	if ( oneway ) return usual;
	const buses = ( line.busRight ? 1 : 0 ) + ( line.busLeft ? 1 : 0 );
	const beside = [ line.bikeRight, line.bikeLeft ].reduce( ( sum, bike ) => sum + ( bike === 2 ? ( line.against === 2 ? TRACK : BIKE ) + GAP : bike ? BIKE : 0 ), 0 ) + ( ( line.parkRight ? 1 : 0 ) + ( line.parkLeft ? 1 : 0 ) ) * PARK;
	return Math.round( 2 * Math.max( usual, Math.min( usual + 7, buses * BUS + beside + Math.max( 2, line.lanes - buses ) * 3 ) ) ) / 2;

}

/**
 * Its painted lines: [ { paint, off (m left of the middle), on (0 unbroken) } ].
 * @param between 'yellow' or 'white': the colour that keeps the two ways apart
 */
export function linesOf( section, between = 'yellow' ) {

	const out = [], add = ( paint, x, on = 0 ) => out.push( { paint, off: - x, on } );
	const lanes = section.filter( strip => strip.kind === 'lane' ).length, marked = lanes > 2 || section.some( strip => strip.kind === 'bus' || strip.kind === 'bike' );
	for ( let i = 1; i < section.length; i ++ ) {

		const a = section[ i - 1 ], b = section[ i ], x = b.x0;
		// (Either side of a lane that changes its way: two dashed lines.)
		if ( a.swing || b.swing ) { add( between, x + 0.13, 3 ); add( between, x - 0.13, 3 ); continue; }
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

	// (A track the map says nothing of is a dirt one.)
	if ( ! said && kind === 'track' ) return 3;
	if ( ! said || kind === 'motorway' || kind === 'trunk' ) return 0;
	try {

		let stone = 0, loose = 0;
		for ( const { value, between } of JSON.parse( said ) ) {

			const part = between ? between[ 1 ] - between[ 0 ] : 1;
			if ( value === 'paving_stones' ) stone += part;
			else if ( value === 'gravel' || value === 'dirt' || value === 'unpaved' || value === 'fine_gravel' || value === 'compacted' ) loose += part;

		}

		return stone > 0.5 ? 2 : loose > 0.5 ? 3 : 0;

	} catch { return 0; }

}
