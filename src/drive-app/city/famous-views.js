// Where a drive begins that's asked for by the name of a whole district: "Brooklyn" is a spot on a back street in the middle
// of it, to a map; to anyone who types it, it's the street in Dumbo with the bridge at its end. By name, and only where the
// search puts that name (its middle), so that a spot somebody picked for themselves stays the one they picked.

const R = 6371008.8, RAD = Math.PI / 180;
// names: as they're typed, in small letters; round: where searches put it [ lat, lon ], one or more, and how near it (m) counts.
// start and toward: where to stand and what to look at [ lat, lon ]; with no `toward`, a landmark's own best spot (icon-places.js's `stand`).
export const FAMOUS_VIEWS = [
	{ id: 'dumbo', names: [ 'dumbo', 'washington street' ], round: [ [ 40.7033, - 73.9885 ] ], start: [ 40.70296, - 73.989595 ], toward: [ 40.703859, - 73.989535 ] },
	{ id: 'brooklyn', names: [ 'brooklyn' ], round: [ [ 40.6782, - 73.9442 ], [ 40.6526, - 73.9497 ] ], start: [ 40.70296, - 73.989595 ], toward: [ 40.703859, - 73.989535 ] },
	{ id: 'brooklyn-heights', names: [ 'brooklyn heights', 'brooklyn heights promenade', 'the brooklyn heights promenade', 'brooklyn promenade' ], round: [ [ 40.6961, - 73.995 ], [ 40.6969, - 73.9976 ] ], start: [ 40.696138, - 73.997919 ], toward: [ 40.698348, - 73.999961 ] },
	{ id: 'little-italy', names: [ 'little italy' ], round: [ [ 40.7191, - 73.9973 ] ], start: [ 40.716912, - 73.998717 ], toward: [ 40.718165, - 73.997936 ] },
	{ id: 'chinatown', names: [ 'chinatown', 'chinatown manhattan', 'manhattan chinatown' ], round: [ [ 40.7158, - 73.997 ] ], start: [ 40.716935, - 73.997698 ], toward: [ 40.715631, - 73.998494 ] },
	{ id: 'koreatown', names: [ 'koreatown', 'k-town', 'korea town' ], round: [ [ 40.7477, - 73.987 ] ], start: [ 40.748036, - 73.987583 ], toward: [ 40.747257, - 73.985741 ] },
	{ id: 'flushing', names: [ 'flushing', 'downtown flushing', 'flushing chinatown' ], round: [ [ 40.7675, - 73.8331 ], [ 40.7654, - 73.8174 ], [ 40.7596, - 73.8303 ] ], start: [ 40.759095, - 73.829907 ], toward: [ 40.760237, - 73.830464 ] },
	{ id: 'soho', names: [ 'soho' ], round: [ [ 40.7233, - 74.003 ] ], start: [ 40.72185, - 74.00202 ], toward: [ 40.722567, - 74.001417 ] },
	{ id: 'dyker-heights', names: [ 'dyker heights', 'dyker heights christmas lights' ], round: [ [ 40.6215, - 74.0095 ], [ 40.6166, - 74.0155 ] ], start: [ 40.6169, - 74.015447 ], toward: [ 40.617898, - 74.017118 ] },
	{ id: 'park-avenue', names: [ 'park avenue' ], round: [ [ 40.7607, - 73.9714 ], [ 40.7672, - 73.9665 ] ], start: [ 40.7615, - 73.97096 ], toward: [ 40.760362, - 73.971785 ] },
	{ id: 'harlem', names: [ 'harlem' ], round: [ [ 40.8116, - 73.9465 ], [ 40.8079, - 73.9454 ] ], start: [ 40.809895, - 73.950136 ] },
	{ id: 'manhattan', names: [ 'manhattan', 'midtown manhattan', 'theater district' ], round: [ [ 40.7831, - 73.9712 ], [ 40.7896, - 73.9599 ], [ 40.7549, - 73.984 ], [ 40.759, - 73.9845 ] ], start: [ 40.75765, - 73.98577 ] },
	{ id: 'central-park', names: [ 'central park' ], round: [ [ 40.7826, - 73.9656 ], [ 40.7812, - 73.9665 ] ], start: [ 40.774314, - 73.970835 ] },
	{ id: 'queens', names: [ 'queens' ], round: [ [ 40.7282, - 73.7949 ], [ 40.7135, - 73.8283 ] ], start: [ 40.746395, - 73.845077 ] },
	{ id: 'bronx', names: [ 'bronx', 'the bronx' ], round: [ [ 40.8448, - 73.8648 ], [ 40.8467, - 73.8786 ], [ 40.837, - 73.8654 ] ], start: [ 40.8296, - 73.9262 ] },
	{ id: 'west-village', names: [ 'west village' ], round: [ [ 40.7347, - 74.0048 ] ], start: [ 40.732297, - 74.00524 ] },
	{ id: 'greenwich-village', names: [ 'greenwich village' ], round: [ [ 40.7336, - 74.0027 ], [ 40.732, - 73.9977 ] ], start: [ 40.731235, - 73.997104 ] },
	{ id: 'long-island-city', names: [ 'long island city', 'hunters point' ], round: [ [ 40.7447, - 73.9485 ], [ 40.7415, - 73.9566 ] ], start: [ 40.744779, - 73.958755 ] },
	{ id: 'bushwick', names: [ 'bushwick', 'bushwick murals' ], round: [ [ 40.6943, - 73.9187 ], [ 40.7072, - 73.9219 ] ], start: [ 40.708322, - 73.92108 ], toward: [ 40.70762, - 73.921799 ] },
	{ id: 'hoboken', names: [ 'hoboken', 'hoboken terminal' ], round: [ [ 40.744, - 74.0324 ], [ 40.7349, - 74.0275 ] ], start: [ 40.7349, - 74.0275 ] },
	{ id: 'east-rutherford', names: [ 'east rutherford', 'meadowlands', 'the meadowlands', 'meadowlands stadium', 'new york new jersey stadium' ], round: [ [ 40.834, - 74.0971 ], [ 40.8177, - 74.085 ], [ 40.8135, - 74.0744 ] ], start: [ 40.813528, - 74.074361 ] },
	{ id: 'herald-square', names: [ 'herald square', '34th street', 'midtown south' ], round: [ [ 40.7496, - 73.9877 ], [ 40.7505, - 73.9883 ] ], start: [ 40.750419, - 73.988004 ] },
	{ id: 'liberty-state-park', names: [ 'liberty state park', 'liberty park' ], round: [ [ 40.7033, - 74.0553 ], [ 40.7072, - 74.0348 ], [ 40.7046, - 74.0499 ] ], start: [ 40.707218, - 74.034816 ] },
	{ id: 'coney-island', names: [ 'coney island' ], round: [ [ 40.5755, - 73.9707 ], [ 40.5744, - 73.9786 ] ], start: [ 40.574158, - 73.979124 ] },
];
// How near (m) to where a search puts it.
const NEAR = 1000;

const metres = ( [ la, lo ], [ lb, mb ] ) => Math.hypot( ( lb - la ) * RAD * R, ( mb - lo ) * RAD * R * Math.cos( la * RAD ) );

/**
 * @param name what the place is called ( "Brooklyn", "Dumbo, Brooklyn" ); at: [ lat, lon ], where it's said to be
 * @returns { at: [ lat, lon ], heading } where to start and which way to look (heading null: as its landmark says), or null
 */
export function famousView( name, at ) {

	const asked = String( name ?? '' ).split( ',' )[ 0 ].trim().toLowerCase().replace( /\s+/g, ' ' );
	const view = asked && FAMOUS_VIEWS.find( v => v.names.includes( asked ) && v.round.some( spot => metres( spot, at ) < NEAR ) );
	if ( ! view ) return null;
	const { start, toward } = view;
	if ( ! toward ) return { at: [ ...start ], heading: null };
	return { at: [ ...start ], heading: Math.round( Math.atan2( ( toward[ 1 ] - start[ 1 ] ) * Math.cos( start[ 0 ] * RAD ), toward[ 0 ] - start[ 0 ] ) / RAD ) };

}
