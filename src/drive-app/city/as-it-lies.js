// The ground lowered to the game's water, which lies at 0, with its own slopes kept: for World Drive Build
// (src/city-map/), where they're measured. place.js otherwise brings each lake to 0 and the land with it.

// How far (m) under its lowest spot a place with no water at its foot is stood: there's lower land beside it.
const LOWER = 60;
const LEAST = 150; // spots a water has to cover to count

// heights (m) and kinds, a spot each, are changed where they are. All of it is lowered by the same: to the sea; or
// to the biggest lake or river lying about as low as anything here, which is then water like the
// sea; or, with neither, to LOWER. Any other lake stays a painted patch, up where it is. Answers how far.
export function asItIs( heights, kinds, columns, { SEA, LAKE } ) {

	let low = Infinity;
	for ( const h of heights ) low = Math.min( low, h );
	const seen = new Uint8Array( kinds.length ), lakes = [];
	for ( let i = 0; i < kinds.length; i ++ ) {

		if ( kinds[ i ] !== LAKE || seen[ i ] ) continue;
		const cells = [ i ];
		seen[ i ] = 1;
		for ( let k = 0; k < cells.length; k ++ ) {

			const at = cells[ k ], c = at % columns;
			for ( const j of [ c > 0 ? at - 1 : - 1, c < columns - 1 ? at + 1 : - 1, at - columns, at + columns ] ) if ( kinds[ j ] === LAKE && ! seen[ j ] ) { seen[ j ] = 1; cells.push( j ); }

		}

		if ( cells.length >= LEAST ) lakes.push( { cells, level: cells.map( k => heights[ k ] ).sort( ( a, b ) => a - b )[ cells.length >> 1 ] } );

	}

	lakes.sort( ( a, b ) => b.cells.length - a.cells.length );
	const down = kinds.includes( SEA ) ? 0 : lakes.find( ( { level } ) => level < low + 5 )?.level ?? low - LOWER;
	for ( const { cells, level } of lakes ) if ( Math.abs( level - down ) < 2.5 ) for ( const k of cells ) kinds[ k ] = SEA;
	for ( let i = 0; i < heights.length; i ++ ) heights[ i ] -= down;
	return down;

}
