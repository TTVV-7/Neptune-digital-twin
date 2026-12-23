// Europe's big cities in City Drive: their landmarks and bridges (icon-places.js), their rivers and canals (regions.js), their
// fronts (fronts-europe.js), what their streets are laid with (laid-streets.js), and their lamps (street-character.js).
// node --test scripts/test-city-europe.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks( { resolve: ( specifier, context, next ) => /\?(url|worker)$|\.(glb|webp|png|jpg|css)$/.test( specifier ) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next( specifier, context ) } );
const ctx = new Proxy( {}, { get: ( t, k ) => k in t ? t[ k ] : /ImageData$/.test( String( k ) ) ? ( ...at ) => ( { data: new Uint8ClampedArray( at.at( - 2 ) * at.at( - 1 ) * 4 ) } ) : k === 'measureText' ? () => ( { width: 10 } ) : /Gradient$/.test( String( k ) ) ? () => ( { addColorStop() {} } ) : () => {}, set: ( t, k, v ) => ( t[ k ] = v, true ) } );
globalThis.document = { createElement: () => ( { getContext: () => ctx, style: {} } ), createElementNS: () => ( { addEventListener() {}, removeEventListener() {}, style: {} } ) };
const { buildCity } = await import( '../src/drive-app/city/build.js' );
const { deckLevel, ICON_PLACES } = await import( '../src/drive-app/city/icon-places.js' );
const { TOPS } = await import( '../src/drive-app/city/lamp-posts.js' );
const { KINDS, kindOf } = await import( '../src/drive-app/city/laid-streets.js' );
const { narrowWaters, shoreFromRings, withNarrows } = await import( '../src/drive-app/city/shore-line.js' );
const { builtUp } = await import( '../src/drive-app/city/pavement.js' );
const { carless, regionAt, REGIONS, regionStyles } = await import( '../src/drive-app/city/regions.js' );
const { CHARACTER, characterOf } = await import( '../src/drive-app/city/street-character.js' );

// Each city: its middle, its region, its landmarks.
const CITIES = {
	Amsterdam: [ 52.3702, 4.8952, 'amsterdam', [ 'amsterdam-centraal', 'dam-palace', 'magere-brug', 'rijksmuseum', 'westerkerk' ] ],
	Prague: [ 50.0875, 14.4213, 'prague', [ 'charles-bridge-tower', 'dancing-house', 'prague-clock', 'st-vitus', 'tyn-church' ] ],
	Budapest: [ 47.4979, 19.0402, 'budapest', [ 'budapest-parliament', 'chain-bridge', 'elisabeth-bridge', 'liberty-bridge', 'st-stephens-basilica' ] ],
	Vienna: [ 48.2084, 16.3725, 'vienna', [ 'karlskirche', 'riesenrad', 'stephansdom', 'vienna-opera' ] ],
	Berlin: [ 52.5170, 13.3889, 'berlin', [ 'berlin-tv-tower', 'berliner-dom', 'brandenburg-gate', 'oberbaum-bridge', 'reichstag', 'siegessaeule' ] ],
	Florence: [ 43.7698, 11.2556, 'florence', [ 'florence-duomo', 'giottos-campanile', 'ponte-vecchio' ] ],
	Venice: [ 45.4343, 12.3388, 'venice', [ 'doges-palace', 'rialto', 'salute', 'san-marco' ] ],
	Barcelona: [ 41.3870, 2.1701, 'iberia', [ 'arc-de-triomf', 'casa-batllo', 'casa-mila', 'columbus-monument', 'sagrada-familia', 'torre-glories' ] ],
	Madrid: [ 40.4168, - 3.7038, 'iberia', [ 'metropolis-madrid', 'palacio-real', 'puerta-de-alcala' ] ],
	Lisbon: [ 38.7101, - 9.1366, 'med', [ 'rua-augusta-arch', 'santa-justa-lift' ] ],
	Milan: [ 45.4642, 9.1900, 'milan', [ 'milan-duomo' ] ],
	Monaco: [ 43.7396, 7.4272, 'riviera', [ 'monte-carlo-casino' ] ],
	Istanbul: [ 41.0082, 28.9784, null, [ 'blue-mosque', 'galata-tower', 'hagia-sophia' ] ],
	Athens: [ 37.9755, 23.7348, 'aegean', [ 'parthenon' ] ],
};

