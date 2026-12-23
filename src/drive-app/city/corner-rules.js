// Which street's name goes on which sign (corner-names.js draws them): plain sums, for the page, the worker and node.

// As a street sign has it: 'West Georgia Street' → 'W Georgia St'. English names only: elsewhere they're written out.
const WAYS = { street: 'St', avenue: 'Ave', road: 'Rd', drive: 'Dr', boulevard: 'Blvd', place: 'Pl', crescent: 'Cres', court: 'Ct', highway: 'Hwy', parkway: 'Pkwy', lane: 'Ln', square: 'Sq', terrace: 'Ter', expressway: 'Expwy', freeway: 'Fwy', circle: 'Cir' };
const POINTS = { north: 'N', south: 'S', east: 'E', west: 'W', northeast: 'NE', northwest: 'NW', southeast: 'SE', southwest: 'SW' };
export function shortName( name, most = 30 ) {

	const words = ( name ?? '' ).trim().split( /\s+/ ), point = word => POINTS[ word?.toLowerCase() ];
	let end = words.length - 1;
	if ( end > 1 && point( words[ end ] ) && WAYS[ words[ end - 1 ].toLowerCase() ] ) words[ end ] = point( words[ end ] ), end --;
	if ( end > 0 && WAYS[ words[ end ].toLowerCase() ] ) {

		words[ end ] = WAYS[ words[ end ].toLowerCase() ];
		// (West Street is a street called West.)
		if ( end > 1 && point( words[ 0 ] ) ) words[ 0 ] = point( words[ 0 ] );

	}

	const said = words.join( ' ' );
	return said.length > most ? `${ said.slice( 0, most - 1 ).trim() }…` : said;

}

/** A road's name as its signs have it, by its number in the city's roads ('' if it has none). */
export function nameWriter( city ) {

	const names = city.names, list = ( names?.streets ?? [] ).map( name => shortName( name ) );
	return road => list[ ( names?.of?.[ road ] ?? 0 ) - 1 ] ?? '';

}

// The way a way in runs, whichever way along it: 0 the same, 1 square across.
const across = ( a, b ) => Math.abs( Math.sin( a - b ) );

/** The name of the street that crosses this way into its junction: the one most nearly square to it that isn't its own ('' if there's none). */
export function crossingOf( approach, written ) {

	const own = written( approach.edge.road );
	let best = '', most = 0.5;
	for ( const { edge, heading } of approach.junction.approaches ) {

		const name = written( edge.road ), much = across( heading, approach.heading );
		if ( name && name !== own && much > most + 0.01 ) best = name, most = much;

	}

	return best;

}
