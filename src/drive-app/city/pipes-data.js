// The real pipes under Vancouver and Surrey (pipes.js draws them), from the cities' open data:
// scripts/city-pipes/pack.mjs makes the files. No three.js in here, so node's tests read it too.

// What there is, in the colours locators paint on a street. `cover`: how far under the ground its top
// is taken to be, and `mm` how wide, where the city doesn't say.
export const KINDS = [
	{ id: 'water', name: 'Water main', colour: 0x2f9bff, cover: 1.2, mm: 150 },
	{ id: 'sanitary', name: 'Sewer', colour: 0x3fd15c, cover: 2.8, mm: 250 },
	{ id: 'storm', name: 'Storm drain', colour: 0x25e0c8, cover: 2.1, mm: 375 },
	{ id: 'combined', name: 'Combined sewer', colour: 0xb9cc33, cover: 2.7, mm: 450 },
	{ id: 'trunk', name: 'Trunk sewer', colour: 0x1fa34a, cover: 4.2, mm: 1200 },
	{ id: 'cable', name: 'Electrical duct', colour: 0xff4a4f, cover: 0.6, mm: 60 },
	{ id: 'pipeline', name: 'Pipeline', colour: 0xffc531, cover: 1.5, mm: 600 },
	{ id: 'dead', name: 'Abandoned pipe', colour: 0x9aa3b5, cover: 1.2, mm: 150 },
];

// Each city's files: the fixed point their squares count from (metres east and north of it by a degree's
// length there) and what they cover. (World Drive Build's own frame.)
export const SQUARE = 500;
export const CITIES = [ frame( 'surrey', 'Surrey', 49.11, - 122.8, [ 49.0015, - 122.928, 49.2215, - 122.6745 ] ), frame( 'vancouver', 'Vancouver', 49.26, - 123.1, [ 49.195, - 123.28, 49.345, - 122.89 ] ) ];

function frame( id, name, lat0, lon0, [ south, west, north, east ] ) {

	const p = lat0 * Math.PI / 180;
	return {
		id, name, lat0, lon0, south, west, north, east,
		my: 111132.954 - 559.822 * Math.cos( 2 * p ) + 1.175 * Math.cos( 4 * p ),
		mx: 111412.84 * Math.cos( p ) - 93.5 * Math.cos( 3 * p ) + 0.118 * Math.cos( 5 * p ),
	};

}

export const PIPES_CREDIT = 'Pipes under the streets: contains information licensed under the Open Government Licences of the City of Vancouver, City of Burnaby, City of New Westminster, District of North Vancouver, City of Surrey and Metro Vancouver, some depths worked out with Natural Resources Canada lidar (Open Government Licence – Canada), pipelines © OpenStreetMap contributors (ODbL). For fun only: never dig by it.';

export const covers = ( lat, lon ) => CITIES.some( c => lat > c.south && lat < c.north && lon > c.west && lon < c.east );
export const spotIn = ( city, lat, lon ) => [ ( lon - city.lon0 ) * city.mx, ( lat - city.lat0 ) * city.my ];
export const fromSpot = ( city, x, y ) => ( { lat: city.lat0 + y / city.my, lon: city.lon0 + x / city.mx } );

// The squares within `reach` m of a spot, the nearest first: [ { city, name, x, y } ] (x, y its south-west corner).
export function squaresNear( index, lat, lon, reach ) {

	const found = [];
	for ( const city of CITIES ) {

		const [ x, y ] = spotIn( city, lat, lon ), have = index[ city.id ];
		if ( ! have ) continue;
		for ( let i = Math.floor( ( x - reach ) / SQUARE ); i <= Math.floor( ( x + reach ) / SQUARE ); i ++ ) for ( let j = Math.floor( ( y - reach ) / SQUARE ); j <= Math.floor( ( y + reach ) / SQUARE ); j ++ ) {

			if ( ! have.has( `${ i }_${ j }` ) ) continue;
			const away = Math.hypot( Math.max( i * SQUARE - x, 0, x - ( i + 1 ) * SQUARE ), Math.max( j * SQUARE - y, 0, y - ( j + 1 ) * SQUARE ) );
			if ( away <= reach ) found.push( { city, name: `${ i }_${ j }`, x: i * SQUARE, y: j * SQUARE, away } );

		}

	}

	return found.sort( ( a, b ) => a.away - b.away );

}

// A file's words into pipes: [ { kind, mm (0 not known), material, year (0), points: [ [ x, y ] ] in metres from the
// square's corner, depths: its floor's at each (m), or null } ], and manholes [ { x, y, storm, deep (0) } ].
export function readPipes( { materials, pipes, holes } ) {

	return {
		pipes: pipes.map( ( [ kind, mm, material, year, , line, depths = null ] ) => {

			const points = [];
			for ( let k = 0, x = 0, y = 0; k < line.length; k += 2 ) points.push( [ ( x += line[ k ] ) / 10, ( y += line[ k + 1 ] ) / 10 ] );
			return { kind, mm, material: materials[ material ], year, points, depths: depths && depths.map( d => d / 10 ) };

		} ),
		holes: holes.map( ( [ x, y, storm, deep ] ) => ( { x: x / 10, y: y / 10, storm: !! storm, deep: deep / 10 } ) ),
	};

}

// How far a spot is from a pipe, across the ground (m), and how deep the pipe's top is there.
export function awayFrom( pipe, x, y ) {

	let best = Infinity, deep = null;
	for ( let k = 0; k + 1 < pipe.points.length; k ++ ) {

		const [ ax, ay ] = pipe.points[ k ], [ bx, by ] = pipe.points[ k + 1 ], dx = bx - ax, dy = by - ay;
		const t = Math.max( 0, Math.min( 1, ( ( x - ax ) * dx + ( y - ay ) * dy ) / ( dx * dx + dy * dy || 1 ) ) ), away = Math.hypot( ax + dx * t - x, ay + dy * t - y );
		if ( away >= best ) continue;
		best = away;
		deep = pipe.depths ? pipe.depths[ k ] + ( pipe.depths[ k + 1 ] - pipe.depths[ k ] ) * t : null;

	}

	return { away: best, deep: deep === null ? null : Math.max( 0, deep - widthOf( pipe ) ) };

}

export const widthOf = pipe => ( pipe.mm || KINDS[ pipe.kind ].mm ) / 1000;

// What's said of one: [ 'Water main', '1912 · cast iron · 20 cm wide' ].
export function wordsOf( pipe, deep = null ) {

	const words = [];
	if ( pipe.year ) words.push( `laid ${ pipe.year }` );
	if ( pipe.material ) words.push( pipe.material );
	if ( pipe.mm ) words.push( pipe.mm < 1000 ? `${ Math.round( pipe.mm / 10 ) } cm wide` : `${ ( pipe.mm / 1000 ).toFixed( 1 ) } m wide` );
	if ( deep !== null ) words.push( `${ deep.toFixed( 1 ) } m down` );
	return [ KINDS[ pipe.kind ].name, words.join( ' · ' ) ];

}