test( 'every landmark has its model, light enough to load, in its own city', () => {

	const drawn = readFileSync( fileURLToPath( new URL( '../src/drive-app/city/landmarks.js', import.meta.url ) ), 'utf8' );
	for ( const [ city, [ lat, lon, region, ids ] ] of Object.entries( CITIES ) ) {

		if ( region ) assert.equal( regionAt( lat, lon ), region, city );
		for ( const id of ids ) {

			const file = fileURLToPath( new URL( `../drive/public/cities/kit/icons/${ id }.glb`, import.meta.url ) ), place = ICON_PLACES.find( i => i.id === id );
			assert.ok( place && drawn.includes( `'${ id }'` ), id );
			assert.equal( regionAt( place.lat, place.lon ), regionAt( lat, lon ), id );
			assert.ok( Math.hypot( place.lat - lat, ( place.lon - lon ) * Math.cos( lat * Math.PI / 180 ) ) * 111195 < 6000, `${ id } isn't in ${ city }` );
			assert.ok( existsSync( file ) && statSync( file ).size < 700_000, file );
			// (Not to start inside it: but for the palace round three sides of its own parade ground.)
			if ( place.stand && place.clear && ! place.deck && id !== 'palacio-real' ) assert.ok( place.stand[ 0 ] < place.clear[ 0 ] || place.stand[ 0 ] > place.clear[ 2 ] || place.stand[ 1 ] < place.clear[ 1 ] || place.stand[ 1 ] > place.clear[ 3 ], `${ id } starts inside` );

		}

	}

} );

test( 'a famous bridge\'s road goes from the height of one bank to the other\'s, over a hump', () => {

	const level = deckLevel( [ 100, 9, 12, 5, 7 ] );
	assert.deepEqual( [ level( - 100 ), level( 0 ), level( 100 ), level( - 150 ), level( 150 ) ], [ 5, 9, 7, 5, 7 ] );
	assert.deepEqual( [ - 80, 0, 80 ].map( deckLevel( [ 80, 11 ] ) ), [ 11, 11, 11 ], 'level, where no ends are given' );
	for ( const { id, deck, way } of ICON_PLACES ) if ( deck?.[ 3 ] !== undefined ) {

		const at = deckLevel( deck );
		for ( let s = - deck[ 0 ]; s < deck[ 0 ]; s ++ ) assert.ok( Math.abs( at( s + 1 ) - at( s ) ) < ( way ? 0.3 : 0.16 ), `${ id } is too steep at ${ s } m` );  // (`way`: a bridge of steps.)
		assert.ok( deck[ 1 ] >= Math.max( deck[ 3 ], deck[ 4 ] ) - 0.01, id );

	}

} );

test( 'the river cities have what their walls and bridges need', () => {

	for ( const name of [ 'amsterdam', 'prague', 'budapest', 'vienna', 'berlin', 'florence', 'venice' ] ) {

		const r = REGIONS[ name ];
		assert.ok( r.bank > 0 && r.even > 0 && r.clearance > r.bank, name );
		assert.ok( regionStyles( name ).length > 5, name );
		assert.ok( CHARACTER[ name ], `${ name }'s streets` );

	}

	assert.ok( REGIONS.amsterdam.canals && REGIONS.venice.canals );

} );

test( 'nobody drives in Venice but you', () => {

	assert.ok( carless( 'venice' ) );
	for ( const name of [ 'florence', 'amsterdam', 'italy', undefined, null ] ) assert.ok( ! carless( name ), `${ name }` );

} );

test( 'their streets are laid with what\'s known, under lamps that are there', () => {

	for ( const [ city, [ lat, lon ] ] of Object.entries( CITIES ) ) {

		const region = regionAt( lat, lon ), own = characterOf( { region, origin: [ lat, lon ] } );
		if ( ! CHARACTER[ region ] ) continue;
		const lamp = own.lampAt( 0, 0 );
		assert.ok( lamp === 'lamp' || TOPS[ lamp ] > 2.5, `${ city }: ${ lamp }` );
		let pieces = 0;
		for ( const { kind, wide, line } of own.laid ) {

			assert.ok( Math.abs( kindOf( kind ) ) in Object.fromEntries( Object.values( KINDS ).map( n => [ n, 1 ] ) ), `${ city }: ${ kind }` );
			assert.ok( wide > 0 && line.length >= 4 && line.every( Number.isFinite ), city );
			pieces += line.length / 2 - 1;

		}

		assert.ok( pieces <= 20, `${ city }: ${ pieces } pieces laid, 20 at most` );

	}

	// (Lisbon's mosaics aren't Barcelona's tiles, nor Madrid's.)
	const kinds = at => new Set( characterOf( { region: regionAt( ...at ), origin: at } ).laid.map( l => l.kind.split( ' ' )[ 0 ] ) );
	assert.ok( kinds( [ 38.7101, - 9.1366 ] ).has( 'calcada' ) && ! kinds( [ 41.3870, 2.1701 ] ).has( 'calcada' ) && ! kinds( [ 40.4168, - 3.7038 ] ).has( 'calcada' ) );
	assert.ok( kinds( [ 41.3870, 2.1701 ] ).has( 'panot' ) && ! kinds( [ 38.7101, - 9.1366 ] ).has( 'panot' ) );

} );

// A row of houses 25 m long and 16 m high, on a quiet street or one with shops.
const row = ( streets, region, style ) => {

	const seen = {};
	buildCity( { id: 'place', name: 'Old town', origin: CITIES.Vienna.slice( 0, 2 ), size: [ 800, 800 ], region, styles: [ style, 'roma_trim', 'ldn_trim' ], props: {}, landmarks: [], bridges: [], crosswalks: [], rails: [], roads: [], graded: true,
		buildings: [ [ [ 200, 200, 450, 200, 450, 300, 200, 300 ], 0, 160, '#efe6d0', 0, 0, - 1, null, streets ] ],
		ground: { columns: 81, rows: 81, spacing: 10, west: - 400, north: 400, kinds_names: [ 'land', 'sea', 'green', 'sand', 'lake' ], heights: new Float32Array( 81 * 81 ).fill( 20 ), kinds: new Uint8Array( 81 * 81 ) } } ).group.traverse( o => { if ( o.isMesh && o.geometry.attributes.position ) ( seen[ o.name ] ??= [] ).push( o.geometry ); } );
	return seen;

};

test( 'Vienna\'s, Barcelona\'s and Amsterdam\'s fronts are built out from the wall, soundly', () => {

	const points = shapes => Object.values( shapes ).flat().reduce( ( sum, g ) => sum + g.attributes.position.count, 0 );
	for ( const [ region, style ] of [ [ 'vienna', 'wien' ], [ 'iberia', 'eixample' ], [ 'amsterdam', 'gracht' ] ] ) {

		assert.ok( regionStyles( region ).includes( style ), `${ region } has no ${ style }` );
		const plain = row( null, region, style ), homes = row( [ 0, 60, 0 ], region, style ), shops = row( [ 0, 60, 1 ], region, style );
		assert.ok( points( homes ) > points( plain ), `${ style }: nothing built out` );
		for ( const shapes of [ homes, shops ] ) for ( const list of Object.values( shapes ) ) for ( const { attributes } of list ) for ( const v of attributes.position.array ) assert.ok( Number.isFinite( v ), style );
		assert.ok( points( homes ) < 40000, `${ style }: ${ points( homes ) } points` );

	}

} );

test( 'a palace\'s parade ground is paved, and the garden behind it isn\'t', () => {

	const n = 41, ground = { columns: n, rows: n, spacing: 10, west: - 200, north: 200, heights: new Float32Array( n * n ) };
	const town = ( id, heading ) => { const made = builtUp( ground, [], [ { id, at: [ 0, 0 ], heading } ] ).town; return ( e, north ) => made[ Math.round( ( 200 - north ) / 10 ) * n + Math.round( ( e + 200 ) / 10 ) ]; };
	const madrid = town( 'palacio-real', 90 ), turned = town( 'palacio-real', 0 );
	assert.ok( madrid( - 80, 0 ) === 1 && madrid( - 80, 50 ) === 1 && ! madrid( 80, 0 ), 'west of it, facing east' );
	assert.ok( turned( 0, - 80 ) === 1 && ! turned( 0, 80 ), 'south of it, facing north' );
	// (Most are paved all round.)
	const paris = town( 'arc-de-triomphe', 30 );
	assert.ok( [ [ 70, 0 ], [ - 70, 0 ], [ 0, 70 ], [ 0, - 70 ] ].every( q => paris( ...q ) === 1 ) );

} );

test( 'a canal narrower than the ground\'s squares is water all the way along, and leaves the street beside it dry', () => {

	const grid = { columns: 41, rows: 41, spacing: 10, half: 200 };
	for ( const turn of [ 0, 0.3, 0.785, 1.2 ] ) for ( const wide of [ 4, 7 ] ) {

		// A straight one across the square, 5 m off the middle, and a street along its left bank.
		const own = ( s, z ) => [ s * Math.cos( turn ) - z * Math.sin( turn ), s * Math.sin( turn ) + z * Math.cos( turn ) ], ring = [ own( - 150, 5 ), own( 150, 5 ), own( 150, 5 + wide ), own( - 150, 5 + wide ) ];
		const street = [ [ own( - 150, 5 + wide + 1.7 ), own( 150, 5 + wide + 1.7 ) ], 3 ], narrows = narrowWaters( [ [ ring, [] ] ], grid, { streets: [ street ] } );
		const depth = q => { const c = ( q[ 0 ] + 200 ) / 10, r = ( 200 - q[ 1 ] ) / 10, i = Math.floor( r ) * 41 + Math.floor( c ), at = k => narrows.get( k ) ?? - 10, fc = c % 1, fr = r % 1; return ( at( i ) * ( 1 - fc ) + at( i + 1 ) * fc ) * ( 1 - fr ) + ( at( i + 41 ) * ( 1 - fc ) + at( i + 42 ) * fc ) * fr; };
		let broken = 0, wetted = 0;
		for ( let s = - 140; s <= 140; s += 2 ) { if ( ! [ - 4, - 3, - 2, - 1, 0, 1, 2 ].some( z => depth( own( s, 5 + wide / 2 + z ) ) > 0 ) ) broken ++; if ( depth( own( s, 5 + wide + 1.7 ) ) > 0 ) wetted ++; }
		assert.ok( broken <= 2, `${ wide } m wide at ${ turn }: broken ${ broken } times` );
		assert.ok( wetted < 25, `${ wide } m wide at ${ turn }: the street's under water for ${ wetted * 2 } of 280 m` );
		// Told the way the shore's told: each point's distance once, never nothing.
		const list = withNarrows( shoreFromRings( [ ring ], grid ), narrows, i => narrows.get( i ) > 0, new Set( [ ...narrows ].filter( q => q[ 1 ] > 0 ).map( q => q[ 0 ] ) ) );
		assert.ok( list.length % 2 === 0 && list.every( Number.isFinite ) && new Set( list.filter( ( _, i ) => i % 2 === 0 ) ).size === list.length / 2 );

	}

	// A wide one it leaves as it is.
	assert.equal( narrowWaters( [ [ [ [ - 100, - 20 ], [ 100, - 20 ], [ 100, 20 ], [ - 100, 20 ] ], [] ] ], grid ).size, 0 );

} );
